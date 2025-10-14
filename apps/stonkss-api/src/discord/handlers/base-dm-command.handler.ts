import { Logger } from '@nestjs/common';
import { DMChannel, EmbedBuilder } from 'discord.js';
import { BrokerServiceFactory } from '../../broker/broker-service.factory';
import { BrokerProvider } from '../../broker/enums/broker-provider.enum';

/**
 * Base class for DM command handlers.
 * Provides common utilities for building rich embeds and broker operations.
 */
export abstract class BaseDMCommandHandler {
  protected readonly logger: Logger;

  constructor(
    protected readonly brokerServiceFactory: BrokerServiceFactory,
    loggerContext: string,
  ) {
    this.logger = new Logger(loggerContext);
  }

  /**
   * Execute the command handler
   */
  abstract handle(dmChannel: DMChannel, userId: string): Promise<void>;

  /**
   * Get command name for logging and error messages
   */
  abstract getCommandName(): string;

  /**
   * Get all authenticated brokers for a user
   */
  protected async getAuthenticatedBrokers(userId: string): Promise<BrokerProvider[]> {
    const supportedProviders = this.brokerServiceFactory.getSupportedProviders();
    const authenticatedProviders: BrokerProvider[] = [];

    for (const provider of supportedProviders) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const isAuthenticated = await brokerService.isAuthenticated(userId);
        if (isAuthenticated) {
          authenticatedProviders.push(provider);
        }
      } catch (error) {
        this.logger.warn(`Failed to check authentication for ${provider}: ${error}`);
      }
    }

    return authenticatedProviders;
  }

  /**
   * Send "no brokers found" message
   */
  protected async sendNoBrokersMessage(dmChannel: DMChannel): Promise<void> {
    await dmChannel.send(
      `❌ **No broker integrations found**\n\n` +
        `To use the \`!${this.getCommandName()}\` command, please authenticate with a broker using the GraphQL API first.\n\n` +
        `_Supported brokers: Schwab, Alpaca_`,
    );
  }

  /**
   * Create a base embed with standard styling
   */
  protected createEmbed(title: string, color: number): EmbedBuilder {
    return new EmbedBuilder()
      .setTitle(title)
      .setColor(color)
      .setTimestamp()
      .setFooter({ text: 'Stonkss AI Trading Bot' });
  }

  /**
   * Get emoji for a broker provider
   */
  protected getProviderEmoji(provider: BrokerProvider): string {
    const providerEmojis: Record<BrokerProvider, string> = {
      [BrokerProvider.SCHWAB]: '🏦',
      [BrokerProvider.ALPACA]: '🦙',
      [BrokerProvider.KRAKEN]: '🐙',
      [BrokerProvider.COINBASE]: '🪙',
      [BrokerProvider.ROBINHOOD]: '🏹',
      [BrokerProvider.INTERACTIVE_BROKERS]: '📊',
      [BrokerProvider.TD_AMERITRADE]: '🏢',
    };
    return providerEmojis[provider] || '💼';
  }

  /**
   * Format provider name for display
   */
  protected formatProviderName(provider: BrokerProvider): string {
    const providerNames: Record<BrokerProvider, string> = {
      [BrokerProvider.SCHWAB]: 'Charles Schwab',
      [BrokerProvider.KRAKEN]: 'Kraken',
      [BrokerProvider.COINBASE]: 'Coinbase',
      [BrokerProvider.ROBINHOOD]: 'Robinhood',
      [BrokerProvider.INTERACTIVE_BROKERS]: 'Interactive Brokers',
      [BrokerProvider.TD_AMERITRADE]: 'TD Ameritrade',
      [BrokerProvider.ALPACA]: 'Alpaca Markets',
    };
    return providerNames[provider] || provider;
  }

  /**
   * Format currency with thousand separators
   */
  protected formatCurrency(amount: number): string {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  /**
   * Format number with thousand separators
   */
  protected formatNumber(value: number): string {
    return value.toLocaleString('en-US');
  }
}
