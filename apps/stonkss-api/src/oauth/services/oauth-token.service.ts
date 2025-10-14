import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OAuthToken } from '../entities/oauth-token.entity';
import { OAuthProvider } from '../enums/oauth-provider.enum';
import { OAuthTokens } from '../interfaces/oauth-tokens.interface';

/**
 * Generic service for managing OAuth 2.0 tokens for any provider.
 * This service provides CRUD operations for tokens and can be used by
 * any provider-specific service (Schwab, Finnhub, etc.)
 */
@Injectable()
export class OAuthTokenService {
  private readonly logger = new Logger(OAuthTokenService.name);

  constructor(
    @InjectRepository(OAuthToken)
    private tokenRepository: Repository<OAuthToken>,
  ) {}

  /**
   * Save new tokens for a user and provider
   */
  async saveTokens(userId: string, provider: OAuthProvider, tokens: OAuthTokens): Promise<void> {
    const tokenEntity = this.tokenRepository.create({
      userId,
      provider,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenType: tokens.token_type,
      expiresIn: tokens.expires_in,
      expiresAt: tokens.expires_at || Date.now() + tokens.expires_in * 1000,
      scope: tokens.scope,
    });

    await this.tokenRepository.save(tokenEntity);
    this.logger.log(`Saved ${provider} tokens for user ${userId}`);
  }

  /**
   * Get the most recent tokens for a user and provider
   */
  async getTokens(userId: string, provider: OAuthProvider): Promise<OAuthTokens | null> {
    const tokenEntity = await this.tokenRepository.findOne({
      where: { userId, provider },
      order: { createdAt: 'DESC' },
    });

    if (!tokenEntity) {
      return null;
    }

    return {
      access_token: tokenEntity.accessToken,
      refresh_token: tokenEntity.refreshToken,
      token_type: tokenEntity.tokenType,
      expires_in: tokenEntity.expiresIn,
      expires_at: tokenEntity.expiresAt,
      scope: tokenEntity.scope,
    };
  }

  /**
   * Update existing tokens or create new ones if they don't exist
   */
  async updateTokens(userId: string, provider: OAuthProvider, tokens: OAuthTokens): Promise<void> {
    const existingToken = await this.tokenRepository.findOne({
      where: { userId, provider },
      order: { createdAt: 'DESC' },
    });

    if (existingToken) {
      existingToken.accessToken = tokens.access_token;
      existingToken.refreshToken = tokens.refresh_token;
      existingToken.tokenType = tokens.token_type;
      existingToken.expiresIn = tokens.expires_in;
      existingToken.expiresAt = tokens.expires_at || Date.now() + tokens.expires_in * 1000;
      existingToken.scope = tokens.scope;

      await this.tokenRepository.save(existingToken);
      this.logger.log(`Updated ${provider} tokens for user ${userId}`);
    } else {
      await this.saveTokens(userId, provider, tokens);
    }
  }

  /**
   * Delete all tokens for a user and provider
   */
  async deleteTokens(userId: string, provider: OAuthProvider): Promise<void> {
    await this.tokenRepository.delete({ userId, provider });
    this.logger.log(`Deleted ${provider} tokens for user ${userId}`);
  }

  /**
   * Check if a user has valid tokens for a provider
   */
  async isAuthenticated(userId: string, provider: OAuthProvider): Promise<boolean> {
    const tokens = await this.getTokens(userId, provider);
    return tokens !== null;
  }

  /**
   * Check if a user's tokens have expired
   */
  async areTokensExpired(userId: string, provider: OAuthProvider): Promise<boolean> {
    const tokenEntity = await this.tokenRepository.findOne({
      where: { userId, provider },
      order: { createdAt: 'DESC' },
    });

    if (!tokenEntity) {
      return true;
    }

    return tokenEntity.expiresAt < Date.now();
  }
}
