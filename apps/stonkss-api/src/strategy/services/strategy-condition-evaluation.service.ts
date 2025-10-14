import { Injectable, Logger } from '@nestjs/common';
import { StrategyEntryCondition } from '../entities/strategy-entry-condition.entity';
import { StrategyExitCondition } from '../entities/strategy-exit-condition.entity';
import { StrategyEntryConditionType, StrategyExitConditionType } from '../enums';
import {
  RsiEntryParameters,
  MacdEntryParameters,
  MovingAverageEntryParameters,
  VolumeEntryParameters,
  PriceBreakoutEntryParameters,
  PriceRangeEntryParameters,
  TimeBasedExitParameters,
  ProfitTargetExitParameters,
  TrailingStopExitParameters,
  RsiThresholdExitParameters,
} from '../interfaces';

/**
 * Market data snapshot for a symbol
 */
export interface MarketData {
  symbol: string;
  currentPrice: number;
  previousClose?: number;
  volume?: number;
  averageVolume?: number;
  rsi?: number;
  macd?: {
    value: number;
    signal: number;
    histogram: number;
  };
  movingAverages?: {
    [period: number]: number;
  };
  high52Week?: number;
  low52Week?: number;
  timestamp: Date;
}

/**
 * Position data for exit condition evaluation
 */
export interface PositionData {
  entryPrice: number;
  currentPrice: number;
  entryDate: Date;
  highestPrice?: number;
  supportLevel?: number;
  resistanceLevel?: number;
}

/**
 * Result of condition evaluation
 */
export interface ConditionEvaluationResult {
  passed: boolean;
  reason: string;
  confidence?: number;
}

/**
 * Service for evaluating trading strategy entry and exit conditions
 */
@Injectable()
export class StrategyConditionEvaluationService {
  private readonly logger = new Logger(StrategyConditionEvaluationService.name);

  /**
   * Evaluate an entry condition against market data
   */
  async evaluateEntryCondition(
    condition: StrategyEntryCondition,
    marketData: MarketData,
  ): Promise<ConditionEvaluationResult> {
    if (!condition.isEnabled) {
      return {
        passed: false,
        reason: 'Condition is disabled',
      };
    }

    try {
      switch (condition.conditionType) {
        case StrategyEntryConditionType.RSI:
          return this.evaluateRsiEntry(
            condition.parameters as unknown as RsiEntryParameters,
            marketData,
          );

        case StrategyEntryConditionType.MACD:
          return this.evaluateMacdEntry(
            condition.parameters as unknown as MacdEntryParameters,
            marketData,
          );

        case StrategyEntryConditionType.MOVING_AVERAGE:
          return this.evaluateMovingAverageEntry(
            condition.parameters as unknown as MovingAverageEntryParameters,
            marketData,
          );

        case StrategyEntryConditionType.VOLUME:
          return this.evaluateVolumeEntry(
            condition.parameters as unknown as VolumeEntryParameters,
            marketData,
          );

        case StrategyEntryConditionType.PRICE_BREAKOUT:
          return this.evaluatePriceBreakoutEntry(
            condition.parameters as unknown as PriceBreakoutEntryParameters,
            marketData,
          );

        case StrategyEntryConditionType.PRICE_RANGE:
          return this.evaluatePriceRangeEntry(
            condition.parameters as unknown as PriceRangeEntryParameters,
            marketData,
          );

        default:
          this.logger.warn(`Unsupported entry condition type: ${condition.conditionType}`);
          return {
            passed: false,
            reason: `Unsupported condition type: ${condition.conditionType}`,
          };
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error evaluating entry condition: ${errorMsg}`, error);
      return {
        passed: false,
        reason: `Evaluation error: ${errorMsg}`,
      };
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
      return {
        passed: false,
        reason: 'Condition is disabled',
      };
    }

    try {
      switch (condition.conditionType) {
        case StrategyExitConditionType.PROFIT_TARGET:
          return this.evaluateProfitTargetExit(
            condition.parameters as unknown as ProfitTargetExitParameters,
            positionData,
          );

        case StrategyExitConditionType.TRAILING_STOP:
          return this.evaluateTrailingStopExit(
            condition.parameters as unknown as TrailingStopExitParameters,
            positionData,
          );

        case StrategyExitConditionType.TIME_BASED:
          return this.evaluateTimeBasedExit(
            condition.parameters as unknown as TimeBasedExitParameters,
            positionData,
          );

        case StrategyExitConditionType.RSI_THRESHOLD:
          return this.evaluateRsiThresholdExit(
            condition.parameters as unknown as RsiThresholdExitParameters,
            marketData,
          );

        default:
          this.logger.warn(`Unsupported exit condition type: ${condition.conditionType}`);
          return {
            passed: false,
            reason: `Unsupported condition type: ${condition.conditionType}`,
          };
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error evaluating exit condition: ${errorMsg}`, error);
      return {
        passed: false,
        reason: `Evaluation error: ${errorMsg}`,
      };
    }
  }

