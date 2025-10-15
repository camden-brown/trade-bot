# Alpaca Historical Data GraphQL API

This guide shows how to query historical market data through the GraphQL API for technical analysis (RSI, MACD, etc.).

## Available Queries

### 1. alpacaHistoricalData - Flexible Query with Full Parameters

Get historical data with complete control over all parameters.

**Query:**
```graphql
query GetHistoricalData($userId: String!, $input: AlpacaHistoricalBarsInput!) {
  alpacaHistoricalData(userId: $userId, input: $input) {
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
  "userId": "user-123",
  "input": {
    "symbol": "AAPL",
    "timeframe": "1Day",
    "limit": 50,
    "adjustment": "split"
  }
}
```

**Response:**
```json
{
  "data": {
    "alpacaHistoricalData": {
      "symbol": "AAPL",
      "timeframe": "1Day",
      "timestamps": [
        "2024-01-01T00:00:00.000Z",
        "2024-01-02T00:00:00.000Z"
      ],
      "open": [180.50, 181.20],
      "high": [182.30, 183.10],
      "low": [179.80, 180.50],
      "close": [181.00, 182.00],
      "volume": [50000000, 52000000],
      "barCount": 2
    }
  }
}
```

### 2. alpacaRecentData - Simple Recent Bars Query

Get the most recent N bars for a symbol (convenience query).

**Query:**
```graphql
query GetRecentData($userId: String!, $symbol: String!, $timeframe: String!, $barCount: Float) {
  alpacaRecentData(userId: $userId, symbol: $symbol, timeframe: $timeframe, barCount: $barCount) {
    symbol
    timeframe
    timestamps
    close
    volume
    barCount
  }
}
```

**Variables:**
```json
{
  "userId": "user-123",
  "symbol": "TSLA",
  "timeframe": "1Hour",
  "barCount": 24
}
```

**Use Cases:**
- Get last 24 hours of hourly data
- Fetch recent 100 daily bars for quick analysis
- Pull latest 30 minutes of 1-min bars for real-time indicators

### 3. alpacaDataByDateRange - Date Range Query

Get historical data for a specific date range.

**Query:**
```graphql
query GetDataByDateRange(
  $userId: String!
  $symbol: String!
  $timeframe: String!
  $startDate: String!
  $endDate: String!
) {
  alpacaDataByDateRange(
    userId: $userId
    symbol: $symbol
    timeframe: $timeframe
    startDate: $startDate
    endDate: $endDate
  ) {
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
  "userId": "user-123",
  "symbol": "SPY",
  "timeframe": "1Day",
  "startDate": "2024-01-01",
  "endDate": "2024-03-31"
}
```

**Use Cases:**
- Backtesting strategies over specific periods
- Analyzing Q1 performance
- Comparing year-over-year data

## Timeframe Options

Valid values for the `timeframe` parameter:

- **Minutes**: `1Min`, `5Min`, `15Min`, `30Min`
- **Hours**: `1Hour`, `2Hour`, `4Hour`
- **Days**: `1Day`
- **Weeks**: `1Week`
- **Months**: `1Month`

## Data Structure for Technical Indicators

The response format is designed for easy use with technical indicator libraries:

```typescript
// Example: Calculate RSI from closing prices
import { RSI } from 'technicalindicators';

const response = await graphqlQuery(/* ... */);
const closePrices = response.data.alpacaHistoricalData.close;

const rsiValues = RSI.calculate({
  values: closePrices,
  period: 14
});

console.log('Latest RSI:', rsiValues[rsiValues.length - 1]);
```

## Common Patterns

### Pattern 1: Real-Time RSI Monitoring

```graphql
query MonitorRSI($userId: String!, $symbols: [String!]!) {
  data: alpacaRecentData(userId: $userId, symbol: $symbols[0], timeframe: "15Min", barCount: 100) {
    symbol
    close
    timestamps
  }
}
```

Calculate RSI from the returned closing prices and monitor for overbought/oversold conditions.

### Pattern 2: Multi-Timeframe Analysis

Query the same symbol at different timeframes to confirm trends:

```typescript
// Get daily trend
const dailyData = await query({ timeframe: "1Day", limit: 50 });

// Get hourly for entry timing
const hourlyData = await query({ timeframe: "1Hour", limit: 24 });

// Get 15-min for precise entry
const fifteenMinData = await query({ timeframe: "15Min", limit: 100 });
```

### Pattern 3: Historical Backtesting

```graphql
query BacktestStrategy($userId: String!) {
  spy: alpacaDataByDateRange(
    userId: $userId
    symbol: "SPY"
    timeframe: "1Day"
    startDate: "2023-01-01"
    endDate: "2023-12-31"
  ) {
    close
    volume
    timestamps
  }
  
  qqq: alpacaDataByDateRange(
    userId: $userId
    symbol: "QQQ"
    timeframe: "1Day"
    startDate: "2023-01-01"
    endDate: "2023-12-31"
  ) {
    close
    volume
    timestamps
  }
}
```

## Testing in GraphQL Playground

1. Start your API: `npm run start:stonkss-api`
2. Open GraphQL Playground: `http://localhost:3000/graphql`
3. Set up your Alpaca credentials first (see [Alpaca Quick Start](./alpaca-quick-start.md))
4. Run one of the example queries above

## Integration with Discord Bot

Example Discord command to check RSI:

```typescript
// In your Discord bot command handler
async function handleRSICommand(message: Message, symbol: string) {
  const response = await graphqlClient.query({
    query: GET_RECENT_DATA,
    variables: {
      userId: message.author.id,
      symbol: symbol.toUpperCase(),
      timeframe: '1Day',
      barCount: 50
    }
  });
  
  const { close } = response.data.alpacaRecentData;
  const rsi = calculateRSI(close, 14);
  
  await message.reply(`${symbol} RSI(14): ${rsi.toFixed(2)}`);
}
```

## Rate Limits (Free Tier)

- **200 API calls per minute**
- **30 symbols max for websocket streaming**
- Historical data has 15-minute delay on latest bars

Plan your queries accordingly:
- Cache frequently requested data
- Batch multiple symbols when possible
- Use appropriate timeframes (don't fetch 1-min bars for yearly analysis)

## Next Steps

1. **Test the Queries**: Try each query type in GraphQL Playground
2. **Build RSI Calculator**: Create a service that consumes this data
3. **Discord Integration**: Add commands for technical analysis
4. **Caching Layer**: Implement Redis/memory cache for popular symbols

## Related Documentation

- [Alpaca Quick Start](./alpaca-quick-start.md) - Set up your API keys
- [Alpaca Historical Data Guide](./alpaca-historical-data.md) - Service-level API details
- [Alpaca Paper Trading Setup](./alpaca-paper-trading-setup.md) - Configure paper trading
