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
• \`!deauthchannel <channel_id>\` - Remove specific channel authorization

**Scanner Management:**
• \`!scanner <scanner-name>\` - Execute a trading scanner
• \`!reset-scanner-symbols "<scanner-name>" <symbols...>\` - Replace scanner symbols
  _Example: \`!reset-scanner-symbols "Oversold RSI Bounce" AAPL MSFT GOOGL\`_

**Strategy Management:**
• \`!view-strategy-prompt "<strategy-name>"\` - View AI prompt template for a strategy
• \`!set-strategy-prompt "<strategy-name>" "<prompt-text>"\` - Set/update AI prompt template
  _Example: \`!set-strategy-prompt "My Strategy" "Looking for oversold stocks..."\`_
  _Use empty quotes to clear: \`!set-strategy-prompt "My Strategy" ""\`_`;
  }

  /**
   * Get DM-only financial commands
   * @returns Formatted financial commands text
   * @private
   */
  private getFinancialCommands(): string {
    return `

**🔒 Financial Commands (DM Only):**
• \`!accounts\` - List your brokerage accounts
• \`!positions\` - View current positions across all accounts
• \`!orders\` - View recent orders

_Note: These commands only work in direct messages for your security_
_Supports: Schwab, Alpaca (more brokers coming soon)_`;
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