  /**
   * Evaluate RSI entry condition
   */
  private evaluateRsiEntry(
    params: RsiEntryParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    if (!marketData.rsi) {
      return {
        passed: false,
        reason: 'RSI data not available',
      };
    }

    const { min, max } = params;
    const rsi = marketData.rsi;

    if (rsi >= min && rsi <= max) {
      return {
        passed: true,
        reason: `RSI ${rsi.toFixed(2)} is between ${min} and ${max}`,
        confidence: this.calculateRsiConfidence(rsi, min, max),
      };
    }

    return {
      passed: false,
      reason: `RSI ${rsi.toFixed(2)} is outside range [${min}, ${max}]`,
    };
  }

  /**
   * Evaluate MACD entry condition
   */
  private evaluateMacdEntry(
    params: MacdEntryParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    if (!marketData.macd) {
      return {
        passed: false,
        reason: 'MACD data not available',
      };
    }

    const { signal } = params;
    const { value, signal: signalLine, histogram } = marketData.macd;

    const isBullish = value > signalLine && histogram > 0;
    const isBearish = value < signalLine && histogram < 0;

    if (signal === 'bullish' && isBullish) {
      return {
        passed: true,
        reason: `MACD shows bullish signal (histogram: ${histogram.toFixed(2)})`,
        confidence: Math.min(95, 50 + Math.abs(histogram) * 10),
      };
    }

    if (signal === 'bearish' && isBearish) {
      return {
        passed: true,
        reason: `MACD shows bearish signal (histogram: ${histogram.toFixed(2)})`,
        confidence: Math.min(95, 50 + Math.abs(histogram) * 10),
      };
    }

    return {
      passed: false,
      reason: `MACD signal does not match ${signal} requirement`,
    };
  }

  /**
   * Evaluate moving average entry condition
   */
  private evaluateMovingAverageEntry(
    params: MovingAverageEntryParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    if (!marketData.movingAverages?.[params.period]) {
      return {
        passed: false,
        reason: `Moving average (${params.period}) not available`,
      };
    }

    const ma = marketData.movingAverages[params.period];
    const price = marketData.currentPrice;
    const { crossover } = params;

    if (crossover === 'above' && price > ma) {
      const percentAbove = ((price - ma) / ma) * 100;
      return {
        passed: true,
        reason: `Price $${price.toFixed(2)} is above MA(${params.period}) $${ma.toFixed(2)} by ${percentAbove.toFixed(2)}%`,
        confidence: Math.min(95, 60 + percentAbove * 5),
      };
    }

    if (crossover === 'below' && price < ma) {
      const percentBelow = ((ma - price) / ma) * 100;
      return {
        passed: true,
        reason: `Price $${price.toFixed(2)} is below MA(${params.period}) $${ma.toFixed(2)} by ${percentBelow.toFixed(2)}%`,
        confidence: Math.min(95, 60 + percentBelow * 5),
      };
    }

    return {
      passed: false,
      reason: `Price does not meet ${crossover} MA(${params.period}) requirement`,
    };
  }

  /**
   * Evaluate volume entry condition
   */
  private evaluateVolumeEntry(
    params: VolumeEntryParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    if (!marketData.volume) {
      return {
        passed: false,
        reason: 'Volume data not available',
      };
    }

    const { minVolume, comparisonType = 'absolute' } = params;
    const currentVolume = marketData.volume;

    if (comparisonType === 'absolute') {
      if (currentVolume >= minVolume) {
        return {
          passed: true,
          reason: `Volume ${currentVolume.toLocaleString()} meets minimum ${minVolume.toLocaleString()}`,
          confidence: 70,
        };
      }
      return {
        passed: false,
        reason: `Volume ${currentVolume.toLocaleString()} below minimum ${minVolume.toLocaleString()}`,
      };
    }

    if (comparisonType === 'average' && marketData.averageVolume) {
      if (currentVolume >= minVolume) {
        const volumeRatio = currentVolume / marketData.averageVolume;
        return {
          passed: true,
          reason: `Volume ${currentVolume.toLocaleString()} is ${volumeRatio.toFixed(2)}x average`,
          confidence: Math.min(95, 50 + volumeRatio * 10),
        };
      }
      return {
        passed: false,
        reason: `Volume ${currentVolume.toLocaleString()} below minimum`,
      };
    }

    return {
      passed: false,
      reason: 'Invalid volume comparison type or missing data',
    };
  }

  /**
   * Evaluate price breakout entry condition
   */
  private evaluatePriceBreakoutEntry(
    params: PriceBreakoutEntryParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    const { level, direction } = params;
    const price = marketData.currentPrice;

    if (direction === 'above' && price > level) {
      const percentAbove = ((price - level) / level) * 100;
      return {
        passed: true,
        reason: `Price $${price.toFixed(2)} broke above $${level.toFixed(2)} by ${percentAbove.toFixed(2)}%`,
        confidence: Math.min(90, 60 + percentAbove * 3),
      };
    }

    if (direction === 'below' && price < level) {
      const percentBelow = ((level - price) / level) * 100;
      return {
        passed: true,
        reason: `Price $${price.toFixed(2)} broke below $${level.toFixed(2)} by ${percentBelow.toFixed(2)}%`,
        confidence: Math.min(90, 60 + percentBelow * 3),
      };
    }

    return {
      passed: false,
      reason: `Price $${price.toFixed(2)} has not broken ${direction} $${level.toFixed(2)}`,
    };
  }

