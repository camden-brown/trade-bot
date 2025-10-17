# Stonkss AI - AI Agent Instructions

## Architecture Overview

**NX Monorepo** with NestJS backend featuring:

- Feature-based modules (`src/users/`, `src/schwab/`)
- Shared database config between runtime (`getDatabaseConfig()`) and CLI (`getDataSourceConfig()`)
- GraphQL API with Apollo Server (auto-generated schema at `schema.gql`)
- TypeORM with PostgreSQL, UUID primary keys, and migration-based schema management

## Key Patterns & Conventions

### Entity Design

- **UUID Primary Keys**: All entities use `@PrimaryGeneratedColumn('uuid')` with `uuid_generate_v4()` in migrations
- **Definite Assignment**: Use `!` assertion for required properties (e.g., `id!: string;`)
- **Entity Location**: `src/{feature}/entities/{entity}.entity.ts`
- **Enums Over String Literals**: Always prefer TypeScript enums over string literal unions for entity fields (e.g., `BrokerType` enum instead of `'ALPACA' | 'SCHWAB'`)
  - Create enums in `src/{feature}/enums/` directory
  - Use enum in entity with `@Column({ type: 'varchar', enum: EnumName })`
  - Export enums for use in DTOs, services, and GraphQL types

### Module Structure

```
src/{feature}/
├── entities/           # TypeORM entities
├── services/          # Service layer (business logic)
├── interfaces/        # TypeScript interfaces
├── enums/            # Feature-specific TypeScript enums (optional)
├── dto/              # GraphQL input types
├── {feature}.type.ts # GraphQL object types
├── {feature}.resolver.ts
└── {feature}.module.ts
```

### Shared Directory

- **Purpose**: Cross-module utilities, enums, interfaces, and constants
- **Location**: `src/shared/`
- **Structure**:
  ```
  src/shared/
  ├── enums/          # Shared enums used across multiple modules
  ├── interfaces/     # Shared TypeScript interfaces (future)
  ├── utils/          # Shared utility functions (future)
  └── index.ts        # Barrel export
  ```
- **Usage**: Import from `../../shared/enums` or `../../shared`
- **Guidelines**:
  - Place enums in `src/shared/enums/` if used by 2+ modules
  - Keep feature-specific enums in their respective module
  - Always use barrel exports (`index.ts`) for clean imports

### Shared OAuth Module

- **Purpose**: Generic OAuth 2.0 token management for third-party service authentication
- **Location**: `src/oauth/`
- **Key Components**:
  - `OAuthTokenService` - Reusable CRUD operations for OAuth tokens
  - `OAuthProvider` enum - Type-safe provider names (SCHWAB, FINNHUB, OPENAI, etc.)
  - `OAuthTokens` interface - Generic OAuth token structure
  - `OAuthToken` entity - Database model for `oauth_tokens` table
- **Usage**: Provider-specific services (e.g., `SchwabTokenService`) delegate to `OAuthTokenService`
- **Pattern**: Service delegation with provider enum for type safety

### Database Configuration

- **Runtime**: `getDatabaseConfig()` - uses `synchronize` in development, migrations in production
- **CLI Operations**: `getDataSourceConfig()` - always uses migrations, never synchronize
- **Shared Base**: Common config in `baseConfig` object with environment variable fallbacks

### GraphQL Integration

- **Resolvers**: Use `@Resolver(() => Type)` with explicit type parameters
- **Object Types**: Separate `.type.ts` files with `@ObjectType()` and `@Field()` decorators
- **Input Types**: DTOs in `dto/` folder for mutations
- **Auto Schema**: Generated at `schema.gql` with playground enabled

### Broker Integration (Hybrid Approach)

**Core Philosophy**: Generic abstraction for common operations, provider-specific implementations for complex features

#### Generic Broker Interface (`IBrokerService`)

**Use for operations that are truly universal across all brokers:**

