import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingStrategy } from '../entities/trading-strategy.entity';
import { StrategyEntryCondition } from '../entities/strategy-entry-condition.entity';
import { StrategyExitCondition } from '../entities/strategy-exit-condition.entity';
import { StrategyConditionEvaluationService } from './strategy-condition-evaluation.service';
import { ConditionResultAggregator } from './condition-result-aggregator.service';
import { ConditionFilter } from './condition-filter.service';
import { EntryLogicEvaluator } from './entry-logic-evaluator.service';
import { EvaluationResultFactory } from './evaluation-result-factory.service';
import {
  MarketData,
  PositionData,
  StrategyEntryEvaluationResult,
  StrategyExitEvaluationResult,
  ConditionResult,
  ExitConditionResult,
} from '../interfaces';

export type { StrategyEntryEvaluationResult, StrategyExitEvaluationResult };

/**
 * Service for evaluating entire trading strategies
 *
 * Orchestrates the evaluation of entry and exit conditions for trading strategies,
 * delegating specific concerns to focused helper services.
 */
@Injectable()
export class StrategyEvaluationService {
  private readonly logger = new Logger(StrategyEvaluationService.name);

  constructor(
    @InjectRepository(TradingStrategy)
    private readonly strategyRepo: Repository<TradingStrategy>,
    private readonly conditionEvaluation: StrategyConditionEvaluationService,
    private readonly resultAggregator: ConditionResultAggregator,
    private readonly conditionFilter: ConditionFilter,
    private readonly entryLogic: EntryLogicEvaluator,
    private readonly resultFactory: EvaluationResultFactory,
  ) {}

  /**
   * Evaluate if a strategy's entry conditions are met
   */
  async evaluateEntry(
    strategyId: string,
    marketData: MarketData,
  ): Promise<StrategyEntryEvaluationResult> {
    const strategy = await this.loadStrategyWithEntryConditions(strategyId);

    const validationError = this.validateStrategyForEntry(strategy);
    if (validationError) {
      return validationError;
    }

    const enabledConditions = this.conditionFilter.getEnabledEntryConditions(
      strategy.entryConditions,
    );

    if (enabledConditions.length === 0) {
      return this.resultFactory.createFailedEntryResult(strategy, 'No enabled entry conditions');
    }

    const { required, optional } = this.conditionFilter.partitionEntryConditions(enabledConditions);

    const requiredResults = await this.evaluateConditions(required, marketData);
    const optionalResults = await this.evaluateConditions(optional, marketData);

    const result = this.buildEntryEvaluationResult(
      strategy,
      requiredResults,
      optionalResults,
      required.length,
      optional.length,
    );

    this.logEntryEvaluationResult(result, marketData.symbol);

    return result;
  }

  /**
   * Load strategy with entry conditions from database
   */
  private async loadStrategyWithEntryConditions(strategyId: string): Promise<TradingStrategy> {
    const strategy = await this.strategyRepo.findOne({
      where: { id: strategyId },
      relations: ['entryConditions'],
    });

    if (!strategy) {
      throw new Error(`Strategy ${strategyId} not found`);
    }

    return strategy;
  }

  /**
   * Validate that strategy is eligible for entry evaluation
   */
  private validateStrategyForEntry(
    strategy: TradingStrategy,
  ): StrategyEntryEvaluationResult | null {
    if (!strategy.isActive) {
      return this.resultFactory.createFailedEntryResult(strategy, 'Strategy is not active');
    }
    return null;
  }

  /**
   * Evaluate multiple entry conditions in parallel
   */
  private async evaluateConditions(
    conditions: StrategyEntryCondition[],
    marketData: MarketData,
  ): Promise<ConditionResult[]> {
    return Promise.all(
      conditions.map(async (condition) => ({
        conditionId: condition.id,
        conditionType: condition.conditionType,
        result: await this.conditionEvaluation.evaluateEntryCondition(condition, marketData),
      })),
    );
  }

  /**
   * Build the complete entry evaluation result
   */
  private buildEntryEvaluationResult(
    strategy: TradingStrategy,
    requiredResults: ConditionResult[],
    optionalResults: ConditionResult[],
    requiredTotal: number,
    optionalTotal: number,
  ): StrategyEntryEvaluationResult {
    const { passed: requiredPassed, failed: requiredFailed } =
      this.resultAggregator.partitionResults(requiredResults);
    const { passed: optionalPassed } = this.resultAggregator.partitionResults(optionalResults);

    const shouldEnter = this.entryLogic.shouldEnter(
      requiredPassed.length,
      requiredFailed.length,
      optionalPassed.length,
      optionalTotal,
    );

    const requiredFailureReasons = this.resultAggregator.extractFailureReasons(requiredFailed);
    const failureReasons = this.entryLogic.buildFailureReasons(
      requiredFailureReasons,
      optionalPassed.length,
      optionalTotal,
    );

    const passedResults = [...requiredPassed, ...optionalPassed];
    const overallConfidence = this.resultAggregator.calculateAverageConfidence(passedResults);

    const requiredConditionsResult = this.resultFactory.createConditionSetResult(
      requiredTotal,
      requiredPassed.length,
      requiredFailed.length,
      requiredResults,
    );

    const optionalConditionsResult = this.resultFactory.createConditionSetResult(
      optionalTotal,
      optionalPassed.length,
      optionalTotal - optionalPassed.length,
      optionalResults,
    );

    return this.resultFactory.createEntryResult(
      shouldEnter,
      strategy,
      requiredConditionsResult,
      optionalConditionsResult,
      overallConfidence,
      failureReasons,
    );
  }

