import { Injectable } from '@nestjs/common';
import { PriceData, MACDResult, TechnicalIndicator } from '../interfaces/indicator-types.interface';
import { calculateEMA, roundTo } from '../utils/calculation.utils';

/**
 * MACD (Moving Average Convergence Divergence) Calculator
 * 
 * MACD is a trend-following momentum indicator that shows the relationship
 * between two moving averages of a security's price.
 * 
 * Components:
 * - MACD Line: 12-period EMA minus 26-period EMA
 * - Signal Line: 9-period EMA of MACD Line
 * - Histogram: MACD Line minus Signal Line
 */
@Injectable()
export class MACDCalculator implements TechnicalIndicator<MACDResult> {
  readonly name = 'MACD';

  /**
   * Calculate MACD for given price data
   * 
   * @param data Price data (array of PriceData or closing prices)
   * @param fastPeriod Fast EMA period (default: 12)
   * @param slowPeriod Slow EMA period (default: 26)
   * @param signalPeriod Signal line EMA period (default: 9)
   * @returns MACD calculation result
   */
  calculate(
    data: PriceData[] | number[],
    fastPeriod: number = 12,
    slowPeriod: number = 26,
    signalPeriod: number = 9
  ): MACDResult {
    // Extract closing prices if PriceData format
    const closingPrices = Array.isArray(data) && typeof data[0] === 'object' 
      ? (data as PriceData[]).map(d => d.close)
      : data as number[];

    const requiredLength = slowPeriod + signalPeriod;
    if (closingPrices.length < requiredLength) {
      throw new Error(`Insufficient data for MACD calculation. Need at least ${requiredLength} prices.`);
    }

    // Calculate fast and slow EMAs
    const fastEMA = calculateEMA(closingPrices, fastPeriod);
    const slowEMA = calculateEMA(closingPrices, slowPeriod);

    // Calculate MACD line (fast EMA - slow EMA)
    // Need to align arrays since slow EMA starts later
    const offset = slowPeriod - fastPeriod;
    const macdLine: number[] = [];
    
    for (let i = 0; i < slowEMA.length; i++) {
      const macd = fastEMA[i + offset] - slowEMA[i];
      macdLine.push(roundTo(macd, 2));
    }

    // Calculate signal line (EMA of MACD line)
    const signalLine = calculateEMA(macdLine, signalPeriod).map(val => roundTo(val, 2));

    // Calculate histogram (MACD - Signal)
    const histogram: number[] = [];
    for (let i = 0; i < signalLine.length; i++) {
      const hist = macdLine[i + (macdLine.length - signalLine.length)] - signalLine[i];
      histogram.push(roundTo(hist, 2));
    }

    // Get current values
    const currentMACD = macdLine[macdLine.length - 1];
    const currentSignal = signalLine[signalLine.length - 1];
    const currentHistogram = histogram[histogram.length - 1];

    // Detect crossovers (using last two histogram values)
    const prevHistogram = histogram.length > 1 ? histogram[histogram.length - 2] : 0;
    const bullishCrossover = prevHistogram < 0 && currentHistogram > 0;
    const bearishCrossover = prevHistogram > 0 && currentHistogram < 0;

    return {
      macd: macdLine,
      signal: signalLine,
      histogram,
      current: {
        macd: currentMACD,
        signal: currentSignal,
        histogram: currentHistogram,
      },
      bullishCrossover,
      bearishCrossover,
    };
  }
}
