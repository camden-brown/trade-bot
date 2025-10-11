import { Injectable } from '@nestjs/common';
import { IntegrationTokenService } from '../integrations/services/integration-token.service';
import { IntegrationProvider } from '../integrations/enums/integration-provider.enum';
import { SchwabTokens } from './interfaces/schwab.interface';

/**
 * Schwab-specific token service that delegates to the generic IntegrationTokenService.
 * This allows for Schwab-specific business logic while reusing common token operations.
 */
@Injectable()
export class SchwabTokenService {
  private readonly PROVIDER = IntegrationProvider.SCHWAB;

  constructor(private readonly integrationTokenService: IntegrationTokenService) {}

  async saveTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    await this.integrationTokenService.saveTokens(userId, this.PROVIDER, tokens);
  }

  async getTokens(userId: string): Promise<SchwabTokens | null> {
    return this.integrationTokenService.getTokens(userId, this.PROVIDER);
  }

  async updateTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    await this.integrationTokenService.updateTokens(userId, this.PROVIDER, tokens);
  }

  async deleteTokens(userId: string): Promise<void> {
    await this.integrationTokenService.deleteTokens(userId, this.PROVIDER);
  }

  async isAuthenticated(userId: string): Promise<boolean> {
    return this.integrationTokenService.isAuthenticated(userId, this.PROVIDER);
  }

  async areTokensExpired(userId: string): Promise<boolean> {
    return this.integrationTokenService.areTokensExpired(userId, this.PROVIDER);
  }
}
