/**
 * Utility functions for technical analysis calculations
 */

/**
 * Calculate Simple Moving Average (SMA)
 */
export function calculateSMA(data: number[], period: number): number[] {
  if (data.length < period) {
    return [];
  }

  const result: number[] = [];

  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0);
    result.push(sum / period);
  }

  return result;
}

/**
 * Calculate Exponential Moving Average (EMA)
 */
export function calculateEMA(data: number[], period: number): number[] {
  if (data.length < period) {
    return [];
  }

  const multiplier = 2 / (period + 1);
  const result: number[] = [];

  // Start with SMA for the first value
  const firstSMA = data.slice(0, period).reduce((acc, val) => acc + val, 0) / period;
  result.push(firstSMA);

  // Calculate EMA for remaining values
  for (let i = period; i < data.length; i++) {
    const ema = (data[i] - result[result.length - 1]) * multiplier + result[result.length - 1];
    result.push(ema);
  }

  return result;
}

/**
 * Calculate average gain and loss for RSI
 */
export function calculateGainsAndLosses(prices: number[]): { gains: number[]; losses: number[] } {
  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }

  return { gains, losses };
}

/**
 * Identify local maxima (peaks) in price data
 */
export function findLocalMaxima(prices: number[], window: number = 5): number[] {
  const maxima: number[] = [];

  for (let i = window; i < prices.length - window; i++) {
    let isMaxima = true;

    // Check if current price is higher than surrounding prices
    for (let j = i - window; j <= i + window; j++) {
      if (j !== i && prices[j] >= prices[i]) {
        isMaxima = false;
        break;
      }
    }

    if (isMaxima) {
      maxima.push(prices[i]);
    }
  }

  return maxima;
}

/**
 * Identify local minima (valleys) in price data
 */
export function findLocalMinima(prices: number[], window: number = 5): number[] {
  const minima: number[] = [];

  for (let i = window; i < prices.length - window; i++) {
    let isMinima = true;

    // Check if current price is lower than surrounding prices
    for (let j = i - window; j <= i + window; j++) {
      if (j !== i && prices[j] <= prices[i]) {
        isMinima = false;
        break;
      }
    }

    if (isMinima) {
      minima.push(prices[i]);
    }
  }

  return minima;
}

/**
 * Round to specified decimal places
 */
export function roundTo(value: number, decimals: number = 2): number {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}
