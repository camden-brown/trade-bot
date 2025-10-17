import { Injectable } from '@nestjs/common';
import { PriceData, FibonacciResult, TechnicalIndicator } from '../interfaces/indicator-types.interface';
import { roundTo } from '../utils/calculation.utils';

/**
 * Fibonacci Retracement Calculator
 * 
 * Calculates Fibonacci retracement levels based on swing high and swing low.
 * These levels are used to identify potential support/resistance areas during pullbacks.
 * 
 * Common retracement levels: 23.6%, 38.2%, 50%, 61.8%, 78.6%
 */
@Injectable()
export class FibonacciCalculator implements TechnicalIndicator<FibonacciResult> {
  readonly name = 'Fibonacci';

  // Standard Fibonacci ratios
  private readonly RATIOS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1.0];

  /**
   * Calculate Fibonacci retracement levels
   * 
   * @param data Price data (array of PriceData or closing prices)
   * @param lookbackPeriod Number of periods to look back for swing high/low (optional)
   * @returns Fibonacci retracement levels
   */
  calculate(data: PriceData[] | number[], lookbackPeriod?: number): FibonacciResult {
    // Extract high/low prices if PriceData format
    let highPrices: number[];
    let lowPrices: number[];

    if (Array.isArray(data) && typeof data[0] === 'object') {
      const priceData = data as PriceData[];
      highPrices = priceData.map(d => d.high);
      lowPrices = priceData.map(d => d.low);
    } else {
      // If just numbers, use them for both high and low
      highPrices = data as number[];
      lowPrices = data as number[];
    }

    if (highPrices.length === 0) {
      throw new Error('Insufficient data for Fibonacci calculation.');
    }

    // Determine lookback period (default to all data)
    const period = lookbackPeriod || highPrices.length;
    const relevantHighs = highPrices.slice(-period);
    const relevantLows = lowPrices.slice(-period);

    // Find swing high and swing low
    const swingHigh = Math.max(...relevantHighs);
    const swingLow = Math.min(...relevantLows);

    // Calculate retracement levels
    const range = swingHigh - swingLow;
    const levels: FibonacciResult['levels'] = {
      '0.0': roundTo(swingHigh, 2),
      '23.6': roundTo(swingHigh - (range * 0.236), 2),
      '38.2': roundTo(swingHigh - (range * 0.382), 2),
      '50.0': roundTo(swingHigh - (range * 0.5), 2),
      '61.8': roundTo(swingHigh - (range * 0.618), 2),
      '78.6': roundTo(swingHigh - (range * 0.786), 2),
      '100.0': roundTo(swingLow, 2),
    };

    return {
      high: roundTo(swingHigh, 2),
      low: roundTo(swingLow, 2),
      levels,
    };
  }

  /**
   * Calculate Fibonacci extension levels (for targets beyond swing high/low)
   * 
   * @param data Price data
   * @param lookbackPeriod Lookback period for swing points
   * @returns Extension levels at 127.2%, 161.8%, 200%, 261.8%
   */
  calculateExtensions(
    data: PriceData[] | number[],
    lookbackPeriod?: number
  ): Record<string, number> {
    // Get base retracement levels first
    const result = this.calculate(data, lookbackPeriod);
    const range = result.high - result.low;

    // Calculate extension levels (beyond 100%)
    return {
      '127.2': roundTo(result.high + (range * 0.272), 2),
      '161.8': roundTo(result.high + (range * 0.618), 2),
      '200.0': roundTo(result.high + range, 2),
      '261.8': roundTo(result.high + (range * 1.618), 2),
    };
  }
}
