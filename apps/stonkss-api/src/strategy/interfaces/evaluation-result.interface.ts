import { TradingStrategy } from '../entities/trading-strategy.entity';
import { ConditionEvaluationResult } from './market-data.interface';

/**
 * Results for a set of conditions (required or optional)
 * 
 * Aggregates the results of evaluating multiple conditions
 * of the same type (e.g., all required entry conditions).
 */
export interface ConditionSetResult {
  /** Total number of conditions in the set */
  total: number;
  
  /** Number of conditions that passed */
  passed: number;
  
  /** Number of conditions that failed */
  failed: number;
  
  /** Individual results for each condition */
  results: Array<{
    conditionId: string;
    conditionType: string;
    result: ConditionEvaluationResult;
  }>;
}

/**
 * Result of evaluating a single condition with its metadata
 */
export interface ConditionResult {
  conditionId: string;
  conditionType: string;
  result: ConditionEvaluationResult;
}

/**
 * Result of evaluating an exit condition with priority information
 */
export interface ExitConditionResult extends ConditionResult {
  priority: number;
}

/**
 * Result of evaluating all entry conditions for a strategy
 * 
 * Contains the complete evaluation outcome including whether
 * entry should occur, confidence level, and detailed breakdown
 * of required and optional conditions.
 */
export interface StrategyEntryEvaluationResult {
  /** Whether the strategy's entry conditions are met */
  shouldEnter: boolean;
  
  /** The strategy that was evaluated */
  strategy: TradingStrategy;
  
  /** Results from required entry conditions */
  requiredConditions: ConditionSetResult;
  
  /** Results from optional entry conditions */
  optionalConditions: ConditionSetResult;
  
  /** Overall confidence in the entry signal (0-100) */
  overallConfidence: number;
  
  /** Reasons why entry was rejected, if applicable */
  failureReasons: string[];
}

/**
 * Result of evaluating all exit conditions for a strategy
 * 
 * Contains the complete evaluation outcome including whether
 * exit should occur, confidence level, and which conditions
 * triggered the exit signal.
 */
export interface StrategyExitEvaluationResult {
  /** Whether the strategy's exit conditions are met */
  shouldExit: boolean;
  
  /** The strategy that was evaluated */
  strategy: TradingStrategy;
  
  /** Exit conditions that triggered (passed) */
  triggeredConditions: ExitConditionResult[];
  
  /** Percentage of position to exit (optional, for partial exits) */
  positionSizeToExit?: number;
  
  /** Overall confidence in the exit signal (0-100) */
  overallConfidence: number;
  
  /** Reasons for the exit signal */
  exitReasons: string[];
}
