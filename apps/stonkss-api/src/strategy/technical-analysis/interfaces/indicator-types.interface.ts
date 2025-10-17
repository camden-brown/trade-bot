/**
 * Common price data structure for technical analysis
 */
export interface PriceData {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Simplified price series (just closing prices)
 */
export type PriceSeries = number[];

/**
 * Base interface for all technical indicators
 */
export interface TechnicalIndicator<TResult = unknown, TArgs extends unknown[] = unknown[]> {
  readonly name: string;
  calculate(data: PriceData[] | PriceSeries, ...args: TArgs): TResult;
}

/**
 * RSI calculation result
 */
export interface RSIResult {
  current: number;
  values: number[];
  isOverbought: boolean; // > 70
  isOversold: boolean; // < 30
}

/**
 * MACD calculation result
 */
export interface MACDResult {
  macd: number[];
  signal: number[];
  histogram: number[];
  current: {
    macd: number;
    signal: number;
    histogram: number;
  };
  bullishCrossover: boolean;
  bearishCrossover: boolean;
}

/**
 * Moving average result
 */
export interface MovingAverageResult {
  values: number[];
  current: number;
  period: number;
  type: 'SMA' | 'EMA';
}

/**
 * Support and resistance levels
 */
export interface SupportResistanceResult {
  support: number[];
  resistance: number[];
  currentPrice: number;
  nearestSupport: number | null;
  nearestResistance: number | null;
}

/**
 * Fibonacci retracement levels
 */
export interface FibonacciResult {
  high: number;
  low: number;
  levels: {
    '0.0': number; // 0% (high)
    '23.6': number;
    '38.2': number;
    '50.0': number;
    '61.8': number;
    '78.6': number;
    '100.0': number; // 100% (low)
  };
}
