# Trading Scanner System

## Overview

The scanner system provides a flexible way for users to monitor multiple stocks against their trading strategies, receiving real-time alerts when conditions are met.

## Entity Relationship

```
User
 ├─ TradingStrategy (1:many)
 │   └─ Scanner (1:many)
 │       └─ ScannerSymbol (1:many)
 │
 └─ Scanner (1:many) [direct ownership]
```

## Entities

### 1. TradingStrategy
Defines the rules, risk parameters, and AI behavior for trading decisions.

### 2. Scanner
A named collection that monitors multiple symbols using a specific strategy.

**Key Features:**
- Links to one `TradingStrategy`
- Contains many `ScannerSymbol` entries
- Configurable scan frequency
- Alert settings (email, push, Discord, SMS)
- Performance tracking

### 3. ScannerSymbol (Join Table)
Individual stock symbol monitored within a scanner.

**Key Features:**
- Unique (scannerId, symbol) pairs
- Per-symbol status tracking
- Signal history
- Last known price/volume data
- Individual enable/disable

## Example Use Cases

### Use Case 1: Multiple Scanners, One Strategy

```typescript
// User has one strategy
const dayTradingStrategy = {
  name: "Aggressive Day Trading",
  riskTolerance: "aggressive",
  tradingStyle: "day_trading",
  stopLossPercentage: 2.00,
  // ... other settings
};

// But multiple scanners using that strategy
const techScanner = {
  name: "Tech Stocks",
  strategyId: dayTradingStrategy.id,
  cronExpression: "* * * * *", // Every minute
  symbols: [
    { symbol: "AAPL" },
    { symbol: "MSFT" },
    { symbol: "GOOGL" },
  ]
};

const energyScanner = {
  name: "Energy Sector",
  strategyId: dayTradingStrategy.id,
  cronExpression: "*/5 * * * *", // Every 5 minutes
  symbols: [
    { symbol: "XOM" },
    { symbol: "CVX" },
  ]
};
```

### Use Case 2: Same Symbol, Different Strategies

```typescript
// Watch AAPL with conservative strategy
const longTermScanner = {
  name: "AAPL Long Term",
  strategyId: conservativeStrategy.id,
  cronExpression: "0 0 * * *", // Daily at midnight
  symbols: [{ symbol: "AAPL" }]
};

// Watch AAPL with aggressive strategy  
const dayTradeScanner = {
  name: "AAPL Day Trading",
  strategyId: aggressiveStrategy.id,
  cronExpression: "* * * * *", // Every minute
  symbols: [{ symbol: "AAPL" }]
};
```

### Use Case 3: Selective Symbol Monitoring

```typescript
// Scanner with 10 symbols, but only 5 active
const scanner = {
  name: "Mixed Watchlist",
  symbols: [
    { symbol: "AAPL", isActive: true },
    { symbol: "TSLA", isActive: true },
    { symbol: "NVDA", isActive: false }, // Temporarily paused
    { symbol: "AMD", isActive: true },
    // ...
  ]
};
```

## Database Schema

### scanners table
```sql
CREATE TABLE scanners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  strategy_id UUID NOT NULL REFERENCES trading_strategies(id) ON DELETE CASCADE,
  
  -- Basic Info
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  
  -- Scan Configuration
  cron_expression VARCHAR(100) DEFAULT '*/5 * * * *', -- Every 5 minutes
  scan_during_market_hours_only BOOLEAN DEFAULT true,
  scan_pre_market BOOLEAN DEFAULT false,
  scan_after_hours BOOLEAN DEFAULT false,
  
  -- Alert Settings
  alert_on_buy_signal BOOLEAN DEFAULT true,
  alert_on_sell_signal BOOLEAN DEFAULT true,
  alert_on_hold_recommendation BOOLEAN DEFAULT false,
  alert_methods TEXT[], -- ['email', 'push', 'discord', 'sms']
  mute_alerts BOOLEAN DEFAULT false,
  
  -- Filter Criteria
  min_price_change DECIMAL(5,2),
  min_volume_increase BIGINT,
  min_confidence_score DECIMAL(3,2),
  
  -- Performance Tracking
  total_scans INT DEFAULT 0,
  total_signals_generated INT DEFAULT 0,
  buy_signals INT DEFAULT 0,
  sell_signals INT DEFAULT 0,
  last_scanned_at TIMESTAMP,
  last_signal_at TIMESTAMP,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_scanners_user_id ON scanners(user_id);
CREATE INDEX idx_scanners_strategy_id ON scanners(strategy_id);
CREATE INDEX idx_scanners_active ON scanners(is_active);
```

