# Broker Abstraction Layer

## Overview

The Broker Abstraction Layer provides a unified interface for interacting with multiple broker providers (Schwab, Kraken, Coinbase, etc.) through a single, consistent GraphQL API.

## Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                     Broker Module                              │
├───────────────────────────────────────────────────────────────┤
│  BrokerResolver (GraphQL API)                                  │
│    ↓                                                           │
│  BrokerServiceFactory (Provider Router)                        │
│    ↓                                                           │
│  IBrokerService (Generic Interface)                            │
│    ↓                                                           │
│  ┌──────────────┬──────────────┬─────────────┬──────────────┐ │
│  │ Schwab      │ Kraken       │ Coinbase    │ Robinhood    │ │
│  │ Adapter     │ Adapter      │ Adapter     │ Adapter      │ │
│  │             │ (Coming)     │ (Coming)    │ (Coming)     │ │
│  └──────────────┴──────────────┴─────────────┴──────────────┘ │
└───────────────────────────────────────────────────────────────┘
```

## Benefits

### 1. Single API Surface
- One set of GraphQL queries/mutations for all brokers
- No need to learn provider-specific APIs
- Consistent parameter names and return types

### 2. Easy Integration
- Add new brokers by implementing `IBrokerService`
- No changes required to consuming code
- Automatic GraphQL schema generation

### 3. Provider-Agnostic Code
- Business logic doesn't depend on specific brokers
- Easy to switch between brokers
- Simplified testing with mock implementations

### 4. Type Safety
- Full TypeScript types across all providers
- Compile-time error checking
- IDE autocomplete support

## Usage

### Query Accounts from Any Broker

```graphql
query {
  # Get Schwab accounts
  schwabAccounts: brokerAccounts(userId: "user-123", provider: "schwab") {
    accountNumber
    accountType
    provider
    balances {
      cash
      margin
      total
      currency
    }
  }
  
  # Get Kraken accounts (when implemented)
  krakenAccounts: brokerAccounts(userId: "user-123", provider: "kraken") {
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

### Get Quotes from Any Broker

```graphql
query {
  # Get stock quote from Schwab
  appleStock: brokerQuote(userId: "user-123", provider: "schwab", symbol: "AAPL") {
    symbol
    lastPrice
    change
    changePercent
    provider
  }
  
  # Get crypto quote from Kraken (when implemented)
  bitcoin: brokerQuote(userId: "user-123", provider: "kraken", symbol: "BTC-USD") {
    symbol
    lastPrice
    change
    changePercent
    provider
  }
}
```

### Place Orders

```graphql
mutation {
  placeBrokerOrder(input: {
    userId: "user-123"
    provider: "schwab"
    accountNumber: "12345"
    symbol: "AAPL"
    quantity: 10
    price: 150.00
    type: "LIMIT"
    side: "BUY"
  }) {
    id
    status
    symbol
    quantity
    price
    provider
    createdAt
  }
}
```

### Check Supported Providers

```graphql
query {
  supportedBrokerProviders
}
```

Response:
```json
{
  "data": {
    "supportedBrokerProviders": ["schwab", "kraken"]
  }
}
```

## Generic Data Models

### BrokerAccount
```typescript
{
  accountNumber: string;    // Broker-specific account ID
  accountType: string;      // "margin", "cash", "spot", "futures"
  balances: {
    cash: number;           // Available cash
    margin?: number;        // Margin/credit (0 for crypto)
    total: number;          // Total account value
    currency?: string;      // "USD", "EUR", "BTC"
  };
  provider: BrokerProvider; // "schwab", "kraken", etc.
}
```

### BrokerOrder
```typescript
{
  id: string;
  status: OrderStatus;      // PENDING, OPEN, FILLED, etc.
  symbol: string;
  quantity: number;
  price?: number;
  type: OrderType;          // MARKET, LIMIT, STOP, etc.
  side: OrderSide;          // BUY, SELL
  createdAt: Date;
  filledAt?: Date;
  filledQuantity?: number;
  averageFillPrice?: number;
  provider: BrokerProvider;
}
```

### BrokerQuote
```typescript
{
  symbol: string;
  bidPrice?: number;
  askPrice?: number;
  lastPrice: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  timestamp: Date;
  provider: BrokerProvider;
}
```

### BrokerPosition
```typescript
{
  symbol: string;
  quantity: number;
  averagePrice: number;
  marketValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  provider: BrokerProvider;
}
```

## Adding a New Broker

### 1. Create Broker Adapter

```typescript
// src/broker/adapters/kraken-broker.adapter.ts
import { Injectable } from '@nestjs/common';
import { IBrokerService, BrokerAccount, BrokerProvider } from '../interfaces/broker.interface';
import { KrakenApiService } from '../../kraken/kraken-api.service';

@Injectable()
export class KrakenBrokerAdapter implements IBrokerService {
  constructor(private krakenApi: KrakenApiService) {}

  getProvider(): BrokerProvider {
    return BrokerProvider.KRAKEN;
  }

  async getAccounts(userId: string): Promise<BrokerAccount[]> {
    const krakenAccounts = await this.krakenApi.getAccounts(userId);
    
    // Map Kraken data to generic BrokerAccount format
    return krakenAccounts.map(account => ({
      accountNumber: account.id,
      accountType: 'spot', // Kraken uses spot accounts
      balances: {
        cash: account.availableBalance,
        total: account.totalBalance,
        currency: 'USD',
      },
      provider: BrokerProvider.KRAKEN,
    }));
  }

  // Implement other IBrokerService methods...
}
```

### 2. Register in Factory

```typescript
// src/broker/broker-service.factory.ts
constructor(
  private readonly schwabAdapter: SchwabBrokerAdapter,
  private readonly krakenAdapter: KrakenBrokerAdapter, // Add new adapter
) {
  this.registerBroker(BrokerProvider.SCHWAB, schwabAdapter);
  this.registerBroker(BrokerProvider.KRAKEN, krakenAdapter); // Register it
}
```

### 3. Add to Module

```typescript
// src/broker/broker.module.ts
@Module({
  imports: [SchwabModule, KrakenModule], // Import provider module
  providers: [
    BrokerResolver,
    BrokerServiceFactory,
    SchwabBrokerAdapter,
    KrakenBrokerAdapter, // Add adapter
  ],
  exports: [BrokerServiceFactory],
})
export class BrokerModule {}
```

### 4. Test

```graphql
query {
  brokerAccounts(userId: "user-123", provider: "kraken") {
    accountNumber
    provider
    balances { total }
  }
}
```

## Status: Work in Progress 🚧

### Currently Implemented
- ✅ Generic broker interfaces
- ✅ GraphQL API layer
- ✅ Service factory pattern
- ✅ Schwab adapter (in progress)
- ✅ Comprehensive documentation

### Coming Soon
- [ ] Complete Schwab adapter implementation
- [ ] Kraken adapter (crypto)
- [ ] Coinbase adapter (crypto)
- [ ] Robinhood adapter
- [ ] Interactive Brokers adapter
- [ ] Position tracking
- [ ] Order history
- [ ] Real-time market data subscriptions

## API Reference

### Queries

#### `supportedBrokerProviders`
Returns list of all supported broker providers.

**Returns:** `[String]`

#### `brokerAccounts(userId: String!, provider: String!)`
Get all accounts from a specific broker.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider ("schwab", "kraken", etc.)

**Returns:** `[BrokerAccountType]`

#### `brokerAccount(userId: String!, provider: String!, accountNumber: String!)`
Get specific account details.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider
- `accountNumber` - Account identifier

**Returns:** `BrokerAccountType`

#### `brokerOrders(userId: String!, provider: String!, accountNumber: String!)`
Get orders for an account.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider
- `accountNumber` - Account identifier

**Returns:** `[BrokerOrderType]`

#### `brokerQuote(userId: String!, provider: String!, symbol: String!)`
Get a single quote.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider
- `symbol` - Trading symbol

**Returns:** `BrokerQuoteType`

#### `brokerQuotes(userId: String!, provider: String!, symbols: [String!]!)`
Get multiple quotes.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider
- `symbols` - Array of trading symbols

**Returns:** `[BrokerQuoteType]`

#### `brokerPositions(userId: String!, provider: String!, accountNumber: String!)`
Get positions for an account.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider
- `accountNumber` - Account identifier

**Returns:** `[BrokerPositionType]`

#### `isBrokerAuthenticated(userId: String!, provider: String!)`
Check if user is authenticated with a broker.

**Parameters:**
- `userId` - User identifier
- `provider` - Broker provider

**Returns:** `Boolean`

### Mutations

#### `placeBrokerOrder(input: PlaceOrderInput!)`
Place an order through a broker.

**Input:**
```typescript
{
  userId: String!
  provider: String!
  accountNumber: String!
  symbol: String!
  quantity: Float!
  price: Float
  type: OrderType!    // MARKET, LIMIT, STOP, STOP_LIMIT
  side: OrderSide!    // BUY, SELL
}
```

**Returns:** `BrokerOrderType`

## Related Documentation

- [Schwab Integration](./schwab-integration.md)
- [OAuth Token System](./integration-token-system.md)
- [Trading Strategy](./trading-strategy.md)

## Support

For implementation questions or to request new broker integrations:
- Review existing adapters in `src/broker/adapters/`
- Check `IBrokerService` interface in `src/broker/interfaces/broker.interface.ts`
- Follow the "Adding a New Broker" guide above
