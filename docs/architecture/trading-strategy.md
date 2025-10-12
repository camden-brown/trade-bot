# Trading Strategy Entity

## Overview

The `TradingStrategy` entity stores user-defined trading strategies with comprehensive risk management, preferences, AI configuration, and performance tracking.

## Key Features

### 1. **Risk Management**
- Risk tolerance levels (conservative → very aggressive)
- Position size limits
- Portfolio allocation caps
- Stop-loss and take-profit percentages
- Daily loss limits
- Total risk exposure caps

### 2. **Trading Preferences**
- Trading styles (day trading, swing trading, position trading, long-term investing)
- Sector preferences and exclusions
- Stock whitelist/blacklist
- Price range filters
- Minimum volume requirements

### 3. **Technical Analysis Configuration**
- Configurable technical indicators (RSI, MACD, Moving Averages, Bollinger Bands)
- Custom indicator parameters
- Enable/disable specific indicators per strategy

### 4. **AI Personality & Behavior**
- AI personality types (conservative, balanced, aggressive, custom)
- Custom instructions for AI behavior
- Toggle news/technical/fundamental/sentiment analysis
- Explanation verbosity (brief, detailed, comprehensive)

### 5. **Automation Settings**
- Auto-trading enable/disable
- Confirmation requirements
- Trading hour restrictions
- Excluded trading days
- After-hours trading control

### 6. **Performance Tracking**
- Total trades executed
- Win/loss counts
- Total P&L
- Win rate percentage
- Average win/loss amounts
- Sharpe ratio (risk-adjusted returns)
- Last trade timestamp

## Database Schema

```sql
CREATE TABLE trading_strategies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Basic Info
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  
  -- Risk Management
  risk_tolerance VARCHAR(20) DEFAULT 'moderate',
  max_position_size DECIMAL(10,2),
  max_portfolio_allocation DECIMAL(5,2),
  stop_loss_percentage DECIMAL(5,2),
  take_profit_percentage DECIMAL(5,2),
  max_daily_loss DECIMAL(10,2),
  max_total_risk DECIMAL(10,2),
  
  -- Trading Preferences
  trading_style VARCHAR(30) DEFAULT 'swing_trading',
  preferred_sectors TEXT[], -- Array of sectors
  avoided_sectors TEXT[],
  preferred_stocks TEXT[], -- Array of tickers
  blacklisted_stocks TEXT[],
  min_stock_price DECIMAL(10,2),
  max_stock_price DECIMAL(10,2),
  min_daily_volume BIGINT,
  
  -- Technical Analysis
  technical_indicators TEXT[],
  indicator_parameters JSONB,
  use_moving_averages BOOLEAN DEFAULT false,
  use_rsi BOOLEAN DEFAULT false,
  use_macd BOOLEAN DEFAULT false,
  use_bollinger_bands BOOLEAN DEFAULT false,
  
  -- AI Configuration
  ai_personality VARCHAR(20) DEFAULT 'balanced',
  custom_ai_instructions TEXT,
  include_news_analysis BOOLEAN DEFAULT true,
  include_technical_analysis BOOLEAN DEFAULT true,
  include_fundamental_analysis BOOLEAN DEFAULT true,
  include_sentiment_analysis BOOLEAN DEFAULT false,
  explanation_depth VARCHAR(20) DEFAULT 'detailed',
  
  -- Automation
  auto_trade_enabled BOOLEAN DEFAULT false,
  require_confirmation BOOLEAN DEFAULT false,
  trading_hours TEXT[],
  excluded_days TEXT[],
  enable_after_hours_trading BOOLEAN DEFAULT false,
  
  -- Performance Tracking
  total_trades_executed INT DEFAULT 0,
  winning_trades INT DEFAULT 0,
  losing_trades INT DEFAULT 0,
  total_profit_loss DECIMAL(15,2) DEFAULT 0,
  win_rate DECIMAL(5,2),
  average_win DECIMAL(15,2),
  average_loss DECIMAL(15,2),
  sharpe_ratio DECIMAL(5,2),
  last_trade_at TIMESTAMP,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_trading_strategies_user_id ON trading_strategies(user_id);
CREATE INDEX idx_trading_strategies_active ON trading_strategies(is_active);
```

## Example Use Cases

### 1. Conservative Dividend Investor
```javascript
{
  name: "Dividend Income Strategy",
  riskTolerance: "conservative",
  tradingStyle: "long_term_investing",
  preferredSectors: ["Utilities", "Consumer Staples"],
  minStockPrice: 20.00,
  maxStockPrice: 200.00,
  stopLossPercentage: 15.00,
  aiPersonality: "conservative",
  includeNewsAnalysis: true,
  includeFundamentalAnalysis: true
}
```

