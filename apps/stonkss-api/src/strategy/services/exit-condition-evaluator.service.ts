import { Injectable } from '@nestjs/common';
import {
  ProfitTargetExitParameters,
  TrailingStopExitParameters,
  TimeBasedExitParameters,
  RsiThresholdExitParameters,
  PositionData,
  MarketData,
  ConditionEvaluationResult,
} from '../interfaces';

/**
 * Service for evaluating individual exit conditions
 *
 * Each method evaluates a specific type of exit condition
 * and returns a standardized result.
 */
@Injectable()
export class ExitConditionEvaluator {
  /**
   * Evaluate profit target exit condition
   */
  evaluateProfitTarget(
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
  evaluateTrailingStop(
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
  evaluateTimeBased(
    params: TimeBasedExitParameters,
    positionData: PositionData,
  ): ConditionEvaluationResult {
    const { maxHoldingPeriodDays } = params;
    const { entryDate } = positionData;
    const daysHeld = this.calculateDaysHeld(entryDate);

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
  evaluateRsiThreshold(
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
      const confidenceDelta = rsi - threshold;
      return {
        passed: true,
        reason: `RSI ${rsi.toFixed(2)} above exit threshold ${threshold} (overbought)`,
        confidence: Math.min(95, 50 + confidenceDelta),
      };
    }

    if (direction === 'below' && rsi < threshold) {
      const confidenceDelta = threshold - rsi;
      return {
        passed: true,
        reason: `RSI ${rsi.toFixed(2)} below exit threshold ${threshold} (oversold)`,
        confidence: Math.min(95, 50 + confidenceDelta),
      };
    }

    return {
      passed: false,
      reason: `RSI ${rsi.toFixed(2)} does not meet ${direction} ${threshold} requirement`,
    };
  }

  /**
   * Calculate number of days held
   */
  private calculateDaysHeld(entryDate: Date): number {
    const now = new Date();
    const milliseconds = now.getTime() - entryDate.getTime();
    return Math.floor(milliseconds / (1000 * 60 * 60 * 24));
  }
}