### scanner_symbols table
```sql
CREATE TABLE scanner_symbols (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scanner_id UUID NOT NULL REFERENCES scanners(id) ON DELETE CASCADE,
  symbol VARCHAR(10) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  
  -- Current Status
  current_status VARCHAR(20) DEFAULT 'watching',
  last_status_reason TEXT,
  last_confidence_score DECIMAL(3,2),
  
  -- Last Known Data
  last_price DECIMAL(10,2),
  last_price_change DECIMAL(5,2),
  last_volume BIGINT,
  last_checked_at TIMESTAMP,
  last_signal_at TIMESTAMP,
  
  -- Signal History
  total_signals INT DEFAULT 0,
  buy_signals INT DEFAULT 0,
  sell_signals INT DEFAULT 0,
  last_signal_type VARCHAR(10),
  
  -- Performance Tracking
  entry_price DECIMAL(10,2),
  suggested_stop_loss DECIMAL(10,2),
  suggested_take_profit DECIMAL(10,2),
  entry_date TIMESTAMP,
  
  -- Metadata
  custom_metadata JSONB,
  notes TEXT,
  
  -- Timestamps
  added_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(scanner_id, symbol)
);

CREATE INDEX idx_scanner_symbols_scanner_id ON scanner_symbols(scanner_id);
CREATE INDEX idx_scanner_symbols_symbol ON scanner_symbols(symbol);
CREATE INDEX idx_scanner_symbols_status ON scanner_symbols(current_status);
```

## Workflow

### 1. User Creates Scanner
```typescript
// 1. Select or create strategy
const strategy = await TradingStrategy.findOne({ 
  where: { userId, isActive: true } 
});

// 2. Create scanner
const scanner = await Scanner.create({
  userId,
  strategyId: strategy.id,
  name: "Tech Watchlist",
  cronExpression: "*/5 * * * *", // Every 5 minutes
  alertMethods: ["email", "push"]
});

// 3. Add symbols
await ScannerSymbol.create([
  { scannerId: scanner.id, symbol: "AAPL" },
  { scannerId: scanner.id, symbol: "MSFT" },
  { scannerId: scanner.id, symbol: "GOOGL" },
]);
```

### 2. Scanner Runs Periodically
```typescript
// Background job runs based on scan_frequency
async function runScanner(scannerId: string) {
  const scanner = await Scanner.findOne({
    where: { id: scannerId, isActive: true },
    relations: ['strategy', 'symbols']
  });
  
  for (const symbolEntry of scanner.symbols) {
    if (!symbolEntry.isActive) continue;
    
    // 1. Fetch current data
    const stockData = await schwabApi.getQuote(symbolEntry.symbol);
    
    // 2. Apply strategy rules + AI analysis
    const signal = await analyzeWithStrategy(
      stockData,
      scanner.strategy,
      symbolEntry
    );
    
    // 3. Update symbol status
    await ScannerSymbol.update(symbolEntry.id, {
      currentStatus: signal.type, // 'buy_signal', 'sell_signal', 'hold'
      lastStatusReason: signal.reason,
      lastConfidenceScore: signal.confidence,
      lastPrice: stockData.price,
      lastVolume: stockData.volume,
      lastCheckedAt: new Date()
    });
    
    // 4. Send alerts if conditions met
    if (shouldAlert(signal, scanner)) {
      await sendAlert(scanner, symbolEntry, signal);
    }
  }
  
  // Update scanner stats
  await Scanner.update(scannerId, {
    totalScans: scanner.totalScans + 1,
    lastScannedAt: new Date()
  });
}
```

### 3. User Receives Alerts
```
📊 BUY SIGNAL: AAPL

Scanner: Tech Watchlist
Strategy: Aggressive Day Trading
Price: $175.50 (+2.3%)
Confidence: 85%

AI Analysis:
Strong bullish momentum with RSI at 65 and MACD crossing above signal line.
Volume is 30% above average, indicating strong buying pressure.

Suggested Entry: $175.50
Stop Loss: $172.00 (-2%)
Take Profit: $182.50 (+4%)
```