  /**
   * Evaluate price range entry condition
   */
  private evaluatePriceRangeEntry(
    params: PriceRangeEntryParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    const { minPrice, maxPrice } = params;
    const price = marketData.currentPrice;

    if (price >= minPrice && price <= maxPrice) {
      return {
        passed: true,
        reason: `Price $${price.toFixed(2)} is within range [$${minPrice.toFixed(2)}, $${maxPrice.toFixed(2)}]`,
        confidence: 75,
      };
    }

    return {
      passed: false,
      reason: `Price $${price.toFixed(2)} is outside range [$${minPrice.toFixed(2)}, $${maxPrice.toFixed(2)}]`,
    };
  }

  /**
   * Evaluate profit target exit condition
   */
  private evaluateProfitTargetExit(
    params: ProfitTargetExitParameters,
    positionData: PositionData,
  ): ConditionEvaluationResult {
    const { percentage } = params;
    const { entryPrice, currentPrice } = positionData;
    const profitPercent = ((currentPrice - entryPrice) / entryPrice) * 100;

    if (profitPercent >= percentage) {
      return {
        passed: true,
        reason: `Profit target reached: ${profitPercent.toFixed(2)}% (target: ${percentage}%)`,
        confidence: 95,
      };
    }

    return {
      passed: false,
      reason: `Current profit ${profitPercent.toFixed(2)}% below target ${percentage}%`,
    };
  }

  /**
   * Evaluate trailing stop exit condition
   */
  private evaluateTrailingStopExit(
    params: TrailingStopExitParameters,
    positionData: PositionData,
  ): ConditionEvaluationResult {
    const { percentage, activationThreshold = 0 } = params;
    const { entryPrice, currentPrice, highestPrice } = positionData;

    if (!highestPrice) {
      return {
        passed: false,
        reason: 'Highest price data not available for trailing stop',
      };
    }

    const profitPercent = ((highestPrice - entryPrice) / entryPrice) * 100;

    if (profitPercent < activationThreshold) {
      return {
        passed: false,
        reason: `Trailing stop not activated (profit ${profitPercent.toFixed(2)}% < threshold ${activationThreshold}%)`,
      };
    }

    const dropFromHigh = ((highestPrice - currentPrice) / highestPrice) * 100;

    if (dropFromHigh >= percentage) {
      return {
        passed: true,
        reason: `Trailing stop triggered: ${dropFromHigh.toFixed(2)}% drop from high (stop: ${percentage}%)`,
        confidence: 95,
      };
    }

    return {
      passed: false,
      reason: `Price ${dropFromHigh.toFixed(2)}% from high, below ${percentage}% trailing stop`,
    };
  }

  /**
   * Evaluate time-based exit condition
   */
  private evaluateTimeBasedExit(
    params: TimeBasedExitParameters,
    positionData: PositionData,
  ): ConditionEvaluationResult {
    const { maxHoldingPeriodDays } = params;
    const { entryDate } = positionData;
    const now = new Date();
    const daysHeld = Math.floor((now.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24));

    if (daysHeld >= maxHoldingPeriodDays) {
      return {
        passed: true,
        reason: `Max holding period reached: ${daysHeld} days (max: ${maxHoldingPeriodDays})`,
        confidence: 100,
      };
    }

    return {
      passed: false,
      reason: `Held for ${daysHeld} days, below ${maxHoldingPeriodDays} day limit`,
    };
  }

  /**
   * Evaluate RSI threshold exit condition
   */
  private evaluateRsiThresholdExit(
    params: RsiThresholdExitParameters,
    marketData: MarketData,
  ): ConditionEvaluationResult {
    if (!marketData.rsi) {
      return {
        passed: false,
        reason: 'RSI data not available',
      };
    }

    const { threshold, direction } = params;
    const rsi = marketData.rsi;

    if (direction === 'above' && rsi > threshold) {
      return {
        passed: true,
        reason: `RSI ${rsi.toFixed(2)} above exit threshold ${threshold} (overbought)`,
        confidence: Math.min(95, 50 + (rsi - threshold)),
      };
    }

    if (direction === 'below' && rsi < threshold) {
      return {
        passed: true,
        reason: `RSI ${rsi.toFixed(2)} below exit threshold ${threshold} (oversold)`,
        confidence: Math.min(95, 50 + (threshold - rsi)),
      };
    }

    return {
      passed: false,
      reason: `RSI ${rsi.toFixed(2)} does not meet ${direction} ${threshold} requirement`,
    };
  }

  /**
   * Calculate confidence score for RSI condition
   */
  private calculateRsiConfidence(rsi: number, min: number, max: number): number {
    const midpoint = (min + max) / 2;
    const distance = Math.abs(rsi - midpoint);
    const range = (max - min) / 2;
    const normalizedDistance = distance / range;
    return Math.max(50, 95 - normalizedDistance * 45);
  }
}
