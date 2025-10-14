# Scanner Testing Guide

This guide shows how to test the scanner orchestration system locally before deploying to GCP.

## Prerequisites

- NestJS API running locally (`npm run start:stonkss-api`)
- PostgreSQL database with trading tables
- At least one scanner configured in the database

## GraphQL API

All scanner operations are available through the GraphQL API at `http://localhost:3000/graphql`.

### 1. Execute Scanners Now

Manually triggers scanner orchestration to run scanners that should execute at the current time.

**GraphQL Mutation:**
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

**Response Example:**
```json
{
  "success": true,
  "message": "Executed 3 of 10 scanners",
  "executionTime": "2025-10-12T14:30:00.000Z",
  "totalScanners": 10,
  "scannersExecuted": 3,
  "results": [
    {
      "scannerId": "uuid-here",
      "scannerName": "Tech Stock Scanner",
      "success": true,
      "symbolsAnalyzed": 5,
      "duration": 523
    }
  ],
  "summary": {
    "successful": 3,
    "failed": 0,
    "totalDuration": 1245
  }
}
```

### 2. Test Execution at Specific Time

Test if scanners would run at a specific time.

**GraphQL Mutation:**
```graphql
# Test what would run at 9:00 AM
mutation {
  executeScannersAt(time: "2025-10-12T09:00:00Z") {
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
      }
    }
  }
}

# Test what would run at market close
mutation {
  executeScannersAt(time: "2025-10-12T16:00:00Z") {
    success
    message
    result {
      executionTime
      scannersExecuted
    }
  }
}
```

**Response Example:**
```json
{
  "data": {
    "executeScannersAt": {
      "success": true,
      "message": "Would execute 5 of 10 scanners at 2025-10-12T09:00:00.000Z",
      "result": {
        "executionTime": "2025-10-12T09:00:00.000Z",
        "totalScanners": 10,
        "scannersExecuted": 5,
        "results": [...]
      }
    }
  }
}
```

### 3. View Scanner Schedule

See when each scanner will run next.

**GraphQL Query:**
```graphql
# Get schedule for next 24 hours (default)
query {
  scannerSchedule {
    success
    nextHours
    scanners {
      scannerId
      scannerName
      cronExpression
      strategyName
      nextRuns
      error
    }
  }
}

# Get schedule for next 48 hours
query {
  scannerSchedule(hours: 48) {
    success
    nextHours
    scanners {
      scannerId
      scannerName
      nextRuns
    }
  }
}
```

**Response Example:**
```json
{
  "success": true,
  "nextHours": 24,
  "scanners": [
    {
      "scannerId": "uuid-1",
      "scannerName": "High Frequency Scanner",
      "cronExpression": "*/5 * * * *",
      "strategyName": "Momentum Trading",
      "nextRuns": [
        "2025-10-12T14:35:00.000Z",
        "2025-10-12T14:40:00.000Z",
        "2025-10-12T14:45:00.000Z",
        "2025-10-12T14:50:00.000Z",
        "2025-10-12T14:55:00.000Z"
      ]
    },
    {
      "scannerId": "uuid-2",
      "scannerName": "Market Open Scanner",
      "cronExpression": "0 9 * * 1-5",
      "strategyName": "Gap Trading",
      "nextRuns": [
        "2025-10-13T09:00:00.000Z",
        "2025-10-14T09:00:00.000Z"
      ]
    }
  ]
}
```

## Testing Scenarios

### Scenario 1: Test High-Frequency Scanner (Every 5 Minutes)

1. **Create a test scanner:**
```sql
-- Insert a test strategy
INSERT INTO trading_strategies (id, name, description, "isActive")
VALUES (uuid_generate_v4(), 'Test Strategy', 'For testing', true)
RETURNING id;

-- Insert a test scanner (use the strategy ID from above)
INSERT INTO scanners (id, "userId", "strategyId", name, description, "isActive", "cronExpression")
VALUES (
  uuid_generate_v4(),
  'your-user-id-here',
  'strategy-id-from-above',
  'Test High Frequency',
  'Runs every 5 minutes',
  true,
  '*/5 * * * *'
) RETURNING id;

-- Add some test symbols
INSERT INTO scanner_symbols ("scannerId", symbol, "isActive")
VALUES 
  ('scanner-id-from-above', 'AAPL', true),
  ('scanner-id-from-above', 'GOOGL', true),
  ('scanner-id-from-above', 'MSFT', true);
```

2. **Wait until clock time is at a 5-minute interval** (e.g., 14:30, 14:35, 14:40)

3. **Execute the scanner:**
```graphql
mutation {
  executeScanners {
    success
    message
    result {
      scannersExecuted
      results {
        scannerName
        symbolsAnalyzed
        duration
      }
    }
  }
}
```

4. **Check logs** - you should see:
```
[Orchestrator] Starting execution at 2025-10-12T14:30:00.000Z
[Orchestrator] Found 1 active scanners
[Orchestrator] 1 scanners scheduled to run
[Scanner uuid] Starting: Test High Frequency (*/5 * * * *)
[Scanner uuid] Analyzing 3 symbols: AAPL, GOOGL, MSFT
[Scanner uuid] Completed in 323ms: 3 successful, 0 failed
[Orchestrator] Completed: 1 successful, 0 failed (323ms total)
```

### Scenario 2: Test Market Open Scanner

