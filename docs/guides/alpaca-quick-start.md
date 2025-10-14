# Alpaca Quick Start

## 🚀 Get Started in 5 Minutes

### 1. Sign Up (2 minutes)
```bash
# Visit: https://alpaca.markets
# Click: "Get API Keys"
# Choose: "Paper Trading Only"
# No credit card required!
```

### 2. Get Your Keys (1 minute)
```bash
# From Alpaca Dashboard:
# 1. Go to "Paper Trading"
# 2. Generate API Keys
# 3. Copy both keys
```

### 3. Start Server (30 seconds)
```bash
# Start the server
npm run start:stonkss-api
```

### 4. Save Your Keys via GraphQL (1 minute)
```graphql
# Open GraphQL Playground: http://localhost:3000/graphql
# Save your Alpaca credentials:

mutation {
  saveAlpacaCredentials(input: {
    userId: "your-user-id"
    apiKeyId: "PKxxxxxxxxxxxxxxxxxx"
    apiSecret: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    isPaper: true
  })
}
# Returns: true
```

## 📝 Quick Test Queries

### Check Credentials Status
```graphql
query {
  alpacaCredentialsStatus(userId: "your-user-id") {
    isConfigured
    isValid
    isPaper
    apiKeyPrefix
    lastValidatedAt
  }
}
```

### Validate Credentials
```graphql
mutation {
  validateAlpacaCredentials(userId: "your-user-id")
}
# Returns: true if valid, false otherwise
```

### Check Supported Providers
```graphql
query {
  supportedBrokerProviders
}
# Should see: ["schwab", "alpaca"]
```

### Get Your Account
```graphql
query {
  brokerAccounts(userId: "test-user", provider: "alpaca") {
    accountNumber
    balances {
      cash
      total
      currency
    }
    metadata
  }
}
# You should see $100,000 cash!
```

### Get a Stock Quote
```graphql
query {
  brokerQuote(userId: "test-user", provider: "alpaca", symbol: "AAPL") {
    symbol
    lastPrice
    change
    changePercent
  }
}
```

### Place Your First Paper Trade
```graphql
mutation {
  placeBrokerOrder(
    userId: "test-user"
    provider: "alpaca"
    accountNumber: "YOUR_ACCOUNT_NUMBER"
    orderInput: {
      symbol: "AAPL"
      quantity: 1
      side: BUY
      type: MARKET
    }
  ) {
    id
    status
    symbol
    quantity
    side
  }
}
# Congrats! You just placed a paper trade! 🎉
```

### Check Your Positions
```graphql
query {
  brokerPositions(
    userId: "test-user"
    provider: "alpaca"
    accountNumber: "YOUR_ACCOUNT_NUMBER"
  ) {
    symbol
    quantity
    averagePrice
    marketValue
    unrealizedPnL
  }
}
```

## 🎯 What You Can Do Now

- ✅ Place unlimited paper trades
- ✅ Test your trading strategies
- ✅ Get real-time market data (15-min delay)
- ✅ Track positions and P&L
- ✅ No risk - it's all virtual money!

## 💡 Pro Tips

1. **Market Hours**: Paper trading follows real market hours (9:30 AM - 4:00 PM ET)
2. **Reset Account**: Can reset to $100k anytime in Alpaca dashboard
3. **Real-Time Data**: Sign up for Unlimited tier (free) for real-time quotes
4. **Order Types**: Try limit orders, stop orders, stop-limit orders

## 🐛 Troubleshooting

**Can't connect?**
- Check your API keys in `.env`
- Make sure keys start with `PK` (paper trading)
- Restart the server after changing `.env`

**Symbol not found?**
- Alpaca only supports US stocks
- Use ticker symbol only (e.g., "AAPL" not "AAPL.US")

**Order rejected?**
- Check if market is open
- Verify you have enough buying power
- Try a market order first (simpler)

## 📚 Next Steps

1. ✅ Place your first paper trade
2. Try different order types (limit, stop)
3. Get historical data for backtesting
4. Integrate with your trading scanner
5. Test your trading strategies

## 🔗 Useful Links

- [Full Setup Guide](./alpaca-paper-trading-setup.md)
- [Architecture Overview](../architecture/alpaca-integration.md)
- [Broker API Examples](./broker-api-examples.md)
- [Alpaca Docs](https://alpaca.markets/docs/)

---

**Ready to trade?** Follow the 5-minute setup above and start testing! 🚀
