import { Injectable } from '@nestjs/common';
import { PriceData, RSIResult, TechnicalIndicator } from '../interfaces/indicator-types.interface';
import { calculateGainsAndLosses, roundTo } from '../utils/calculation.utils';

/**
 * Relative Strength Index (RSI) Calculator
 * 
 * RSI measures momentum by comparing recent gains to recent losses.
 * Values range from 0-100:
 * - Above 70: Overbought condition
 * - Below 30: Oversold condition
 */
@Injectable()
export class RSICalculator implements TechnicalIndicator<RSIResult, [period?: number]> {
  readonly name = 'RSI';

  /**
   * Calculate RSI for given price data
   * 
   * @param data Price data (array of PriceData or closing prices)
   * @param period RSI period (default: 14)
   * @returns RSI calculation result
   */
  calculate(data: PriceData[] | number[], period: number = 14): RSIResult {
    // Extract closing prices if PriceData format
    const closingPrices = Array.isArray(data) && typeof data[0] === 'object' 
      ? (data as PriceData[]).map(d => d.close)
      : data as number[];

    if (closingPrices.length < period + 1) {
      throw new Error(`Insufficient data for RSI calculation. Need at least ${period + 1} prices.`);
    }

    const { gains, losses } = calculateGainsAndLosses(closingPrices);

    // Calculate average gains and losses using Wilder's smoothing method (similar to EMA)
    let avgGain = gains.slice(0, period).reduce((sum, val) => sum + val, 0) / period;
    let avgLoss = losses.slice(0, period).reduce((sum, val) => sum + val, 0) / period;

    const rsiValues: number[] = [];

    // Calculate initial RSI
    const rs1 = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsiValues.push(roundTo(100 - (100 / (1 + rs1)), 2));

    // Calculate subsequent RSI values using Wilder's smoothing
    for (let i = period; i < gains.length; i++) {
      avgGain = ((avgGain * (period - 1)) + gains[i]) / period;
      avgLoss = ((avgLoss * (period - 1)) + losses[i]) / period;

      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      const rsi = 100 - (100 / (1 + rs));
      rsiValues.push(roundTo(rsi, 2));
    }

    const currentRSI = rsiValues[rsiValues.length - 1];

    return {
      current: currentRSI,
      values: rsiValues,
      isOverbought: currentRSI > 70,
      isOversold: currentRSI < 30,
    };
  }
}
