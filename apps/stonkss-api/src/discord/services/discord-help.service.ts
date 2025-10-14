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
    const isOwner = await this.authorizationService.isOwner(userId, message.author.id);
    const isDM = !message.guild;

    const helpText = this.buildHelpText(isOwner, isDM);
    await message.reply(helpText.trim());
  }

  /**
   * Build context-aware help text based on user role and message context
   * @param isOwner - Whether user is bot owner
   * @param isDM - Whether message is in DM
   * @returns Formatted help text
   * @private
   */
  private buildHelpText(isOwner: boolean, isDM: boolean): string {
    let helpText = this.getBasicCommands();

    if (isOwner) {
      helpText += this.getAdminCommands();
    }

    if (isDM) {
      helpText += this.getFinancialCommands();
    } else {
      helpText += this.getDMCommandHint();
    }

    helpText += this.getComingSoonCommands();

    return helpText;
  }

  /**
   * Get basic commands available to all users
   * @returns Formatted basic commands text
   * @private
   */
  private getBasicCommands(): string {
    return `
📚 **Available Commands**

**Market Data:**
• \`!price SYMBOL\` - Get current stock price (e.g., \`!price AAPL\`)

**Utility:**
• \`!ping\` - Check if bot is responsive
• \`!help\` - Show this help message`;
  }

  /**
   * Get admin-only commands
   * @returns Formatted admin commands text
   * @private
   */
  private getAdminCommands(): string {
    return `

**Admin Commands (Owner Only):**
• \`!authorize @user [reason]\` - Grant bot access to a user
• \`!revoke @user\` - Remove bot access from a user
• \`!authorized\` - List all authorized users
• \`!authchannel\` - Authorize current channel for bot responses
• \`!authchannel <channel_id>\` - Authorize specific channel
• \`!authchannel list\` - List authorized channels
• \`!authchannel clear\` - Remove all channel restrictions
• \`!deauthchannel\` - Remove current channel authorization
• \`!deauthchannel <channel_id>\` - Remove specific channel authorization`;
  }

  /**
   * Get DM-only financial commands
   * @returns Formatted financial commands text
   * @private
   */
  private getFinancialCommands(): string {
    return `

**🔒 Financial Commands (DM Only):**
• \`!balance\` - Check account balances across all integrated brokers
• \`!accounts\` - List your brokerage accounts
• \`!positions\` - View current positions across all accounts
• \`!orders\` - View recent orders

_Note: These commands only work in direct messages for your security_
_Supports: Schwab, Kraken, Coinbase, and other integrated brokers_`;
  }

  /**
   * Get hint about DM-only commands for server messages
   * @returns Formatted hint text
   * @private
   */
  private getDMCommandHint(): string {
    return `

_💡 Tip: DM me directly to access account and financial commands_`;
  }

  /**
   * Get coming soon commands
   * @returns Formatted coming soon text
   * @private
   */
  private getComingSoonCommands(): string {
    return `

**Coming Soon:**
• \`!quote SYMBOL\` - Detailed quote information
• \`!alert SYMBOL > PRICE\` - Set price alerts`;
  }
}
