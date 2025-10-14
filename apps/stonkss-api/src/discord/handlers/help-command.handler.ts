import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { DiscordHelpService } from '../services/discord-help.service';

/**
 * Handler for !help command.
 * Displays available commands and usage information.
 */
@Injectable()
export class HelpCommandHandler extends BaseCommandHandler {
  constructor(private readonly helpService: DiscordHelpService) {
    super(HelpCommandHandler.name);
  }

  getCommandName(): string {
    return 'help';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await this.helpService.handleHelpCommand(message, userId);
  }
}
