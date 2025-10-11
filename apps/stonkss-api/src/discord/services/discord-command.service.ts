import { Injectable, Logger } from '@nestjs/common';
import { FinnhubApiService } from '../../finnhub/finnhub-api.service';
import { UserApiKeyService } from '../../users/services/user-api-key.service';
import { IntegrationProvider } from '../../integrations/enums/integration-provider.enum';
import { PriceCommandResult } from '../interfaces/discord.interface';

/**
 * Service for handling Discord bot commands.
 * Orchestrates calls to external APIs using user's API keys.
 */
@Injectable()
export class DiscordCommandService {
  private readonly logger = new Logger(DiscordCommandService.name);

  constructor(
    private readonly finnhubApiService: FinnhubApiService,
    private readonly userApiKeyService: UserApiKeyService,
  ) {}

  /**
   * Handle !price command - get current stock price
   */
  async handlePriceCommand(userId: string, symbol: string): Promise<PriceCommandResult> {
    // Get user's Finnhub API key
    const apiKey = await this.userApiKeyService.getApiKey(userId, IntegrationProvider.FINNHUB);

    if (!apiKey) {
      throw new Error('Finnhub API key not found. Please configure your API keys.');
    }

    // Fetch quote from Finnhub
    const quote = await this.finnhubApiService.getQuote(symbol, apiKey);

    this.logger.log(`Price command executed for ${symbol} by user ${userId}`);

    return {
      symbol: quote.symbol,
      price: quote.currentPrice,
      change: quote.change,
      changePercent: quote.changePercent,
      timestamp: quote.timestamp,
    };
  }

  /**
   * Format price result as Discord message
   */
  formatPriceMessage(result: PriceCommandResult): string {
    const emoji = result.change >= 0 ? '📈' : '📉';
    const sign = result.change >= 0 ? '+' : '';

    return (
      `${emoji} **${result.symbol}**\n` +
      `Price: **$${result.price.toFixed(2)}**\n` +
      `Change: ${sign}$${result.change.toFixed(2)} (${sign}${result.changePercent.toFixed(2)}%)`
    );
  }
}
