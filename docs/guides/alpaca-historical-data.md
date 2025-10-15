# Alpaca Historical Data Guide

This guide explains how to fetch and use historical market data from Alpaca for technical analysis and strategy backtesting.

## Overview

Alpaca provides historical market data (OHLCV - Open, High, Low, Close, Volume) that can be used for:
- Technical indicator calculation (RSI, MACD, etc.)
- Strategy backtesting
- Historical analysis
- Chart generation

## Free Tier Features

With Alpaca's **free Basic plan**, you get:
- ✅ 7+ years of historical data (since 2016)
- ✅ 200 API calls per minute
- ✅ Multiple timeframes (1Min to 1Month)
- ⚠️ Latest 15 minutes are delayed (real-time requires paid plan)
- ✅ IEX exchange data

## Available Methods

### 1. `getHistoricalBars()`

Fetch raw bar data with full control over parameters.

```typescript
const barsResponse = await alpacaApiService.getHistoricalBars(userId, {
  symbol: 'AAPL',
  timeframe: '1Day',
  start: '2024-01-01T00:00:00Z',
  end: '2024-12-31T23:59:59Z',
  limit: 1000,
  adjustment: 'split', // Adjust for stock splits
  feed: 'iex', // IEX feed (free tier)
});

// Response format:
// {
//   bars: {
//     'AAPL': [
//       { t: '2024-01-01T...', o: 150.0, h: 152.0, l: 149.0, c: 151.0, v: 1000000 },
//       ...
//     ]
//   }
// }
```

### 2. `getHistoricalDataForAnalysis()`

Get data formatted for technical analysis - returns arrays suitable for indicator libraries.

```typescript
const historicalData = await alpacaApiService.getHistoricalDataForAnalysis(userId, {
  symbol: 'AAPL',
  timeframe: '1Day',
  limit: 100,
});

// Response format:
// {
//   symbol: 'AAPL',
//   timeframe: '1Day',
//   timestamps: [Date, Date, ...],
//   open: [150.0, 151.0, ...],
//   high: [152.0, 153.0, ...],
//   low: [149.0, 150.0, ...],
//   close: [151.0, 152.0, ...],
//   volume: [1000000, 1100000, ...],
//   barCount: 100
// }
```

### 3. `getRecentHistoricalData()`

Convenience method to fetch the most recent N bars.

```typescript
// Get last 30 days of daily data
const recentData = await alpacaApiService.getRecentHistoricalData(
  userId,
  'AAPL',
  '1Day',
  30 // number of bars
);
```

### 4. `getHistoricalDataByDateRange()`

Fetch data for a specific date range.

```typescript
const data = await alpacaApiService.getHistoricalDataByDateRange(
  userId,
  'AAPL',
  '1Day',
  new Date('2024-01-01'),
  new Date('2024-12-31')
);
```

## Timeframes

Available timeframes:
- **Intraday**: `'1Min'`, `'5Min'`, `'15Min'`, `'30Min'`, `'1Hour'`, `'2Hour'`, `'4Hour'`
- **Daily+**: `'1Day'`, `'1Week'`, `'1Month'`

## Calculating Technical Indicators

### Example: Calculate RSI (Relative Strength Index)

```typescript
import { RSI } from 'technicalindicators';

// 1. Fetch historical data
const historicalData = await alpacaApiService.getRecentHistoricalData(
  userId,
  'AAPL',
  '1Day',
  30 // RSI typically uses 14 periods, fetch extra for accuracy
);

// 2. Calculate RSI
const rsiValues = RSI.calculate({
  values: historicalData.close,
  period: 14
});

// 3. Get the latest RSI value
const currentRSI = rsiValues[rsiValues.length - 1];

console.log(`Current RSI for AAPL: ${currentRSI}`);
// RSI < 30 = oversold
// RSI > 70 = overbought
```

### Example: Calculate Multiple Indicators

```typescript
import { RSI, MACD, SMA } from 'technicalindicators';

const historicalData = await alpacaApiService.getRecentHistoricalData(
  userId,
  'TSLA',
  '1Day',
  100
);

// RSI
const rsi = RSI.calculate({
  values: historicalData.close,
  period: 14
});

// MACD
const macd = MACD.calculate({
  values: historicalData.close,
  fastPeriod: 12,
  slowPeriod: 26,
  signalPeriod: 9,
  SimpleMAOscillator: false,
  SimpleMASignal: false
});

// Simple Moving Average
const sma = SMA.calculate({
  period: 20,
  values: historicalData.close
});
```

