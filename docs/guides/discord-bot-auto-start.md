# Discord Bot Auto-Start Implementation

## Overview

The Discord bot now **automatically starts** when you run `npm run start:stonkss-api`!

## How It Works

### 1. **OnModuleInit Lifecycle Hook**

The `DiscordClientService` implements NestJS's `OnModuleInit` interface:

```typescript
export class DiscordClientService implements OnModuleInit {
  async onModuleInit() {
    this.logger.log('Initializing Discord bots...');
    await this.startAllBots();
  }
}
```

### 2. **Automatic Bot Discovery**

When the app starts:
1. Queries database for all active Discord bots (`is_active = true`)
2. Loops through each bot
3. Creates a Discord.js client for each
4. Logs in with the bot token
5. Sets up event handlers for messages

### 3. **Per-User Bot Instances**

Each user gets their own Discord bot instance:
- Stored in `Map<userId, Client>`
- Isolated message handling
- Individual error handling
- Can start/stop independently

## Components Created

### Files Added:

1. **`discord-client.service.ts`** (235 lines)
   - Main bot manager
   - Auto-starts on module init
   - Handles all Discord events
   - Command routing

2. **Updated `discord-bot.service.ts`**
   - Added `findAllActive()` method
   - Added `findByUserId()` method

3. **Updated `discord.module.ts`**
   - Registered `DiscordClientService`

4. **Updated `app.module.ts`**
   - Imported `DiscordModule`

## Features

### ✅ **Automatic Startup**
- Bots start when server starts
- No manual intervention needed

### ✅ **Command Handling**
- `!ping` - Test bot responsiveness
- `!price SYMBOL` - Get stock price
- `!help` - Show available commands

### ✅ **Error Handling**
- Graceful error logging
- Doesn't crash on bot failures
- Per-bot error isolation

### ✅ **Event Logging**
- Ready event
- Disconnect/reconnect events
- Error and warning events
- Command execution logs

### ✅ **Multi-Bot Support**
- Each user can have their own bot
- All bots run simultaneously
- Independent lifecycle management

## Usage

### Starting Bots

```bash
# Start the server (bots start automatically)
npm run start:stonkss-api
```

**Expected Output:**
```
[DiscordClientService] Initializing Discord bots...
[DiscordClientService] Found 1 active bot(s)
[DiscordClientService] Starting bot: My Stock Bot for user 123e4567...
[DiscordClientService] ✅ Bot My Stock Bot successfully started for user 123e4567
[DiscordClientService] 🤖 My Stock Bot is now online and ready!
```

### Testing Commands

In your Discord server:
```
User: !ping
Bot: Pong! 🏓

User: !price AAPL
Bot: Fetching price for AAPL...
[Price data appears]

User: !help
Bot: [Shows help message with all commands]
```

## Bot Lifecycle Management

### Available Methods:

```typescript
// Start a specific bot
await discordClientService.startBot(userId, botToken, botName);

// Stop a specific bot
await discordClientService.stopBot(userId);

// Restart a bot
await discordClientService.restartBot(userId);

// Check if bot is running
const isRunning = discordClientService.isRunning(userId);

// Get bot client instance
const client = discordClientService.getClient(userId);
```

## Database Requirements

Bots must be in the database with `is_active = true`:

```sql
SELECT * FROM discord_bots WHERE is_active = true;
```

Use the seed script to add bots:
```bash
npm run seed:discord-bot
```

## Discord.js Configuration

### Intents Required:
- `GatewayIntentBits.Guilds` - Access to server information
- `GatewayIntentBits.GuildMessages` - Receive message events in servers
- `GatewayIntentBits.MessageContent` - Read message content

### Partials:
- `Partials.Channel` - Partial channel data
- `Partials.Message` - Partial message data

## Event Handlers

### Implemented Events:

| Event | Purpose |
|-------|---------|
| `ready` | Bot successfully logged in |
| `messageCreate` | New message received |
| `error` | Discord API errors |
| `warn` | Discord API warnings |
| `disconnect` | Bot lost connection |
| `reconnecting` | Bot attempting reconnect |

## Command System

### Command Format:
- Must start with `!`
- Case-insensitive
- Space-separated arguments

### Adding New Commands:

Edit `handleMessage()` in `discord-client.service.ts`:

```typescript
case 'newcommand':
  // Your command logic here
  await message.reply('Response');
  break;
```

## Error Handling

### Bot Start Failures:
- Logged with error details
- Other bots continue starting
- Doesn't crash the server

### Command Errors:
- Caught and logged
- User sees generic error message
- Bot stays online

### Connection Issues:
- Automatic reconnection by Discord.js
- Logged for monitoring
- Graceful degradation

## Security Notes

### Bot Tokens:
- ⚠️ Never log bot tokens
- Stored in database (should be encrypted in production)
- Transmitted only to Discord API

### Message Content:
- Only processes messages starting with `!`
- Ignores other bot messages
- User-specific data isolation

## Production Considerations

### Before Deploying:

1. **Encrypt Bot Tokens**
   - Add encryption to `discord_bots.bot_token` field
   - Use environment-based encryption keys

2. **Rate Limiting**
   - Discord has rate limits (50 req/sec)
   - Add rate limiting per user
   - Queue commands if needed

3. **Monitoring**
   - Set up log aggregation
   - Alert on bot disconnections
   - Track command usage

4. **Scaling**
   - Each bot is independent
   - Can run multiple instances with Redis for coordination
   - Consider sharding for large deployments

## Troubleshooting

### Bot Doesn't Start

**Check:**
1. Bot token is correct
2. `is_active = true` in database
3. Message Content Intent enabled in Discord Developer Portal
4. Server logs for errors

### Bot Can't See Messages

**Solution:**
Enable **MESSAGE CONTENT INTENT** in Discord Developer Portal:
- Go to Bot settings
- Scroll to Privileged Gateway Intents
- Toggle ON "MESSAGE CONTENT INTENT"
- Save changes
- Restart bot

### Bot Goes Offline

**Causes:**
- Server stopped
- Network issue
- Invalid bot token
- Discord API outage

**Check logs** for specific error messages

## Next Steps

Potential enhancements:
- [ ] Add slash commands support
- [ ] Implement message embeds for prettier responses
- [ ] Add command cooldowns
- [ ] Add permission system
- [ ] Add analytics/usage tracking
- [ ] Add admin commands
- [ ] Add database-driven command configuration

## Summary

**The bot now automatically starts when you run `npm run start:stonkss-api`!**

No additional commands needed - just start the server and your bot(s) will come online automatically.
