import { Injectable } from '@nestjs/common';
import { TradingStrategy } from '../entities/trading-strategy.entity';
import {
  StrategyEntryEvaluationResult,
  StrategyExitEvaluationResult,
  ConditionSetResult,
  ExitConditionResult,
  ConditionEvaluationResult,
} from '../interfaces';

/**
 * Factory service for creating evaluation result objects
 */
@Injectable()
export class EvaluationResultFactory {
  /**
   * Create a successful entry evaluation result
   */
  createEntryResult(
    shouldEnter: boolean,
    strategy: TradingStrategy,
    requiredConditions: ConditionSetResult,
    optionalConditions: ConditionSetResult,
    overallConfidence: number,
    failureReasons: string[],
  ): StrategyEntryEvaluationResult {
    return {
      shouldEnter,
      strategy,
      requiredConditions,
      optionalConditions,
      overallConfidence,
      failureReasons,
    };
  }

  /**
   * Create a failed entry result with a simple reason
   */
  createFailedEntryResult(
    strategy: TradingStrategy,
    reason: string,
  ): StrategyEntryEvaluationResult {
    return {
      shouldEnter: false,
      strategy,
      requiredConditions: this.createEmptyConditionSetResult(),
      optionalConditions: this.createEmptyConditionSetResult(),
      overallConfidence: 0,
      failureReasons: [reason],
    };
  }

  /**
   * Create an exit evaluation result
   */
  createExitResult(
    shouldExit: boolean,
    strategy: TradingStrategy,
    triggeredConditions: ExitConditionResult[],
    overallConfidence: number,
    exitReasons: string[],
  ): StrategyExitEvaluationResult {
    return {
      shouldExit,
      strategy,
      triggeredConditions,
      overallConfidence,
      exitReasons,
    };
  }

  /**
   * Create a condition set result from evaluation results
   */
  createConditionSetResult(
    total: number,
    passed: number,
    failed: number,
    results: Array<{
      conditionId: string;
      conditionType: string;
      result: ConditionEvaluationResult;
    }>,
  ): ConditionSetResult {
    return {
      total,
      passed,
      failed,
      results,
    };
  }

  /**
   * Create an empty condition set result
   */
  private createEmptyConditionSetResult(): ConditionSetResult {
    return {
      total: 0,
      passed: 0,
      failed: 0,
      results: [],
    };
  }
}