- ✅ Account balances (`getAccounts`, `getAccount`)
- ✅ Basic market/limit orders (`placeOrder`)
- ✅ Positions (`getPositions`)
- ✅ Simple quotes (`getQuote`, `getQuotes`)
- ✅ Order history (`getOrders`)
- ✅ Authentication status (`isAuthenticated`)

**Location**: `src/broker/interfaces/broker.interface.ts`
**Adapters**: `src/broker/adapters/{provider}-broker.adapter.ts`
**Resolver**: `src/broker/broker.resolver.ts` (single unified API)

#### Provider-Specific Resolvers

**Use for features with significant differences across brokers:**

- ✅ Historical data (different timeframe formats, parameters)
- ✅ Advanced order types (trailing stops, brackets, OCO)
- ✅ Provider-specific features (pattern day trader rules, margin calculations)
- ✅ Complex queries with broker-specific parameters

**Pattern**: Each provider has dedicated resolver and service

- **Alpaca**: `AlpacaHistoricalDataResolver` with `alpacaHistoricalData` query
- **Schwab**: `SchwabResolver` with provider-specific queries
- **Others**: Follow same pattern

#### When to Choose Generic vs Provider-Specific

**Generic Interface** (forces normalization):

- Simple, universal operations
- Same parameters/response across all providers
- Benefit: Single API surface for clients

**Provider-Specific** (natural API):

- Complex features with different capabilities
- Provider-specific parameters that don't translate well
- Benefit: Natural API that doesn't force awkward abstractions

**Red Flag**: If you need lots of `metadata` fields or optional parameters to accommodate provider differences, use provider-specific resolver instead

#### Example: Historical Data (Provider-Specific)

```typescript
// ❌ DON'T: Try to force generic interface with optional params
brokerHistoricalData(
  provider: string,
  periodType?: string,      // Schwab concept
  frequencyType?: string,   // Schwab concept
  timeframe?: string,       // Alpaca concept
  // ... confusing for users
)

// ✅ DO: Provider-specific resolvers with natural APIs
alpacaHistoricalData(symbol: string, timeframe: "1Day" | "1Hour")
schwabHistoricalData(symbol: string, periodType: DAY, frequencyType: MINUTE)
```

### External API Integration

- **Service Pattern**: Dedicated services for external APIs (e.g., `SchwabAuthService`, `SchwabApiService`)
- **Token Management**: Use `OAuthTokenService` for OAuth token CRUD operations
- **Provider Enum**: Always use `OAuthProvider` enum for type safety (never string literals)
- **Interface Extension**: Provider-specific token interfaces extend `OAuthTokens`
- **Service Delegation**: Provider services delegate token operations to `OAuthTokenService`
- **HTTP Client**: Use `@nestjs/axios` with `HttpModule`
- **Type Safety**: Define interfaces for all API responses, avoid `any` types
- **Error Handling**: Comprehensive logging with `this.logger.error()`

### Migration Workflow

- **Auto-Generation**: `npm run migration:generate -- --args.name=MigrationName` - Automatically generates migration by comparing entity definitions to database schema (requires active DB connection)
- **Manual Creation**: `npm run migration:create -- --args.name=MigrationName` - Creates empty migration template for manual implementation (no DB needed)
- **Execution**: `npm run migration:run` - Runs all pending migrations
- **Rollback**: `npm run migration:revert` - Reverts the last executed migration
- **Naming**: Automatically timestamp-prefixed (e.g., `1699123456789-CreateUsersTable.ts`) - TypeORM CLI generates unique millisecond timestamps automatically
- **TypeORM API Preferred**: Always prefer TypeORM's `Table`, `TableColumn`, `TableForeignKey`, `TableIndex` classes over raw SQL queries
- **No Raw SQL**: Avoid `queryRunner.query()` with raw SQL strings - use TypeORM's programmatic API methods like `createTable()`, `createForeignKey()`, `createIndex()`, etc.
- **Dynamic Constraint Discovery**: When dropping constraints/indexes in `down()` methods, use `queryRunner.getTable()` to get metadata and find constraints/indexes by characteristics (column names) rather than hard-coded names
- **Reversible Migrations**: All migrations must have proper `down()` methods that can cleanly rollback changes
- **NX Integration**: Migration commands are configured as NX targets in `apps/stonkss-api/project.json` and called via npm scripts in root `package.json`

