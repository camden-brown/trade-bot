# Strategy Market Data Integration with Alpaca

## Current Situation

### Problem
The strategy module has its own `MarketData` interface that includes:
- Current price, volume
- **Technical indicators** (RSI, MACD, Moving Averages)
- 52-week highs/lows

However, Alpaca provides:
- Raw OHLCV data (`AlpacaHistoricalData`)
- Not pre-calculated indicators

**Result**: There's a gap between what the strategy needs and what Alpaca provides.

## Recommended Solution: Create Market Data Service

**Don't duplicate** - instead, create a **bridge service** that:
1. Fetches raw data from Alpaca
2. Calculates technical indicators
3. Transforms to `MarketData` interface

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Strategy Module                           │
│  StrategyEvaluationService                                   │
│    ↓ (needs MarketData)                                      │
│  MarketDataService  ← NEW SERVICE                            │
│    ↓                                                          │
│  ┌──────────────────┬─────────────────────────────────────┐ │
│  │ AlpacaApiService │ TechnicalIndicatorService (NEW)     │ │
│  │ (OHLCV data)     │ (Calculate RSI, MACD, MA)          │ │
│  └──────────────────┴─────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Benefits

✅ **Keep `MarketData` Interface** - It's a good abstraction for strategy logic
✅ **Reuse Alpaca Data** - Don't duplicate data fetching
✅ **Calculate Indicators** - Transform raw data to strategy needs
✅ **Broker-Agnostic** - Could support Schwab, Finnhub later
✅ **Testable** - Mock `MarketDataService` in strategy tests

## Implementation Plan

### 1. Create Technical Indicator Service

**Location**: `src/strategy/services/technical-indicator.service.ts`

```typescript
@Injectable()
export class TechnicalIndicatorService {
  /**
   * Calculate RSI from closing prices
   * @param closes - Array of closing prices (most recent last)
   * @param period - RSI period (default: 14)
   */
  calculateRSI(closes: number[], period: number = 14): number {
    // Use technicalindicators library
    // npm install technicalindicators
    const RSI = require('technicalindicators').RSI;
    
    const rsiValues = RSI.calculate({
      values: closes,
      period: period
    });
    
    return rsiValues[rsiValues.length - 1];
  }

  /**
   * Calculate MACD from closing prices
   */
  calculateMACD(closes: number[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
    const MACD = require('technicalindicators').MACD;
    
    const macdValues = MACD.calculate({
      values: closes,
      fastPeriod,
      slowPeriod,
      signalPeriod,
      SimpleMAOscillator: false,
      SimpleMASignal: false
    });
    
    const latest = macdValues[macdValues.length - 1];
    return {
      value: latest.MACD,
      signal: latest.signal,
      histogram: latest.histogram
    };
  }

  /**
   * Calculate Simple Moving Average
   */
  calculateSMA(closes: number[], period: number): number {
    const SMA = require('technicalindicators').SMA;
    
    const smaValues = SMA.calculate({
      values: closes,
      period: period
    });
    
    return smaValues[smaValues.length - 1];
  }

  /**
   * Calculate multiple SMAs at once
   */
  calculateMultipleSMAs(closes: number[], periods: number[]): Record<number, number> {
    return periods.reduce((acc, period) => {
      acc[period] = this.calculateSMA(closes, period);
      return acc;
    }, {} as Record<number, number>);
  }
}
```

### 2. Create Market Data Service

**Location**: `src/strategy/services/market-data.service.ts`

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { AlpacaApiService } from '../../alpaca/alpaca-api.service';
import { AlpacaTimeframe } from '../../alpaca/interfaces/alpaca.interface';
import { TechnicalIndicatorService } from './technical-indicator.service';
import { MarketData } from '../interfaces';

/**
 * Service for fetching and transforming market data for strategy evaluation.
 * 
 * Bridges the gap between raw broker data (Alpaca) and the MarketData
 * interface required by trading strategies.
 */
@Injectable()
export class MarketDataService {
  private readonly logger = new Logger(MarketDataService.name);

  constructor(
    private readonly alpacaApi: AlpacaApiService,
    private readonly indicators: TechnicalIndicatorService,
  ) {}

