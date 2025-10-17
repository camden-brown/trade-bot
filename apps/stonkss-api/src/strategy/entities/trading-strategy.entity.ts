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
import { Scanner } from '../../scanner/entities/scanner.entity';
import { StrategyEntryCondition } from './strategy-entry-condition.entity';
import { StrategyExitCondition } from './strategy-exit-condition.entity';

/**
 * Entity for storing user-defined trading strategies
 *
 * Strategies define entry/exit rules, risk management parameters, and filtering criteria
 * for automated trading decisions. Complex conditions are stored in related tables.
 */
@Entity('trading_strategies')
export class TradingStrategy {
  /** Primary key (UUID) */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Foreign key to users table */
  @Column()
  ownerId!: string;

  /** User who owns this strategy */
  @ManyToOne(() => User, (user: User) => user.ownedStrategies)
  @JoinColumn({ name: 'ownerId' })
  owner!: User;

  // ==================== Basic Info ====================

  /** Strategy name (max 100 characters) */
  @Column({ length: 100 })
  name!: string;

  /** Optional detailed description of the strategy */
  @Column({ type: 'text', nullable: true })
  description?: string;

  /** Whether this strategy is currently active and should be evaluated */
  @Column({ default: true })
  isActive!: boolean;

  // ==================== Basic Risk Management ====================

  /**
   * Stop loss percentage (e.g., 2.00 = exit if price drops 2% from entry)
   * Optional - can be null if strategy doesn't use stop losses
   */
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  stopLossPercentage?: number;

  /**
   * Take profit percentage (e.g., 5.00 = exit if price gains 5% from entry)
   * Optional - can be null if strategy doesn't use take profits
   */
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  takeProfitPercentage?: number;

  /**
   * Enable trailing stop loss (dynamic stop that follows price up)
   * If true, trailingStopPercentage should be set
   */
  @Column({ default: false })
  trailingStopEnabled!: boolean;

  /**
   * Trailing stop percentage (e.g., 1.00 = trail 1% below highest price)
   * Only used if trailingStopEnabled is true
   */
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  trailingStopPercentage?: number;

  // ==================== Basic Entry Filters ====================

  /**
   * Minimum daily volume required for entry (e.g., 1000000 = 1M shares/day)
   * Used to filter out illiquid stocks
   */
  @Column({ type: 'bigint', nullable: true })
  minDailyVolume?: number;

  /**
   * Minimum stock price for entry (e.g., 5.00 = don't trade penny stocks)
   * Optional price range filter
   */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  minStockPrice?: number;

  /**
   * Maximum stock price for entry (e.g., 1000.00 = don't trade expensive stocks)
   * Optional price range filter
   */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  maxStockPrice?: number;

  // ==================== AI Integration ====================

  /**
   * AI prompt template for analysis
   * Used by the Discord scanner command for AI-powered trade recommendations
   *
   * @example
   * "Using Technical analysis, I'm looking for long positions for these stocks because
   * they are oversold due to the RSI breaking beneath 30. Can you provide Entry and Exits
   * for these stocks based of technical and fundamental analysis? Technical analysis should
   * include but not limited to supports and resistances, MA and EMA, MACD, and Fibonacci
   * Retracements."
   */
  @Column({ type: 'text', nullable: true })
  aiPromptTemplate?: string;

  // ==================== Relations ====================

  /** Scanners using this strategy to monitor symbols */
  @OneToMany(() => Scanner, (scanner: Scanner) => scanner.strategy)
  scanners!: Scanner[];

  /**
   * Entry conditions that determine when to enter a trade
   * See StrategyEntryCondition for complex rule definitions
   */
  @OneToMany(() => StrategyEntryCondition, (condition) => condition.strategy, { cascade: true })
  entryConditions!: StrategyEntryCondition[];

  /**
   * Exit conditions that determine when to exit a trade
   * See StrategyExitCondition for complex rule definitions
   */
  @OneToMany(() => StrategyExitCondition, (condition) => condition.strategy, { cascade: true })
  exitConditions!: StrategyExitCondition[];

  // ==================== Timestamps ====================

  /** Timestamp when strategy was created */
  @CreateDateColumn()
  createdAt!: Date;

  /** Timestamp when strategy was last updated */
  @UpdateDateColumn()
  updatedAt!: Date;
}
