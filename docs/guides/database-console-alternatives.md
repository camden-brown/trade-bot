# Local Database Setup (Alternative to Rails Console)

## Quick Answer

**No, NestJS doesn't have a built-in database console like Rails**, but we have several alternatives:

## ✅ Option 1: Seed Scripts (Recommended)

Interactive TypeScript scripts that can create, update, and verify database records.

### Discord Bot Setup Script

```bash
npm run seed:discord-bot
```

**Features:**
- Interactive prompts for all required data
- Idempotent (safe to run multiple times)
- Creates or updates user, Discord bot, and API keys
- Validates and verifies configuration
- Full TypeScript type safety

**Location:** `apps/stonkss-api/src/scripts/seed-discord-bot.ts`

## Option 2: psql Command Line

Quick SQL queries via PostgreSQL CLI:

```bash
# Connect
psql -U your_username -d stonkss_db

# Query
SELECT * FROM "user";
SELECT * FROM discord_bots;
```

**Pros:** Fast for one-off queries
**Cons:** No TypeScript types, manual SQL

## Option 3: Database GUI Tools

Visual database management:

- **pgAdmin** - Full-featured PostgreSQL GUI
- **DBeaver** - Universal database tool  
- **TablePlus** - Modern, fast interface
- **DataGrip** - JetBrains IDE

**Pros:** Visual, easy to browse data
**Cons:** External tool required

## Option 4: TypeORM CLI (Limited)

TypeORM provides a CLI but it's mainly for migrations:

```bash
# Run raw SQL (not very interactive)
npx typeorm query "SELECT * FROM user" -d apps/stonkss-api/src/data-source.ts
```

**Cons:** Not interactive, limited functionality

## Option 5: NestJS REPL (Advanced)

Create a custom REPL with full NestJS context:

```typescript
// repl.ts
import { repl } from '@nestjs/core';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const replServer = await repl(AppModule);
  replServer.setupHistory('.nestjs_repl_history', (err) => {
    if (err) console.error(err);
  });
}
bootstrap();
```

**Pros:** Full NestJS context, services available
**Cons:** Requires setup, not as simple as Rails console

## Comparison to Rails Console

| Feature | Rails Console | NestJS (Seed Scripts) |
|---------|---------------|----------------------|
| Interactive | ✅ Yes | ✅ Yes (via prompts) |
| Type Safety | ❌ No | ✅ Yes |
| ORM Access | ✅ ActiveRecord | ✅ TypeORM |
| Auto-complete | ✅ Yes | ⚠️ IDE-dependent |
| Learning Curve | Low | Medium |
| Scriptable | ⚠️ Via scripts | ✅ Native |

## Recommendation

**For local development:** Use the seed scripts (`npm run seed:discord-bot`)

**For quick queries:** Use psql or a GUI tool

**For production data:** Create proper seed/migration scripts (never use console)

## Creating Custom Seed Scripts

See `apps/stonkss-api/src/scripts/README.md` for detailed instructions on creating your own seed scripts.
