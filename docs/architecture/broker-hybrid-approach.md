# Broker Integration: Hybrid Approach

## Overview

The Stonkss AI broker integration uses a **hybrid architecture** that combines:
1. **Generic broker interface** for common, universal operations
2. **Provider-specific resolvers** for complex, broker-specific features

This approach balances the benefits of abstraction (single API surface) with the reality that different brokers have fundamentally different capabilities and APIs.

## Philosophy

> **"Abstract what's universal, expose what's unique"**

Not all operations can or should be normalized across brokers. Forcing everything through a generic interface creates leaky abstractions with confusing optional parameters and metadata bags.

## Architecture Components

### 1. Generic Broker Interface (`IBrokerService`)

**Purpose**: Provide a unified API for operations that are truly universal across all brokers.

**Location**: `src/broker/interfaces/broker.interface.ts`

**Included Operations**:
- ✅ `getAccounts()` - Every broker has accounts with balances
- ✅ `getAccount()` - Get specific account details
- ✅ `getPositions()` - All brokers track holdings
- ✅ `placeOrder()` - Basic market/limit orders are universal
- ✅ `getOrders()` - Order history is universal
- ✅ `getQuote()` / `getQuotes()` - Simple price quotes
- ✅ `isAuthenticated()` - Authentication status check

**Example Interface**:
```typescript
export interface IBrokerService {
  getAccounts(userId: string): Promise<BrokerAccount[]>;
  getAccount(userId: string, accountNumber: string): Promise<BrokerAccount>;
  getPositions(userId: string, accountNumber: string): Promise<BrokerPosition[]>;
  placeOrder(userId: string, accountNumber: string, params: PlaceOrderParams): Promise<BrokerOrder>;
  getOrders(userId: string, accountNumber: string): Promise<BrokerOrder[]>;
  getQuote(userId: string, symbol: string): Promise<BrokerQuote>;
  getQuotes(userId: string, symbols: string[]): Promise<BrokerQuote[]>;
  isAuthenticated(userId: string): Promise<boolean>;
  getProvider(): BrokerProvider;
}
```

