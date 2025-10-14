import { Injectable, Logger } from '@nestjs/common';
import { DMChannel, Message } from 'discord.js';
import { AccountsCommandHandler, PositionsCommandHandler, OrdersCommandHandler } from '../handlers';

/**
 * Service to handle DM-only sensitive commands.
 * Enforces that financial commands only work in Direct Messages.
 * Delegates command execution to specialized handlers.
 */
@Injectable()
export class DiscordDMService {
  private readonly logger = new Logger(DiscordDMService.name);

  constructor(
    private readonly accountsHandler: AccountsCommandHandler,
    private readonly positionsHandler: PositionsCommandHandler,
    private readonly ordersHandler: OrdersCommandHandler,
  ) {}

  private readonly dmOnlyCommands = ['accounts', 'positions', 'orders', 'withdraw', 'transfer'];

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
      case 'accounts':
        await this.accountsHandler.handle(dmChannel, userId);
        break;
      case 'positions':
        await this.positionsHandler.handle(dmChannel, userId);
        break;
      case 'orders':
        await this.ordersHandler.handle(dmChannel, userId);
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
}