## Best Practices

### 1. Request Only What You Need

```typescript
// ✅ Good - specific date range
const data = await alpacaApiService.getHistoricalDataByDateRange(
  userId,
  'AAPL',
  '1Day',
  '2024-01-01',
  '2024-12-31'
);

// ❌ Bad - fetching maximum without need
const data = await alpacaApiService.getHistoricalDataForAnalysis(userId, {
  symbol: 'AAPL',
  timeframe: '1Day',
  limit: 10000 // Don't request max if you don't need it
});
```

### 2. Choose Appropriate Timeframes

- **For RSI/MACD**: Daily (`'1Day'`) is common
- **For intraday trading**: `'5Min'` or `'15Min'`
- **For long-term analysis**: `'1Week'` or `'1Month'`

### 3. Handle Missing Data

```typescript
const historicalData = await alpacaApiService.getRecentHistoricalData(
  userId,
  'AAPL',
  '1Day',
  30
);

if (historicalData.barCount < 14) {
  throw new Error('Insufficient data for RSI calculation (need at least 14 bars)');
}
```

### 4. Cache Historical Data

Historical data doesn't change, so consider caching it:

```typescript
// Cache daily bars to avoid repeated API calls
const cacheKey = `alpaca:${symbol}:${timeframe}:${startDate}:${endDate}`;
let data = cache.get(cacheKey);

if (!data) {
  data = await alpacaApiService.getHistoricalDataByDateRange(
    userId,
    symbol,
    timeframe,
    startDate,
    endDate
  );
  cache.set(cacheKey, data, 3600); // Cache for 1 hour
}
```

## Rate Limits

- **Free Tier**: 200 API calls per minute
- **Paid Tier**: 10,000 API calls per minute

Each call to historical bars endpoints counts as one API call.

## Data Adjustments

The `adjustment` parameter controls how historical data is adjusted for corporate actions:

- `'raw'` - No adjustments
- `'split'` - Adjust for stock splits (default)
- `'dividend'` - Adjust for dividends
- `'all'` - Adjust for both splits and dividends

For most technical analysis, `'split'` adjustment is recommended.

## Common Use Cases

### 1. Strategy Backtesting

```typescript
// Fetch 1 year of daily data
const data = await alpacaApiService.getHistoricalDataByDateRange(
  userId,
  'SPY',
  '1Day',
  new Date('2024-01-01'),
  new Date('2024-12-31')
);

// Implement your strategy logic
for (let i = 14; i < data.close.length; i++) {
  const rsi = calculateRSI(data.close.slice(i - 14, i));
  if (rsi < 30) {
    console.log(`Buy signal on ${data.timestamps[i]}`);
  }
}
```

### 2. Real-Time Indicator Updates

```typescript
// Fetch recent data + current snapshot
const historicalData = await alpacaApiService.getRecentHistoricalData(
  userId,
  'AAPL',
  '1Day',
  30
);

const snapshot = await alpacaApiService.getSnapshot(userId, 'AAPL');

// Combine for real-time indicator
const allPrices = [...historicalData.close, snapshot.latestTrade.price];
const currentRSI = RSI.calculate({
  values: allPrices,
  period: 14
}).pop();
```

### 3. Multi-Symbol Analysis

```typescript
const symbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN'];

const analyses = await Promise.all(
  symbols.map(async (symbol) => {
    const data = await alpacaApiService.getRecentHistoricalData(
      userId,
      symbol,
      '1Day',
      30
    );
    
    const rsi = RSI.calculate({
      values: data.close,
      period: 14
    }).pop();
    
    return { symbol, rsi };
  })
);

// Find oversold stocks
const oversold = analyses.filter(a => a.rsi < 30);
```

## Troubleshooting

### "No historical data found"

- Symbol might be invalid
- Date range might be outside available data (Alpaca has data since 2016)
- Market might have been closed for the entire period

### "Rate limit exceeded"

- You've exceeded 200 calls/minute on free tier
- Implement rate limiting or caching
- Consider upgrading to paid tier

### "Latest 15 minutes not available"

- Free tier has 15-minute delay
- Use `getSnapshot()` for most recent data (not historical bars)
- Upgrade to paid tier for real-time historical data

## Next Steps

- See [alpaca-quick-start.md](./alpaca-quick-start.md) for basic setup
- Install technical indicator library: `npm install technicalindicators`
- Check out the scanner system for automated indicator calculation
