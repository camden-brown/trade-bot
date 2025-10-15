# 🚀 Alpaca Historical Data - Quick Reference

## GraphQL Queries (Copy & Paste Ready)

### Get Recent Data (Most Common)
```graphql
query GetRecentBars {
  alpacaRecentData(
    userId: "YOUR_USER_ID"
    symbol: "AAPL"
    timeframe: "1Day"
    barCount: 50
  ) {
    symbol
    close
    timestamps
    barCount
  }
}
```

### Get Date Range
```graphql
query GetDateRange {
  alpacaDataByDateRange(
    userId: "YOUR_USER_ID"
    symbol: "AAPL"
    timeframe: "1Day"
    startDate: "2024-01-01"
    endDate: "2024-03-31"
  ) {
    symbol
    open
    high
    low
    close
    volume
  }
}
```

### Full Control Query
```graphql
query GetHistoricalData($input: AlpacaHistoricalBarsInput!) {
  alpacaHistoricalData(userId: "YOUR_USER_ID", input: $input) {
    symbol
    timeframe
    timestamps
    open
    high
    low
    close
    volume
    barCount
  }
}
```

**Variables:**
```json
{
  "input": {
    "symbol": "AAPL",
    "timeframe": "1Hour",
    "limit": 100
  }
}
```

## Service Methods (TypeScript)

### Recent Data
```typescript
const data = await this.alpacaApi.getRecentHistoricalData(
  userId,
  'AAPL',
  AlpacaTimeframe.ONE_DAY,
  50
);
// Returns: { symbol, timeframe, timestamps, open, high, low, close, volume, barCount }
```

### Date Range
```typescript
const data = await this.alpacaApi.getHistoricalDataByDateRange(
  userId,
  'AAPL',
  AlpacaTimeframe.ONE_DAY,
  new Date('2024-01-01'),
  new Date('2024-03-31')
);
```

### Full Parameters
```typescript
const data = await this.alpacaApi.getHistoricalDataForAnalysis(userId, {
  symbol: 'AAPL',
  timeframe: AlpacaTimeframe.ONE_HOUR,
  limit: 100,
  adjustment: 'split'
});
```

## Timeframe Values

| Value | Description |
|-------|-------------|
| `1Min` | 1-minute bars |
| `5Min` | 5-minute bars |
| `15Min` | 15-minute bars |
| `30Min` | 30-minute bars |
| `1Hour` | 1-hour bars |
| `2Hour` | 2-hour bars |
| `4Hour` | 4-hour bars |
| `1Day` | Daily bars |
| `1Week` | Weekly bars |
| `1Month` | Monthly bars |

## TypeScript Enum
```typescript
import { AlpacaTimeframe } from './interfaces/alpaca.interface';

AlpacaTimeframe.ONE_MIN
AlpacaTimeframe.FIVE_MIN
AlpacaTimeframe.FIFTEEN_MIN
AlpacaTimeframe.THIRTY_MIN
AlpacaTimeframe.ONE_HOUR
AlpacaTimeframe.TWO_HOUR
AlpacaTimeframe.FOUR_HOUR
AlpacaTimeframe.ONE_DAY
AlpacaTimeframe.ONE_WEEK
AlpacaTimeframe.ONE_MONTH
```

## RSI Calculation Example

```typescript
import { RSI } from 'technicalindicators';

async calculateRSI(userId: string, symbol: string): Promise<number> {
  // Get 64 bars (50 for warmup + 14 for RSI calculation)
  const data = await this.alpacaApi.getRecentHistoricalData(
    userId,
    symbol,
    AlpacaTimeframe.ONE_DAY,
    64
  );
  
  // Calculate RSI
  const rsiValues = RSI.calculate({
    values: data.close,
    period: 14
  });
  
  // Return latest RSI
  return rsiValues[rsiValues.length - 1];
}
```

## Common Patterns

### Multi-Symbol Scan
```typescript
const symbols = ['AAPL', 'MSFT', 'GOOGL', 'TSLA'];
const results = await Promise.all(
  symbols.map(symbol => 
    this.alpacaApi.getRecentHistoricalData(userId, symbol, AlpacaTimeframe.ONE_DAY, 50)
  )
);
```

### Multi-Timeframe Analysis
```typescript
const [daily, hourly, fifteenMin] = await Promise.all([
  this.alpacaApi.getRecentHistoricalData(userId, 'AAPL', AlpacaTimeframe.ONE_DAY, 50),
  this.alpacaApi.getRecentHistoricalData(userId, 'AAPL', AlpacaTimeframe.ONE_HOUR, 24),
  this.alpacaApi.getRecentHistoricalData(userId, 'AAPL', AlpacaTimeframe.FIFTEEN_MIN, 100)
]);
```

### Discord Bot Integration
```typescript
@Command('rsi')
async handleRSI(message: Message, args: string[]) {
  const symbol = args[0]?.toUpperCase();
  if (!symbol) {
    return message.reply('Usage: !rsi SYMBOL');
  }
  
  try {
    const data = await this.alpacaApi.getRecentHistoricalData(
      message.author.id,
      symbol,
      AlpacaTimeframe.ONE_DAY,
      50
    );
    
    const rsi = this.calculateRSI(data.close);
    const signal = rsi > 70 ? '🔴 Overbought' : rsi < 30 ? '🟢 Oversold' : '🟡 Neutral';
    
    return message.reply(`**${symbol}** RSI(14): ${rsi.toFixed(2)} ${signal}`);
  } catch (error) {
    return message.reply('Failed to fetch data. Ensure your Alpaca credentials are set up.');
  }
}
```

## Rate Limits (Free Tier)

- **200 API calls per minute**
- **30 symbols** for websocket streaming
- **15-minute delay** on latest data

## Response Structure

```typescript
interface AlpacaHistoricalData {
  symbol: string;
  timeframe: string;
  timestamps: Date[];        // ISO 8601 strings in GraphQL
  open: number[];
  high: number[];
  low: number[];
  close: number[];           // ← Use this for RSI
  volume: number[];
  barCount: number;
}
```

## Error Handling

```typescript
try {
  const data = await this.alpacaApi.getRecentHistoricalData(...);
} catch (error) {
  if (error.response?.status === 401) {
    // Invalid credentials
  } else if (error.response?.status === 422) {
    // Invalid parameters (bad symbol, timeframe, etc.)
  } else if (error.response?.status === 429) {
    // Rate limit exceeded
  } else {
    // Other error
  }
}
```

## Testing Commands

```bash
# Start API
npm run start:stonkss-api

# Open GraphQL Playground
# Navigate to: http://localhost:3000/graphql

# Lint check
npm run lint
```

## Installation (Technical Indicators)

```bash
npm install technicalindicators
npm install -D @types/technicalindicators
```

## Next Steps

1. ✅ Test queries in GraphQL Playground
2. ⏭️ Build RSI calculator service
3. ⏭️ Add Discord commands
4. ⏭️ Implement caching layer
5. ⏭️ Build trading scanner

## Documentation Links

- [Complete Implementation Summary](./alpaca-historical-complete.md)
- [Service Layer Guide](./alpaca-historical-data.md)
- [GraphQL API Guide](./alpaca-graphql-historical-data.md)
- [Quick Start](./alpaca-quick-start.md)
