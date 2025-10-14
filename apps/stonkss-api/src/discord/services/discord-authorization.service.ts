import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from 'discord.js';
import { DiscordBot } from '../entities/discord-bot.entity';
import { DiscordBotAuthorizedUser } from '../entities/discord-bot-authorized-user.entity';
import { DiscordChannelAuthorizationService } from './discord-channel-authorization.service';

/**
 * Service to manage Discord bot user authorization.
 * Handles checking permissions and managing authorized users.
 */
@Injectable()
export class DiscordAuthorizationService {
  private readonly logger = new Logger(DiscordAuthorizationService.name);

  constructor(
    @InjectRepository(DiscordBot)
    private readonly discordBotRepository: Repository<DiscordBot>,
    @InjectRepository(DiscordBotAuthorizedUser)
    private readonly authorizedUserRepository: Repository<DiscordBotAuthorizedUser>,
    private readonly channelAuthService: DiscordChannelAuthorizationService,
  ) {}

  /**
   * Check if a Discord user is authorized to use the bot
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param discordUserId - The Discord user ID attempting to use the bot
   * @param discordUsername - Optional Discord username for logging
   * @returns true if authorized, false otherwise
   */
  async isAuthorized(
    botUserId: string,
    discordUserId: string,
    discordUsername?: string,
  ): Promise<boolean> {
    try {
      // Get the bot record
      const bot = await this.discordBotRepository.findOne({
        where: { userId: botUserId, isActive: true },
      });

      if (!bot) {
        this.logger.warn(`Bot not found for user ${botUserId}`);
        return false;
      }

      // Check if the Discord user is the bot owner
      if (bot.ownerDiscordId === discordUserId) {
        this.logger.debug(
          `Owner ${discordUsername || discordUserId} authorized for bot ${bot.botName}`,
        );
        return true;
      }

      // Check if the Discord user is in the authorized users list
      const authorizedUser = await this.authorizedUserRepository.findOne({
        where: {
          botId: bot.id,
          discordUserId: discordUserId,
        },
      });

      if (authorizedUser) {
        this.logger.debug(
          `Authorized user ${discordUsername || discordUserId} granted access to bot ${bot.botName}`,
        );
        return true;
      }

      this.logger.debug(
        `Unauthorized user ${discordUsername || discordUserId} denied access to bot ${bot.botName}`,
      );
      return false;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error checking authorization: ${errorMessage}`, error);
      return false;
    }
  }

  /**
   * Check if a Discord user is the bot owner
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param discordUserId - The Discord user ID to check
   * @returns true if the user is the owner, false otherwise
   */
  async isOwner(botUserId: string, discordUserId: string): Promise<boolean> {
    const bot = await this.discordBotRepository.findOne({
      where: { userId: botUserId, isActive: true },
    });

    return bot ? bot.ownerDiscordId === discordUserId : false;
  }

  /**
   * Authorize a Discord user to use the bot
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param discordUserId - The Discord user ID to authorize
   * @param discordUsername - Optional Discord username
   * @param authorizedBy - Optional Discord username of who authorized them
   * @param notes - Optional notes about the authorization
   */
  async authorizeUser(
    botUserId: string,
    discordUserId: string,
    discordUsername?: string,
    authorizedBy?: string,
    notes?: string,
  ): Promise<void> {
    const bot = await this.discordBotRepository.findOne({
      where: { userId: botUserId, isActive: true },
    });

    if (!bot) {
      throw new Error('Bot not found');
    }

    // Check if already authorized
    const existing = await this.authorizedUserRepository.findOne({
      where: { botId: bot.id, discordUserId },
    });

    if (existing) {
      this.logger.warn(`User ${discordUserId} is already authorized for bot ${bot.id}`);
      throw new Error('User is already authorized');
    }

    // Create authorization
    const authorization = this.authorizedUserRepository.create({
      botId: bot.id,
      discordUserId,
      discordUsername,
      authorizedBy,
      notes,
    });

    await this.authorizedUserRepository.save(authorization);

    this.logger.log(
      `Authorized Discord user ${discordUsername || discordUserId} for bot ${bot.botName}`,
    );
  }

  /**
   * Revoke a Discord user's authorization
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param discordUserId - The Discord user ID to revoke
   */
  async revokeUser(botUserId: string, discordUserId: string): Promise<void> {
    const bot = await this.discordBotRepository.findOne({
      where: { userId: botUserId, isActive: true },
    });

    if (!bot) {
      throw new Error('Bot not found');
    }

    const authorization = await this.authorizedUserRepository.findOne({
      where: { botId: bot.id, discordUserId },
    });

    if (!authorization) {
      throw new Error('User is not authorized');
    }

    await this.authorizedUserRepository.remove(authorization);

    this.logger.log(
      `Revoked authorization for Discord user ${discordUserId} from bot ${bot.botName}`,
    );
  }

  /**
   * List all authorized users for a bot
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @returns Array of authorized users
   */
  async listAuthorizedUsers(botUserId: string): Promise<DiscordBotAuthorizedUser[]> {
    const bot = await this.discordBotRepository.findOne({
      where: { userId: botUserId, isActive: true },
    });

    if (!bot) {
      throw new Error('Bot not found');
    }

    return this.authorizedUserRepository.find({
      where: { botId: bot.id },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get bot owner Discord ID
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @returns The owner's Discord user ID or null if bot not found
   */
  async getOwnerDiscordId(botUserId: string): Promise<string | null> {
    const bot = await this.discordBotRepository.findOne({
      where: { userId: botUserId, isActive: true },
    });

    return bot ? bot.ownerDiscordId : null;
  }

  /**
   * Format authorized users list for display
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @returns Formatted string with owner and authorized users
   */
  async formatAuthorizedUsersList(botUserId: string): Promise<string> {
    const authorizedUsers = await this.listAuthorizedUsers(botUserId);
    const ownerDiscordId = await this.getOwnerDiscordId(botUserId);

    let response = '📋 **Authorized Users**\n\n';
    response += `**Owner:** <@${ownerDiscordId}>\n\n`;

    if (authorizedUsers.length === 0) {
      response += 'No additional authorized users.\n\nUse `!authorize @user` to grant access.';
      return response;
    }

    response += '**Authorized Users:**\n';
    authorizedUsers.forEach((auth, index) => {
      const date = new Date(auth.createdAt).toLocaleDateString();
      response += `${index + 1}. <@${auth.discordUserId}>`;
      if (auth.authorizedBy) {
        response += ` (Added by ${auth.authorizedBy} on ${date})`;
      } else {
        response += ` (Added on ${date})`;
      }
      if (auth.notes) {
        response += `\n   Note: ${auth.notes}`;
      }
      response += '\n';
    });

    return response;
  }

  /**
   * Ensure user is the bot owner
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   * @returns true if owner, false otherwise
   * @private
   */
  private async ensureOwner(message: Message, userId: string): Promise<boolean> {
    const isOwner = await this.isOwner(userId, message.author.id);
    if (!isOwner) {
      await message.reply('❌ Only the bot owner can use this command.');
    }
    return isOwner;
  }

  /**
   * Handle authorize command with Discord message parsing
   * @param message - Discord message (for parsing mentions and replies)
   * @param args - Command arguments
   * @param userId - Bot owner's user ID
   */
  async handleAuthorizeCommand(message: Message, args: string[], userId: string): Promise<void> {
    if (!(await this.isOwner(userId, message.author.id))) {
      await message.reply('❌ Only the bot owner can use this command.');
      return;
    }

    const mentionedUser = message.mentions.users.first();
    if (!mentionedUser) {
      await message.reply(
        '❌ Please mention a user to authorize. Example: `!authorize @user [optional reason]`',
      );
      return;
    }

    if (mentionedUser.bot) {
      await message.reply('❌ Cannot authorize bots.');
      return;
    }

    const reason = args.slice(1).join(' ') || undefined;

    try {
      await this.authorizeUser(
        userId,
        mentionedUser.id,
        mentionedUser.username,
        message.author.username,
        reason,
      );
      await message.reply(`✅ ${mentionedUser.username} is now authorized to use this bot.`);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to authorize user';
      await message.reply(`❌ ${errorMsg}`);
    }
  }

  /**
   * Handle revoke command with Discord message parsing
   * @param message - Discord message (for parsing mentions and replies)
   * @param userId - Bot owner's user ID
   */
  async handleRevokeCommand(message: Message, userId: string): Promise<void> {
    if (!(await this.isOwner(userId, message.author.id))) {
      await message.reply('❌ Only the bot owner can use this command.');
      return;
    }

    const mentionedUser = message.mentions.users.first();
    if (!mentionedUser) {
      await message.reply('❌ Please mention a user to revoke. Example: `!revoke @user`');
      return;
    }

    try {
      await this.revokeUser(userId, mentionedUser.id);
      await message.reply(`✅ Authorization revoked for ${mentionedUser.username}.`);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to revoke authorization';
      await message.reply(`❌ ${errorMsg}`);
    }
  }

  /**
   * Handle authorized command - list all authorized users
   * @param message - Discord message (for replies)
   * @param userId - Bot owner's user ID
   */
  async handleAuthorizedCommand(message: Message, userId: string): Promise<void> {
    if (!(await this.isOwner(userId, message.author.id))) {
      await message.reply('❌ Only the bot owner can use this command.');
      return;
    }

    try {
      const response = await this.formatAuthorizedUsersList(userId);
      await message.reply(response);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to list authorized users';
      await message.reply(`❌ ${errorMsg}`);
    }
  }

  /**
   * Check if user is authorized to execute command
   * @param message - Discord message
   * @param userId - Bot owner's user ID
   * @param command - Command name
   * @returns true if authorized, false otherwise
   * @private
   */
  async checkAuthorization(message: Message, userId: string, command: string): Promise<boolean> {
    if (command === 'help') return true;

    const isAuthorized = await this.isAuthorized(
      userId,
      message.author.id,
      message.author.username,
    );

    if (!isAuthorized) {
      await message.reply(
        '❌ You are not authorized to use this bot. Contact the bot owner for access.',
      );
    }

    return isAuthorized;
  }

  /**
   * Check if a channel is authorized for bot responses
   * Delegates to DiscordChannelAuthorizationService
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param channelId - The Discord channel ID to check
   * @returns true if authorized or no restrictions set, false otherwise
   */
  async isChannelAuthorized(botUserId: string, channelId: string): Promise<boolean> {
    return this.channelAuthService.isChannelAuthorized(botUserId, channelId);
  }

  /**
   * Handle channel authorization command
   * Delegates to DiscordChannelAuthorizationService
   * @param message - Discord message
   * @param args - Command arguments (channel ID or 'list' or 'clear')
   * @param userId - Bot owner's user ID
   */
  async handleAuthorizeChannelCommand(
    message: Message,
    args: string[],
    userId: string,
  ): Promise<void> {
    const isOwner = await this.isOwner(userId, message.author.id);
    await this.channelAuthService.handleAuthorizeChannelCommand(message, args, userId, isOwner);
  }

  /**
   * Handle channel deauthorization command
   * Delegates to DiscordChannelAuthorizationService
   * @param message - Discord message
   * @param args - Command arguments (channel ID)
   * @param userId - Bot owner's user ID
   */
  async handleDeauthorizeChannelCommand(
    message: Message,
    args: string[],
    userId: string,
  ): Promise<void> {
    const isOwner = await this.isOwner(userId, message.author.id);
    await this.channelAuthService.handleDeauthorizeChannelCommand(message, args, userId, isOwner);
  }
}
