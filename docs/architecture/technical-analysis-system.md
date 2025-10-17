# Technical Analysis System

## Overview

Custom-built technical analysis system with modular calculator architecture. No external dependencies - all calculations implemented from scratch with clean abstractions.

## Architecture

```
strategy/technical-analysis/
├── calculators/           # Individual indicator calculators
│   ├── rsi.calculator.ts
│   ├── macd.calculator.ts
│   ├── moving-average.calculator.ts
│   ├── support-resistance.calculator.ts
│   ├── fibonacci.calculator.ts
│   └── index.ts          # Barrel export
├── interfaces/           # TypeScript interfaces
│   └── indicator-types.interface.ts
├── utils/               # Calculation utilities
│   └── calculation.utils.ts
├── examples/            # Usage examples
│   └── usage-examples.ts
├── technical-analysis.service.ts  # Main orchestration service
├── technical-analysis.module.ts   # NestJS module
└── index.ts            # Module exports
```

## Features

### 1. RSI (Relative Strength Index)
- **Purpose**: Measures momentum by comparing recent gains to losses
- **Range**: 0-100
- **Signals**: 
  - Above 70: Overbought
  - Below 30: Oversold
- **Default Period**: 14
- **Method**: Wilder's smoothing

### 2. MACD (Moving Average Convergence Divergence)
- **Purpose**: Trend-following momentum indicator
- **Components**:
  - MACD Line: 12-EMA - 26-EMA
  - Signal Line: 9-EMA of MACD Line
  - Histogram: MACD Line - Signal Line
- **Signals**:
  - Bullish Crossover: MACD crosses above signal
  - Bearish Crossover: MACD crosses below signal

### 3. Moving Averages
- **Types**: SMA (Simple), EMA (Exponential)
- **Common Periods**: 20, 50, 200 days
- **Usage**: Trend identification, support/resistance

### 4. Support & Resistance Levels
- **Method**: Local maxima/minima detection with clustering
- **Features**:
  - Automatic level clustering (reduces noise)
  - Nearest level identification
  - Configurable window size and cluster threshold

### 5. Fibonacci Retracements
- **Purpose**: Identify potential support/resistance during pullbacks
- **Levels**: 0%, 23.6%, 38.2%, 50%, 61.8%, 78.6%, 100%
- **Extensions**: 127.2%, 161.8%, 200%, 261.8%
- **Method**: Based on swing high/low

## Calculation Utilities

### Core Functions (`calculation.utils.ts`)

```typescript
calculateSMA(data: number[], period: number): number[]
calculateEMA(data: number[], period: number): number[]
calculateGainsAndLosses(prices: number[]): { gains, losses }
findLocalMaxima(prices: number[], window: number): number[]
findLocalMinima(prices: number[], window: number): number[]
roundTo(value: number, decimals: number): number
```

## Usage

### Basic Usage (Individual Calculators)

```typescript
import { RSICalculator, MACDCalculator } from './calculators';

const rsiCalc = new RSICalculator();
const rsi = rsiCalc.calculate(priceData, 14);
console.log(rsi.current); // Current RSI value
console.log(rsi.isOverbought); // Boolean flag

const macdCalc = new MACDCalculator();
const macd = macdCalc.calculate(priceData);
console.log(macd.current.macd);
console.log(macd.bullishCrossover);
```

### Service Usage (Recommended)

```typescript
import { TechnicalAnalysisService } from './technical-analysis.service';

// Inject service in your module
constructor(private readonly technicalAnalysis: TechnicalAnalysisService) {}

// Use service methods
const rsi = this.technicalAnalysis.calculateRSI(priceData);
const macd = this.technicalAnalysis.calculateMACD(priceData);
const mas = this.technicalAnalysis.calculateMultipleMovingAverages(priceData, [20, 50, 200]);

// Comprehensive analysis (all indicators at once)
const analysis = this.technicalAnalysis.performComprehensiveAnalysis(priceData);
```

### Price Data Formats

Both formats supported:

```typescript
// Full OHLCV format
interface PriceData {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Simple closing prices
const closingPrices: number[] = [100, 103, 101, 102, 105];
```

## Module Integration

Import `TechnicalAnalysisModule` into your feature module:

```typescript
import { TechnicalAnalysisModule } from './technical-analysis';

@Module({
  imports: [TechnicalAnalysisModule],
  // ...
})
export class StrategyModule {}
```

## Design Principles

### 1. Modular Architecture
- Each indicator is a separate calculator class
- Implements `TechnicalIndicator` interface
- Single responsibility principle

### 2. Clean Abstractions
- Reusable utility functions
- Type-safe interfaces
- No external dependencies

### 3. Flexible Input
- Accepts both `PriceData[]` and `number[]`
- Configurable parameters with sensible defaults
- Auto-extraction of closing prices from OHLCV data

### 4. Comprehensive Output
- Current values + historical arrays
- Boolean flags for common conditions
- Crossover detection

### 5. NestJS Integration
- Injectable services
- Dependency injection ready
- Logger integration
- Module-based organization

## Testing Strategy

See `examples/usage-examples.ts` for:
- RSI calculation examples
- MACD calculation examples
- Moving average examples
- Support/resistance examples
- Fibonacci examples
- Simple price array examples

Run examples:
```typescript
import { runExamples } from './examples/usage-examples';
runExamples();
```

## Next Steps

### Integration with Scanner System
1. Import `TechnicalAnalysisModule` into `ScannerModule`
2. Inject `TechnicalAnalysisService` into scanner service
3. Fetch historical data from Alpaca
4. Run technical analysis on fetched data
5. Pass results to LLM for interpretation

### Example Integration

```typescript
// In scanner service
async analyzeSymbol(symbol: string) {
  // 1. Fetch historical data from Alpaca
  const historicalData = await this.alpacaApi.getHistoricalData(symbol);
  
  // 2. Transform to PriceData format
  const priceData = this.transformAlpacaData(historicalData);
  
  // 3. Run technical analysis
  const analysis = await this.technicalAnalysis.performComprehensiveAnalysis(priceData);
  
  // 4. Pass to LLM for interpretation
  const recommendation = await this.llm.analyzeWithContext(symbol, analysis);
  
  return recommendation;
}
```

## Performance Notes

- **RSI**: O(n) with Wilder's smoothing
- **MACD**: O(n) with two EMA calculations
- **Moving Averages**: O(n*p) where p is period
- **Support/Resistance**: O(n*w) where w is window
- **Fibonacci**: O(n) single pass

All calculators are optimized for sequential price data processing.

## References

- RSI: J. Welles Wilder Jr., "New Concepts in Technical Trading Systems" (1978)
- MACD: Gerald Appel (1979)
- Moving Averages: Standard technical analysis
- Fibonacci: Leonardo Fibonacci sequence applied to trading
