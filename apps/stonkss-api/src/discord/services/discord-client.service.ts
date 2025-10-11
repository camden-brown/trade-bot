import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Message } from 'discord.js';
import { DiscordBotLifecycleService } from './discord-bot-lifecycle.service';
import { DiscordCommandService } from './discord-command.service';

/**
 * Service to handle Discord bot message processing and command routing.
 * Automatically starts all active bots when the NestJS application starts.
 */
@Injectable()
export class DiscordClientService implements OnModuleInit {
  private readonly logger = new Logger(DiscordClientService.name);

  constructor(
    private readonly lifecycleService: DiscordBotLifecycleService,
    private readonly commandService: DiscordCommandService,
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
    if (message.author.bot) return;
    if (!message.content.startsWith('!')) return;

    const args = message.content.slice(1).trim().split(/\s+/);
    const command = args.shift()?.toLowerCase();

    if (!command) return;

    try {
      this.logger.debug(`Processing command: !${command} for user ${userId}`);

      switch (command) {
        case 'ping':
          await message.reply('Pong! 🏓');
          break;

        case 'price': {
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
          } catch (priceError) {
            const errorMsg =
              priceError instanceof Error ? priceError.message : 'Failed to fetch price';
            await loadingMsg.edit(`❌ ${errorMsg}`);
            throw priceError;
          }
          break;
        }

        case 'help':
          await this.sendHelpMessage(message);
          break;

        default:
          await message.reply(
            `❓ Unknown command: \`!${command}\`. Type \`!help\` for available commands.`,
          );
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`Error handling command !${command}: ${errorMessage}`, errorStack);
      await message.reply(
        '❌ An error occurred while processing your command. Please try again later.',
      );
    }
  }

  /**
   * Send help message with available commands
   * @param message - The Discord message to reply to
   * @private
   */
  private async sendHelpMessage(message: Message): Promise<void> {
    const helpText = `
📚 **Available Commands**

**Market Data:**
• \`!price SYMBOL\` - Get current stock price (e.g., \`!price AAPL\`)

**Utility:**
• \`!ping\` - Check if bot is responsive
• \`!help\` - Show this help message

**Coming Soon:**
• \`!quote SYMBOL\` - Detailed quote information
• \`!alert SYMBOL > PRICE\` - Set price alerts
• \`!balance\` - Check account balance (requires Schwab)
    `.trim();

    await message.reply(helpText);
  }
}
