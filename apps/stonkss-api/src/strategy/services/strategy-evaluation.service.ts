import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingStrategy } from '../entities/trading-strategy.entity';
import { StrategyConditionEvaluationService } from './strategy-condition-evaluation.service';
import type {
  MarketData,
  PositionData,
  ConditionEvaluationResult,
} from './strategy-condition-evaluation.service';

/**
 * Result of evaluating all entry conditions for a strategy
 */
export interface StrategyEntryEvaluationResult {
  shouldEnter: boolean;
  strategy: TradingStrategy;
  requiredConditions: {
    total: number;
    passed: number;
    failed: number;
    results: Array<{
      conditionId: string;
      conditionType: string;
      result: ConditionEvaluationResult;
    }>;
  };
  optionalConditions: {
    total: number;
    passed: number;
    failed: number;
    results: Array<{
      conditionId: string;
      conditionType: string;
      result: ConditionEvaluationResult;
    }>;
  };
  overallConfidence: number;
  failureReasons: string[];
}

/**
 * Result of evaluating all exit conditions for a strategy
 */
export interface StrategyExitEvaluationResult {
  shouldExit: boolean;
  strategy: TradingStrategy;
  triggeredConditions: Array<{
    conditionId: string;
    conditionType: string;
    priority: number;
    result: ConditionEvaluationResult;
  }>;
  positionSizeToExit?: number;
  overallConfidence: number;
  exitReasons: string[];
}

/**
 * Service for evaluating entire trading strategies
 */
@Injectable()
export class StrategyEvaluationService {
  private readonly logger = new Logger(StrategyEvaluationService.name);

  constructor(
    @InjectRepository(TradingStrategy)
    private readonly strategyRepo: Repository<TradingStrategy>,
    private readonly conditionEvaluationService: StrategyConditionEvaluationService,
  ) {}

  /**
   * Evaluate if a strategy's entry conditions are met
   */
  async evaluateEntry(
    strategyId: string,
    marketData: MarketData,
  ): Promise<StrategyEntryEvaluationResult> {
    const strategy = await this.strategyRepo.findOne({
      where: { id: strategyId },
      relations: ['entryConditions'],
    });

    if (!strategy) {
      throw new Error(`Strategy ${strategyId} not found`);
    }

    if (!strategy.isActive) {
      return this.createFailedEntryResult(strategy, 'Strategy is not active');
    }

    const enabledConditions = strategy.entryConditions.filter((c) => c.isEnabled);

    if (enabledConditions.length === 0) {
      return this.createFailedEntryResult(strategy, 'No enabled entry conditions');
    }

    const requiredConditions = enabledConditions.filter((c) => c.isRequired);
    const optionalConditions = enabledConditions.filter((c) => !c.isRequired);

    const requiredResults = await Promise.all(
      requiredConditions.map(async (condition) => ({
        conditionId: condition.id,
        conditionType: condition.conditionType,
        result: await this.conditionEvaluationService.evaluateEntryCondition(condition, marketData),
      })),
    );

    const optionalResults = await Promise.all(
      optionalConditions.map(async (condition) => ({
        conditionId: condition.id,
        conditionType: condition.conditionType,
        result: await this.conditionEvaluationService.evaluateEntryCondition(condition, marketData),
      })),
    );

    const requiredPassed = requiredResults.filter((r) => r.result.passed);
    const requiredFailed = requiredResults.filter((r) => !r.result.passed);
    const optionalPassed = optionalResults.filter((r) => r.result.passed);
    const optionalFailed = optionalResults.filter((r) => !r.result.passed);

    const allRequiredPass = requiredFailed.length === 0;
    const anyOptionalPass = optionalConditions.length === 0 || optionalPassed.length > 0;

    const shouldEnter = allRequiredPass && anyOptionalPass;

    const failureReasons: string[] = [];
    if (!allRequiredPass) {
      failureReasons.push(
        ...requiredFailed.map((r) => `Required ${r.conditionType} failed: ${r.result.reason}`),
      );
    }
    if (optionalConditions.length > 0 && !anyOptionalPass) {
      failureReasons.push('No optional conditions passed (at least one required)');
    }

    const passedResults = [...requiredPassed, ...optionalPassed];
    const overallConfidence = this.calculateOverallConfidence(passedResults);

    const result: StrategyEntryEvaluationResult = {
      shouldEnter,
      strategy,
      requiredConditions: {
        total: requiredConditions.length,
        passed: requiredPassed.length,
        failed: requiredFailed.length,
        results: requiredResults,
      },
      optionalConditions: {
        total: optionalConditions.length,
        passed: optionalPassed.length,
        failed: optionalFailed.length,
        results: optionalResults,
      },
      overallConfidence,
      failureReasons,
    };

    if (shouldEnter) {
      this.logger.log(
        `✅ Entry signal for ${strategy.name} on ${marketData.symbol} (confidence: ${overallConfidence.toFixed(0)}%)`,
      );
    } else {
      this.logger.debug(
        `❌ Entry conditions not met for ${strategy.name} on ${marketData.symbol}: ${failureReasons.join('; ')}`,
      );
    }

    return result;
  }