## Cron Expression Examples

The `cronExpression` field uses standard cron syntax:

```
┌─────────── minute (0 - 59)
│ ┌───────── hour (0 - 23)
│ │ ┌─────── day of month (1 - 31)
│ │ │ ┌───── month (1 - 12)
│ │ │ │ ┌─── day of week (0 - 7) (Sunday = 0 or 7)
│ │ │ │ │
* * * * *
```

### Common Patterns

| Expression | Description |
|------------|-------------|
| `* * * * *` | Every minute (real-time trading) |
| `*/5 * * * *` | Every 5 minutes |
| `*/15 * * * *` | Every 15 minutes |
| `*/30 * * * *` | Every 30 minutes |
| `0 * * * *` | Every hour (on the hour) |
| `0 9 * * 1-5` | 9:00 AM on weekdays only |
| `0 9,12,15 * * 1-5` | 9 AM, 12 PM, 3 PM on weekdays |
| `30 9 * * 1-5` | 9:30 AM on weekdays (market open) |
| `0 16 * * 1-5` | 4:00 PM on weekdays (market close) |
| `0 0 * * *` | Daily at midnight |
| `0 8 * * 1` | Every Monday at 8 AM |

### Trading-Specific Examples

```typescript
// Day trading - scan every minute during market hours
{
  cronExpression: "* * * * *",
  scanDuringMarketHoursOnly: true
}

// Swing trading - check 3 times a day
{
  cronExpression: "0 9,13,16 * * 1-5" // 9 AM, 1 PM, 4 PM on weekdays
}

// Long-term investing - once daily after market close
{
  cronExpression: "30 16 * * 1-5" // 4:30 PM on weekdays
}

// Pre-market scanner - 30 minutes before market opens
{
  cronExpression: "0 9 * * 1-5", // 9:00 AM
  scanPreMarket: true
}

// After-hours trader - every 15 minutes after close
{
  cronExpression: "*/15 * * * *",
  scanDuringMarketHoursOnly: false,
  scanAfterHours: true
}
```

## API Examples

### Create Scanner
```graphql
mutation CreateScanner {
  createScanner(input: {
    name: "Tech Watchlist"
    strategyId: "strategy-uuid"
    cronExpression: "*/5 * * * *"  # Every 5 minutes
    alertMethods: ["email", "push"]
    symbols: ["AAPL", "MSFT", "GOOGL"]
  }) {
    id
    name
    cronExpression
    symbols {
      symbol
      isActive
    }
  }
}
```

### Add Symbol to Scanner
```graphql
mutation AddSymbol {
  addScannerSymbol(
    scannerId: "scanner-uuid"
    symbol: "TSLA"
  ) {
    id
    symbol
    currentStatus
  }
}
```

### Get Scanner Signals
```graphql
query GetScannerSignals {
  scanner(id: "scanner-uuid") {
    name
    lastScannedAt
    symbols {
      symbol
      currentStatus
      lastStatusReason
      lastConfidenceScore
      lastPrice
      lastPriceChange
      lastSignalAt
    }
  }
}
```

## Benefits of This Design

### ✅ Flexibility
- One strategy, many scanners
- One symbol, many scanners
- Mix and match as needed

### ✅ Granular Control
- Enable/disable entire scanners
- Enable/disable individual symbols
- Different scan frequencies per scanner
- Different alert methods per scanner

### ✅ Performance Tracking
- Per-symbol metrics
- Per-scanner aggregates
- Strategy-level statistics

### ✅ Scalability
- Easy to add/remove symbols
- Background jobs handle scanning
- Efficient database queries with proper indexes

### ✅ User Experience
- Clear organization (scanners as folders)
- Individual symbol control
- Rich historical data
- Detailed AI explanations

## Next Steps

1. Create migrations for `scanners` and `scanner_symbols` tables
2. Build `ScannerService` with CRUD operations
3. Implement background scanner job (Bull/BullMQ)
4. Create alert system (email, push, Discord)
5. Build GraphQL resolvers
6. Add real-time updates via subscriptions
7. Create scanner performance dashboard
