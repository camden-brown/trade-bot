import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from 'discord.js';
import { DiscordBot } from '../entities/discord-bot.entity';

/**
 * Service to manage Discord bot channel authorization.
 * Handles restricting bot responses to specific channels.
 */
@Injectable()
export class DiscordChannelAuthorizationService {
  private readonly logger = new Logger(DiscordChannelAuthorizationService.name);

  constructor(
    @InjectRepository(DiscordBot)
    private readonly discordBotRepository: Repository<DiscordBot>,
  ) {}

  /**
   * Check if a channel is authorized for bot responses
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param channelId - The Discord channel ID to check
   * @returns true if authorized or no restrictions set, false otherwise
   */
  async isChannelAuthorized(botUserId: string, channelId: string): Promise<boolean> {
    try {
      const bot = await this.discordBotRepository.findOne({
        where: { userId: botUserId, isActive: true },
      });

      if (!bot) {
        this.logger.warn(`Bot not found for user ${botUserId}`);
        return false;
      }

      // If no authorized channels are set, allow all channels
      if (!bot.authorizedChannelIds || bot.authorizedChannelIds.length === 0) {
        return true;
      }

      // Check if the channel is in the authorized list
      return bot.authorizedChannelIds.includes(channelId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error checking channel authorization: ${errorMessage}`, error);
      return false;
    }
  }

  /**
   * Add a channel to the authorized channels list
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param channelId - The Discord channel ID to authorize
   * @returns true if successful, false otherwise
   */
  async authorizeChannel(botUserId: string, channelId: string): Promise<boolean> {
    try {
      const bot = await this.discordBotRepository.findOne({
        where: { userId: botUserId, isActive: true },
      });

      if (!bot) {
        this.logger.warn(`Bot not found for user ${botUserId}`);
        return false;
      }

      // Initialize array if null
      const currentChannels = bot.authorizedChannelIds || [];

      // Check if already authorized
      if (currentChannels.includes(channelId)) {
        this.logger.debug(`Channel ${channelId} already authorized for bot ${bot.botName}`);
        return true;
      }

      // Add the channel
      bot.authorizedChannelIds = [...currentChannels, channelId];
      await this.discordBotRepository.save(bot);

      this.logger.log(`Channel ${channelId} authorized for bot ${bot.botName}`);
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error authorizing channel: ${errorMessage}`, error);
      return false;
    }
  }

