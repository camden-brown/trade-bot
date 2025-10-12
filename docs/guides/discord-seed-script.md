# Database Seed Scripts

This directory contains seed scripts for local development and testing.

## Available Scripts

### Discord Bot Setup (`seed-discord-bot.ts`)

Interactive script to set up a test user with Discord bot credentials and Finnhub API key.

**Usage:**
```bash
npm run seed:discord-bot
```

**What it does:**
1. Prompts for user information (email, username)
2. Prompts for Discord bot credentials (token, client ID, bot name)
3. Prompts for Finnhub API key
4. Creates or updates user in database
5. Creates or updates Discord bot configuration
6. Creates or updates Finnhub API key
7. Verifies the configuration

**Features:**
- ✅ Idempotent - safe to run multiple times
- ✅ Updates existing records instead of creating duplicates
- ✅ Validates required inputs
- ✅ Provides summary of created/updated records

**Example Session:**
```
🌱 Starting Discord Bot Seed Script...

📋 Please provide the following information:

Email (default: test@example.com): dev@stonkss.ai
Username (default: testuser): devuser
Discord Bot Token: MTk4NjIyNDgzNDk4MjQwNTEyMQ.GK2J8l...
Discord Client ID: 1986224834982405121
Bot Name (default: My Stock Bot): Dev Stock Bot
Finnhub API Key: cqr2h4hr01qv3p8a1234

🔌 Connecting to database...
✅ Connected to database

✅ Created user: dev@stonkss.ai (uuid-here)
✅ Created Discord bot: Dev Stock Bot
✅ Created Finnhub API key

🔍 Verifying configuration...

📊 Configuration Summary:
========================
User: dev@stonkss.ai (devuser)
Bot: Dev Stock Bot (1986224834982405121)
Bot Active: true
API Provider: finnhub
API Key Valid: true

✅ Seed completed successfully!

🚀 Next steps:
1. Run: npm run start:stonkss-api
2. Check your Discord server - bot should be online
3. Test with: !price AAPL
```

## Creating New Seed Scripts

To create a new seed script:

1. Create a new `.ts` file in this directory
2. Import TypeORM DataSource and database config:
   ```typescript
   import { DataSource } from 'typeorm';
   import { getDataSourceConfig } from '../config/database.config';
   ```
3. Initialize the DataSource:
   ```typescript
   const dataSource = new DataSource(getDataSourceConfig());
   await dataSource.initialize();
   ```
4. Use `dataSource.query()` for raw SQL or entity repositories
5. Don't forget to `await dataSource.destroy()` when done
6. Add a new target in `project.json` to run your script

## Alternative: Using psql

For quick one-off queries, you can also use psql directly:

```bash
# Connect to database
psql -U your_username -d stonkss_db

# Run queries
SELECT * FROM "user";
SELECT * FROM discord_bots;
SELECT * FROM user_api_keys;
```

## Alternative: Database GUI Tools

For visual database management:
- **pgAdmin** - Full-featured PostgreSQL GUI
- **DBeaver** - Universal database tool
- **TablePlus** - Modern database management tool
- **DataGrip** - JetBrains database IDE

All support PostgreSQL and provide query editors, table browsers, and data editing.