**Benefits**:
- Single API surface for clients (frontends don't need broker-specific code)
- Easy to switch brokers
- Consistent error handling
- Type-safe operations

### 2. Broker Adapters

**Purpose**: Translate broker-specific APIs to the generic interface.

**Location**: `src/broker/adapters/{provider}-broker.adapter.ts`

**Examples**:
- `AlpacaBrokerAdapter` - Alpaca Markets integration
- `SchwabBrokerAdapter` - Charles Schwab integration

**Pattern**:
```typescript
@Injectable()
export class AlpacaBrokerAdapter implements IBrokerService {
  constructor(private readonly alpacaApiService: AlpacaApiService) {}
  
  async getAccounts(userId: string): Promise<BrokerAccount[]> {
    const alpacaAccount = await this.alpacaApiService.getAccount(userId);
    
    // Translate Alpaca response to generic BrokerAccount
    return [{
      accountNumber: alpacaAccount.account_number,
      accountType: alpacaAccount.pattern_day_trader ? 'Pattern Day Trader' : 'Standard',
      balances: {
        cash: parseFloat(alpacaAccount.cash),
        total: parseFloat(alpacaAccount.portfolio_value),
      },
      provider: BrokerProvider.ALPACA,
    }];
  }
  
  // ... other methods
}
```

### 3. Unified Broker Resolver

**Purpose**: Single GraphQL resolver that routes to appropriate broker adapter.

**Location**: `src/broker/broker.resolver.ts`

**Pattern**:
```typescript
@Resolver()
export class BrokerResolver {
  constructor(private readonly brokerServiceFactory: BrokerServiceFactory) {}
  
  @Query(() => [BrokerAccountType])
  async brokerAccounts(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
  ): Promise<BrokerAccountType[]> {
    const brokerService = this.brokerServiceFactory.getBrokerService(provider);
    return brokerService.getAccounts(userId);
  }
}
```

**Usage**:
```graphql
query {
  brokerAccounts(userId: "user-123", provider: "alpaca") {
    accountNumber
    balances {
      cash
      total
    }
  }
}
```

### 4. Provider-Specific Resolvers

**Purpose**: Handle operations that are too different across brokers to normalize.

**When to Use**:
- Historical data (different timeframe formats, parameters)
- Advanced order types (trailing stops, brackets, OCO)
- Provider-specific features (pattern day trader status, margin calculations)
- Complex queries with broker-specific parameters

**Examples**:

#### Alpaca Historical Data Resolver
**Location**: `src/alpaca/alpaca-historical-data.resolver.ts`

```typescript
@Resolver()
export class AlpacaHistoricalDataResolver {
  constructor(private readonly alpacaApiService: AlpacaApiService) {}
  
  @Query(() => AlpacaHistoricalDataType)
  async alpacaHistoricalData(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
    @Args('timeframe') timeframe: string, // Alpaca format: "1Day", "1Hour", "5Min"
    @Args('barCount', { defaultValue: 100 }) barCount: number,
  ): Promise<AlpacaHistoricalDataType> {
    return this.alpacaApiService.getRecentHistoricalData(
      userId,
      symbol,
      timeframe as AlpacaTimeframe,
      barCount,
    );
  }
}
```

**Usage**:
```graphql
query {
  alpacaHistoricalData(
    userId: "user-123"
    symbol: "AAPL"
    timeframe: "1Day"
    barCount: 50
  ) {
    close
    timestamps
  }
}
```

#### Schwab Historical Data Resolver (Future)
**Location**: `src/schwab/schwab-historical-data.resolver.ts`

```typescript
@Resolver()
export class SchwabHistoricalDataResolver {
  constructor(private readonly schwabApiService: SchwabApiService) {}
  
  @Query(() => SchwabHistoricalDataType)
  async schwabHistoricalData(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
    @Args('periodType') periodType: string, // Schwab format: "day", "month", "year"
    @Args('frequencyType') frequencyType: string, // "minute", "daily", "weekly"
  ): Promise<SchwabHistoricalDataType> {
    return this.schwabApiService.getPriceHistory(
      userId,
      symbol,
      { periodType, frequencyType },
    );
  }
}
```

**Usage**:
```graphql
query {
  schwabHistoricalData(
    userId: "user-123"
    symbol: "AAPL"
    periodType: "day"
    frequencyType: "minute"
  ) {
    candles {
      close
      timestamp
    }
  }
}
```

## Decision Matrix: Generic vs Provider-Specific

### Use Generic Interface When:
- ✅ Operation is truly universal (every broker supports it)
- ✅ Parameters and responses are similar across brokers
- ✅ Translation to common format is straightforward
- ✅ Benefits of abstraction outweigh complexity

**Example**: Account balances
```typescript
// Every broker has this concept
interface BrokerBalance {
  cash: number;
  total: number;
}
```

### Use Provider-Specific Resolver When:
- ✅ Parameters differ significantly across brokers
- ✅ Response structures are fundamentally different
- ✅ Broker has unique features/constraints
- ✅ Normalization requires too many optional parameters or metadata fields

**Example**: Historical data timeframes
```typescript
// ❌ DON'T: Confusing generic interface
async brokerHistoricalData(
  provider: string,
  symbol: string,
  timeframe?: string,        // Alpaca uses this
  periodType?: string,       // Schwab uses this
  frequencyType?: string,    // Schwab uses this
  // ... users are confused about which params to use
)

// ✅ DO: Natural provider-specific APIs
async alpacaHistoricalData(symbol: string, timeframe: "1Day" | "1Hour")
async schwabHistoricalData(symbol: string, periodType: "day", frequencyType: "minute")
```

## Red Flags for Leaky Abstractions

Watch for these signs that an operation should be provider-specific:

1. **Metadata Bags**: If you're stuffing broker-specific data into `metadata?: Record<string, unknown>`, the abstraction is leaking
2. **Optional Parameter Explosion**: 5+ optional parameters means you're trying to please everyone
3. **Conditional Logic**: If clients need `if (provider === 'alpaca')` checks, abstraction failed
4. **Documentation Confusion**: "This parameter only works for Schwab" indicates wrong abstraction level

## Implementation Guide

### Adding a New Generic Operation

1. Confirm it's truly universal across all brokers
2. Add method to `IBrokerService` interface
3. Implement in all broker adapters
4. Add query/mutation to `BrokerResolver`
5. Create GraphQL types in `broker.type.ts`
6. Update documentation

### Adding a New Provider-Specific Operation

1. Create provider-specific resolver (e.g., `AlpacaHistoricalDataResolver`)
2. Add query/mutation with provider prefix (e.g., `alpacaHistoricalData`)
3. Create provider-specific DTOs and types
4. Register resolver in provider module (e.g., `AlpacaModule`)
5. Document natural API parameters
6. Update GraphQL schema

### Adding a New Broker Provider

1. Implement `IBrokerService` in new adapter (`{Provider}BrokerAdapter`)
2. Create provider-specific API service (`{Provider}ApiService`)
3. Handle authentication (`{Provider}AuthService`)
4. Register in `BrokerServiceFactory`
5. Add provider enum to `BrokerProvider`
6. Implement provider-specific resolvers as needed
7. Document provider-specific quirks

## Benefits of Hybrid Approach

### For Frontend Developers
- ✅ Use generic API for common operations (one API to learn)
- ✅ Use provider-specific APIs when needed (natural, clear parameters)
- ✅ No confusing optional parameters
- ✅ TypeScript types guide usage

### For Backend Developers
- ✅ Don't force unnatural abstractions
- ✅ Each broker adapter is simple and focused
- ✅ Provider-specific features don't pollute generic interface
- ✅ Easy to add new brokers without breaking existing code

### For Users
- ✅ Consistent experience for common operations
- ✅ Access to full power of each broker when needed
- ✅ Clear documentation for each provider
- ✅ No hidden limitations or workarounds

## Real-World Example: Historical Data

### Why Not Generic?

**Alpaca API**:
```
GET /v2/stocks/{symbol}/bars?timeframe=1Day&limit=100
```

**Schwab API**:
```
GET /marketdata/v1/pricehistory?periodType=day&period=1&frequencyType=minute&frequency=1
```

These are fundamentally different:
- Alpaca: Simple timeframe string (`1Day`, `5Min`)
- Schwab: Complex period + frequency combinations

**Trying to normalize**:
```typescript
// Confusing generic interface - DON'T DO THIS
interface HistoricalDataParams {
  timeframe?: string;      // For Alpaca
  periodType?: string;     // For Schwab
  period?: number;         // For Schwab
  frequencyType?: string;  // For Schwab
  frequency?: number;      // For Schwab
  // Users: "Which params do I use??"
}
```

**Better approach**:
```typescript
// Clear, natural APIs - DO THIS
alpacaHistoricalData(symbol: string, timeframe: "1Day", limit: 100)
schwabHistoricalData(symbol: string, periodType: "day", frequencyType: "minute")
```

## Migration Path

If you find a generic operation becoming too complex:

1. Create provider-specific resolvers for that operation
2. Deprecate generic operation (mark as deprecated in GraphQL schema)
3. Give clients time to migrate (6-12 months)
4. Remove generic operation
5. Update documentation

## Testing Strategy

### Generic Operations
- Test each adapter independently
- Verify all adapters return compatible responses
- Test broker factory routing
- Integration tests with each provider

### Provider-Specific Operations
- Test provider service directly
- Test provider resolver
- No need to test across providers (they're independent)

## Summary

The hybrid broker approach:
- **Abstracts** common operations for consistency
- **Exposes** unique features naturally
- **Avoids** leaky abstractions and confusing parameters
- **Enables** easy addition of new brokers
- **Provides** clear, type-safe APIs for frontend developers

**Key Principle**: If an abstraction makes the code more confusing than having separate implementations, don't abstract it.
