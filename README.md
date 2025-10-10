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

Base Nx integrated monorepo. No apps or libs yet.

## Quick start

1. Install dependencies
2. Open the project and use Nx commands when needed

### Scripts

- `npm run nx -- --version` – show Nx version
- `npm run graph` – open the project graph
- `npm run lint` – lint workspace (no projects yet)
- `npm run format` – format with Prettier
