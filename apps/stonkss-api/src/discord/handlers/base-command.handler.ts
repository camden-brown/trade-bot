import { Logger } from '@nestjs/common';
import { Message } from 'discord.js';

/**
 * Base class for Discord command handlers.
 * Provides common utilities for command processing.
 */
export abstract class BaseCommandHandler {
  protected readonly logger: Logger;

  constructor(loggerContext: string) {
    this.logger = new Logger(loggerContext);
  }

  /**
   * Execute the command handler
   */
  abstract handle(args: string[], message: Message, userId: string): Promise<void>;

  /**
   * Get command name for logging and error messages
   */
  abstract getCommandName(): string;

  /**
   * Handle errors during command execution
   */
  protected async handleError(error: unknown, message: Message): Promise<void> {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    this.logger.error(`Error handling !${this.getCommandName()}: ${errorMessage}`);
    await message.reply(
      '❌ An error occurred while processing your command. Please try again later.',
    );
  }
}
