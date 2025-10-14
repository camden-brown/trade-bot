# Local Scanner Testing - Quick Start

## What Was Created

✅ **Scanner Orchestrator Service** (`src/scanner/scanner-orchestrator.service.ts`)
   - Checks which scanners should run based on cron expressions
   - Executes matching scanners
   - Returns detailed execution results

✅ **Scanner Resolver** (`src/scanner/scanner.resolver.ts`)
   - `executeScanners` mutation - Run scanners now
   - `executeScannersAt` mutation - Test execution at specific time
   - `scannerSchedule` query - View upcoming scanner schedule

✅ **Scanner Module** (`src/scanner/scanner.module.ts`)
   - Registered with main app module
   - Ready to use

## Quick Test (3 Steps)

### 1. Start the API
```bash
npm run start:stonkss-api
```

### 2. Seed Test Data

Run the seed script to create test scanners:

```bash
npm run seed:scanners
```

This creates:
- **3 Trading Strategies**: Momentum Trading, Gap Trading, Technical Breakout
- **5 Scanners** with different schedules:
  - High Frequency (every 5 min) - FAANG stocks
  - Market Open (9 AM weekdays) - Gap scanner
  - Market Close (4 PM weekdays) - EOD analysis
  - Hourly - Breakout scanner
  - Midday Check (every 15 min) - Quick checks
- **25 Stock symbols** across all scanners

**Alternative: Manual SQL** (if you prefer):
<details>
<summary>Click to expand manual SQL queries</summary>

```sql
-- Create a test strategy
INSERT INTO trading_strategies (name, description, "isActive")
VALUES ('Test Strategy', 'For testing scanners', true)
RETURNING *;

-- Create a test scanner (replace YOUR_USER_ID and STRATEGY_ID)
INSERT INTO scanners ("userId", "strategyId", name, description, "isActive", "cronExpression")
VALUES (
  'YOUR_USER_ID',  -- Replace with your user ID
  'STRATEGY_ID',   -- Replace with strategy ID from above
  'Every 5 Min Scanner',
  'Runs every 5 minutes',
  true,
  '*/5 * * * *'
) RETURNING *;

-- Add test symbols (replace SCANNER_ID)
INSERT INTO scanner_symbols ("scannerId", symbol, "isActive")
VALUES 
  ('SCANNER_ID', 'AAPL', true),
  ('SCANNER_ID', 'GOOGL', true),
  ('SCANNER_ID', 'MSFT', true);
```
</details>

### 3. Test the Scanner

**GraphQL Playground**: Open `http://localhost:3000/graphql`

**View upcoming schedule:**
```graphql
query {
  scannerSchedule(hours: 24) {
    success
    nextHours
    scanners {
      scannerId
      scannerName
      cronExpression
      strategyName
      nextRuns
    }
  }
}
```

**Execute scanners now:**
```graphql
mutation {
  executeScanners {
    success
    message
    result {
      executionTime
      totalScanners
      scannersExecuted
      results {
        scannerId
        scannerName
        success
        symbolsAnalyzed
        duration
      }
      summary {
        successful
        failed
        totalDuration
      }
    }
  }
}
```

**Test what would run at 9 AM:**
```graphql
mutation {
  executeScannersAt(time: "2025-10-13T09:00:00Z") {
    success
    message
    result {
      executionTime
      scannersExecuted
      results {
        scannerId
        scannerName
        success
      }
    }
  }
}
```

## Common Test Scenarios

**Every 5 minutes scanner:**
- Cron: `*/5 * * * *`
- Runs at: 14:00, 14:05, 14:10, 14:15, etc.

**Market open scanner:**
- Cron: `0 9 * * 1-5`
- Runs at: 9:00 AM weekdays only

**Market close scanner:**
- Cron: `0 16 * * 1-5`
- Runs at: 4:00 PM weekdays only

## Expected Output

```json
{
  "success": true,
  "message": "Executed 1 of 1 scanners",
  "executionTime": "2025-10-12T14:30:00.000Z",
  "totalScanners": 1,
  "scannersExecuted": 1,
  "results": [
    {
      "scannerId": "uuid-here",
      "scannerName": "Every 5 Min Scanner",
      "success": true,
      "symbolsAnalyzed": 3,
      "duration": 315
    }
  ],
  "summary": {
    "successful": 1,
    "failed": 0,
    "totalDuration": 315
  }
}
```

## Full Documentation

See `/docs/guides/scanner-testing.md` for comprehensive testing guide with:
- All API endpoints
- Multiple test scenarios
- Troubleshooting tips
- Deployment guide

## Next Steps

1. ✅ Test locally with above commands
2. 📝 Implement actual strategy logic in `analyzeSymbol()` method
3. 🔌 Integrate with Schwab/Finnhub APIs for real market data
4. 💾 Store scan results in database
5. 🚀 Deploy to Google Cloud Platform with Cloud Run + Cloud Scheduler
