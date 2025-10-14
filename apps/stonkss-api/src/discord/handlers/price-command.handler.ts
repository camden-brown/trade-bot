import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { DiscordCommandService } from '../services/discord-command.service';

/**
 * Handler for !price command.
 * Fetches and displays stock prices.
 */
@Injectable()
export class PriceCommandHandler extends BaseCommandHandler {
  constructor(private readonly commandService: DiscordCommandService) {
    super(PriceCommandHandler.name);
  }

  getCommandName(): string {
    return 'price';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    if (args.length === 0) {
      await message.reply('❌ Please provide a stock symbol. Example: `!price AAPL`');
      return;
    }

    const symbol = args[0].toUpperCase();
    const loadingMsg = await message.reply(`⏳ Fetching price for ${symbol}...`);

    try {
      const priceResult = await this.commandService.handlePriceCommand(userId, symbol);
      const formattedMessage = this.commandService.formatPriceMessage(priceResult);
      await loadingMsg.edit(formattedMessage);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to fetch price';
      await loadingMsg.edit(`❌ ${errorMsg}`);
      throw error;
    }
  }
}