  /**
   * Log the entry evaluation result
   */
  private logEntryEvaluationResult(result: StrategyEntryEvaluationResult, symbol: string): void {
    if (result.shouldEnter) {
      this.logger.log(
        `✅ Entry signal for ${result.strategy.name} on ${symbol} (confidence: ${result.overallConfidence.toFixed(0)}%)`,
      );
    } else {
      this.logger.debug(
        `❌ Entry conditions not met for ${result.strategy.name} on ${symbol}: ${result.failureReasons.join('; ')}`,
      );
    }
  }

  /**
   * Evaluate if a strategy's exit conditions are met
   */
  async evaluateExit(
    strategyId: string,
    positionData: PositionData,
    marketData: MarketData,
  ): Promise<StrategyExitEvaluationResult> {
    const strategy = await this.loadStrategyWithExitConditions(strategyId);

    const enabledConditions = this.conditionFilter.getEnabledExitConditionsSortedByPriority(
      strategy.exitConditions,
    );

    if (enabledConditions.length === 0) {
      return this.resultFactory.createExitResult(false, strategy, [], 0, [
        'No enabled exit conditions',
      ]);
    }

    const evaluationResults = await this.evaluateExitConditions(
      enabledConditions,
      positionData,
      marketData,
    );

    const result = this.buildExitEvaluationResult(strategy, evaluationResults);

    this.logExitEvaluationResult(result, marketData.symbol);

    return result;
  }

  /**
   * Load strategy with exit conditions from database
   */
  private async loadStrategyWithExitConditions(strategyId: string): Promise<TradingStrategy> {
    const strategy = await this.strategyRepo.findOne({
      where: { id: strategyId },
      relations: ['exitConditions'],
    });

    if (!strategy) {
      throw new Error(`Strategy ${strategyId} not found`);
    }

    return strategy;
  }

  /**
   * Evaluate multiple exit conditions in parallel
   */
  private async evaluateExitConditions(
    conditions: StrategyExitCondition[],
    positionData: PositionData,
    marketData: MarketData,
  ): Promise<ExitConditionResult[]> {
    return Promise.all(
      conditions.map(async (condition) => ({
        conditionId: condition.id,
        conditionType: condition.conditionType,
        priority: condition.priority,
        result: await this.conditionEvaluation.evaluateExitCondition(
          condition,
          positionData,
          marketData,
        ),
      })),
    );
  }

  /**
   * Build the complete exit evaluation result
   */
  private buildExitEvaluationResult(
    strategy: TradingStrategy,
    evaluationResults: ExitConditionResult[],
  ): StrategyExitEvaluationResult {
    const triggeredConditions = evaluationResults.filter((r) => r.result.passed);
    const shouldExit = triggeredConditions.length > 0;
    const exitReasons = this.resultAggregator.extractExitReasons(triggeredConditions);
    const overallConfidence = shouldExit
      ? this.resultAggregator.calculateAverageConfidence(triggeredConditions)
      : 0;

    return this.resultFactory.createExitResult(
      shouldExit,
      strategy,
      triggeredConditions,
      overallConfidence,
      exitReasons,
    );
  }

  /**
   * Log the exit evaluation result
   */
  private logExitEvaluationResult(result: StrategyExitEvaluationResult, symbol: string): void {
    if (result.shouldExit) {
      this.logger.log(
        `🚪 Exit signal for ${result.strategy.name} on ${symbol} (confidence: ${result.overallConfidence.toFixed(0)}%): ${result.exitReasons.join('; ')}`,
      );
    }
  }

  /**
   * Evaluate entry conditions for multiple strategies
   */
  async evaluateMultipleStrategiesForEntry(
    strategyIds: string[],
    marketData: MarketData,
  ): Promise<StrategyEntryEvaluationResult[]> {
    const results = await Promise.all(strategyIds.map((id) => this.evaluateEntry(id, marketData)));

    const successfulEntries = results.filter((r) => r.shouldEnter);

    if (successfulEntries.length > 0) {
      this.logger.log(`Found ${successfulEntries.length} entry signals for ${marketData.symbol}`);
    }

    return results;
  }

  /**
   * Get all active strategies and evaluate them for entry
   */
  async findEntryOpportunities(marketData: MarketData): Promise<StrategyEntryEvaluationResult[]> {
    const activeStrategies = await this.strategyRepo.find({
      where: { isActive: true },
      relations: ['entryConditions'],
    });

    if (activeStrategies.length === 0) {
      this.logger.debug('No active strategies to evaluate');
      return [];
    }

    this.logger.debug(
      `Evaluating ${activeStrategies.length} active strategies for ${marketData.symbol}`,
    );

    const results = await Promise.all(
      activeStrategies.map(async (strategy) => {
        try {
          return await this.evaluateEntry(strategy.id, marketData);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          this.logger.error(`Error evaluating strategy ${strategy.name}: ${errorMsg}`, error);
          return this.resultFactory.createFailedEntryResult(
            strategy,
            `Evaluation error: ${errorMsg}`,
          );
        }
      }),
    );

    return results.filter((r) => r.shouldEnter);
  }
}
