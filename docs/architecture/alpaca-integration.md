# Alpaca Integration Summary

## What Was Added

### New Files Created

1. **`src/alpaca/interfaces/alpaca.interface.ts`**
   - Complete TypeScript type definitions for Alpaca API responses
   - Interfaces for accounts, orders, positions, quotes, bars, etc.

2. **`src/alpaca/alpaca-api.service.ts`**
   - Core service for communicating with Alpaca API
   - Methods for all trading operations (account, orders, positions, market data)
   - Automatic handling of paper vs live trading environments
   - Built-in authentication checking

3. **`src/alpaca/alpaca.module.ts`**
   - NestJS module for Alpaca integration
   - Exports `AlpacaApiService` for use in other modules

4. **`src/broker/adapters/alpaca-broker.adapter.ts`**
   - Implements `IBrokerService` interface
   - Translates Alpaca-specific responses to generic broker format
   - Enables Alpaca to work with unified broker GraphQL API

### Modified Files

1. **`src/broker/enums/broker-provider.enum.ts`**
   - Added `ALPACA = 'alpaca'` to supported providers

2. **`src/broker/broker.module.ts`**
   - Imported `AlpacaModule`
   - Registered `AlpacaBrokerAdapter` as provider

3. **`src/broker/broker-service.factory.ts`**
   - Injected `AlpacaBrokerAdapter`
   - Registered Alpaca in broker services map

4. **`.env.example`**
   - Added `ALPACA_API_KEY` and `ALPACA_API_SECRET` configuration

### Documentation

1. **`docs/guides/alpaca-paper-trading-setup.md`**
   - Complete setup guide for Alpaca paper trading
   - GraphQL query examples
   - Troubleshooting tips

2. **`docs/README.md`**
   - Updated index to include Alpaca guide

## Features Supported

### Account Management
- ✅ Get account details (balance, buying power, status)
- ✅ Single account per API key (Alpaca's model)

### Order Management
- ✅ Place orders (market, limit, stop, stop-limit)
- ✅ Get all orders (open, closed, all)
- ✅ Cancel orders
- ✅ Order status tracking

### Positions
- ✅ Get all positions
- ✅ Real-time P&L tracking
- ✅ Market value and cost basis

### Market Data
- ✅ Real-time quotes (bid/ask/last)
- ✅ Bulk quote fetching
- ✅ Historical bars/candles (OHLCV data)
- ✅ Multiple timeframes (1Min to 1Month)

### Authentication
- ✅ Simple API key authentication
- ✅ Automatic authentication checking
- ✅ No OAuth flow required

## How It Works

### Architecture Flow

```
GraphQL Request
    ↓
BrokerResolver
    ↓
BrokerServiceFactory (routes by provider)
    ↓
AlpacaBrokerAdapter (implements IBrokerService)
    ↓
AlpacaApiService (calls Alpaca API)
    ↓
Alpaca Markets API
```

### Example Usage

```graphql
# Get Alpaca account
query {
  brokerAccounts(userId: "user-123", provider: "alpaca") {
    accountNumber
    balances { cash total }
  }
}

# Place market order
mutation {
  placeBrokerOrder(
    userId: "user-123"
    provider: "alpaca"
    accountNumber: "account-number"
    orderInput: {
      symbol: "AAPL"
      quantity: 10
      side: BUY
      type: MARKET
    }
  ) {
    id
    status
    symbol
  }
}
```

## Configuration

### Per-User API Keys (Database Storage)

API keys are stored **per-user** in the encrypted `user_api_keys` table:

```graphql
# Save credentials for a user
mutation {
  saveAlpacaCredentials(input: {
    userId: "user-123"
    apiKeyId: "PKxxxxxxxxxxxxxxxxxx"
    apiSecret: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    isPaper: true
  })
}

# Check status
query {
  alpacaCredentialsStatus(userId: "user-123") {
    isConfigured
    isValid
    isPaper
  }
}
```

**Benefits:**
- ✅ Each user has their own API keys
- ✅ Keys are encrypted at rest (AES-256-GCM)
- ✅ White-label SaaS model (users provide their own keys)
- ✅ No shared credentials
- ✅ GraphQL API for key management

### API Endpoints Used

- **Paper Trading**: `https://paper-api.alpaca.markets`
- **Market Data**: `https://data.alpaca.markets`
- **Live Trading**: `https://api.alpaca.markets` (not yet configured)

## Benefits vs Schwab

| Feature | Alpaca | Schwab |
|---------|--------|--------|
| **Setup Time** | Instant | Days (app approval) |
| **Auth Method** | API Keys | OAuth 2.0 |
| **Paper Trading** | ✅ Free | ❌ No official paper |
| **Cost** | Free | Free |
| **Market Data** | 15-min delay (free) | Real-time (free) |
| **Complexity** | Low | High |
| **Good For** | Testing/Development | Production Trading |

## Testing Checklist

- [ ] Sign up for Alpaca paper trading account
- [ ] Get API keys from Alpaca dashboard
- [ ] Start application (`npm run start:stonkss-api`)
- [ ] Save credentials via `saveAlpacaCredentials` mutation
- [ ] Verify with `alpacaCredentialsStatus` query
- [ ] Query `supportedBrokerProviders` (should include "alpaca")
- [ ] Query `brokerAccounts` with provider="alpaca"
- [ ] Get quote for a symbol
- [ ] Place a test order
- [ ] Check positions
- [ ] Get historical data

## Next Steps

### Immediate
1. Sign up for Alpaca paper trading account
2. Add API keys to `.env`
3. Test basic queries through GraphQL Playground
4. Place test orders to verify functionality

### Future Enhancements
1. ✅ **Multi-User Support**: ~~Store Alpaca API keys per-user in database~~ **DONE**
2. **Live Trading Toggle**: Automatic detection based on API key prefix (PK=paper, AK=live)
3. **Extended Hours Trading**: Add support for pre/post-market orders
4. **Crypto Support**: Alpaca also supports crypto trading
5. **Order Templates**: Bracket orders, OCO orders, OTO orders
6. **Streaming Data**: WebSocket support for real-time updates
7. **OAuth Token Storage**: Integrate with existing `OAuthTokenService`

### Integration with Existing Features

- **Scanner System**: Use Alpaca for real-time scanning with paper accounts
- **Strategy Execution**: Test strategies with paper money before live
- **Discord Bot**: Add commands to check Alpaca account status and positions

## API Limitations

### Free Tier
- 15-minute delayed market data
- 200 requests per minute rate limit
- Historical data limited to IEX feed

### Unlimited Tier (Free)
- Real-time market data
- Same rate limits
- Access to multiple data feeds

### Paper Trading
- $100,000 virtual cash (default)
- Follows real market hours
- All order types supported
- Can be reset anytime

## Troubleshooting

### Common Issues

1. **401 Unauthorized**
   - Check API keys are correct
   - Verify paper trading keys (PK prefix)

2. **Symbol Not Found**
   - Alpaca only supports US equities
   - Use proper symbol format (e.g., "AAPL")

3. **Order Rejected**
   - Check market hours
   - Verify buying power
   - Ensure valid order parameters

4. **Rate Limit Exceeded**
   - Implement caching for quotes
   - Batch requests where possible
   - Use bulk endpoints (getQuotes vs getQuote)

## Resources

- [Alpaca API Docs](https://alpaca.markets/docs/)
- [Paper Trading Guide](https://alpaca.markets/docs/trading/paper-trading/)
- [API Reference](https://alpaca.markets/docs/api-references/trading-api/)
- [Community Forum](https://forum.alpaca.markets/)
