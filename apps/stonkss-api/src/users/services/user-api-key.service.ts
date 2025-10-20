import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserApiKey } from '../entities/user-api-keys.entity';
import { OAuthProvider } from '../../oauth';

/**
 * Service for managing user API keys for third-party services.
 * In production, these should be encrypted at rest.
 */
@Injectable()
export class UserApiKeyService {
  private readonly logger = new Logger(UserApiKeyService.name);

  constructor(
    @InjectRepository(UserApiKey)
    private readonly apiKeyRepository: Repository<UserApiKey>,
  ) {}

  /**
   * Save or update an API key for a user and provider
   */
  async saveApiKey(userId: string, provider: OAuthProvider, apiKey: string): Promise<void> {
    const existing = await this.apiKeyRepository.findOne({
      where: { userId, provider },
    });

    if (existing) {
      existing.apiKey = apiKey;
      existing.isValid = true;
      existing.lastValidatedAt = new Date();
      await this.apiKeyRepository.save(existing);
      this.logger.log(`Updated ${provider} API key for user ${userId}`);
    } else {
      const key = this.apiKeyRepository.create({
        userId,
        provider,
        apiKey,
        isValid: true,
        lastValidatedAt: new Date(),
      });
      await this.apiKeyRepository.save(key);
      this.logger.log(`Saved ${provider} API key for user ${userId}`);
    }
  }

  /**
   * Get an API key for a user and provider
   */
  async getApiKey(userId: string, provider: OAuthProvider): Promise<string | null> {
    const key = await this.apiKeyRepository.findOne({
      where: { userId, provider, isValid: true },
    });

    return key?.apiKey || null;
  }

  /**
   * Mark an API key as invalid
   */
  async invalidateApiKey(userId: string, provider: OAuthProvider): Promise<void> {
    await this.apiKeyRepository.update({ userId, provider }, { isValid: false });
    this.logger.log(`Invalidated ${provider} API key for user ${userId}`);
  }

  /**
   * Delete an API key
   */
  async deleteApiKey(userId: string, provider: OAuthProvider): Promise<void> {
    await this.apiKeyRepository.delete({ userId, provider });
    this.logger.log(`Deleted ${provider} API key for user ${userId}`);
  }

  /**
   * Check if a user has a valid API key for a provider
   */
  async hasValidApiKey(userId: string, provider: OAuthProvider): Promise<boolean> {
    const key = await this.getApiKey(userId, provider);
    return key !== null;
  }

  /**
   * Get all API keys for a user (without exposing the actual key values)
   */
  async getUserApiKeys(userId: string): Promise<UserApiKey[]> {
    return this.apiKeyRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}
