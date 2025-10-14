import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';

/**
 * Handler for !ping command.
 * Simple health check command.
 */
@Injectable()
export class PingCommandHandler extends BaseCommandHandler {
  constructor() {
    super(PingCommandHandler.name);
  }

  getCommandName(): string {
    return 'ping';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    await message.reply('Pong! 🏓');
  }
}
