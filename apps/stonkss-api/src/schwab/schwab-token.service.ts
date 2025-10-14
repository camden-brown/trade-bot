import { Injectable } from '@nestjs/common';
import { OAuthTokenService } from '../oauth/services/oauth-token.service';
import { OAuthProvider } from '../oauth/enums/oauth-provider.enum';
import { SchwabTokens } from './interfaces/schwab.interface';

/**
 * Schwab-specific token service that delegates to the generic OAuthTokenService.
 * This allows for Schwab-specific business logic while reusing common token operations.
 */
@Injectable()
export class SchwabTokenService {
  private readonly PROVIDER = OAuthProvider.SCHWAB;

  constructor(private readonly oauthTokenService: OAuthTokenService) {}

  async saveTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    await this.oauthTokenService.saveTokens(userId, this.PROVIDER, tokens);
  }

  async getTokens(userId: string): Promise<SchwabTokens | null> {
    return this.oauthTokenService.getTokens(userId, this.PROVIDER);
  }

  async updateTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    await this.oauthTokenService.updateTokens(userId, this.PROVIDER, tokens);
  }

  async deleteTokens(userId: string): Promise<void> {
    await this.oauthTokenService.deleteTokens(userId, this.PROVIDER);
  }

  async isAuthenticated(userId: string): Promise<boolean> {
    return this.oauthTokenService.isAuthenticated(userId, this.PROVIDER);
  }

  async areTokensExpired(userId: string): Promise<boolean> {
    return this.oauthTokenService.areTokensExpired(userId, this.PROVIDER);
  }
}
