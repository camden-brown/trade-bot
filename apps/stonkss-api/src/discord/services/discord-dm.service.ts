import { Injectable, Logger } from '@nestjs/common';
import { DMChannel, Message } from 'discord.js';
import { BrokerServiceFactory } from '../../broker/broker-service.factory';
import { BrokerProvider } from '../../broker/enums/broker-provider.enum';
import {
  IBrokerService,
  BrokerAccount,
  BrokerPosition,
  BrokerOrder,
} from '../../broker/interfaces/broker.interface';

/**
 * Service to handle DM-only sensitive commands.
 * Enforces that financial commands only work in Direct Messages.
 * Supports aggregating data from multiple broker integrations.
 */
@Injectable()
export class DiscordDMService {
  private readonly logger = new Logger(DiscordDMService.name);

  constructor(private readonly brokerServiceFactory: BrokerServiceFactory) {}

  private readonly dmOnlyCommands = [
    'balance',
    'accounts',
    'positions',
    'orders',
    'transactions',
    'withdraw',
    'transfer',
  ];

  isDMOnlyCommand(command: string): boolean {
    return this.dmOnlyCommands.includes(command);
  }

  async handleSensitiveCommand(
    command: string,
    args: string[],
    message: Message,
    userId: string,
  ): Promise<void> {
    if (message.guild) {
      await this.silentlyIgnoreServerMessage(command, message);
      return;
    }

    await this.executeDMCommand(command, message, userId);
  }

  private async silentlyIgnoreServerMessage(command: string, message: Message): Promise<void> {
    this.logger.debug(`Ignoring sensitive command !${command} in server channel - DM required`);
    await this.deleteCommandMessageForPrivacy(message);
  }

  private async deleteCommandMessageForPrivacy(message: Message): Promise<void> {
    try {
      await message.delete();
    } catch (error) {
      this.logger.warn(`Could not delete command message - bot may lack permissions: ${error}`);
    }
  }

  private async executeDMCommand(command: string, message: Message, userId: string): Promise<void> {
    try {
      const dmChannel = await message.author.createDM();
      await this.routeDMCommand(command, dmChannel, userId);
    } catch (error) {
      await this.handleDMCommandError(command, message, error);
    }
  }

  private async routeDMCommand(
    command: string,
    dmChannel: DMChannel,
    userId: string,
  ): Promise<void> {
    switch (command) {
      case 'balance':
        await this.handleBalanceCommand(dmChannel, userId);
        break;
      case 'accounts':
        await this.handleAccountsCommand(dmChannel, userId);
        break;
      case 'positions':
        await this.handlePositionsCommand(dmChannel, userId);
        break;
      case 'orders':
        await this.handleOrdersCommand(dmChannel, userId);
        break;
      case 'transactions':
        await this.handleTransactionsCommand(dmChannel, userId);
        break;
      default:
        await dmChannel.send(`❓ Command \`!${command}\` is not yet implemented. Coming soon!`);
    }
  }

  private async handleDMCommandError(
    command: string,
    message: Message,
    error: unknown,
  ): Promise<void> {
    const errorMsg = error instanceof Error ? error.message : 'Failed to process DM command';
    this.logger.error(`Failed to handle DM command ${command}: ${errorMsg}`);
    await message.reply(
      '❌ An error occurred while processing your request. Please try again later.',
    );
  }