  /**
   * Evaluate if a strategy's exit conditions are met
   */
  async evaluateExit(
    strategyId: string,
    positionData: PositionData,
    marketData: MarketData,
  ): Promise<StrategyExitEvaluationResult> {
    const strategy = await this.strategyRepo.findOne({
      where: { id: strategyId },
      relations: ['exitConditions'],
    });

    if (!strategy) {
      throw new Error(`Strategy ${strategyId} not found`);
    }

    const enabledConditions = strategy.exitConditions
      .filter((c) => c.isEnabled)
      .sort((a, b) => a.priority - b.priority);

    if (enabledConditions.length === 0) {
      return {
        shouldExit: false,
        strategy,
        triggeredConditions: [],
        overallConfidence: 0,
        exitReasons: ['No enabled exit conditions'],
      };
    }

    const evaluationResults = await Promise.all(
      enabledConditions.map(async (condition) => ({
        conditionId: condition.id,
        conditionType: condition.conditionType,
        priority: condition.priority,
        result: await this.conditionEvaluationService.evaluateExitCondition(
          condition,
          positionData,
          marketData,
        ),
      })),
    );

    const triggeredConditions = evaluationResults.filter((r) => r.result.passed);

    const shouldExit = triggeredConditions.length > 0;

    const exitReasons = triggeredConditions.map((r) => r.result.reason);

    const overallConfidence = shouldExit ? this.calculateOverallConfidence(triggeredConditions) : 0;

    const result: StrategyExitEvaluationResult = {
      shouldExit,
      strategy,
      triggeredConditions,
      overallConfidence,
      exitReasons,
    };

    if (shouldExit) {
      this.logger.log(
        `🚪 Exit signal for ${strategy.name} on ${marketData.symbol} (confidence: ${overallConfidence.toFixed(0)}%): ${exitReasons.join('; ')}`,
      );
    }

    return result;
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
          return this.createFailedEntryResult(strategy, `Evaluation error: ${errorMsg}`);
        }
      }),
    );

    return results.filter((r) => r.shouldEnter);
  }

  /**
   * Calculate overall confidence from multiple condition results
   */
  private calculateOverallConfidence(
    results: Array<{ result: ConditionEvaluationResult }>,
  ): number {
    if (results.length === 0) return 0;

    const confidences = results.map((r) => r.result.confidence ?? 50).filter((c) => c > 0);

    if (confidences.length === 0) return 50;

    const avgConfidence = confidences.reduce((sum, c) => sum + c, 0) / confidences.length;

    return Math.min(95, avgConfidence);
  }

  /**
   * Create a failed entry result
   */
  private createFailedEntryResult(
    strategy: TradingStrategy,
    reason: string,
  ): StrategyEntryEvaluationResult {
    return {
      shouldEnter: false,
      strategy,
      requiredConditions: {
        total: 0,
        passed: 0,
        failed: 0,
        results: [],
      },
      optionalConditions: {
        total: 0,
        passed: 0,
        failed: 0,
        results: [],
      },
      overallConfidence: 0,
      failureReasons: [reason],
    };
  }
}
