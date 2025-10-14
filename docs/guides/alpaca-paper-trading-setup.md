# Alpaca Paper Trading Integration Guide

## Overview

Alpaca Markets provides free paper trading with a simple API key-based authentication. This guide will help you set up Alpaca for testing trading functionality.

## Why Alpaca?

- **Completely Free** - No subscription, no minimum balance
- **Instant Access** - No application process for paper trading
- **Simple Auth** - API keys instead of OAuth flows
- **Real Market Data** - 15-minute delayed quotes (free), real-time with subscription
- **Full Features** - All trading features work in paper mode

## Setup Instructions

### 1. Create Alpaca Account

1. Visit [https://alpaca.markets](https://alpaca.markets)
2. Click "Get API Keys" or "Start Trading"
3. Choose "Paper Trading Only"
4. Complete basic account creation (email, password)
5. **No financial information required** for paper trading

### 2. Get API Keys

1. After signup, go to your dashboard
2. Navigate to "Paper Trading" section
3. Generate API keys:
   - **API Key ID** - Starts with `PK` for paper trading
   - **Secret Key** - Keep this secure
4. Copy both keys

### 3. Start the Application

```bash
npm run start:stonkss-api
```

### 4. Save Your Credentials

Open GraphQL Playground at `http://localhost:3000/graphql` and save your credentials:

```graphql
mutation {
  saveAlpacaCredentials(input: {
    userId: "your-user-id"
    apiKeyId: "PKxxxxxxxxxxxxxxxxxx"
    apiSecret: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    isPaper: true
  })
}
```

**Important**: 
- Paper trading keys start with `PK`
- Live trading keys start with `AK`
- Keys are stored **encrypted** in the database
- Each user has their own API keys

### 5. Verify Setup

Check credentials status:

```graphql
query {
  alpacaCredentialsStatus(userId: "your-user-id") {
    isConfigured
    isValid
    isPaper
    apiKeyPrefix
  }
}
```

Then test account access:

```graphql
query {
  brokerAccounts(userId: "your-user-id", provider: "alpaca") {
    accountNumber
    accountType
    provider
    balances {
      cash
      total
      currency
    }
  }
}
```

## Managing API Keys

### Save or Update Keys

```graphql
mutation {
  saveAlpacaCredentials(input: {
    userId: "your-user-id"
    apiKeyId: "PKxxxxxxxxxxxxxxxxxx"
    apiSecret: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    isPaper: true
  })
}
```

### Check Status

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

### Validate Keys

```graphql
mutation {
  validateAlpacaCredentials(userId: "your-user-id")
}
```

### Delete Keys

```graphql
mutation {
  deleteAlpacaCredentials(userId: "your-user-id")
}
```

## Using Alpaca Paper Trading

### Check Account

```graphql
query {
  brokerAccounts(userId: "your-user-id", provider: "alpaca") {
    accountNumber
    balances {
      cash
      margin
      total
      currency
    }
    metadata
  }
}
```

### Get Quote

```graphql
query {
  brokerQuote(userId: "your-user-id", provider: "alpaca", symbol: "AAPL") {
    symbol
    lastPrice
    bidPrice
    askPrice
    change
    changePercent
    volume
    timestamp
  }
}
```

### Place Order

```graphql
mutation {
  placeBrokerOrder(
    userId: "your-user-id"
    provider: "alpaca"
    accountNumber: "your-account-number"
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
    quantity
    side
    type
    createdAt
  }
}
```

### Get Orders

```graphql
query {
  brokerOrders(
    userId: "your-user-id"
    provider: "alpaca"
    accountNumber: "your-account-number"
  ) {
    id
    symbol
    quantity
    side
    type
    status
    price
    filledQuantity
    averageFillPrice
    createdAt
  }
}
```

### Get Positions

```graphql
query {
  brokerPositions(
    userId: "your-user-id"
    provider: "alpaca"
    accountNumber: "your-account-number"
  ) {
    symbol
    quantity
    averagePrice
    marketValue
    unrealizedPnL
    unrealizedPnLPercent
  }
}
```

### Get Historical Data

```graphql
query {
  brokerHistoricalData(
    userId: "your-user-id"
    provider: "alpaca"
    symbol: "AAPL"
    params: {
      frequencyType: DAILY
      frequency: 1
    }
  ) {
    symbol
    candles {
      open
      high
      low
      close
      volume
      timestamp
    }
  }
}
```

## Paper Trading Features

### Default Account

- **$100,000 virtual cash** - Default starting balance
- **Unlimited trades** - No commission fees
- **Real market prices** - Uses live market data (15-min delayed)
- **Reset available** - Can reset account balance anytime

### Order Types Supported

- **Market Orders** - Execute at current market price
- **Limit Orders** - Execute at specified price or better
- **Stop Orders** - Trigger when price reaches stop price
- **Stop Limit Orders** - Stop order that becomes limit order

### Market Data

- **Free tier**: 15-minute delayed quotes
- **Unlimited tier** (free signup): Real-time quotes
- **Supports**: Stocks and ETFs (US markets)

## API Endpoints

The Alpaca adapter automatically uses:

- **Paper Trading API**: `https://paper-api.alpaca.markets`
- **Market Data API**: `https://data.alpaca.markets`

## Troubleshooting

### "Unauthorized" Error

- Verify API keys are correct in `.env`
- Ensure you're using paper trading keys (start with `PK`)
- Check that keys haven't been regenerated

### "Symbol not found" Error

- Verify symbol format (e.g., `AAPL`, not `AAPL.US`)
- Alpaca only supports US equities
- Check market hours (paper trading follows real market hours)

### Orders Not Executing

- Paper trading follows real market hours (9:30 AM - 4:00 PM ET)
- Use `extended_hours: true` for pre/post-market trading
- Check if sufficient buying power available

### Market Data Delays

- Free tier has 15-minute delay
- Sign up for Unlimited plan (free) for real-time
- Historical data is always accurate

## Upgrading to Live Trading

When ready for real money:

1. Complete KYC verification in Alpaca dashboard
2. Link bank account
3. Get live API keys (start with `AK`)
4. Update `.env` with live keys
5. Configure adapter to use live endpoint

**Note**: The code automatically detects paper vs live keys based on prefix.

## API Documentation

For more details, see:
- [Alpaca Trading API Docs](https://alpaca.markets/docs/api-references/trading-api/)
- [Market Data API Docs](https://alpaca.markets/docs/api-references/market-data-api/)
- [Paper Trading Guide](https://alpaca.markets/docs/trading/paper-trading/)

## Next Steps

1. Test basic account queries
2. Place test orders
3. Monitor positions
4. Test different order types
5. Integrate with your trading strategy

## Support

- **Alpaca Support**: [https://alpaca.markets/support](https://alpaca.markets/support)
- **API Status**: [https://status.alpaca.markets/](https://status.alpaca.markets/)
- **Community Forum**: [https://forum.alpaca.markets/](https://forum.alpaca.markets/)
