# Discord Scanner Command - Quick Testing Guide

## Prerequisites

1. **Claude API Key Setup**
   ```bash
   npm run manage-api-keys
   ```
   - Select: "Add/Update API Key"
   - User ID: Your user ID
   - Provider: `anthropic`
   - API Key: Your Claude key (starts with `sk-ant-api03-`)

2. **Scanner Configuration**
   - Create a scanner with a strategy
   - Add symbols to the scanner (e.g., NVDA, AAPL, TSLA)
   - Ensure scanner is active

3. **Alpaca Credentials**
   - Must be configured for historical data
   - Using IEX feed (free tier)

## Testing the Scanner Command

### 1. Start the Bot
```bash
npm run start:stonkss-api
```

### 2. Run Scanner Analysis
In Discord:
```
!scanner "Your Strategy Name"
```

Example:
```
!scanner "Oversold RSI Bounce"
```

### 3. Expected Response Flow

**Step 1**: Progress Message
```
🔍 Starting scanner analysis...
```

**Step 2**: Analysis in Progress
```
📈 Analyzing 5 symbols for "Oversold RSI Bounce"...
```

**Step 3**: Results Embed
```
📊 Scanner Analysis: Oversold RSI Bounce
Strategy: Mean Reversion

📈 Summary
🟢 2 BUY | 🔴 1 SELL | ⚪ 2 HOLD

📈 BUY Signals
🟢 NVDA (85%)
   Entry: $145.50 | Stop: $141.14 | Target: $152.78
   _RSI oversold • MACD bullish • Near support at $145.20_

🟢 AAPL (78%)
   Entry: $178.25 | Stop: $173.11 | Target: $187.16
   _RSI at 28.5 • Price above 20 SMA • MACD crossover_

📉 SELL Signals
🔴 TSLA (72%)
   Exit: $245.80
   _RSI overbought at 76.3 • Price overextended_

⏸️ HOLD Signals
MSFT (52%), GOOGL (48%)

✅ Analysis complete!
Analyzed 5 symbols | Not financial advice
```

## Testing Button Interactions

### Execute Trade Button
1. Click "Execute Trade" button
2. Should show confirmation dialog:
   ```
   ⚠️ Confirm Trade Execution
   You are about to execute a trade for NVDA.
   
   📊 Action: BUY
   💵 Entry: $145.50
   🛑 Stop Loss: $141.14
   
   This will place a real order. Confirm to proceed.
   
   [✅ Confirm Trade] [❌ Cancel]
   ```
3. Click "Confirm Trade" → Shows order placed (placeholder)
4. Click "Cancel" → Shows cancelled message

### View Details Button
1. Click "View Details"
2. Should show full analysis (ephemeral)
3. Only visible to you

### Dismiss Button
1. Click "Dismiss"
2. Buttons removed from message
3. Shows "✅ Trade signal dismissed"

## Troubleshooting

### Error: "No Claude API key found"
**Solution**: Configure Claude API key using `npm run manage-api-keys`

### Error: "subscription does not permit querying recent SIP data"
**Solution**: Already fixed - using IEX feed

### Error: "Insufficient data for SMA calculation"
**Solution**: Already fixed - fetching 300 days of history

### No Analysis Results
**Possible Causes**:
1. Scanner name doesn't match exactly (case-sensitive)
2. Scanner has no active symbols
3. Scanner not associated with user

**Check**:
```graphql
query {
  scanners(userId: "your-user-id") {
    id
    name
    isActive
    strategy {
      name
    }
    symbols {
      symbol
      isActive
    }
  }
}
```

### Claude Analysis Fails
**Behavior**: Automatically falls back to mock recommendations
**Logs**: Check for warning in console
```
WARN [DiscordScannerCommandHandler] Claude analysis failed for NVDA, falling back to mock
```

### Button Clicks Don't Work
**Check**:
1. Bot has proper Discord permissions
2. `DiscordTradeInteractionHandler` is registered
3. Check console for interaction errors

## Monitoring

### What to Watch

1. **Console Logs**:
   ```
   LOG [DiscordScannerCommandHandler] Analyzing NVDA with Claude AI
   LOG [TradingAnalysisService] Claude analysis complete for NVDA: BUY
   ```

2. **Error Logs**:
   ```
   ERROR [DiscordScannerCommandHandler] Analysis failed for TSLA: ...
   WARN [AlpacaErrorHandler] Authentication error (403) - subscription does not permit...
   ```

3. **Performance**:
   - Each symbol takes 2-5 seconds (API calls)
   - Claude analysis: ~1-2 seconds per symbol
   - Total time: ~3-7 seconds per symbol

## Testing Checklist

### Basic Functionality
- [ ] Scanner command responds
- [ ] Progress messages appear
- [ ] Results embed displays correctly
- [ ] BUY/SELL/HOLD signals shown
- [ ] Entry/stop/target prices included
- [ ] Reasoning appears

### Claude Integration
- [ ] Claude API being called (check logs)
- [ ] JSON response parsed correctly
- [ ] Fallback works without API key
- [ ] Error messages clear

### Button Interactions
- [ ] "Execute Trade" shows confirmation
- [ ] "View Details" shows analysis
- [ ] "Dismiss" removes buttons
- [ ] Confirmation buttons work
- [ ] Cancel button works

### Edge Cases
- [ ] Empty scanner (no symbols)
- [ ] Non-existent scanner name
- [ ] Symbol with insufficient data
- [ ] Multiple symbols (5+)
- [ ] All BUY signals
- [ ] All SELL signals
- [ ] All HOLD signals

### Performance
- [ ] Reasonable response time (<30s for 5 symbols)
- [ ] No memory leaks
- [ ] Handles concurrent requests

## Common Test Scenarios

### Scenario 1: Single Symbol
```
!scanner "Test Scanner"
```
Expected: Fast response, detailed analysis

### Scenario 2: Multiple Symbols
```
!scanner "Multi Symbol Scanner"
```
Expected: Sequential analysis, progress updates

### Scenario 3: No API Key
```
!scanner "Test Scanner"
```
Expected: Fallback to mock, still works

### Scenario 4: Invalid Scanner
```
!scanner "Non Existent Scanner"
```
Expected: "Scanner not found" message

## Next Steps After Testing

1. **If Working**:
   - ✅ Claude integration successful
   - ✅ Move to broker integration
   - ✅ Add trade execution logic

2. **If Issues**:
   - Check logs for specific errors
   - Verify API keys configured
   - Test individual components
   - Review error messages

3. **Enhancements**:
   - Add pagination for many symbols
   - Add chart generation
   - Add backtesting results
   - Add performance metrics

## Support

If issues persist:
1. Check `/docs/guides/claude-api-key-setup.md`
2. Check `/docs/mvp/discord-scanner-claude-integration.md`
3. Review logs in console
4. Test API keys directly with GraphQL

## Quick Debug Commands

### Test Claude API Key
```graphql
mutation {
  validateLLMApiKey(input: {
    userId: "your-user-id"
    provider: "anthropic"
  }) {
    provider
    isValid
    message
  }
}
```

### Check Scanners
```graphql
query {
  scanners(userId: "your-user-id") {
    id
    name
    isActive
    strategy {
      name
      description
    }
  }
}
```

### Check Scanner Symbols
```graphql
query {
  scanner(id: "scanner-id") {
    id
    name
    symbols {
      symbol
      isActive
    }
  }
}
```
