import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Message } from 'discord.js';
import { DiscordBotLifecycleService } from './discord-bot-lifecycle.service';
import { DiscordAuthorizationService } from './discord-authorization.service';
import { DiscordDMService } from './discord-dm.service';
import {
  PingCommandHandler,
  PriceCommandHandler,
  HelpCommandHandler,
  AuthorizeCommandHandler,
  RevokeCommandHandler,
  AuthorizedCommandHandler,
  AuthorizeChannelCommandHandler,
  DeauthorizeChannelCommandHandler,
  DiscordScannerCommandHandler,
  ResetScannerSymbolsCommandHandler,
  ViewStrategyPromptCommandHandler,
  SetStrategyPromptCommandHandler,
} from '../handlers';

/**
 * Service to handle Discord bot message processing and command routing.
 * Automatically starts all active bots when the NestJS application starts.
 * Delegates command execution to specialized handlers.
 */
@Injectable()
export class DiscordClientService implements OnModuleInit {
  private readonly logger = new Logger(DiscordClientService.name);

  constructor(
    private readonly lifecycleService: DiscordBotLifecycleService,
    private readonly authorizationService: DiscordAuthorizationService,
    private readonly dmService: DiscordDMService,
    private readonly pingHandler: PingCommandHandler,
    private readonly priceHandler: PriceCommandHandler,
    private readonly helpHandler: HelpCommandHandler,
    private readonly authorizeHandler: AuthorizeCommandHandler,
    private readonly revokeHandler: RevokeCommandHandler,
    private readonly authorizedHandler: AuthorizedCommandHandler,
    private readonly authChannelHandler: AuthorizeChannelCommandHandler,
    private readonly deauthChannelHandler: DeauthorizeChannelCommandHandler,
    private readonly scannerHandler: DiscordScannerCommandHandler,
    private readonly resetScannerSymbolsHandler: ResetScannerSymbolsCommandHandler,
    private readonly viewStrategyPromptHandler: ViewStrategyPromptCommandHandler,
    private readonly setStrategyPromptHandler: SetStrategyPromptCommandHandler,
  ) {}

  /**
   * Initialize all active Discord bots when the module starts
   */
  async onModuleInit() {
    this.logger.log('Initializing Discord message handlers...');

    await this.lifecycleService.startAllBots(undefined, (message: Message, userId: string) =>
      this.handleMessage(message, userId),
    );
  }

  /**
   * Handle incoming Discord messages and process commands
   * @param message - The Discord message object
   * @param userId - The user ID who owns the bot
   * @private
   */
  private async handleMessage(message: Message, userId: string): Promise<void> {
    if (message.author.bot || !message.content.startsWith('!')) return;

    const { command, args } = this.parseCommand(message.content);
    if (!command) return;

    if (!(await this.isUserAuthorized(message, userId, command))) return;
    if (!(await this.isChannelAuthorizedForServerMessages(message, userId, command))) return;

    try {
      this.logger.debug(`Processing command: !${command} for user ${userId}`);
      await this.routeCommand(command, args, message, userId);
    } catch (error) {
      await this.handleCommandError(error, command, message);
    }
  }

  /**
   * Check if user is authorized to execute the command
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   * @param command - Command name
   * @returns true if authorized, false otherwise
   * @private
   */
  private async isUserAuthorized(
    message: Message,
    userId: string,
    command: string,
  ): Promise<boolean> {
    return this.authorizationService.checkAuthorization(message, userId, command);
  }

  /**
   * Check if channel is authorized for server messages (DMs are always allowed)
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   * @param command - Command name
   * @returns true if authorized or is DM, false otherwise
   * @private
   */
  private async isChannelAuthorizedForServerMessages(
    message: Message,
    userId: string,
    command: string,
  ): Promise<boolean> {
    if (!message.guild) return true;

    const isChannelAuthorized = await this.authorizationService.isChannelAuthorized(
      userId,
      message.channelId,
    );

    if (!isChannelAuthorized) {
      this.logger.debug(
        `Ignoring command !${command} in unauthorized channel ${message.channelId}`,
      );
    }

    return isChannelAuthorized;
  }

  /**
   * Parse command and arguments from message content
   * @param content - Message content starting with !
   * @returns Command name and arguments
   * @private
   */
  private parseCommand(content: string): { command: string | null; args: string[] } {
    const args = content.slice(1).trim().split(/\s+/);
    const command = args.shift()?.toLowerCase() || null;
    return { command, args };
  }

  /**
   * Route command to appropriate handler
   * @param command - Command name
   * @param args - Command arguments
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   * @private
   */
  private async routeCommand(
    command: string,
    args: string[],
    message: Message,
    userId: string,
  ): Promise<void> {
    switch (command) {
      case 'ping':
        await this.pingHandler.handle(args, message, userId);
        break;
      case 'price':
        await this.priceHandler.handle(args, message, userId);
        break;
      case 'authorize':
        await this.authorizeHandler.handle(args, message, userId);
        break;
      case 'revoke':
        await this.revokeHandler.handle(args, message, userId);
        break;
      case 'authorized':
        await this.authorizedHandler.handle(args, message, userId);
        break;
      case 'authchannel':
        await this.authChannelHandler.handle(args, message, userId);
        break;
      case 'deauthchannel':
        await this.deauthChannelHandler.handle(args, message, userId);
        break;
      case 'help':
        await this.helpHandler.handle(args, message, userId);
        break;
      case 'scanner':
        await this.scannerHandler.handle(args, message, userId);
        break;
      case 'reset-scanner-symbols':
        await this.resetScannerSymbolsHandler.handle(args, message, userId);
        break;
      case 'view-strategy-prompt':
        await this.viewStrategyPromptHandler.handle(args, message, userId);
        break;
      case 'set-strategy-prompt':
        await this.setStrategyPromptHandler.handle(args, message, userId);
        break;
      default:
        if (this.dmService.isDMOnlyCommand(command)) {
          await this.dmService.handleSensitiveCommand(command, args, message, userId);
        } else {
          await message.reply(
            `❓ Unknown command: \`!${command}\`. Type \`!help\` for available commands.`,
          );
        }
    }
  }

  /**
   * Handle command execution errors
   * @param error - Error object
   * @param command - Command name
   * @param message - Discord message
   * @private
   */
  private async handleCommandError(
    error: unknown,
    command: string,
    message: Message,
  ): Promise<void> {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;
    this.logger.error(`Error handling command !${command}: ${errorMessage}`, errorStack);
    await message.reply(
      '❌ An error occurred while processing your command. Please try again later.',
    );
  }
}
