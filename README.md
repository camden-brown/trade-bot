# Stonkss AI

## Getting Started

### Prerequisites

- Node.js (use nvm: `nvm use`)
- PostgreSQL database

### Database Setup

1. Install PostgreSQL and create a database
2. Update `.env` file with your database credentials
3. The app uses TypeORM with PostgreSQL and will auto-create tables with `synchronize: true`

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
- `user(id: Int!)`: Get a user by ID
- `createUser(firstName: String!, lastName: String!)`: Create a new user
- `updateUser(id: Int!, firstName: String, lastName: String, isActive: Boolean)`: Update a user
- `deleteUser(id: Int!)`: Delete a user

Base Nx integrated monorepo. No apps or libs yet.

## Quick start

1. Install dependencies
2. Open the project and use Nx commands when needed

### Scripts

- `npm run nx -- --version` – show Nx version
- `npm run graph` – open the project graph
- `npm run lint` – lint workspace (no projects yet)
- `npm run format` – format with Prettier
