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

    // Check if this is a DM (not in a server) to show financial commands
    const isDM = !message.guild;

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

    // Show financial commands only in DMs
    if (isDM) {
      helpText += `

**🔒 Financial Commands (DM Only):**
• \`!balance\` - Check account balances
• \`!accounts\` - List your Schwab accounts
• \`!positions\` - View current positions

_Note: These commands only work in direct messages for your security_`;
    }

    helpText += `

**Coming Soon:**
• \`!quote SYMBOL\` - Detailed quote information
• \`!alert SYMBOL > PRICE\` - Set price alerts`;

    if (!isDM) {
      helpText += `

_💡 Tip: DM me directly to access account and financial commands_`;
    }

    await message.reply(helpText.trim());
  }
}
