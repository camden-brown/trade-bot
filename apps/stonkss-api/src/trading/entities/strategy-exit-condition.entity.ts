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
import { StrategyExitConditionType } from '../enums';

/**
 * Entity for storing exit conditions that determine when to exit a trade
 *
 * Each condition is strongly typed with an enum for the condition type
 * and JSONB for flexible, condition-specific parameters.
 */
@Entity('strategy_exit_conditions')
export class StrategyExitCondition {
  /** Primary key (UUID) */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Foreign key to trading_strategies table */
  @Column()
  strategyId!: string;

  /** Parent trading strategy */
  @ManyToOne(() => TradingStrategy, (strategy) => strategy.exitConditions)
  @JoinColumn({ name: 'strategyId' })
  strategy!: TradingStrategy;

  /**
   * Type of exit condition (profit target, trailing stop, etc.)
   * Determines which parameter interface to use
   */
  @Column({
    type: 'enum',
    enum: StrategyExitConditionType,
  })
  conditionType!: StrategyExitConditionType;

  /**
   * Condition-specific parameters stored as JSONB
   * Type depends on conditionType (e.g., ProfitTargetExitParameters for PROFIT_TARGET)
   */
  @Column({ type: 'jsonb', default: {} })
  parameters!: Record<string, unknown>;

  /**
   * Evaluation order (lower numbers evaluated first)
   * Useful for prioritizing exit conditions (e.g., stop loss before profit target)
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
