import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DiscordBot } from '../entities/discord-bot.entity';
import { DiscordBotCredentials } from '../interfaces/discord.interface';

/**
 * Service for managing user Discord bot credentials
 */
@Injectable()
export class DiscordBotService {
  private readonly logger = new Logger(DiscordBotService.name);

  constructor(
    @InjectRepository(DiscordBot)
    private readonly discordBotRepository: Repository<DiscordBot>,
  ) {}

  /**
   * Save or update Discord bot credentials for a user
   */
  async saveCredentials(
    userId: string,
    botToken: string,
    clientId: string,
    botName?: string,
  ): Promise<void> {
    const existing = await this.discordBotRepository.findOne({
      where: { userId },
    });

    if (existing) {
      existing.botToken = botToken;
      existing.clientId = clientId;
      if (botName) existing.botName = botName;
      existing.isActive = true;
      await this.discordBotRepository.save(existing);
      this.logger.log(`Updated Discord bot credentials for user ${userId}`);
    } else {
      const bot = this.discordBotRepository.create({
        userId,
        botToken,
        clientId,
        botName,
        isActive: true,
      });
      await this.discordBotRepository.save(bot);
      this.logger.log(`Saved Discord bot credentials for user ${userId}`);
    }
  }

  /**
   * Get Discord bot credentials for a user
   */
  async getCredentials(userId: string): Promise<DiscordBotCredentials | null> {
    const bot = await this.discordBotRepository.findOne({
      where: { userId, isActive: true },
    });

    if (!bot) {
      return null;
    }

    return {
      userId: bot.userId,
      botToken: bot.botToken,
      clientId: bot.clientId,
      isActive: bot.isActive,
    };
  }

  /**
   * Deactivate a user's Discord bot
   */
  async deactivateBot(userId: string): Promise<void> {
    await this.discordBotRepository.update({ userId }, { isActive: false });
    this.logger.log(`Deactivated Discord bot for user ${userId}`);
  }

  /**
   * Delete Discord bot credentials
   */
  async deleteCredentials(userId: string): Promise<void> {
    await this.discordBotRepository.delete({ userId });
    this.logger.log(`Deleted Discord bot credentials for user ${userId}`);
  }

  /**
   * Find all active Discord bots
   */
  async findAllActive(): Promise<DiscordBot[]> {
    return this.discordBotRepository.find({
      where: { isActive: true },
    });
  }

  /**
   * Find Discord bot by user ID
   */
  async findByUserId(userId: string): Promise<DiscordBot | null> {
    return this.discordBotRepository.findOne({
      where: { userId },
    });
  }
}