  /**
   * Get market data for strategy evaluation.
   * 
   * Fetches historical data from Alpaca, calculates technical indicators,
   * and returns structured MarketData object.
   * 
   * @param userId - User identifier
   * @param symbol - Stock symbol
   * @param options - Configuration for data fetching
   */
  async getMarketData(
    userId: string,
    symbol: string,
    options?: {
      rsiPeriod?: number;        // Default: 14
      macdConfig?: {             // MACD periods
        fast?: number;           // Default: 12
        slow?: number;           // Default: 26
        signal?: number;         // Default: 9
      };
      movingAveragePeriods?: number[]; // e.g., [20, 50, 200]
      lookbackDays?: number;     // How many days of data to fetch (default: 100)
    },
  ): Promise<MarketData> {
    const {
      rsiPeriod = 14,
      macdConfig = {},
      movingAveragePeriods = [20, 50, 200],
      lookbackDays = 100,
    } = options || {};

    try {
      // Fetch historical data from Alpaca
      // Need extra bars for indicator warmup (50+ bars for longer MAs)
      const barsNeeded = Math.max(
        lookbackDays,
        rsiPeriod + 50,
        Math.max(...movingAveragePeriods, 0) + 10,
      );

      const historicalData = await this.alpacaApi.getRecentHistoricalData(
        userId,
        symbol,
        AlpacaTimeframe.ONE_DAY,
        barsNeeded,
      );

      if (historicalData.close.length === 0) {
        throw new Error(`No historical data available for ${symbol}`);
      }

      // Calculate technical indicators
      const rsi = this.indicators.calculateRSI(historicalData.close, rsiPeriod);
      
      const macd = this.indicators.calculateMACD(
        historicalData.close,
        macdConfig.fast,
        macdConfig.slow,
        macdConfig.signal,
      );

      const movingAverages = this.indicators.calculateMultipleSMAs(
        historicalData.close,
        movingAveragePeriods,
      );

      // Get current price (latest close)
      const currentPrice = historicalData.close[historicalData.close.length - 1];
      
      // Get previous close (day before)
      const previousClose = historicalData.close.length > 1 
        ? historicalData.close[historicalData.close.length - 2] 
        : undefined;

      // Calculate 52-week high/low (252 trading days = ~1 year)
      const yearOfPrices = historicalData.high.slice(-252);
      const high52Week = Math.max(...yearOfPrices);
      
      const yearOfLows = historicalData.low.slice(-252);
      const low52Week = Math.min(...yearOfLows);

      // Get current volume (latest bar)
      const volume = historicalData.volume[historicalData.volume.length - 1];
      
      // Calculate average volume (last 30 days)
      const recentVolumes = historicalData.volume.slice(-30);
      const averageVolume = recentVolumes.reduce((a, b) => a + b, 0) / recentVolumes.length;

      // Construct MarketData object
      const marketData: MarketData = {
        symbol,
        currentPrice,
        previousClose,
        volume,
        averageVolume,
        rsi,
        macd,
        movingAverages,
        high52Week,
        low52Week,
        timestamp: new Date(),
      };

      this.logger.debug(`Fetched market data for ${symbol}: RSI=${rsi.toFixed(2)}, Price=${currentPrice}`);

      return marketData;
    } catch (error) {
      this.logger.error(`Failed to fetch market data for ${symbol}`, error);
      throw error;
    }
  }

  /**
   * Get market data for multiple symbols (batch operation).
   */
  async getMarketDataBatch(
    userId: string,
    symbols: string[],
    options?: Parameters<typeof this.getMarketData>[2],
  ): Promise<Map<string, MarketData>> {
    const results = await Promise.allSettled(
      symbols.map(symbol => this.getMarketData(userId, symbol, options))
    );

    const marketDataMap = new Map<string, MarketData>();

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        marketDataMap.set(symbols[index], result.value);
      } else {
        this.logger.warn(`Failed to fetch data for ${symbols[index]}:`, result.reason);
      }
    });

    return marketDataMap;
  }
}
```

### 3. Update Strategy Module

**File**: `src/strategy/strategy.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlpacaModule } from '../alpaca/alpaca.module'; // Import Alpaca module
import {
  TradingStrategy,
  StrategyEntryCondition,
  StrategyExitCondition,
} from './entities';
import {
  StrategyEvaluationService,
  StrategyConditionEvaluationService,
  EntryConditionEvaluator,
  ExitConditionEvaluator,
  MarketDataService,              // NEW
  TechnicalIndicatorService,      // NEW
  // ... other services
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TradingStrategy,
      StrategyEntryCondition,
      StrategyExitCondition,
    ]),
    AlpacaModule, // Import Alpaca module to use AlpacaApiService
  ],
  providers: [
    StrategyEvaluationService,
    StrategyConditionEvaluationService,
    EntryConditionEvaluator,
    ExitConditionEvaluator,
    MarketDataService,              // NEW
    TechnicalIndicatorService,      // NEW
    // ... other services
  ],
  exports: [
    StrategyEvaluationService,
    MarketDataService,              // NEW - Export for use in Scanner
  ],
})
export class StrategyModule {}
```

### 4. Install Technical Indicators Library

```bash
npm install technicalindicators
npm install -D @types/technicalindicators
```

## Usage Example

### In Scanner Service

```typescript
import { MarketDataService } from '../strategy/services/market-data.service';

