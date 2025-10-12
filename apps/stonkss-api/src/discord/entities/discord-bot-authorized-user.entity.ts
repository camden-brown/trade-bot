import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { DiscordBot } from './discord-bot.entity';

/**
 * Entity for storing authorized Discord users who can use a bot.
 * The bot owner is automatically authorized and doesn't need an entry.
 */
@Entity('discord_bot_authorized_users')
@Index(['botId', 'discordUserId'], { unique: true })
export class DiscordBotAuthorizedUser {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'bot_id', type: 'uuid' })
  botId!: string;

  @ManyToOne(() => DiscordBot, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bot_id' })
  bot!: DiscordBot;

  @Column({ name: 'discord_user_id', type: 'varchar', length: 255 })
  discordUserId!: string;

  @Column({ name: 'discord_username', type: 'varchar', length: 255, nullable: true })
  discordUsername?: string;

  @Column({ name: 'authorized_by', type: 'varchar', length: 255, nullable: true })
  authorizedBy?: string;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