1. **Create a market-open scanner:**
```sql
INSERT INTO scanners (id, "userId", "strategyId", name, "cronExpression")
VALUES (
  uuid_generate_v4(),
  'your-user-id',
  'your-strategy-id',
  'Market Open Scanner',
  '0 9 * * 1-5'  -- 9 AM weekdays
);
```

2. **Test it will run at 9 AM tomorrow:**
```graphql
mutation {
  executeScannersAt(time: "2025-10-13T09:00:00Z") {
    success
    message
    result {
      scannersExecuted
      results {
        scannerName
        success
      }
    }
  }
}
```

3. **View when it will run next:**
```graphql
query {
  scannerSchedule(hours: 48) {
    scanners {
      scannerName
      cronExpression
      nextRuns
    }
  }
}
```

Then filter for "Market Open Scanner" in the results.

### Scenario 3: Test Multiple Scanners with Different Schedules

1. **Create scanners with various schedules:**
```sql
-- Every 5 minutes
INSERT INTO scanners (..., "cronExpression") VALUES (..., '*/5 * * * *');

-- Every 15 minutes
INSERT INTO scanners (..., "cronExpression") VALUES (..., '*/15 * * * *');

-- Every hour
INSERT INTO scanners (..., "cronExpression") VALUES (..., '0 * * * *');

-- Market open (9 AM weekdays)
INSERT INTO scanners (..., "cronExpression") VALUES (..., '0 9 * * 1-5');

-- Market close (4 PM weekdays)
INSERT INTO scanners (..., "cronExpression") VALUES (..., '0 16 * * 1-5');
```

2. **View all schedules:**
```graphql
query {
  scannerSchedule(hours: 24) {
    success
    nextHours
    scanners {
      scannerName
      cronExpression
      nextRuns
    }
  }
}
```

3. **Test execution at different times:**
```graphql
# Should run 5-min and 15-min scanners (14:15 is divisible by both)
mutation {
  executeScannersAt(time: "2025-10-12T14:15:00Z") {
    success
    message
    result {
      scannersExecuted
      results {
        scannerName
      }
    }
  }
}

# Should only run 15-min scanner (14:16 is not divisible by 5)
mutation {
  executeScannersAt(time: "2025-10-12T14:16:00Z") {
    success
    result {
      scannersExecuted
    }
  }
}
```

## Testing with GraphQL Playground

Use the GraphQL Playground at `http://localhost:3000/graphql` to interactively test scanners:

1. **View schedule** - Use the `scannerSchedule` query
2. **Test timing** - Use `executeScannersAt` mutation with different times
3. **Execute now** - Use `executeScanners` mutation
4. **View results** - Check the returned data structure for execution details

## Continuous Testing

Test scanner execution continuously to simulate production by running the `executeScanners` mutation repeatedly in the GraphQL Playground or via automation tools.

## Common Cron Expressions for Testing

| Schedule | Cron Expression | Use Case |
|----------|----------------|----------|
| Every minute | `* * * * *` | Testing only |
| Every 5 minutes | `*/5 * * * *` | High-frequency scanning |
| Every 15 minutes | `*/15 * * * *` | Medium-frequency scanning |
| Every hour | `0 * * * *` | Hourly analysis |
| 9:00 AM weekdays | `0 9 * * 1-5` | Market open |
| 4:00 PM weekdays | `0 16 * * 1-5` | Market close |
| Daily at 9 AM | `0 9 * * *` | Daily summary |
| Every Monday 9 AM | `0 9 * * 1` | Weekly report |

## Monitoring and Debugging

### Check Scanner Logs

The service logs detailed information about each execution:

```bash
# Watch logs in real-time
npm run start:stonkss-api | grep "\[Scanner\]\|\[Orchestrator\]"
```

### Verify Scanner Configuration

```sql
-- Check all active scanners
SELECT 
  s.id,
  s.name,
  s.cronExpression,
  s.isActive,
  ts.name as strategy_name,
  COUNT(ss.id) as symbol_count
FROM scanners s
LEFT JOIN trading_strategies ts ON ts.id = s.strategyId
LEFT JOIN scanner_symbols ss ON ss.scannerId = s.id AND ss.isActive = true
WHERE s.isActive = true
GROUP BY s.id, s.name, s.cronExpression, s.isActive, ts.name;
```

### Validate Cron Expressions

Use the `executeScannersAt` mutation to test if cron expressions are valid and will trigger at expected times:

```graphql
mutation {
  executeScannersAt(time: "2025-10-12T14:30:00Z") {
    success
    result {
      results {
        scannerName
        success
        error
      }
    }
  }
}
```

## Next Steps

Once local testing is complete:

1. ✅ Verify all scanners execute correctly
2. ✅ Confirm cron expressions match expected schedules
3. ✅ Test edge cases (midnight, weekends, etc.)
4. 🚀 Deploy to Cloud Run
5. 🚀 Configure Cloud Scheduler
6. 📊 Set up Cloud Monitoring alerts

## Troubleshooting

**Scanner doesn't execute:**
- Check if scanner is `isActive = true`
- Verify cron expression is valid
- Ensure current time matches cron schedule
- Check if scanner has active symbols

**No symbols analyzed:**
- Verify `scanner_symbols` table has active symbols
- Check foreign key relationship is correct
- Ensure `scannerId` matches

**Execution takes too long:**
- Reduce number of symbols per scanner
- Optimize strategy logic
- Consider parallel execution improvements
