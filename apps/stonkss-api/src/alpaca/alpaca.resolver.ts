import { Resolver, Mutation, Query, Args } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { AlpacaCredentialsService } from './alpaca-credentials.service';
import { SaveAlpacaCredentialsInput } from './dto/save-alpaca-credentials.input';
import { AlpacaCredentialsStatus } from './alpaca-credentials.type';

/**
 * GraphQL resolver for managing Alpaca API credentials.
 */
@Resolver()
export class AlpacaResolver {
  private readonly logger = new Logger(AlpacaResolver.name);

  constructor(private readonly credentialsService: AlpacaCredentialsService) {}

  /**
   * Save or update Alpaca API credentials for a user.
   */
  @Mutation(() => Boolean)
  async saveAlpacaCredentials(@Args('input') input: SaveAlpacaCredentialsInput): Promise<boolean> {
    this.logger.log(`Saving Alpaca credentials for user ${input.userId}`);

    await this.credentialsService.saveCredentials(
      input.userId,
      input.apiKeyId,
      input.apiSecret,
      input.isPaper,
    );

    return true;
  }

  /**
   * Get Alpaca credentials status for a user.
   */
  @Query(() => AlpacaCredentialsStatus)
  async alpacaCredentialsStatus(@Args('userId') userId: string): Promise<AlpacaCredentialsStatus> {
    const status = await this.credentialsService.getCredentialsStatus(userId);
    return status as AlpacaCredentialsStatus;
  }

  /**
   * Validate Alpaca credentials by making a test API call.
   */
  @Mutation(() => Boolean)
  async validateAlpacaCredentials(@Args('userId') userId: string): Promise<boolean> {
    this.logger.log(`Validating Alpaca credentials for user ${userId}`);
    return this.credentialsService.validateCredentials(userId);
  }

  /**
   * Delete Alpaca credentials for a user.
   */
  @Mutation(() => Boolean)
  async deleteAlpacaCredentials(@Args('userId') userId: string): Promise<boolean> {
    this.logger.log(`Deleting Alpaca credentials for user ${userId}`);
    return this.credentialsService.deleteCredentials(userId);
  }
}