## Development Workflow

### Build & Run

- **Development**: `npm run start:stonkss-api` (serves on port 3000)
- **GraphQL Playground**: Available at `http://localhost:3000/graphql`
- **Linting**: `npm run lint` (strict, zero warnings allowed)
- **Formatting**: `npm run format` (Prettier)

### Environment Setup

- **Required**: Copy `.env.example` to `.env` with database and API credentials
- **Database**: PostgreSQL with UUID extension (`uuid_generate_v4()`)
- **External APIs**: Schwab Developer API credentials for trading features

### File Organization

- **Apps**: `apps/stonkss-api/` (main NestJS application)
- **Source**: `apps/stonkss-api/src/` with feature-based subdirectories
- **Config**: `apps/stonkss-api/src/config/` for shared configurations
- **Migrations**: `apps/stonkss-api/src/migrations/` for database schema changes

## Code Quality Standards

- **TypeScript Strict Mode**: Enabled with no implicit any, strict null checks
- **ESLint**: Zero warnings policy, extends TypeScript recommended rules
- **Imports**: Use absolute paths from `src/` (configured in `tsconfig.base.json`)
- **Error Handling**: Comprehensive try/catch with logging in services
- **Comments**: Avoid inline code comments; use JSDoc comments only for public APIs and complex logic
  - **Inline comments indicate need for refactoring**: If you need inline comments to explain what code does, extract that code into a well-named private method instead
  - **Self-documenting code**: Method names should clearly express intent (e.g., `isChannelAuthorizedForServerMessages()` vs `// Check if channel is authorized`)
  - **TODOs are acceptable**: Comments indicating future work (`// TODO: Implement X`) are fine
- **Testing**: Jest configured but not yet implemented (follow NX patterns when adding)
- **Discord Terminology**: Always refer to Discord servers as "servers", never "guilds" (Discord.js API still uses `message.guild` property, but comments/logs should say "server")

## Documentation Guidelines

### What to Document

- **User Guides**: Setup instructions, how-tos, and operational documentation (`docs/guides/`)
- **Architecture**: High-level system design, integration patterns, and cross-cutting concerns (`docs/architecture/`)
- **MVP Specs**: Feature specifications and business requirements (`docs/mvp/`)
- **Migrations**: Database schema change guides and best practices (`docs/migrations/`)

### What NOT to Document

- **Refactoring**: Internal code reorganization doesn't need documentation unless it significantly changes architecture
- **Implementation Details**: Code is self-documenting with JSDoc and clear naming
- **Temporary Notes**: Use Git commit messages for context, not separate docs
- **Before/After Comparisons**: Git diffs provide this information

### Documentation Standards

- **ALL documentation belongs in `docs/` directory** - Never create README files in code modules
- Place docs in appropriate `docs/` subdirectory (guides, architecture, mvp, migrations)
- Update `docs/README.md` index when adding new documentation
- Focus on "why" and "how to use", not "what changed"
- Keep user-facing guides separate from technical architecture docs
- Code should be self-documenting with JSDoc comments for complex logic

## Common Gotchas

- **Database Sync**: Never use `synchronize: true` in production - always use migrations
- **Entity Imports**: Must be relative paths in `baseConfig.entities` array
- **Migration Dependencies**: Requires active database connection for generation
- **GraphQL Types**: Must match entity properties exactly for auto-resolution
- **Environment Variables**: Always provide fallbacks in config objects</content>
  <parameter name="filePath">/home/camdenbrown/Workspace/stonkss-ai/.github/copilot-instructions.md
