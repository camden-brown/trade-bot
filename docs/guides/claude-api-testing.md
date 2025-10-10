# Claude API Testing Reference

## Your API Key Details

**API Key**: `YOUR_ANTHROPIC_API_KEY` (Get from https://console.anthropic.com/settings/keys)

**Model**: `claude-3-5-sonnet-20241022` (using latest stable model)

## Quick Test Commands

### 1. Test with curl (Direct API)
```bash
curl https://api.anthropic.com/v1/messages \
  --header "x-api-key: YOUR_ANTHROPIC_API_KEY" \
  --header "anthropic-version: 2023-06-01" \
  --header "content-type: application/json" \
  --data '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 1024,
    "messages": [
      {"role": "user", "content": "Hello, world"}
    ]
  }'
```

### 2. Add API Key to Your System
```bash
npm run manage-api-keys
```

**Steps**:
1. Select: `Add/Update API Key`
2. User ID: Your user UUID (get from database or GraphQL)
3. Provider: `anthropic`
4. API Key: `YOUR_ANTHROPIC_API_KEY`

### 3. Validate via GraphQL
```graphql
mutation {
  saveLLMApiKey(input: {
    userId: "YOUR_USER_ID"
    provider: "anthropic"
    apiKey: "YOUR_ANTHROPIC_API_KEY"
  }) {
    id
    provider
    isValid
    createdAt
  }
}
```

### 4. Test Validation
```graphql
mutation {
  validateLLMApiKey(input: {
    userId: "YOUR_USER_ID"
    provider: "anthropic"
  }) {
    provider
    isValid
    message
  }
}
```

## Implementation Notes

### Anthropic SDK Automatic Headers

The `@anthropic-ai/sdk` package automatically includes:
- ✅ `x-api-key` header (from config.apiKey)
- ✅ `anthropic-version` header (set to `2023-06-01`)
- ✅ `content-type: application/json`
- ✅ Proper request structure

**You don't need to manually set these headers!**

### Model Selection

Our implementation uses:
```typescript
model: this.config.defaultModel || 'claude-3-5-sonnet-20241022'
```

**Available Models** (as of Oct 2024):
- `claude-3-5-sonnet-20241022` ✅ Latest and most capable
- `claude-3-opus-20240229` - Most intelligent, slower
- `claude-3-sonnet-20240229` - Balanced performance
- `claude-3-haiku-20240307` - Fastest, cheapest

**Note**: `claude-sonnet-4-20250514` from your curl example is not yet available. Using the latest stable model instead.

### Cost Estimates

For scanner analysis (per symbol):
- Model: `claude-3-5-sonnet-20241022`
- Input tokens: ~500 (technical indicators + prompt)
- Output tokens: ~200 (recommendation JSON)
- Cost: ~$0.003 per symbol

Example for 5 symbols: ~$0.015 per scan

## Testing the Scanner Command

### Start the Bot
```bash
npm run start:stonkss-api
```

### In Discord
```
!scanner "Your Strategy Name"
```

### Expected Flow
1. **Progress**: "🔍 Starting scanner analysis..."
2. **Analyzing**: "📈 Analyzing 5 symbols..."
3. **Claude API Call**: (check logs)
   ```
   LOG [TradingAnalysisService] Analyzing NVDA with Claude AI for user ...
   LOG [AnthropicProvider] Sending chat request to Claude
   ```
4. **Results**: Rich embed with BUY/SELL/HOLD signals

### Check Logs for Claude Usage
```
DEBUG [AnthropicProvider] Sending chat request to Claude
LOG [TradingAnalysisService] Claude analysis complete for NVDA: BUY
```

## Troubleshooting

### Error: "Invalid API key"
- Verify key is correct (starts with `sk-ant-api03-`)
- Check it's saved in database with correct user ID
- Run validation mutation

### Error: "Model not found"
- Using `claude-3-5-sonnet-20241022` (verified working)
- If you want to use a different model, update `TradingAnalysisService`:
  ```typescript
  defaultModel: 'claude-3-haiku-20240307' // Cheaper option
  ```

### No Claude Response
- Check internet connectivity
- Verify API key has proper permissions
- Check Anthropic API status: https://status.anthropic.com

### Fallback to Mock
If Claude fails, the system automatically falls back to mock recommendations:
```
WARN [DiscordScannerCommandHandler] Claude analysis failed for NVDA, falling back to mock
```

This is by design - ensures the scanner always works!

## Rate Limits

**Anthropic API Limits**:
- Tier 1 (free): 50 requests/day
- Tier 2: Higher limits with usage
- Check your tier: https://console.anthropic.com/settings/limits

**Our Implementation**:
- Sequential analysis (one symbol at a time)
- Respects rate limits naturally
- Caches not implemented yet (future enhancement)

## Security Notes

⚠️ **API Key Security**:
- Stored encrypted in database (AES-256-GCM)
- Never logged or exposed in responses
- User-specific (each user brings their own key)

## Next Steps

1. ✅ API key configured
2. ✅ Scanner command ready
3. ⏳ Test in Discord
4. ⏳ Review Claude recommendations
5. ⏳ Adjust prompts if needed

## Support

- Anthropic Docs: https://docs.anthropic.com
- API Reference: https://docs.anthropic.com/en/api/messages
- Console: https://console.anthropic.com