  private async getAuthenticatedBrokers(userId: string): Promise<BrokerProvider[]> {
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

  private async sendNoBrokersMessage(dmChannel: DMChannel, commandName: string): Promise<void> {
    await dmChannel.send(
      `❌ **No broker integrations found**\n\n` +
        `To use the \`!${commandName}\` command, please authenticate with a broker using the GraphQL API first.\n\n` +
        `_Supported brokers: Schwab, Alpaca_`,
    );
  }

  private async forEachBroker(
    userId: string,
    callback: (provider: BrokerProvider, service: IBrokerService) => Promise<string>,
  ): Promise<string[]> {
    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);
    const responses: string[] = [];

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const response = await callback(provider, brokerService);
        if (response) {
          responses.push(response);
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Failed to process ${provider}: ${errorMsg}`);
        responses.push(`_Error fetching ${this.formatProviderName(provider)} data_\n`);
      }
    }

    return responses;
  }

  private async handleBalanceCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !balance command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel, 'balance');
      return;
    }

    const sections = await this.forEachBroker(userId, async (provider, service) => {
      const accounts = await service.getAccounts(userId);

      if (accounts.length === 0) {
        return `**${this.formatProviderName(provider)}**\n_No accounts found_\n`;
      }

      return this.buildBalanceSection(provider, accounts);
    });

    const totalValue = await this.calculateTotalPortfolioValue(userId);
    const response = `💰 **Account Balance**\n\n${sections.join('\n')}\n**Total Portfolio Value: $${totalValue.toFixed(2)}**`;

    await dmChannel.send(response);
  }

  private buildBalanceSection(provider: BrokerProvider, accounts: BrokerAccount[]): string {
    let section = `**${this.formatProviderName(provider)}**\n`;

    for (const account of accounts) {
      section += `• ${account.accountType} (****${account.accountNumber.slice(-4)})\n`;
      section += `  Cash: $${account.balances.cash.toFixed(2)}\n`;
      section += `  Total: $${account.balances.total.toFixed(2)}\n`;
    }

    return section;
  }

  private async calculateTotalPortfolioValue(userId: string): Promise<number> {
    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);
    let totalValue = 0;

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        for (const account of accounts) {
          totalValue += account.balances.total;
        }
      } catch (error) {
        this.logger.error(`Failed to fetch accounts from ${provider} for total calculation`);
      }
    }

    return totalValue;
  }

  private async handleAccountsCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !accounts command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel, 'accounts');
      return;
    }

    const sections = await this.forEachBroker(userId, async (provider, service) => {
      const accounts = await service.getAccounts(userId);

      if (accounts.length === 0) {
        return `**${this.formatProviderName(provider)}**\n_No accounts found_\n`;
      }

      return this.buildAccountsSection(provider, accounts);
    });

    const response = `📊 **Your Accounts**\n\n${sections.join('\n')}`;
    await dmChannel.send(response);
  }

  private buildAccountsSection(provider: BrokerProvider, accounts: BrokerAccount[]): string {
    let section = `**${this.formatProviderName(provider)}**\n`;

    for (const account of accounts) {
      section += `• ${account.accountNumber} - ${account.accountType}\n`;
      section += `  Balance: $${account.balances.total.toFixed(2)}\n`;
    }

    return section;
  }

  private async handlePositionsCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !positions command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel, 'positions');
      return;
    }

    const sections: string[] = [];

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        for (const account of accounts) {
          try {
            const positions = await brokerService.getPositions(userId, account.accountNumber);

            if (positions.length > 0) {
              sections.push(this.buildPositionsSection(provider, account.accountNumber, positions));
            }
          } catch (error) {
            this.logger.error(`Failed to fetch positions for ${account.accountNumber}`);
          }
        }
      } catch (error) {
        this.logger.error(`Failed to process ${provider}`);
      }
    }

    const response =
      sections.length > 0
        ? `📈 **Current Positions**\n\n${sections.join('\n')}`
        : '📈 **Current Positions**\n\n_No open positions found across all accounts_';

    await dmChannel.send(response);
  }

  private buildPositionsSection(
    provider: BrokerProvider,
    accountNumber: string,
    positions: BrokerPosition[],
  ): string {
    let section = `**${this.formatProviderName(provider)} - ${accountNumber}**\n`;

    for (const position of positions) {
      const emoji = position.unrealizedPnL >= 0 ? '📈' : '📉';
      const sign = position.unrealizedPnL >= 0 ? '+' : '';
      section += `${emoji} ${position.symbol} - ${position.quantity} shares\n`;
      section += `  Avg Price: $${position.averagePrice.toFixed(2)}\n`;
      section += `  Market Value: $${position.marketValue.toFixed(2)}\n`;
      section += `  P&L: ${sign}$${position.unrealizedPnL.toFixed(2)} (${sign}${position.unrealizedPnLPercent.toFixed(2)}%)\n\n`;
    }

    return section;
  }

  private async handleOrdersCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !orders command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel, 'orders');
      return;
    }

    const sections: string[] = [];

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        for (const account of accounts) {
          try {
            const orders = await brokerService.getOrders(userId, account.accountNumber);

            if (orders.length > 0) {
              sections.push(this.buildOrdersSection(provider, account.accountNumber, orders));
            }
          } catch (error) {
            this.logger.error(`Failed to fetch orders for ${account.accountNumber}`);
          }
        }
      } catch (error) {
        this.logger.error(`Failed to process ${provider}`);
      }
    }

    const response =
      sections.length > 0
        ? `📋 **Recent Orders**\n\n${sections.join('\n')}`
        : '📋 **Recent Orders**\n\n_No recent orders found across all accounts_';

    await dmChannel.send(response);
  }

  private buildOrdersSection(
    provider: BrokerProvider,
    accountNumber: string,
    orders: BrokerOrder[],
  ): string {
    let section = `**${this.formatProviderName(provider)} - ${accountNumber}**\n`;

    for (const order of orders.slice(0, 5)) {
      const statusEmoji = this.getOrderStatusEmoji(order.status);
      section += `${statusEmoji} ${order.side} ${order.quantity} ${order.symbol} @ `;
      section += order.price ? `$${order.price.toFixed(2)}` : 'Market';
      section += ` (${order.status})\n`;
      section += `  Type: ${order.type} | Created: ${order.createdAt.toLocaleDateString()}\n`;
      if (order.filledQuantity) {
        section += `  Filled: ${order.filledQuantity}/${order.quantity}\n`;
      }
      section += '\n';
    }

    return section;
  }

  private async handleTransactionsCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !transactions command for user ${userId} in DM`);

    await dmChannel.send(
      '💳 **Transaction History**\n\n' +
        '🚧 This feature is not yet implemented.\n' +
        'Transaction history will be available in a future update.',
    );
  }

  private formatProviderName(provider: BrokerProvider): string {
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

  private getOrderStatusEmoji(status: string): string {
    const statusEmojis: Record<string, string> = {
      PENDING: '⏳',
      OPEN: '🔵',
      FILLED: '✅',
      PARTIALLY_FILLED: '🟡',
      CANCELLED: '❌',
      REJECTED: '🚫',
      EXPIRED: '⌛',
    };
    return statusEmojis[status] || '⚪';
  }
}
