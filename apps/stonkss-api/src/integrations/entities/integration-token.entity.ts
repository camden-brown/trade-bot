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

@Entity('integration_tokens')
export class IntegrationToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column()
  provider!: string; // 'schwab', 'finnhub', 'alpaca', etc.

  @Column()
  accessToken!: string;

  @Column()
  refreshToken!: string;

  @Column()
  tokenType!: string;

  @Column()
  expiresIn!: number;

  @Column()
  expiresAt!: number;

  @Column()
  scope!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
