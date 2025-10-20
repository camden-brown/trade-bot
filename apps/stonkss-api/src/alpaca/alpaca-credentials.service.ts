import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { OAuthProvider } from '../oauth/enums/oauth-provider.enum';
import { AlpacaApiService } from './alpaca-api.service';

/**
 * Service for managing Alpaca API credentials.
 * Handles saving, retrieving, validating, and deleting user API keys.
 */
@Injectable()
export class AlpacaCredentialsService {
  private readonly logger = new Logger(AlpacaCredentialsService.name);

  constructor(
    @InjectRepository(UserApiKey)
    private readonly userApiKeyRepository: Repository<UserApiKey>,
    private readonly alpacaApiService: AlpacaApiService,
  ) {}

  /**
   * Save Alpaca credentials for a user.
   * Stores API Key ID in apiKey and API Secret in secondaryApiKey.
   */
  async saveCredentials(
    userId: string,
    apiKeyId: string,
    apiSecret: string,
  ): Promise<UserApiKey> {
    this.logger.log(`Saving Alpaca credentials for user ${userId}`);

    const existing = await this.userApiKeyRepository.findOne({
      where: { userId, provider: OAuthProvider.ALPACA },
    });

    if (existing) {
      existing.apiKey = apiKeyId;
      existing.secondaryApiKey = apiSecret;
      existing.isValid = true;
      existing.lastValidatedAt = new Date();
      return this.userApiKeyRepository.save(existing);
    }

    const newKey = this.userApiKeyRepository.create({
      userId,
      provider: OAuthProvider.ALPACA,
      apiKey: apiKeyId,
      secondaryApiKey: apiSecret,
      isValid: true,
      lastValidatedAt: new Date(),
    });

    return this.userApiKeyRepository.save(newKey);
  }

  /**
   * Get credentials status for a user.
   */
  async getCredentialsStatus(userId: string): Promise<{
    isConfigured: boolean;
    isValid?: boolean;
    isPaper?: boolean;
    apiKeyPrefix?: string;
    lastValidatedAt?: Date;
  }> {
    const userApiKey = await this.userApiKeyRepository.findOne({
      where: { userId, provider: OAuthProvider.ALPACA },
    });

    if (!userApiKey) {
      return { isConfigured: false };
    }

    if (!userApiKey.apiKey || !userApiKey.secondaryApiKey) {
      return {
        isConfigured: false,
      };
    }

    // Determine if paper trading based on key prefix (PK = paper, AK = live)
    const isPaper = userApiKey.apiKey.startsWith('PK');

    return {
      isConfigured: true,
      isValid: userApiKey.isValid,
      isPaper,
      apiKeyPrefix: userApiKey.apiKey.substring(0, 2),
      lastValidatedAt: userApiKey.lastValidatedAt,
    };
  }

  /**
   * Validate credentials by making a test API call.
   */
  async validateCredentials(userId: string): Promise<boolean> {
    try {
      const isValid = await this.alpacaApiService.isAuthenticated(userId);

      // Update validation status
      await this.userApiKeyRepository.update(
        { userId, provider: OAuthProvider.ALPACA },
        {
          isValid,
          lastValidatedAt: new Date(),
        },
      );

      return isValid;
    } catch (error) {
      this.logger.error(`Failed to validate credentials for user ${userId}`, error);
      return false;
    }
  }

  /**
   * Delete credentials for a user.
   */
  async deleteCredentials(userId: string): Promise<boolean> {
    const result = await this.userApiKeyRepository.delete({
      userId,
      provider: OAuthProvider.ALPACA,
    });

    this.logger.log(`Deleted Alpaca credentials for user ${userId}`);
    return (result.affected ?? 0) > 0;
  }
}