  /**
   * Remove a channel from the authorized channels list
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @param channelId - The Discord channel ID to remove
   * @returns true if successful, false otherwise
   */
  async deauthorizeChannel(botUserId: string, channelId: string): Promise<boolean> {
    try {
      const bot = await this.discordBotRepository.findOne({
        where: { userId: botUserId, isActive: true },
      });

      if (!bot) {
        this.logger.warn(`Bot not found for user ${botUserId}`);
        return false;
      }

      // If no channels are set, nothing to remove
      if (!bot.authorizedChannelIds || bot.authorizedChannelIds.length === 0) {
        this.logger.debug(`No authorized channels set for bot ${bot.botName}`);
        return true;
      }

      // Remove the channel
      bot.authorizedChannelIds = bot.authorizedChannelIds.filter((id) => id !== channelId);
      await this.discordBotRepository.save(bot);

      this.logger.log(`Channel ${channelId} deauthorized for bot ${bot.botName}`);
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error deauthorizing channel: ${errorMessage}`, error);
      return false;
    }
  }

  /**
   * Clear all authorized channels (allow bot to respond in all channels)
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @returns true if successful, false otherwise
   */
  async clearAuthorizedChannels(botUserId: string): Promise<boolean> {
    try {
      const bot = await this.discordBotRepository.findOne({
        where: { userId: botUserId, isActive: true },
      });

      if (!bot) {
        this.logger.warn(`Bot not found for user ${botUserId}`);
        return false;
      }

      bot.authorizedChannelIds = undefined;
      await this.discordBotRepository.save(bot);

      this.logger.log(`Cleared all authorized channels for bot ${bot.botName}`);
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error clearing authorized channels: ${errorMessage}`, error);
      return false;
    }
  }

  /**
   * Get list of authorized channels for a bot
   * @param botUserId - The Stonkss AI user ID who owns the bot
   * @returns Array of channel IDs, or null if all channels allowed
   */
  async getAuthorizedChannels(botUserId: string): Promise<string[] | null> {
    try {
      const bot = await this.discordBotRepository.findOne({
        where: { userId: botUserId, isActive: true },
      });

      if (!bot) {
        this.logger.warn(`Bot not found for user ${botUserId}`);
        return null;
      }

      return bot.authorizedChannelIds || null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error getting authorized channels: ${errorMessage}`, error);
      return null;
    }
  }

  /**
   * Handle channel authorization command
   * @param message - Discord message
   * @param args - Command arguments (channel ID or 'list' or 'clear')
   * @param userId - Bot owner's user ID
   * @param isOwner - Whether the user is the bot owner (checked externally)
   */
  async handleAuthorizeChannelCommand(
    message: Message,
    args: string[],
    userId: string,
    isOwner: boolean,
  ): Promise<void> {
    if (!isOwner) {
      await message.reply('❌ Only the bot owner can use this command.');
      return;
    }

    const subCommand = args.length > 0 ? args[0].toLowerCase() : null;

    try {
      if (subCommand === 'list') {
        await this.handleListChannels(message, userId);
      } else if (subCommand === 'clear') {
        await this.handleClearChannels(message, userId);
      } else if (subCommand) {
        await this.handleAuthorizeSpecificChannel(message, userId, subCommand);
      } else {
        await this.handleAuthorizeCurrentChannel(message, userId);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to process command';
      await message.reply(`❌ ${errorMsg}`);
    }
  }

  /**
   * Authorize the current channel where the command was sent
   */
  private async handleAuthorizeCurrentChannel(message: Message, userId: string): Promise<void> {
    const channelId = message.channelId;
    const success = await this.authorizeChannel(userId, channelId);

    if (success) {
      await message.reply(
        `✅ This channel (<#${channelId}>) is now authorized for bot responses.\n` +
          `💡 Use \`!authchannel list\` to see all authorized channels.`,
      );
    } else {
      await message.reply(`❌ Failed to authorize this channel.`);
    }
  }

  /**
   * Authorize a specific channel by ID
   */
  private async handleAuthorizeSpecificChannel(
    message: Message,
    userId: string,
    channelId: string,
  ): Promise<void> {
    const success = await this.authorizeChannel(userId, channelId);

    if (success) {
      await message.reply(
        `✅ Channel <#${channelId}> authorized for bot responses.\n` +
          `💡 Use \`!authchannel list\` to see all authorized channels.`,
      );
    } else {
      await message.reply(`❌ Failed to authorize channel.`);
    }
  }

  /**
   * List all authorized channels
   */
  private async handleListChannels(message: Message, userId: string): Promise<void> {
    const channels = await this.getAuthorizedChannels(userId);

    if (!channels || channels.length === 0) {
      await message.reply(
        '✅ Bot can respond in **all channels** (no restrictions set).\n' +
          `💡 Use \`!authchannel\` in a channel to restrict bot responses to that channel.`,
      );
    } else {
      const channelList = channels.map((id) => `• <#${id}>`).join('\n');
      await message.reply(
        `🔒 **Authorized Channels:**\n${channelList}\n\n` +
          `💡 Use \`!authchannel\` to add the current channel.\n` +
          `💡 Use \`!deauthchannel <channel_id>\` to remove a channel.\n` +
          `💡 Use \`!authchannel clear\` to allow all channels.`,
      );
    }
  }

  /**
   * Clear all channel restrictions
   */
  private async handleClearChannels(message: Message, userId: string): Promise<void> {
    const success = await this.clearAuthorizedChannels(userId);

    if (success) {
      await message.reply(
        '✅ Channel restrictions cleared. Bot will now respond in **all channels**.',
      );
    } else {
      await message.reply('❌ Failed to clear channel restrictions.');
    }
  }

  /**
   * Handle channel deauthorization command
   * @param message - Discord message
   * @param args - Command arguments (channel ID, or empty for current channel)
   * @param userId - Bot owner's user ID
   * @param isOwner - Whether the user is the bot owner (checked externally)
   */
  async handleDeauthorizeChannelCommand(
    message: Message,
    args: string[],
    userId: string,
    isOwner: boolean,
  ): Promise<void> {
    if (!isOwner) {
      await message.reply('❌ Only the bot owner can use this command.');
      return;
    }

    const channelId = args.length > 0 ? args[0] : message.channelId;

    try {
      const success = await this.deauthorizeChannel(userId, channelId);
      if (success) {
        const isCurrentChannel = channelId === message.channelId;
        const channelMention = isCurrentChannel ? 'This channel' : `Channel <#${channelId}>`;
        await message.reply(
          `✅ ${channelMention} removed from authorized list.\n` +
            `💡 Use \`!authchannel list\` to see remaining authorized channels.`,
        );
      } else {
        await message.reply(`❌ Failed to remove channel authorization.`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to deauthorize channel';
      await message.reply(`❌ ${errorMsg}`);
    }
  }
}