### 2. Aggressive Day Trader
```javascript
{
  name: "Tech Day Trading",
  riskTolerance: "very_aggressive",
  tradingStyle: "day_trading",
  preferredSectors: ["Technology"],
  maxPositionSize: 10000.00,
  stopLossPercentage: 2.00,
  takeProfitPercentage: 5.00,
  maxDailyLoss: 1000.00,
  minDailyVolume: 1000000,
  technicalIndicators: ["RSI", "MACD", "Moving_Average_50"],
  aiPersonality: "aggressive",
  autoTradeEnabled: false,
  requireConfirmation: true,
  tradingHours: ["09:30-16:00"]
}
```

### 3. AI-Powered Swing Trader
```javascript
{
  name: "AI Swing Trading",
  riskTolerance: "moderate",
  tradingStyle: "swing_trading",
  maxPortfolioAllocation: 10.00,
  stopLossPercentage: 7.00,
  takeProfitPercentage: 15.00,
  useRSI: true,
  useMACD: true,
  useMovingAverages: true,
  aiPersonality: "balanced",
  includeNewsAnalysis: true,
  includeTechnicalAnalysis: true,
  includeSentimentAnalysis: true,
  explanationDepth: "comprehensive",
  autoTradeEnabled: false,
  requireConfirmation: true
}
```

## How AI Uses This Data

When a user asks for trading advice, the AI receives the strategy context:

```typescript
const strategy = await TradingStrategy.findOne({ 
  where: { userId, isActive: true } 
});

const aiPrompt = `
You are a ${strategy.aiPersonality} trading advisor.
User's risk tolerance: ${strategy.riskTolerance}
Trading style: ${strategy.tradingStyle}
Preferred sectors: ${strategy.preferredSectors.join(', ')}
Stop loss: ${strategy.stopLossPercentage}%
Take profit: ${strategy.takeProfitPercentage}%

Current stock: ${stockSymbol}
Price: $${currentPrice}
Volume: ${volume}

Should the user buy, sell, or hold? Provide ${strategy.explanationDepth} explanation.
${strategy.includeTechnicalAnalysis ? 'Include technical analysis.' : ''}
${strategy.includeNewsAnalysis ? 'Consider recent news.' : ''}
`;
```

## Related Entities

### Future Enhancements
- `Trade` - Individual trade records
- `TradingSignal` - AI-generated buy/sell signals
- `Backtest` - Historical strategy performance
- `Alert` - Price alerts and notifications
- `Watchlist` - Stocks being monitored

## Performance Metrics

The strategy tracks its own performance over time:
- **Win Rate**: `winningTrades / totalTradesExecuted * 100`
- **Average Win/Loss**: Calculated on trade execution
- **Sharpe Ratio**: Risk-adjusted return metric
- **P&L Tracking**: Running total of profit/loss

## API Endpoints (Future)

```graphql
# Create strategy
mutation CreateStrategy {
  createTradingStrategy(input: {
    name: "My Strategy"
    riskTolerance: MODERATE
    tradingStyle: SWING_TRADING
    # ... other fields
  }) {
    id
    name
  }
}

# Get user's strategies
query GetStrategies {
  tradingStrategies(userId: "uuid") {
    id
    name
    isActive
    totalProfitLoss
    winRate
  }
}

# Get AI advice using strategy
query GetTradingAdvice {
  getTradingAdvice(
    userId: "uuid"
    strategyId: "uuid"
    symbol: "AAPL"
  ) {
    recommendation # BUY, SELL, HOLD
    confidence
    explanation
    suggestedPrice
    stopLoss
    takeProfit
  }
}
```

## Implementation Notes

1. **Multiple Strategies**: Users can have multiple strategies (e.g., one for day trading, one for long-term)
2. **Active Strategy**: Only one strategy should be `isActive: true` at a time (or specify per query)
3. **Strategy Templates**: Provide pre-built templates for common strategies
4. **Backtesting**: Allow users to test strategies against historical data before going live
5. **Risk Validation**: Validate that risk parameters make sense (e.g., stopLoss < takeProfit)

## Next Steps

1. Create migration for `trading_strategies` table
2. Create GraphQL types and resolvers
3. Build `TradingStrategyService` with CRUD operations
4. Integrate with LLM service for AI-powered advice
5. Add validation rules for risk parameters
6. Create strategy templates/presets
7. Build backtesting system
