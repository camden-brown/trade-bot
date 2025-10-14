import { Injectable, Logger } from '@nestjs/common';
import { StrategyEntryCondition } from '../entities/strategy-entry-condition.entity';
import { StrategyExitCondition } from '../entities/strategy-exit-condition.entity';
import { StrategyEntryConditionType, StrategyExitConditionType } from '../enums';
import {
  MarketData,
  PositionData,
  ConditionEvaluationResult,
  RsiEntryParameters,
  MacdEntryParameters,
  MovingAverageEntryParameters,
  VolumeEntryParameters,
  PriceBreakoutEntryParameters,
  PriceRangeEntryParameters,
  ProfitTargetExitParameters,
  TrailingStopExitParameters,
  TimeBasedExitParameters,
  RsiThresholdExitParameters,
} from '../interfaces';
import { EntryConditionEvaluator } from './entry-condition-evaluator.service';
import { ExitConditionEvaluator } from './exit-condition-evaluator.service';

/**
 * Service for evaluating trading strategy entry and exit conditions
 *
 * Orchestrates condition evaluation by delegating to specialized
 * evaluator services based on condition type.
 */
@Injectable()
export class StrategyConditionEvaluationService {
  private readonly logger = new Logger(StrategyConditionEvaluationService.name);

  constructor(
    private readonly entryEvaluator: EntryConditionEvaluator,
    private readonly exitEvaluator: ExitConditionEvaluator,
  ) {}

  /**
   * Evaluate an entry condition against market data
   */
  async evaluateEntryCondition(
    condition: StrategyEntryCondition,
    marketData: MarketData,
  ): Promise<ConditionEvaluationResult> {
    if (!condition.isEnabled) {
      return this.createDisabledResult();
    }

    try {
      return this.delegateEntryEvaluation(condition, marketData);
    } catch (error) {
      return this.handleEvaluationError(error, 'entry');
    }
  }

  /**
   * Delegate entry condition evaluation to appropriate evaluator method
   */
  private delegateEntryEvaluation(
    condition: StrategyEntryCondition,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    switch (condition.conditionType) {
      case StrategyEntryConditionType.RSI:
        return this.entryEvaluator.evaluateRsi(
          condition.parameters as unknown as RsiEntryParameters,
          marketData,
        );

      case StrategyEntryConditionType.MACD:
        return this.entryEvaluator.evaluateMacd(
          condition.parameters as unknown as MacdEntryParameters,
          marketData,
        );

      case StrategyEntryConditionType.MOVING_AVERAGE:
        return this.entryEvaluator.evaluateMovingAverage(
          condition.parameters as unknown as MovingAverageEntryParameters,
          marketData,
        );

      case StrategyEntryConditionType.VOLUME:
        return this.entryEvaluator.evaluateVolume(
          condition.parameters as unknown as VolumeEntryParameters,
          marketData,
        );

      case StrategyEntryConditionType.PRICE_BREAKOUT:
        return this.entryEvaluator.evaluatePriceBreakout(
          condition.parameters as unknown as PriceBreakoutEntryParameters,
          marketData,
        );

      case StrategyEntryConditionType.PRICE_RANGE:
        return this.entryEvaluator.evaluatePriceRange(
          condition.parameters as unknown as PriceRangeEntryParameters,
          marketData,
        );

      default:
        return this.createUnsupportedConditionResult(condition.conditionType);
    }
  }

  /**
   * Evaluate an exit condition against position and market data
   */
  async evaluateExitCondition(
    condition: StrategyExitCondition,
    positionData: PositionData,
    marketData: MarketData,
  ): Promise<ConditionEvaluationResult> {
    if (!condition.isEnabled) {
      return this.createDisabledResult();
    }

    try {
      return this.delegateExitEvaluation(condition, positionData, marketData);
    } catch (error) {
      return this.handleEvaluationError(error, 'exit');
    }
  }

  /**
   * Delegate exit condition evaluation to appropriate evaluator method
   */
  private delegateExitEvaluation(
    condition: StrategyExitCondition,
    positionData: PositionData,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    switch (condition.conditionType) {
      case StrategyExitConditionType.PROFIT_TARGET:
        return this.exitEvaluator.evaluateProfitTarget(
          condition.parameters as unknown as ProfitTargetExitParameters,
          positionData,
        );

      case StrategyExitConditionType.TRAILING_STOP:
        return this.exitEvaluator.evaluateTrailingStop(
          condition.parameters as unknown as TrailingStopExitParameters,
          positionData,
        );

      case StrategyExitConditionType.TIME_BASED:
        return this.exitEvaluator.evaluateTimeBased(
          condition.parameters as unknown as TimeBasedExitParameters,
          positionData,
        );

      case StrategyExitConditionType.RSI_THRESHOLD:
        return this.exitEvaluator.evaluateRsiThreshold(
          condition.parameters as unknown as RsiThresholdExitParameters,
          marketData,
        );

      default:
        return this.createUnsupportedConditionResult(condition.conditionType);
    }
  }

  /**
   * Create result for disabled condition
   */
  private createDisabledResult(): ConditionEvaluationResult {
    return {
      passed: false,
      reason: 'Condition is disabled',
    };
  }

  /**
   * Create result for unsupported condition type
   */
  private createUnsupportedConditionResult(conditionType: string): ConditionEvaluationResult {
    this.logger.warn(`Unsupported condition type: ${conditionType}`);
    return {
      passed: false,
      reason: `Unsupported condition type: ${conditionType}`,
    };
  }

  /**
   * Handle evaluation error and create error result
   */
  private handleEvaluationError(error: unknown, type: 'entry' | 'exit'): ConditionEvaluationResult {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    this.logger.error(`Error evaluating ${type} condition: ${errorMsg}`, error);
    return {
      passed: false,
      reason: `Evaluation error: ${errorMsg}`,
    };
  }
}
