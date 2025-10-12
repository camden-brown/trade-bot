import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  OneToMany,
  JoinTable,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Scanner } from './scanner.entity';

/**
 * Entity for storing user-defined trading strategies
 *
 * Basic strategy entity with room to expand as requirements become clear.
 */
@Entity('trading_strategies')
export class TradingStrategy {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToMany(() => User, (user: User) => user.tradingStrategies)
  @JoinTable({
    name: 'user_trading_strategies',
    joinColumn: { name: 'strategyId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'userId', referencedColumnName: 'id' },
  })
  users!: User[];

  // ==================== Basic Info ====================

  @Column({ length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isActive!: boolean;

  // ==================== Relations ====================

  @OneToMany(() => Scanner, (scanner: Scanner) => scanner.strategy)
  scanners!: Scanner[];

  // ==================== Timestamps ====================

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
