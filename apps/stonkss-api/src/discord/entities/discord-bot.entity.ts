import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

/**
 * Entity for storing user's Discord bot credentials.
 * Each user can have their own Discord bot configured.
 */
@Entity('discord_bots')
export class DiscordBot {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.integrationTokens)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'bot_token', type: 'text' })
  botToken!: string;

  @Column({ name: 'client_id', type: 'varchar', length: 255 })
  clientId!: string;

  @Column({ name: 'bot_name', type: 'varchar', length: 255, nullable: true })
  botName?: string;

  @Column({ name: 'owner_discord_id', type: 'varchar', length: 255 })
  ownerDiscordId!: string;

  @Column({ name: 'authorized_channel_ids', type: 'text', array: true, nullable: true })
  authorizedChannelIds?: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
