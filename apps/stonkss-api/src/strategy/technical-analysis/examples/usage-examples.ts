/**
 * Technical Analysis Usage Examples
 * 
 * This file demonstrates how to use the technical analysis calculators
 * with sample price data.
 */

import { PriceData } from '../interfaces/indicator-types.interface';
import { RSICalculator } from '../calculators/rsi.calculator';
import { MACDCalculator } from '../calculators/macd.calculator';
import { MovingAverageCalculator } from '../calculators/moving-average.calculator';
import { SupportResistanceCalculator } from '../calculators/support-resistance.calculator';
import { FibonacciCalculator } from '../calculators/fibonacci.calculator';

/**
 * Sample price data (OHLCV format)
 * In production, this would come from Alpaca historical data API
 */
const samplePriceData: PriceData[] = [
  { timestamp: new Date('2024-01-01'), open: 100, high: 105, low: 98, close: 103, volume: 10000 },
  { timestamp: new Date('2024-01-02'), open: 103, high: 108, low: 102, close: 106, volume: 12000 },
  { timestamp: new Date('2024-01-03'), open: 106, high: 107, low: 100, close: 101, volume: 15000 },
  { timestamp: new Date('2024-01-04'), open: 101, high: 104, low: 99, close: 102, volume: 11000 },
  { timestamp: new Date('2024-01-05'), open: 102, high: 106, low: 101, close: 105, volume: 13000 },
  { timestamp: new Date('2024-01-08'), open: 105, high: 110, low: 104, close: 108, volume: 14000 },
  { timestamp: new Date('2024-01-09'), open: 108, high: 112, low: 107, close: 110, volume: 16000 },
  { timestamp: new Date('2024-01-10'), open: 110, high: 111, low: 105, close: 106, volume: 18000 },
  { timestamp: new Date('2024-01-11'), open: 106, high: 109, low: 105, close: 108, volume: 12000 },
  { timestamp: new Date('2024-01-12'), open: 108, high: 113, low: 107, close: 111, volume: 15000 },
  { timestamp: new Date('2024-01-15'), open: 111, high: 115, low: 110, close: 113, volume: 17000 },
  { timestamp: new Date('2024-01-16'), open: 113, high: 114, low: 108, close: 109, volume: 14000 },
  { timestamp: new Date('2024-01-17'), open: 109, high: 112, low: 108, close: 111, volume: 13000 },
  { timestamp: new Date('2024-01-18'), open: 111, high: 116, low: 110, close: 114, volume: 16000 },
  { timestamp: new Date('2024-01-19'), open: 114, high: 118, low: 113, close: 116, volume: 18000 },
];

/**
 * Example 1: Calculate RSI
 */
function exampleRSI() {
  console.log('\n=== RSI Example ===');
  const calculator = new RSICalculator();
  
  // Calculate with default period (14)
  const result = calculator.calculate(samplePriceData);
  
  console.log(`Current RSI: ${result.current}`);
  console.log(`Is Overbought (>70): ${result.isOverbought}`);
  console.log(`Is Oversold (<30): ${result.isOversold}`);
  console.log(`Historical values: [${result.values.slice(-5).join(', ')}]`);
}

/**
 * Example 2: Calculate MACD
 */
function exampleMACD() {
  console.log('\n=== MACD Example ===');
  const calculator = new MACDCalculator();
  
  // Calculate with default periods (12, 26, 9)
  const result = calculator.calculate(samplePriceData);
  
  console.log(`Current MACD: ${result.current.macd}`);
  console.log(`Current Signal: ${result.current.signal}`);
  console.log(`Current Histogram: ${result.current.histogram}`);
  console.log(`Bullish Crossover: ${result.bullishCrossover}`);
  console.log(`Bearish Crossover: ${result.bearishCrossover}`);
}

/**
 * Example 3: Calculate Moving Averages
 */
function exampleMovingAverages() {
  console.log('\n=== Moving Average Example ===');
  const calculator = new MovingAverageCalculator();
  
  // Calculate SMA(20)
  const sma20 = calculator.calculate(samplePriceData, 20, 'SMA');
  console.log(`SMA(20) Current: ${sma20.current}`);
  
  // Calculate EMA(12)
  const ema12 = calculator.calculate(samplePriceData, 12, 'EMA');
  console.log(`EMA(12) Current: ${ema12.current}`);
  
  // Calculate multiple at once
  const multiple = calculator.calculateMultiple(samplePriceData, [5, 10, 20], 'SMA');
  console.log(`Multiple SMAs:`, multiple);
}

/**
 * Example 4: Calculate Support/Resistance
 */
function exampleSupportResistance() {
  console.log('\n=== Support/Resistance Example ===');
  const calculator = new SupportResistanceCalculator();
  
  const result = calculator.calculate(samplePriceData);
  
  console.log(`Current Price: ${result.currentPrice}`);
  console.log(`Support Levels: [${result.support.join(', ')}]`);
  console.log(`Resistance Levels: [${result.resistance.join(', ')}]`);
  console.log(`Nearest Support: ${result.nearestSupport}`);
  console.log(`Nearest Resistance: ${result.nearestResistance}`);
}

/**
 * Example 5: Calculate Fibonacci Retracements
 */
function exampleFibonacci() {
  console.log('\n=== Fibonacci Example ===');
  const calculator = new FibonacciCalculator();
  
  const result = calculator.calculate(samplePriceData);
  
  console.log(`Swing High: ${result.high}`);
  console.log(`Swing Low: ${result.low}`);
  console.log('Retracement Levels:');
  console.log(`  0.0% (High): ${result.levels['0.0']}`);
  console.log(`  23.6%: ${result.levels['23.6']}`);
  console.log(`  38.2%: ${result.levels['38.2']}`);
  console.log(`  50.0%: ${result.levels['50.0']}`);
  console.log(`  61.8%: ${result.levels['61.8']}`);
  console.log(`  78.6%: ${result.levels['78.6']}`);
  console.log(`  100.0% (Low): ${result.levels['100.0']}`);
  
  // Extensions
  const extensions = calculator.calculateExtensions(samplePriceData);
  console.log('Extension Levels:');
  console.log(`  127.2%: ${extensions['127.2']}`);
  console.log(`  161.8%: ${extensions['161.8']}`);
  console.log(`  200.0%: ${extensions['200.0']}`);
  console.log(`  261.8%: ${extensions['261.8']}`);
}

/**
 * Example 6: Using with simple price arrays (closing prices only)
 */
function exampleWithSimplePrices() {
  console.log('\n=== Simple Price Array Example ===');
  
  const closingPrices = [100, 103, 101, 102, 105, 108, 110, 106, 108, 111, 113, 109, 111, 114, 116];
  
  const rsiCalc = new RSICalculator();
  const rsi = rsiCalc.calculate(closingPrices);
  
  console.log(`RSI from simple prices: ${rsi.current}`);
}

/**
 * Run all examples
 */
export function runExamples() {
  console.log('========================================');
  console.log('Technical Analysis Calculator Examples');
  console.log('========================================');
  
  exampleRSI();
  exampleMACD();
  exampleMovingAverages();
  exampleSupportResistance();
  exampleFibonacci();
  exampleWithSimplePrices();
  
  console.log('\n========================================');
}

// Uncomment to run examples:
// runExamples();
