import { Injectable, Logger } from '@nestjs/common';
import { Client, GatewayIntentBits, Message, Partials } from 'discord.js';
import { DiscordBotService } from './discord-bot.service';

/**
 * Service responsible for managing Discord bot client lifecycle.
 * Handles starting, stopping, and restarting bot connections.
 */
@Injectable()
export class DiscordBotLifecycleService {
  private readonly logger = new Logger(DiscordBotLifecycleService.name);
  private readonly clients = new Map<string, Client>();

  constructor(private readonly discordBotService: DiscordBotService) {}

  /**
   * Start all active Discord bots from the database
   * @param onReady - Optional callback when bot is ready
   * @param onMessage - Optional callback for message events
   */
  async startAllBots(
    onReady?: (client: Client) => void,
    onMessage?: (message: Message, userId: string) => Promise<void>,
  ): Promise<void> {
    try {
      const activeBots = await this.discordBotService.findAllActive();

      if (activeBots.length === 0) {
        this.logger.warn('No active Discord bots found in database');
        return;
      }

      this.logger.log(`Found ${activeBots.length} active bot(s)`);

      for (const bot of activeBots) {
        try {
          await this.startBot(
            bot.userId,
            bot.botToken,
            bot.botName || 'Unknown',
            onReady,
            onMessage,
          );
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          const errorStack = error instanceof Error ? error.stack : undefined;
          this.logger.error(
            `Failed to start bot for user ${bot.userId}: ${errorMessage}`,
            errorStack,
          );
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`Failed to initialize Discord bots: ${errorMessage}`, errorStack);
    }
  }

  /**
   * Start a Discord bot for a specific user
   * @param userId - The user ID who owns the bot
   * @param botToken - Discord bot authentication token
   * @param botName - Display name for the bot
   * @param onReady - Optional callback when bot is ready
   * @param onMessage - Optional callback for message events
   * @throws Error if bot login fails
   */
  async startBot(
    userId: string,
    botToken: string,
    botName: string,
    onReady?: (client: Client) => void,
    onMessage?: (message: Message, userId: string) => Promise<void>,
  ): Promise<void> {
    if (this.clients.has(userId)) {
      this.logger.warn(`Bot for user ${userId} is already running`);
      return;
    }

    this.logger.log(`Starting bot: ${botName} for user ${userId}`);

    const client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent,
      ],
      partials: [Partials.Channel, Partials.Message],
    });

    this.setupEventHandlers(client, userId, botName, onReady, onMessage);

    try {
      await client.login(botToken);
      this.clients.set(userId, client);
      this.logger.log(`✅ Bot ${botName} successfully started for user ${userId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Failed to login bot ${botName} for user ${userId}: ${errorMessage}`,
        errorStack,
      );
      throw error;
    }
  }

  /**
   * Stop a Discord bot for a specific user
   * @param userId - The user ID whose bot should be stopped
   */
  async stopBot(userId: string): Promise<void> {
    const client = this.clients.get(userId);

    if (!client) {
      this.logger.warn(`No bot found for user ${userId}`);
      return;
    }

    this.logger.log(`Stopping bot for user ${userId}`);
    await client.destroy();
    this.clients.delete(userId);
    this.logger.log(`✅ Bot stopped for user ${userId}`);
  }

  /**
   * Restart a bot (stop and start again)
   * @param userId - The user ID whose bot should be restarted
   * @param onReady - Optional callback when bot is ready
   * @param onMessage - Optional callback for message events
   */
  async restartBot(
    userId: string,
    onReady?: (client: Client) => void,
    onMessage?: (message: Message, userId: string) => Promise<void>,
  ): Promise<void> {
    this.logger.log(`Restarting bot for user ${userId}`);
    await this.stopBot(userId);

    const bot = await this.discordBotService.findByUserId(userId);
    if (bot && bot.isActive) {
      await this.startBot(userId, bot.botToken, bot.botName || 'Unknown', onReady, onMessage);
    }
  }

  /**
   * Get the Discord client for a specific user
   * @param userId - The user ID to get the client for
   * @returns The Discord client instance or undefined if not found
   */
  getClient(userId: string): Client | undefined {
    return this.clients.get(userId);
  }

  /**
   * Check if a bot is running for a user
   * @param userId - The user ID to check
   * @returns true if the bot is running, false otherwise
   */
  isRunning(userId: string): boolean {
    return this.clients.has(userId);
  }

  /**
   * Get all active bot user IDs
   * @returns Array of user IDs with running bots
   */
  getActiveUserIds(): string[] {
    return Array.from(this.clients.keys());
  }

  /**
   * Stop all running bots
   */
  async stopAllBots(): Promise<void> {
    this.logger.log(`Stopping all bots (${this.clients.size} active)`);
    const userIds = Array.from(this.clients.keys());

    for (const userId of userIds) {
      try {
        await this.stopBot(userId);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Failed to stop bot for user ${userId}: ${errorMessage}`);
      }
    }
  }

  /**
   * Set up Discord event handlers for a client
   * @param client - The Discord client instance
   * @param userId - The user ID who owns the bot
   * @param botName - Display name for the bot
   * @param onReady - Optional callback when bot is ready
   * @param onMessage - Optional callback for message events
   * @private
   */
  private setupEventHandlers(
    client: Client,
    userId: string,
    botName: string,
    onReady?: (client: Client) => void,
    onMessage?: (message: Message, userId: string) => Promise<void>,
  ): void {
    client.on('clientReady', () => {
      this.logger.log(`🤖 ${botName} is now online and ready!`);
      if (onReady) {
        onReady(client);
      }
    });

    if (onMessage) {
      client.on('messageCreate', async (message: Message) => {
        await onMessage(message, userId);
      });
    }

    client.on('error', (error) => {
      this.logger.error(`Bot error for user ${userId}: ${error.message}`, error.stack);
    });

    client.on('warn', (warning) => {
      this.logger.warn(`Bot warning for user ${userId}: ${warning}`);
    });

    client.on('disconnect', () => {
      this.logger.warn(`Bot disconnected for user ${userId}`);
    });

    client.on('reconnecting', () => {
      this.logger.log(`Bot reconnecting for user ${userId}...`);
    });
  }
}
