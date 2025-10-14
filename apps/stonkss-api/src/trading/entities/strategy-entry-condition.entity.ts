import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TradingStrategy } from './trading-strategy.entity';
import { StrategyEntryConditionType } from '../enums';

/**
 * Entity for storing entry conditions that determine when to enter a trade
 *
 * Each condition is strongly typed with an enum for the condition type
 * and JSONB for flexible, condition-specific parameters.
 */
@Entity('strategy_entry_conditions')
export class StrategyEntryCondition {
  /** Primary key (UUID) */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Foreign key to trading_strategies table */
  @Column()
  strategyId!: string;

  /** Parent trading strategy */
  @ManyToOne(() => TradingStrategy, (strategy) => strategy.entryConditions)
  @JoinColumn({ name: 'strategyId' })
  strategy!: TradingStrategy;

  /**
   * Type of entry condition (RSI, MACD, volume, etc.)
   * Determines which parameter interface to use
   */
  @Column({
    type: 'enum',
    enum: StrategyEntryConditionType,
  })
  conditionType!: StrategyEntryConditionType;

  /**
   * Condition-specific parameters stored as JSONB
   * Type depends on conditionType (e.g., RsiEntryParameters for RSI)
   */
  @Column({ type: 'jsonb', default: {} })
  parameters!: Record<string, unknown>;

  /**
   * If true, this condition must pass for entry signal
   * If false, any non-required condition passing will trigger entry
   */
  @Column({ default: true })
  isRequired!: boolean;

  /**
   * Evaluation order (lower numbers evaluated first)
   * Useful for dependent conditions
   */
  @Column({ default: 0 })
  priority!: number;

  /** Whether this condition is active and should be evaluated */
  @Column({ default: true })
  isEnabled!: boolean;

  /** Timestamp when condition was created */
  @CreateDateColumn()
  createdAt!: Date;

  /** Timestamp when condition was last updated */
  @UpdateDateColumn()
  updatedAt!: Date;
}
