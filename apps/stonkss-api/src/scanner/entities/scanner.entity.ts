import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { TradingStrategy } from '../../strategy/entities/trading-strategy.entity';
import { ScannerSymbol } from './scanner-symbol.entity';
import { BrokerProvider, PositionSizingMethod } from '../../shared/enums';

/**
 * Entity for stock scanners
 *
 * A scanner monitors multiple symbols against a specific trading strategy,
 * running on a scheduled interval.
 */
@Entity('scanners')
export class Scanner {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @ManyToOne(() => User, (user: User) => user.scanners)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column()
  strategyId!: string;

  @ManyToOne(() => TradingStrategy, (strategy: TradingStrategy) => strategy.scanners)
  @JoinColumn({ name: 'strategyId' })
  strategy!: TradingStrategy;

  // ==================== Basic Info ====================

  @Column({ length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isActive!: boolean;

  // ==================== Scan Configuration ====================

  /**
   * Cron expression defining when the scanner runs
   *
   * Format: minute hour day month dayOfWeek
   *
   * @example
   * "* * * * *"         // Every minute
   * "0 * * * *"         // Every hour at minute 0
   * "0 9 * * *"         // Every day at 9:00 AM
   * "0 9 * * 1-5"       // Weekdays at 9:00 AM
   * "0 9,12,15 * * *"   // Every day at 9 AM, 12 PM, and 3 PM
   * "30 14 * * 1-5"     // Weekdays at 2:30 PM
   *
   * Common patterns for trading:
   * - Day trading: "* * * * *" or "0-59/5 * * * *" (every 5 minutes)
   * - Swing trading: "0 9,15 * * 1-5" (market open and close)
   * - Long-term: "0 16 * * 1-5" (after market close daily)
   */
  @Column({ length: 100, default: '*/5 * * * *' })
  cronExpression!: string;

  // ==================== Broker Integration ====================

  /**
   * Reference to user's preferred broker account
   * Optional - not all scanners need broker integration
   */
  @Column({ type: 'varchar', length: 255, nullable: true })
  brokerId?: string;

  /**
   * Broker provider type for trade execution
   * Optional - only set if scanner will execute trades
   */
  @Column({ type: 'varchar', length: 50, enum: BrokerProvider, nullable: true })
  brokerProvider?: BrokerProvider;

  /**
   * Whether to automatically execute high-confidence trades
   * Default false for safety - requires manual confirmation
   */
  @Column({ default: false })
  autoExecute!: boolean;

  // ==================== Cash Allocation ====================

  /**
   * Total cash allocated to this scanner strategy
   * Default $10,000 for testing/small accounts
   */
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 10000.0 })
  allocatedCash!: number;

  /**
   * Method for calculating position sizes
   * Default EQUAL_WEIGHT for simplicity
   */
  @Column({
    type: 'varchar',
    length: 20,
    enum: PositionSizingMethod,
    default: PositionSizingMethod.EQUAL_WEIGHT,
  })
  positionSizingMethod!: PositionSizingMethod;

  /**
   * Maximum number of simultaneous positions
   * Default 10 to limit risk exposure
   */
  @Column({ type: 'integer', default: 10 })
  maxPositionsCount!: number;

  // ==================== Relations ====================

  @OneToMany(() => ScannerSymbol, (symbol: ScannerSymbol) => symbol.scanner, {
    cascade: true,
  })
  symbols!: ScannerSymbol[];

  // ==================== Timestamps ====================

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
