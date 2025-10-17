import { Module } from '@nestjs/common';
import { TechnicalAnalysisService } from './technical-analysis.service';
import {
  RSICalculator,
  MACDCalculator,
  MovingAverageCalculator,
  SupportResistanceCalculator,
  FibonacciCalculator,
} from './calculators';

/**
 * Technical Analysis Module
 * 
 * Provides technical indicator calculations for trading strategies.
 * Includes RSI, MACD, Moving Averages, Support/Resistance, and Fibonacci.
 */
@Module({
  providers: [
    TechnicalAnalysisService,
    RSICalculator,
    MACDCalculator,
    MovingAverageCalculator,
    SupportResistanceCalculator,
    FibonacciCalculator,
  ],
  exports: [TechnicalAnalysisService],
})
export class TechnicalAnalysisModule {}
