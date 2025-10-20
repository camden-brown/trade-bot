# Scanner Command Test Setup

## Overview

This document describes the test data setup for testing the Discord `!scanner` command.

## Test User

**User ID**: `c29780b1-620a-40fe-bbfc-69319315d9ef`

## Created Test Data

### Trading Strategy

- **Name**: Oversold RSI Bounce
- **ID**: `e1c54b47-54c4-4422-b663-4dccf3c94371`
- **Description**: Look for oversold stocks (RSI < 30) with high volume for potential bounce trades
- **Risk Management**:
  - Stop Loss: 2.0%
  - Take Profit: 5.0%
  - Trailing Stop: 1.5% (enabled)
- **Entry Filters**:
  - Min Daily Volume: 1,000,000
  - Min Stock Price: $10.00
  - Max Stock Price: $500.00
- **AI Prompt Template**: Technical analysis focused on oversold conditions, support/resistance, moving averages, MACD, and Fibonacci retracements

### Scanner

- **Name**: Oversold RSI Bounce
- **ID**: `a16045f4-76b7-4b30-ab41-a8458d02a95a`
- **Description**: Daily scanner for oversold tech stocks with RSI < 30
- **Schedule**: `0 16 * * 1-5` (4 PM weekdays, after market close)
- **Auto Execute**: False (manual confirmation required)
- **Cash Allocation**: $10,000
- **Position Sizing**: Equal Weight
- **Max Positions**: 5

### Scanner Symbols

The following symbols are monitored by this scanner:

1. **AAPL** - Apple Inc.
2. **MSFT** - Microsoft Corporation
3. **GOOGL** - Alphabet Inc.
4. **TSLA** - Tesla Inc.
5. **NVDA** - NVIDIA Corporation

All symbols are active and ready for analysis.

## How to Seed Test Data

Run the seed script to create the test data:

```bash
npm run seed:scanner-test
```

This script will:
- Create the trading strategy if it doesn't exist
- Create the scanner linked to that strategy
- Add 5 tech stock symbols to monitor
- Handle duplicate detection (safe to run multiple times)

## Testing the Discord Command

### Prerequisites

1. Ensure the Discord bot is running
2. Ensure you have Alpaca API credentials configured for user `c29780b1-620a-40fe-bbfc-69319315d9ef`
3. Ensure the bot has proper permissions in your Discord server

### Test Command

In Discord, use the following command:

```
!scanner "Oversold RSI Bounce"
```

### Expected Behavior

1. Bot acknowledges with: "🔍 Starting scanner analysis..."
2. Bot updates: "📈 Analyzing 5 symbols for 'Oversold RSI Bounce'..."
3. Bot performs technical analysis on each symbol:
   - Fetches 30 days of historical data from Alpaca
   - Calculates RSI, MACD, Moving Averages, Support/Resistance, Fibonacci levels
   - Generates mock recommendations (BUY/SELL/HOLD) based on RSI
4. Bot displays results in an embed with:
   - 📈 BUY Signals (RSI < 30)
   - 📉 SELL Signals (RSI > 70)
   - ⏸️ HOLD Signals (30 <= RSI <= 70)
   - Confidence percentages for each recommendation

### Example Output

```
✅ Analysis complete!

📊 Scanner Analysis: Oversold RSI Bounce
Strategy: Oversold RSI Bounce

📈 BUY Signals
AAPL (75%)
TSLA (75%)

⏸️ HOLD Signals
MSFT (50%)
GOOGL (50%)
NVDA (50%)

Analyzed 5 symbols
```

## Troubleshooting

### "Scanner with strategy not found"

- Verify the strategy name matches exactly (case-sensitive)
- Run `npm run seed:scanner-test` to ensure data exists
- Check database for scanner with `userId = c29780b1-620a-40fe-bbfc-69319315d9ef`

### "No active symbols to analyze"

- Run `npm run seed:scanner-test` to add symbols
- Check `scanner_symbols` table for active symbols

### Alpaca API Errors

- Verify Alpaca API credentials are set in `.env`
- Ensure OAuth tokens exist for the user in `oauth_tokens` table
- Check that `ALPACA_API_KEY` and `ALPACA_API_SECRET` are valid

## Data Verification

Query the database to verify test data:

```sql
-- Check strategy
SELECT * FROM trading_strategies 
WHERE "ownerId" = 'c29780b1-620a-40fe-bbfc-69319315d9ef';

-- Check scanner
SELECT * FROM scanners 
WHERE "userId" = 'c29780b1-620a-40fe-bbfc-69319315d9ef';

-- Check symbols
SELECT ss.* FROM scanner_symbols ss
JOIN scanners s ON ss."scannerId" = s.id
WHERE s."userId" = 'c29780b1-620a-40fe-bbfc-69319315d9ef';
```

## Cleanup

To remove test data:

```sql
-- Delete scanner symbols (cascade will delete scanner)
DELETE FROM scanner_symbols WHERE "scannerId" IN (
  SELECT id FROM scanners WHERE "userId" = 'c29780b1-620a-40fe-bbfc-69319315d9ef'
);

-- Delete scanner
DELETE FROM scanners WHERE "userId" = 'c29780b1-620a-40fe-bbfc-69319315d9ef';

-- Delete strategy
DELETE FROM trading_strategies WHERE "ownerId" = 'c29780b1-620a-40fe-bbfc-69319315d9ef';
```

## Notes

- The scanner command currently uses **mock AI analysis** based on RSI values
- Real LLM integration would be added through the `LLMService`
- The command fetches real market data from Alpaca API
- Technical indicators are calculated using the `TechnicalAnalysisService`
