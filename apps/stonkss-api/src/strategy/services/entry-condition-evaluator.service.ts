import { Injectable } from '@nestjs/common';
import {
  RsiEntryParameters,
  MacdEntryParameters,
  MovingAverageEntryParameters,
  VolumeEntryParameters,
  PriceBreakoutEntryParameters,
  PriceRangeEntryParameters,
  MarketData,
  ConditionEvaluationResult,
} from '../interfaces';

/**
 * Service for evaluating individual entry conditions
 *
 * Each method evaluates a specific type of entry condition
 * and returns a standardized result.
 */
@Injectable()
export class EntryConditionEvaluator {
  /**
   * Evaluate RSI entry condition
   */
  evaluateRsi(params: RsiEntryParameters, marketData: MarketData): ConditionEvaluationResult {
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
  evaluateMacd(params: MacdEntryParameters, marketData: MarketData): ConditionEvaluationResult {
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
  evaluateMovingAverage(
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
  evaluateVolume(params: VolumeEntryParameters, marketData: MarketData): ConditionEvaluationResult {
    if (!marketData.volume) {
      return {
        passed: false,
        reason: 'Volume data not available',
      };
    }

    const { minVolume, comparisonType = 'absolute' } = params;
    const currentVolume = marketData.volume;

    if (comparisonType === 'absolute') {
      return this.evaluateAbsoluteVolume(currentVolume, minVolume);
    }

    if (comparisonType === 'average' && marketData.averageVolume) {
      return this.evaluateAverageVolume(currentVolume, minVolume, marketData.averageVolume);
    }

    return {
      passed: false,
      reason: 'Invalid volume comparison type or missing data',
    };
  }

  /**
   * Evaluate price breakout entry condition
   */
  evaluatePriceBreakout(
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
  evaluatePriceRange(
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
   * Evaluate absolute volume threshold
   */
  private evaluateAbsoluteVolume(
    currentVolume: number,
    minVolume: number,
  ): ConditionEvaluationResult {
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

  /**
   * Evaluate volume relative to average
   */
  private evaluateAverageVolume(
    currentVolume: number,
    minVolume: number,
    averageVolume: number,
  ): ConditionEvaluationResult {
    if (currentVolume >= minVolume) {
      const volumeRatio = currentVolume / averageVolume;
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
