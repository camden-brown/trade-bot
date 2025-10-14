import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { Logger, NotFoundException } from '@nestjs/common';
import { LLMService } from './llm.service';
import { UserApiKeyType, ApiKeyValidationResult } from './llm.type';
import { SaveLLMApiKeyInput } from './dto/save-llm-api-key.input';
import { ValidateApiKeyInput } from './dto/validate-api-key.input';
import { OAuthProvider } from '../oauth';
import { LLMProviderFactory } from './providers/llm-provider.factory';

/**
 * GraphQL resolver for LLM API key management.
 *
 * Provides mutations and queries for:
 * - Saving/updating user API keys
 * - Validating API keys
 * - Retrieving user's configured providers
 * - Deleting API keys
 */
@Resolver(() => UserApiKeyType)
export class LLMResolver {
  private readonly logger = new Logger(LLMResolver.name);

  constructor(
    private readonly llmService: LLMService,
    private readonly providerFactory: LLMProviderFactory,
  ) {}

  /**
   * Get all supported LLM providers.
   *
   * @returns Array of supported provider enum values
   */
  @Query(() => [String], { description: 'Get list of all supported LLM providers' })
  async supportedLLMProviders(): Promise<OAuthProvider[]> {
    return this.providerFactory.getSupportedProviders();
  }

  /**
   * Get all configured LLM providers for a specific user.
   *
   * @param userId - User identifier
   * @returns Array of provider names the user has configured
   */
  @Query(() => [String], { description: "Get user's configured LLM providers" })
  async userLLMProviders(@Args('userId') userId: string): Promise<OAuthProvider[]> {
    return this.llmService.getUserLLMProviders(userId);
  }

  /**
   * Save or update a user's API key for a specific LLM provider.
   * The key will be encrypted at rest.
   *
   * @param input - Contains userId, provider, and apiKey
   * @returns The created/updated UserApiKey (without exposing the actual key)
   */
  @Mutation(() => UserApiKeyType, {
    description: "Save or update a user's LLM API key (encrypted at rest)",
  })
  async saveLLMApiKey(@Args('input') input: SaveLLMApiKeyInput): Promise<UserApiKeyType> {
    this.logger.log(`Saving API key for user ${input.userId}, provider ${input.provider}`);

    const userApiKey = await this.llmService.saveUserApiKey(
      input.userId,
      input.provider,
      input.apiKey,
    );

    return {
      id: userApiKey.id,
      userId: userApiKey.userId,
      provider: userApiKey.provider,
      isValid: userApiKey.isValid,
      lastValidatedAt: userApiKey.lastValidatedAt,
      createdAt: userApiKey.createdAt,
      updatedAt: userApiKey.updatedAt,
    };
  }

  /**
   * Validate a user's API key by making a test request to the provider.
   * Updates the validation status in the database.
   *
   * @param input - Contains userId and provider
   * @returns Validation result with status and optional message
   */
  @Mutation(() => ApiKeyValidationResult, {
    description: "Validate a user's API key by making a test request",
  })
  async validateLLMApiKey(
    @Args('input') input: ValidateApiKeyInput,
  ): Promise<ApiKeyValidationResult> {
    this.logger.log(`Validating API key for user ${input.userId}, provider ${input.provider}`);

    try {
      const isValid = await this.llmService.validateApiKey(input.userId, input.provider);

      return {
        provider: input.provider,
        isValid,
        message: isValid ? 'API key is valid' : 'API key validation failed',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return {
          provider: input.provider,
          isValid: false,
          message: `No API key found for provider ${input.provider}`,
        };
      }

      this.logger.error(`Error validating API key: ${error}`);
      return {
        provider: input.provider,
        isValid: false,
        message: 'Error validating API key',
      };
    }
  }

  /**
   * Delete a user's API key for a specific provider.
   *
   * @param userId - User identifier
   * @param provider - Provider to delete key for
   * @returns True if deletion was successful
   */
  @Mutation(() => Boolean, {
    description: "Delete a user's API key for a specific provider",
  })
  async deleteLLMApiKey(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
  ): Promise<boolean> {
    this.logger.log(`Deleting API key for user ${userId}, provider ${provider}`);

    try {
      await this.llmService.deleteUserApiKey(userId, provider as OAuthProvider);
      return true;
    } catch (error) {
      this.logger.error(`Error deleting API key: ${error}`);
      return false;
    }
  }
}
