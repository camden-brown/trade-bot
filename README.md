# Stonkss AI

## Getting Started

### Prerequisites

- Node.js (use nvm: `nvm use`)
- PostgreSQL database

### Database Configuration

Database settings are centralized in `apps/stonkss-api/src/config/database.config.ts` and shared between:
- **Runtime app** (`app.module.ts`) - Uses synchronize in development, migrations in production
- **CLI operations** (`data-source.ts`) - Always uses migrations, never synchronize

Update your `.env` file with actual database credentials.

### Database Migrations

**Prerequisites**: PostgreSQL must be running and accessible with the credentials in `.env`.

Use TypeORM migrations for database schema changes (recommended for production):

```bash
# Generate a migration from entity changes (like Rails generate)
npm run migration:generate -- MigrationName

# Create an empty migration file (like Rails generate migration)
npm run migration:create -- MigrationName

# Run pending migrations (like Rails db:migrate)
npm run migration:run

# Revert the last migration (like Rails db:rollback)
npm run migration:revert
```

Migrations are stored in `apps/stonkss-api/src/migrations/`.

**Note**: Migration generation requires an active database connection to compare current schema with entity definitions.

### Running the NestJS API

To start the `stonkss-api` backend:

```bash
npm run start:stonkss-api
```

This will serve the NestJS application on the default port (usually 3000).

### GraphQL Playground

Once the server is running, you can access the GraphQL Playground at:
- http://localhost:3000/graphql

Available queries and mutations:
- `users`: Get all users
- `user(id: String!)`: Get a user by UUID
- `createUser(firstName: String!, lastName: String!)`: Create a new user
- `updateUser(updateUserInput: UpdateUserInput!)`: Update a user
- `deleteUser(id: String!)`: Delete a user

**Note**: All IDs are now UUIDs (strings) instead of integers.

### Charles Schwab Developer API Integration

The application includes integration with the Charles Schwab Developer API for trading and market data.

#### Setup

1. **Register for Schwab Developer API**:
   - Visit [Schwab Developer Portal](https://developer.schwab.com/)
   - Create an account and register an application
   - Note your Client ID and Client Secret

2. **Configure Environment Variables**:
   - Copy `.env.example` to `.env`
   - Fill in your Schwab API credentials:
     ```
     SCHWAB_CLIENT_ID=your_client_id
     SCHWAB_CLIENT_SECRET=your_client_secret
     SCHWAB_REDIRECT_URI=http://localhost:3000/auth/schwab/callback
     ```

3. **OAuth2 Authentication Flow**:
   - Start the authentication process by calling `getAuthUrl` query
   - Visit the returned URL in your browser to authorize the application
   - Handle the callback at `/auth/schwab/callback` (implementation needed)

#### Available GraphQL Operations

**Queries**:
- `getAccounts`: Get all trading accounts
- `getOrders(accountNumber: String!)`: Get orders for a specific account
- `getQuote(symbol: String!)`: Get quote for a single symbol
- `getQuotes(symbols: [String!]!)`: Get quotes for multiple symbols
- `getAuthUrl`: Get OAuth2 authorization URL

**Mutations**:
- `placeOrder(accountNumber: String!, symbol: String!, quantity: Int!, price: Float!, type: String!, side: String!)`: Place a new order

**Note**: Authentication must be completed before using account/order endpoints.

Base Nx integrated monorepo. No apps or libs yet.

## Quick start

1. Install dependencies
2. Open the project and use Nx commands when needed

### Scripts

- `npm run nx -- --version` – show Nx version
- `npm run graph` – open the project graph
- `npm run lint` – lint workspace (no projects yet)
- `npm run format` – format with Prettier
