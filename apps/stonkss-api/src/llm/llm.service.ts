import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { IntegrationProvider } from '../integrations/enums/integration-provider.enum';
import { LLMProviderFactory } from './providers/llm-provider.factory';

/**
 * Service for managing LLM API keys.
 *
 * This service:
 * - Stores user API keys in encrypted storage
 * - Validates API keys against provider APIs
 * - Manages API key lifecycle (create, update, delete)
 * - Retrieves user's configured LLM providers
 *
 * @remarks
 * All API keys are stored encrypted in the database using AES-256-GCM.
 * The service automatically decrypts keys when needed.
 */
@Injectable()
export class LLMService {
  private readonly logger = new Logger(LLMService.name);

  constructor(
    @InjectRepository(UserApiKey)
    private readonly userApiKeyRepository: Repository<UserApiKey>,
    private readonly providerFactory: LLMProviderFactory,
  ) {}

  /**
   * Validates a user's API key for a specific provider.
   *
   * @param userId - User identifier
   * @param provider - LLM provider
   * @returns True if API key is valid
   *
   * @throws {NotFoundException} If user doesn't have API key for provider
   */
  async validateApiKey(userId: string, provider: IntegrationProvider): Promise<boolean> {
    this.logger.log(`Validating API key for user ${userId} with provider ${provider}`);

    const apiKey = await this.getUserApiKey(userId, provider);
    const llmProvider = this.providerFactory.createProvider({
      provider,
      apiKey,
    });

    const isValid = await llmProvider.validateApiKey();

    await this.userApiKeyRepository.update(
      { userId, provider },
      {
        isValid,
        lastValidatedAt: new Date(),
      },
    );

    return isValid;
  }

  /**
   * Saves or updates a user's API key for a specific LLM provider.
   *
   * @param userId - User identifier
   * @param provider - LLM provider
   * @param apiKey - API key (will be encrypted at rest)
   * @returns The created/updated UserApiKey entity
   *
   * @example
   * ```typescript
   * await this.llmService.saveUserApiKey(userId, IntegrationProvider.OPENAI, 'sk-...');
   * ```
   */
  async saveUserApiKey(
    userId: string,
    provider: IntegrationProvider,
    apiKey: string,
  ): Promise<UserApiKey> {
    this.logger.log(`Saving API key for user ${userId} with provider ${provider}`);

    const existing = await this.userApiKeyRepository.findOne({
      where: { userId, provider },
    });

    if (existing) {
      existing.apiKey = apiKey;
      existing.isValid = true;
      return this.userApiKeyRepository.save(existing);
    }

    const newKey = this.userApiKeyRepository.create({
      userId,
      provider,
      apiKey,
      isValid: true,
    });

    return this.userApiKeyRepository.save(newKey);
  }

  /**
   * Deletes a user's API key for a specific provider.
   *
   * @param userId - User identifier
   * @param provider - LLM provider
   */
  async deleteUserApiKey(userId: string, provider: IntegrationProvider): Promise<void> {
    this.logger.log(`Deleting API key for user ${userId} with provider ${provider}`);

    await this.userApiKeyRepository.delete({ userId, provider });
  }

  /**
   * Gets all LLM providers configured for a user.
   *
   * @param userId - User identifier
   * @returns Array of configured LLM providers
   */
  async getUserLLMProviders(userId: string): Promise<IntegrationProvider[]> {
    const supportedProviders = this.providerFactory.getSupportedProviders();

    const keys = await this.userApiKeyRepository.find({
      where: { userId },
      select: ['provider'],
    });

    return keys
      .filter((key) => supportedProviders.includes(key.provider))
      .map((key) => key.provider);
  }

  /**
   * Retrieves and decrypts a user's API key for a specific provider.
   *
   * @param userId - User identifier
   * @param provider - LLM provider
   * @returns Decrypted API key
   * @throws {NotFoundException} If API key not found
   */
  private async getUserApiKey(userId: string, provider: IntegrationProvider): Promise<string> {
    const userApiKey = await this.userApiKeyRepository.findOne({
      where: { userId, provider },
    });

    if (!userApiKey) {
      throw new NotFoundException(`No API key found for user ${userId} and provider ${provider}`);
    }

    if (!userApiKey.isValid) {
      this.logger.warn(`API key for user ${userId} and provider ${provider} is marked as invalid`);
    }

    return userApiKey.apiKey;
  }
}
