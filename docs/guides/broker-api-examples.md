# Broker API Examples

Quick reference for common broker operations using the unified GraphQL API.

## Setup

Access GraphQL Playground at: `http://localhost:3000/graphql`

## Basic Queries

### Check Supported Brokers

```graphql
query {
  supportedBrokerProviders
}
```

### Get All Accounts

```graphql
query GetAccounts($userId: String!, $provider: String!) {
  brokerAccounts(userId: $userId, provider: $provider) {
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
}
```

**Variables:**
```json
{
  "userId": "c29780b1-620a-40fe-bbfc-69319315d9ef",
  "provider": "schwab"
}
```

### Get Single Account

```graphql
query GetAccount($userId: String!, $provider: String!, $accountNumber: String!) {
  brokerAccount(userId: $userId, provider: $provider, accountNumber: $accountNumber) {
    accountNumber
    accountType
    balances {
      cash
      margin
      total
    }
  }
}
```

### Get Quote

```graphql
query GetQuote($userId: String!, $provider: String!, $symbol: String!) {
  brokerQuote(userId: $userId, provider: $provider, symbol: $symbol) {
    symbol
    lastPrice
    bidPrice
    askPrice
    change
    changePercent
    volume
    timestamp
    provider
  }
}
```

**Variables:**
```json
{
  "userId": "c29780b1-620a-40fe-bbfc-69319315d9ef",
  "provider": "schwab",
  "symbol": "AAPL"
}
```

### Get Multiple Quotes

```graphql
query GetQuotes($userId: String!, $provider: String!, $symbols: [String!]!) {
  brokerQuotes(userId: $userId, provider: $provider, symbols: $symbols) {
    symbol
    lastPrice
    change
    changePercent
    provider
  }
}
```

**Variables:**
```json
{
  "userId": "c29780b1-620a-40fe-bbfc-69319315d9ef",
  "provider": "schwab",
  "symbols": ["AAPL", "GOOGL", "MSFT"]
}
```

### Get Orders

```graphql
query GetOrders($userId: String!, $provider: String!, $accountNumber: String!) {
  brokerOrders(userId: $userId, provider: $provider, accountNumber: $accountNumber) {
    id
    status
    symbol
    quantity
    price
    type
    side
    createdAt
    filledAt
    filledQuantity
    averageFillPrice
    provider
  }
}
```

### Get Positions

```graphql
query GetPositions($userId: String!, $provider: String!, $accountNumber: String!) {
  brokerPositions(userId: $userId, provider: $provider, accountNumber: $accountNumber) {
    symbol
    quantity
    averagePrice
    marketValue
    unrealizedPnL
    unrealizedPnLPercent
    provider
  }
}
```

### Check Authentication

```graphql
query IsAuthenticated($userId: String!, $provider: String!) {
  isBrokerAuthenticated(userId: $userId, provider: $provider)
}
```

## Mutations

### Place Market Order

```graphql
mutation PlaceMarketOrder($input: PlaceOrderInput!) {
  placeBrokerOrder(input: $input) {
    id
    status
    symbol
    quantity
    type
    side
    createdAt
    provider
  }
}
```

**Variables:**
```json
{
  "input": {
    "userId": "c29780b1-620a-40fe-bbfc-69319315d9ef",
    "provider": "schwab",
    "accountNumber": "12345678",
    "symbol": "AAPL",
    "quantity": 10,
    "type": "MARKET",
    "side": "BUY"
  }
}
```

### Place Limit Order

```graphql
mutation PlaceLimitOrder($input: PlaceOrderInput!) {
  placeBrokerOrder(input: $input) {
    id
    status
    symbol
    quantity
    price
    type
    side
    createdAt
    provider
  }
}
```

**Variables:**
```json
{
  "input": {
    "userId": "c29780b1-620a-40fe-bbfc-69319315d9ef",
    "provider": "schwab",
    "accountNumber": "12345678",
    "symbol": "AAPL",
    "quantity": 10,
    "price": 150.50,
    "type": "LIMIT",
    "side": "BUY"
  }
}
```

## Multi-Provider Queries

### Compare Prices Across Brokers

```graphql
query ComparePrices($userId: String!, $symbol: String!) {
  schwabPrice: brokerQuote(userId: $userId, provider: "schwab", symbol: $symbol) {
    symbol
    lastPrice
    provider
  }
  krakenPrice: brokerQuote(userId: $userId, provider: "kraken", symbol: $symbol) {
    symbol
    lastPrice
    provider
  }
}
```

### Get All Accounts from All Brokers

```graphql
query GetAllAccounts($userId: String!) {
  schwabAccounts: brokerAccounts(userId: $userId, provider: "schwab") {
    accountNumber
    accountType
    balances { total }
    provider
  }
  krakenAccounts: brokerAccounts(userId: $userId, provider: "kraken") {
    accountNumber
    accountType
    balances { total }
    provider
  }
}
```

## Error Handling

Errors return standard GraphQL error format:

```json
{
  "errors": [
    {
      "message": "Broker provider \"invalid\" is not supported",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["brokerAccounts"]
    }
  ],
  "data": null
}
```

Common error scenarios:
- **Unsupported provider**: Provider string doesn't match any registered broker
- **Not authenticated**: User hasn't connected their broker account
- **Invalid account**: Account number doesn't exist or doesn't belong to user
- **API error**: Broker API returned an error (rate limit, invalid symbol, etc.)

## TypeScript Client Example

```typescript
import { ApolloClient, gql } from '@apollo/client';

const GET_ACCOUNTS = gql`
  query GetAccounts($userId: String!, $provider: String!) {
    brokerAccounts(userId: $userId, provider: $provider) {
      accountNumber
      balances { total }
    }
  }
`;

const client = new ApolloClient({
  uri: 'http://localhost:3000/graphql',
});

const result = await client.query({
  query: GET_ACCOUNTS,
  variables: {
    userId: 'user-123',
    provider: 'schwab',
  },
});

console.log(result.data.brokerAccounts);
```

## Related Documentation

- [Broker Abstraction Architecture](../architecture/broker-abstraction.md)
- [Schwab Integration](../architecture/schwab-integration.md)
- [GraphQL Schema](../../schema.gql)