@Injectable()
export class ScannerService {
  constructor(
    private readonly marketDataService: MarketDataService,
    private readonly strategyEvaluation: StrategyEvaluationService,
  ) {}

  async scanSymbol(userId: string, symbol: string): Promise<void> {
    // Fetch market data with indicators calculated
    const marketData = await this.marketDataService.getMarketData(userId, symbol, {
      rsiPeriod: 14,
      movingAveragePeriods: [20, 50, 200],
      lookbackDays: 100,
    });

    // Evaluate strategies using market data
    const entrySignals = await this.strategyEvaluation.findEntryOpportunities(marketData);
    
    if (entrySignals.length > 0) {
      this.logger.log(`Found ${entrySignals.length} entry signals for ${symbol}`);
    }
  }

  async scanMultipleSymbols(userId: string, symbols: string[]): Promise<void> {
    // Batch fetch market data for all symbols
    const marketDataMap = await this.marketDataService.getMarketDataBatch(
      userId,
      symbols,
      {
        rsiPeriod: 14,
        movingAveragePeriods: [20, 50],
      }
    );

    // Evaluate each symbol
    for (const [symbol, marketData] of marketDataMap) {
      const signals = await this.strategyEvaluation.findEntryOpportunities(marketData);
      // Handle signals...
    }
  }
}
```

## Benefits of This Approach

### ✅ Clean Separation of Concerns
- **Alpaca**: Raw OHLCV data fetching
- **TechnicalIndicatorService**: Indicator calculations (reusable)
- **MarketDataService**: Orchestration and transformation
- **Strategy**: Business logic using clean `MarketData` interface

### ✅ Broker-Agnostic Strategy Layer
```typescript
// Strategy code doesn't know about Alpaca
async evaluateEntry(strategyId: string, marketData: MarketData) {
  // Works with any broker - just needs MarketData
  if (marketData.rsi < 30) {
    return { signal: 'BUY', confidence: 85 };
  }
}
```

### ✅ Easy Testing
```typescript
// Mock MarketDataService in tests
const mockMarketData: MarketData = {
  symbol: 'AAPL',
  currentPrice: 150,
  rsi: 28,  // Oversold
  // ... other fields
};

// Test strategy without hitting Alpaca API
const result = await strategyEvaluation.evaluateEntry(strategyId, mockMarketData);
```

### ✅ Flexible Configuration
```typescript
// Different strategies can request different indicators
await marketDataService.getMarketData(userId, 'AAPL', {
  rsiPeriod: 21,                    // Custom RSI period
  movingAveragePeriods: [10, 30],   // Only these MAs
  lookbackDays: 60,                 // Less data for faster calc
});
```

### ✅ Performance Optimization
```typescript
// Batch fetch for scanner (parallel requests)
const marketDataMap = await marketDataService.getMarketDataBatch(
  userId,
  ['AAPL', 'MSFT', 'GOOGL', 'TSLA'],
);
```

## Alternative Approaches (Not Recommended)

### ❌ Duplicate Data Fetching
```typescript
// DON'T: Create separate historical data fetching in strategy module
class StrategyDataService {
  async getHistoricalData() {
    // Duplicates Alpaca logic - bad!
  }
}
```

### ❌ Remove MarketData Interface
```typescript
// DON'T: Make strategies depend on Alpaca types
async evaluateEntry(strategyId: string, alpacaData: AlpacaHistoricalData) {
  // Now strategies are coupled to Alpaca - bad!
}
```

### ❌ Calculate Indicators in Strategy
```typescript
// DON'T: Embed calculation logic in strategy evaluation
async evaluateEntry(strategyId: string, closes: number[]) {
  const rsi = this.calculateRSI(closes); // Wrong layer!
}
```

## Migration Path

1. ✅ **Create new services** (no breaking changes)
   - `TechnicalIndicatorService`
   - `MarketDataService`

2. ✅ **Update StrategyModule** to import `AlpacaModule`

3. ✅ **Update existing code** to use `MarketDataService`
   - Scanner service
   - Any direct strategy evaluation calls

4. ✅ **Add tests** for indicator calculations

5. ✅ **Document** the new pattern in architecture docs

## Summary

**Keep the `MarketData` interface** - it's a good abstraction that makes strategies broker-agnostic and testable.

**Create a bridge service** (`MarketDataService`) that:
- Fetches raw data from Alpaca
- Calculates technical indicators
- Transforms to `MarketData` interface

This provides:
- Clean architecture
- Reusable components
- Testable strategies
- Broker independence
- Performance optimization opportunities

The `MarketData` interface serves as a **domain boundary** between market data providers (Alpaca) and trading strategy logic. This is good design!
