import { Injectable } from '@nestjs/common';
import { PriceData, MovingAverageResult, TechnicalIndicator } from '../interfaces/indicator-types.interface';
import { calculateSMA, calculateEMA, roundTo } from '../utils/calculation.utils';

/**
 * Moving Average Calculator
 * 
 * Calculates both Simple Moving Average (SMA) and Exponential Moving Average (EMA)
 * for a given period.
 */
@Injectable()
export class MovingAverageCalculator implements TechnicalIndicator<MovingAverageResult> {
  readonly name = 'MovingAverage';

  /**
   * Calculate moving average for given price data
   * 
   * @param data Price data (array of PriceData or closing prices)
   * @param period Period for moving average calculation
   * @param type Type of moving average ('SMA' or 'EMA')
   * @returns Moving average calculation result
   */
  calculate(
    data: PriceData[] | number[],
    period: number,
    type: 'SMA' | 'EMA' = 'SMA'
  ): MovingAverageResult {
    // Extract closing prices if PriceData format
    const closingPrices = Array.isArray(data) && typeof data[0] === 'object' 
      ? (data as PriceData[]).map(d => d.close)
      : data as number[];

    if (closingPrices.length < period) {
      throw new Error(`Insufficient data for ${type} calculation. Need at least ${period} prices.`);
    }

    // Calculate based on type
    const values = type === 'SMA' 
      ? calculateSMA(closingPrices, period).map(val => roundTo(val, 2))
      : calculateEMA(closingPrices, period).map(val => roundTo(val, 2));

    return {
      values,
      current: values[values.length - 1],
      period,
      type,
    };
  }

  /**
   * Calculate multiple moving averages at once
   * Useful for comparing different periods (e.g., 20, 50, 200 day)
   */
  calculateMultiple(
    data: PriceData[] | number[],
    periods: number[],
    type: 'SMA' | 'EMA' = 'SMA'
  ): Record<number, MovingAverageResult> {
    const results: Record<number, MovingAverageResult> = {};

    for (const period of periods) {
      results[period] = this.calculate(data, period, type);
    }

    return results;
  }
}
