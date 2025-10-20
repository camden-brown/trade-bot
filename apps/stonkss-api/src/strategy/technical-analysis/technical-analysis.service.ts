import { Injectable, Logger } from '@nestjs/common';
import { PriceData } from './interfaces/indicator-types.interface';
import {
  RSICalculator,
  MACDCalculator,
  MovingAverageCalculator,
  SupportResistanceCalculator,
  FibonacciCalculator,
} from './calculators';

/**
 * Main Technical Analysis Service
 *
 * Orchestrates all technical indicator calculators and provides
 * a unified API for technical analysis operations.
 */
@Injectable()
export class TechnicalAnalysisService {
  private readonly logger = new Logger(TechnicalAnalysisService.name);

  constructor(
    private readonly rsiCalculator: RSICalculator,
    private readonly macdCalculator: MACDCalculator,
    private readonly movingAverageCalculator: MovingAverageCalculator,
    private readonly supportResistanceCalculator: SupportResistanceCalculator,
    private readonly fibonacciCalculator: FibonacciCalculator,
  ) {}

  /**
   * Calculate RSI indicator
   */
  calculateRSI(data: PriceData[] | number[], period: number = 14) {
    this.logger.debug(`Calculating RSI with period ${period}`);
    return this.rsiCalculator.calculate(data, period);
  }

  /**
   * Calculate MACD indicator
   */
  calculateMACD(
    data: PriceData[] | number[],
    fastPeriod: number = 12,
    slowPeriod: number = 26,
    signalPeriod: number = 9,
  ) {
    this.logger.debug(`Calculating MACD with periods ${fastPeriod}/${slowPeriod}/${signalPeriod}`);
    return this.macdCalculator.calculate(data, fastPeriod, slowPeriod, signalPeriod);
  }

  /**
   * Calculate moving average (SMA or EMA)
   */
  calculateMovingAverage(
    data: PriceData[] | number[],
    period: number,
    type: 'SMA' | 'EMA' = 'SMA',
  ) {
    this.logger.debug(`Calculating ${type} with period ${period}`);
    return this.movingAverageCalculator.calculate(data, period, type);
  }

  /**
   * Calculate multiple moving averages at once
   */
  calculateMultipleMovingAverages(
    data: PriceData[] | number[],
    periods: number[] = [20, 50, 200],
    type: 'SMA' | 'EMA' = 'SMA',
  ) {
    this.logger.debug(`Calculating multiple ${type}s: ${periods.join(', ')}`);
    return this.movingAverageCalculator.calculateMultiple(data, periods, type);
  }

  /**
   * Calculate support and resistance levels
   */
  calculateSupportResistance(
    data: PriceData[] | number[],
    window: number = 5,
    clusterThreshold: number = 0.02,
  ) {
    this.logger.debug(`Calculating support/resistance with window ${window}`);
    return this.supportResistanceCalculator.calculate(data, window, clusterThreshold);
  }

  /**
   * Calculate Fibonacci retracement levels
   */
  calculateFibonacci(data: PriceData[] | number[], lookbackPeriod?: number) {
    this.logger.debug(`Calculating Fibonacci retracements`);
    return this.fibonacciCalculator.calculate(data, lookbackPeriod);
  }

  /**
   * Calculate Fibonacci extension levels
   */
  calculateFibonacciExtensions(data: PriceData[] | number[], lookbackPeriod?: number) {
    this.logger.debug(`Calculating Fibonacci extensions`);
    return this.fibonacciCalculator.calculateExtensions(data, lookbackPeriod);
  }

  /**
   * Perform comprehensive technical analysis
   * Returns all indicators for a given price dataset
   */
  performComprehensiveAnalysis(data: PriceData[] | number[]) {
    this.logger.log(
      `Performing comprehensive technical analysis on ${Array.isArray(data) ? data.length : 0} data points`,
    );

    try {
      return {
        rsi: this.calculateRSI(data),
        macd: this.calculateMACD(data),
        movingAverages: this.calculateMultipleMovingAverages(data),
        supportResistance: this.calculateSupportResistance(data),
        fibonacci: this.calculateFibonacci(data),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`Failed to perform comprehensive analysis: ${errorMessage}`, errorStack);
      throw error;
    }
  }
}
