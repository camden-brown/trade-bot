import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { DiscordAuthorizationService } from './discord-authorization.service';

/**
 * Service to handle Discord bot help command and documentation.
 */
@Injectable()
export class DiscordHelpService {
  constructor(private readonly authorizationService: DiscordAuthorizationService) {}

  /**
   * Handle help command - send available commands message
   * @param message - Discord message (for replies)
   * @param userId - Bot owner's user ID
   */
  async handleHelpCommand(message: Message, userId: string): Promise<void> {
    // Check if user is the owner to show admin commands
    const isOwner = await this.authorizationService.isOwner(userId, message.author.id);

    let helpText = `
📚 **Available Commands**

**Market Data:**
• \`!price SYMBOL\` - Get current stock price (e.g., \`!price AAPL\`)

**Utility:**
• \`!ping\` - Check if bot is responsive
• \`!help\` - Show this help message`;

    if (isOwner) {
      helpText += `

**Admin Commands (Owner Only):**
• \`!authorize @user [reason]\` - Grant bot access to a user
• \`!revoke @user\` - Remove bot access from a user
• \`!authorized\` - List all authorized users`;
    }

    helpText += `

**Coming Soon:**
• \`!quote SYMBOL\` - Detailed quote information
• \`!alert SYMBOL > PRICE\` - Set price alerts
• \`!balance\` - Check account balance (requires Schwab)`;

    await message.reply(helpText.trim());
  }
}
