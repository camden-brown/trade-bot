import { Injectable, Logger } from '@nestjs/common';
import { DMChannel, Message } from 'discord.js';

/**
 * Service to handle DM-only sensitive commands.
 * Enforces that financial commands only work in Direct Messages.
 */
@Injectable()
export class DiscordDMService {
  private readonly logger = new Logger(DiscordDMService.name);

  /**
   * List of commands that should only respond via DM
   */
  private readonly dmOnlyCommands = [
    'balance',
    'accounts',
    'positions',
    'orders',
    'transactions',
    'withdraw',
    'transfer',
  ];

  /**
   * Check if a command should only respond via DM
   * @param command - Command name
   * @returns true if command is DM-only
   */
  isDMOnlyCommand(command: string): boolean {
    return this.dmOnlyCommands.includes(command);
  }

  /**
   * Handle sensitive commands that should only respond via DM
   * @param command - Command name
   * @param args - Command arguments (for future use)
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   */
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

  /**
   * Silently ignore and delete sensitive command sent in server channel
   * @param command - Command name
   * @param message - Discord message
   * @private
   */
  private async silentlyIgnoreServerMessage(command: string, message: Message): Promise<void> {
    this.logger.debug(`Ignoring sensitive command !${command} in server channel - DM required`);

    await this.deleteCommandMessageForPrivacy(message);
  }

  /**
   * Attempt to delete command message for privacy protection
   * @param message - Discord message
   * @private
   */
  private async deleteCommandMessageForPrivacy(message: Message): Promise<void> {
    try {
      await message.delete();
    } catch (error) {
      this.logger.warn(`Could not delete command message - bot may lack permissions: ${error}`);
    }
  }

  /**
   * Execute DM-only command
   * @param command - Command name
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   * @private
   */
  private async executeDMCommand(command: string, message: Message, userId: string): Promise<void> {
    try {
      const dmChannel = await message.author.createDM();
      await this.routeDMCommand(command, dmChannel, userId);
    } catch (error) {
      await this.handleDMCommandError(command, message, error);
    }
  }

  /**
   * Route DM command to appropriate handler
   * @param command - Command name
   * @param dmChannel - DM channel
   * @param userId - Bot owner's user ID
   * @private
   */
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

  /**
   * Handle DM command error
   * @param command - Command name
   * @param message - Discord message
   * @param error - Error object
   * @private
   */
  private async handleDMCommandError(
    command: string,
    message: Message,
    error: unknown,
  ): Promise<void> {
    const errorMsg = error instanceof Error ? error.message : 'Failed to process DM command';
    this.logger.error(`Failed to handle DM command !${command}: ${errorMsg}`);

    await message.reply(
      '❌ An error occurred while processing your request. Please try again later.',
    );
  }

  /**
   * Handle balance command - shows account balances via DM
   * @param dmChannel - DM channel to send response
   * @param userId - Bot owner's user ID
   * @private
   */
  private async handleBalanceCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !balance command for user ${userId} in DM`);

    await dmChannel.send(
      '💰 **Account Balance**\n\n' +
        '🚧 This feature requires Schwab API integration.\n' +
        'Your account balances will be displayed here once configured.\n\n' +
        '_To set up Schwab integration, use the GraphQL API to authenticate._',
    );
    // TODO: Integrate with SchwabApiService.getAccounts(userId)
    // Example implementation:
    // const accounts = await this.schwabApiService.getAccounts(userId);
    // let response = '💰 **Account Balance**\n\n';
    // for (const account of accounts) {
    //   response += `**${account.accountType}** (****${account.accountNumber.slice(-4)})\n`;
    //   response += `Available: $${account.balances.cash.toFixed(2)}\n`;
    //   response += `Total: $${account.balances.total.toFixed(2)}\n\n`;
    // }
    // await dmChannel.send(response);
  }

  /**
   * Handle accounts command - lists Schwab accounts via DM
   * @param dmChannel - DM channel to send response
   * @param userId - Bot owner's user ID
   * @private
   */
  private async handleAccountsCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !accounts command for user ${userId} in DM`);

    await dmChannel.send(
      '📊 **Your Schwab Accounts**\n\n' +
        '🚧 This feature requires Schwab API integration.\n' +
        'Your account list will be displayed here once configured.\n\n' +
        '_To set up Schwab integration, use the GraphQL API to authenticate._',
    );
    // TODO: Integrate with SchwabApiService.getAccounts(userId)
  }

  /**
   * Handle positions command - shows current positions via DM
   * @param dmChannel - DM channel to send response
   * @param userId - Bot owner's user ID
   * @private
   */
  private async handlePositionsCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !positions command for user ${userId} in DM`);

    await dmChannel.send(
      '📈 **Current Positions**\n\n' +
        '🚧 This feature requires Schwab API integration.\n' +
        'Your current positions will be displayed here once configured.\n\n' +
        '_To set up Schwab integration, use the GraphQL API to authenticate._',
    );
    // TODO: Integrate with SchwabApiService to fetch positions
  }

  /**
   * Handle orders command - shows recent orders via DM
   * @param dmChannel - DM channel to send response
   * @param userId - Bot owner's user ID
   * @private
   */
  private async handleOrdersCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !orders command for user ${userId} in DM`);

    await dmChannel.send(
      '📋 **Recent Orders**\n\n' +
        '🚧 This feature requires Schwab API integration.\n' +
        'Your recent orders will be displayed here once configured.\n\n' +
        '_To set up Schwab integration, use the GraphQL API to authenticate._',
    );
    // TODO: Integrate with SchwabApiService.getOrders(userId)
  }

  /**
   * Handle transactions command - shows transaction history via DM
   * @param dmChannel - DM channel to send response
   * @param userId - Bot owner's user ID
   * @private
   */
  private async handleTransactionsCommand(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !transactions command for user ${userId} in DM`);

    await dmChannel.send(
      '💳 **Transaction History**\n\n' +
        '🚧 This feature requires Schwab API integration.\n' +
        'Your transaction history will be displayed here once configured.\n\n' +
        '_To set up Schwab integration, use the GraphQL API to authenticate._',
    );
    // TODO: Implement transaction history retrieval
  }
}
