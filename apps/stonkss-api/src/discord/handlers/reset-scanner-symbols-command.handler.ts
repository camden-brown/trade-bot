import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { ScannerService } from '../../scanner/scanner.service';
import { parseQuotedArgs } from '../utils/command-parser.util';

@Injectable()
export class ResetScannerSymbolsCommandHandler extends BaseCommandHandler {
  constructor(private readonly scannerService: ScannerService) {
    super(ResetScannerSymbolsCommandHandler.name);
  }

  getCommandName(): string {
    return 'reset-scanner-symbols';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    const fullCommand = message.content.slice(1).trim();
    const commandParts = fullCommand.split(/\s+/);
    commandParts.shift();

    const parsedArgs = parseQuotedArgs(commandParts.join(' '));

    if (parsedArgs.length < 2) {
      await message.reply(
        `❌ Please provide a scanner name in quotes and at least one symbol.\n\n` +
          `**Usage:** \`!reset-scanner-symbols "<scanner-name>" <symbols...>\`\n` +
          `**Examples:**\n` +
          `• \`!reset-scanner-symbols "Oversold RSI Bounce" AAPL MSFT GOOGL\`\n` +
          `• \`!reset-scanner-symbols "tech-stocks" AAPL MSFT GOOGL TSLA\``,
      );
      return;
    }

    const scannerName = parsedArgs[0];
    const newSymbols = parsedArgs.slice(1).map((s) => s.toUpperCase());

    try {
      const scanners = await this.scannerService.findByUserId(userId);
      const scanner = scanners.find((s) => s.name.toLowerCase() === scannerName.toLowerCase());

      if (!scanner) {
        const availableScanners = scanners.map((s) => s.name).join(', ');
        await message.reply(
          `❌ Scanner "${scannerName}" not found.\n\n${availableScanners ? `**Your scanners:** ${availableScanners}` : '**You have no scanners.**'}`,
        );
        return;
      }

      const oldSymbolCount = scanner.symbols?.length || 0;

      await this.scannerService.removeAllSymbols(scanner.id);
      await this.scannerService.addSymbols(scanner.id, newSymbols);

      await message.reply(
        `✅ Successfully updated symbols for scanner **${scanner.name}**.\n\n` +
          `**Old:** ${oldSymbolCount} symbol${oldSymbolCount !== 1 ? 's' : ''}\n` +
          `**New:** ${newSymbols.length} symbol${newSymbols.length !== 1 ? 's' : ''} (${newSymbols.join(', ')})\n\n` +
          `The scanner is now ready to run with the updated symbol list.`,
      );

      this.logger.log(
        `User ${message.author.id} updated symbols for scanner ${scanner.id} (owned by ${userId}): ${oldSymbolCount} → ${newSymbols.length} symbols`,
      );
    } catch (error) {
      this.logger.error(`Failed to reset scanner symbols: ${error}`);
      await message.reply(
        '❌ An error occurred while updating scanner symbols. Please try again later.',
      );
    }
  }
}
