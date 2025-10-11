# Discord Bot MVP - Setup Guide

## Overview
This MVP demonstrates a white-label Discord bot architecture where:
- Users provide their own API keys (Discord, Finnhub, etc.)
- Each user has their own Discord bot instance
- Users pay for access to the bot code/infrastructure, not API usage
- The bot can fetch real-time stock prices via `!price SYMBOL` command

## Architecture

```
User → Discord Bot (user's token) → Your API → Finnhub (user's API key)
```

### Benefits of This Model
- ✅ No enterprise API costs for you
- ✅ Users control their own rate limits
- ✅ Simplified compliance (users manage their own data)
- ✅ Scalable without linear cost increases
- ✅ Users can customize bot name/avatar

## Prerequisites

### 1. Install Dependencies
```bash
npm install discord.js
npm install @types/node --save-dev
```

### 2. Run Database Migrations
```bash
npm run migration:run
```

This creates two new tables:
- `discord_bots` - Stores user Discord bot credentials
- `user_api_keys` - Stores user API keys for external services (Finnhub, etc.)

## User Setup Flow

### Step 1: User Creates Discord Bot
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Give it a name (e.g., "My Stock Bot")
4. Go to "Bot" section → "Reset Token" → Copy the token
5. Copy the Application ID from the "General Information" tab
6. Enable required intents:
   - ✅ Message Content Intent
   - ✅ Server Members Intent (optional)

### Step 2: User Invites Bot to Server
Generate invite URL (replace `YOUR_CLIENT_ID`):
```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=2048&scope=bot
```

Minimum permissions needed:
- `Send Messages` (2048)

### Step 3: User Gets Finnhub API Key
1. Go to [Finnhub.io](https://finnhub.io/)
2. Sign up for free account
3. Copy API key from dashboard
4. Free tier: 60 API calls/minute

### Step 4: User Registers Credentials in Your System
Use GraphQL mutations to store credentials:

```graphql
# Save Discord bot credentials
mutation SaveDiscordBot {
  saveDiscordBot(
    userId: "user-uuid"
    botToken: "discord-bot-token"
    clientId: "discord-client-id"
    botName: "My Stock Bot"
  )
}

# Save Finnhub API key
mutation SaveApiKey {
  saveUserApiKey(
    userId: "user-uuid"
    provider: FINNHUB
    apiKey: "finnhub-api-key"
  )
}
```

## Bot Commands

### !price SYMBOL
Get current price for a stock symbol.

**Example:**
```
!price AAPL
```

**Response:**
```
📈 AAPL
Price: $178.25
Change: +$2.15 (+1.22%)
```

## Implementation Status

### ✅ Completed
- [x] Finnhub API integration
- [x] Discord bot credential storage
- [x] User API key storage
- [x] Command service architecture
- [x] Price command logic
- [x] Database migrations
- [x] Type-safe provider enum

### 🚧 To-Do for Full MVP
- [ ] Install discord.js
- [ ] Create Discord bot client wrapper
- [ ] Bot connection manager (per-user bots)
- [ ] GraphQL mutations for credential management
- [ ] Bot status monitoring
- [ ] Error handling for invalid API keys
- [ ] Rate limiting per user
- [ ] Webhook for bot events (optional)

## Next Steps

### 1. Install Discord.js
```bash
npm install discord.js
```

### 2. Create Bot Client Manager
Create `src/discord/discord-client.service.ts` to manage per-user bot instances:
- Initialize bot with user's token
- Register command handlers
- Handle reconnections
- Gracefully shut down bots

### 3. Add GraphQL Resolvers
Create mutations in `src/discord/discord.resolver.ts`:
- `saveDiscordBot(userId, botToken, clientId)`
- `activateBot(userId)`
- `deactivateBot(userId)`
- `getBotStatus(userId)`

### 4. Add to AppModule
Update `src/app/app.module.ts`:
```typescript
imports: [
  // ... existing imports
  DiscordModule,
  FinnhubModule,
]
```

## File Structure

```
src/
├── discord/
│   ├── entities/
│   │   └── discord-bot.entity.ts
│   ├── services/
│   │   ├── discord-bot.service.ts          # Credential management
│   │   ├── discord-command.service.ts      # Command orchestration
│   │   └── discord-client.service.ts       # [TO CREATE] Bot client manager
│   ├── interfaces/
│   │   └── discord.interface.ts
│   └── discord.module.ts
├── finnhub/
│   ├── interfaces/
│   │   └── finnhub.interface.ts
│   ├── finnhub-api.service.ts
│   └── finnhub.module.ts
├── users/
│   ├── entities/
│   │   └── user-api-keys.entity.ts
│   ├── services/
│   │   └── user-api-key.service.ts
│   └── users.module.ts
└── integrations/
    └── enums/
        └── integration-provider.enum.ts    # Added FINNHUB
```

## Security Considerations

### 🔒 Production Requirements
1. **Encrypt API Keys at Rest**
   - Use AES-256 encryption for `user_api_keys.api_key`
   - Store encryption key in secure vault (AWS KMS, HashiCorp Vault)

2. **Encrypt Discord Bot Tokens**
   - Use same encryption for `discord_bots.bot_token`

3. **API Key Validation**
   - Validate API keys before storing
   - Periodically check if keys are still valid
   - Notify users of invalid keys

4. **Rate Limiting**
   - Implement per-user rate limits
   - Track API usage per user
   - Prevent abuse

5. **Audit Logging**
   - Log all API key access
   - Track command usage
   - Monitor for suspicious activity

## Pricing Model Ideas

### Option 1: Subscription Tiers
- **Basic**: $10/mo - 1 Discord bot, basic commands
- **Pro**: $25/mo - 3 Discord bots, advanced commands
- **Enterprise**: $100/mo - Unlimited bots, custom commands

### Option 2: Usage-Based
- **Per Bot**: $5/mo per active Discord bot
- **Per Command**: $0.01 per command executed
- **Flat Rate**: $50/mo unlimited usage

### Option 3: One-Time License
- **Self-Hosted**: $500 one-time
- **Managed Hosting**: $20/mo maintenance fee

## Testing the MVP

### 1. Create Test User
```graphql
mutation CreateUser {
  createUser(createUserInput: {
    email: "test@example.com"
    username: "testuser"
  }) {
    id
    email
  }
}
```

### 2. Add Finnhub API Key
```graphql
mutation {
  saveUserApiKey(
    userId: "user-id"
    provider: FINNHUB
    apiKey: "your-finnhub-key"
  )
}
```

### 3. Test Price Command (via service directly)
```typescript
const result = await discordCommandService.handlePriceCommand(userId, 'AAPL');
const message = discordCommandService.formatPriceMessage(result);
console.log(message);
```

## Future Enhancements
- [ ] Multi-symbol quotes (`!price AAPL MSFT GOOGL`)
- [ ] Price alerts (`!alert AAPL > 200`)
- [ ] Portfolio tracking
- [ ] News for symbols (`!news AAPL`)
- [ ] Options data
- [ ] Technical indicators
- [ ] Chart generation
- [ ] Schwab trading commands (with user's Schwab tokens)

## Support & Documentation
- Discord.js Docs: https://discord.js.org/
- Finnhub API Docs: https://finnhub.io/docs/api
- TypeORM Migrations: https://typeorm.io/migrations
