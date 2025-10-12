# Discord Bot Authorization System

## Overview

The Discord Bot Authorization System restricts bot command access to the bot owner and users they explicitly authorize. This ensures privacy and prevents unauthorized users from accessing trading features or personal data.

## Architecture

### Database Schema

#### `discord_bots` Table (Updated)
- **New Column**: `owner_discord_id` (varchar, 255) - Discord user ID of the bot owner

#### `discord_bot_authorized_users` Table (New)
```sql
CREATE TABLE discord_bot_authorized_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bot_id UUID NOT NULL REFERENCES discord_bots(id) ON DELETE CASCADE,
  discord_user_id VARCHAR(255) NOT NULL,
  discord_username VARCHAR(255),
  authorized_by VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(bot_id, discord_user_id)
);
```

### Service Layer

#### `DiscordAuthorizationService`
**Location**: `src/discord/services/discord-authorization.service.ts`

**Methods**:
- `isAuthorized(botUserId, discordUserId, discordUsername?)` - Check if user can use bot
- `isOwner(botUserId, discordUserId)` - Check if user is the bot owner
- `authorizeUser(botUserId, discordUserId, ...)` - Grant access to a user
- `revokeUser(botUserId, discordUserId)` - Remove user access
- `listAuthorizedUsers(botUserId)` - Get all authorized users
- `getOwnerDiscordId(botUserId)` - Get owner's Discord ID

## User Experience

### Authorization Flow

```mermaid
graph TD
    A[User sends !command] --> B{Is user bot owner?}
    B -->|Yes| C[Execute command]
    B -->|No| D{Is user authorized?}
    D -->|Yes| C
    D -->|No| E[Reply: Not authorized]
```

### Commands

#### For All Users
- `!help` - Show available commands (public, no auth required)

#### For Authorized Users
- `!ping` - Test bot responsiveness
- `!price SYMBOL` - Get stock price

#### For Bot Owner Only
- `!authorize @user [reason]` - Grant access to a user
- `!revoke @user` - Remove user access
- `!authorized` - List all authorized users

### Example Interactions

**Unauthorized User:**
```
UnauthorizedUser: !price AAPL
Bot: ❌ You are not authorized to use this bot. Contact the bot owner for access.
```

**Bot Owner Authorizing:**
```
Owner: !authorize @friend Can help test features
Bot: ✅ friend is now authorized to use this bot.
```

**Listing Authorized Users:**
```
Owner: !authorized
Bot: 📋 Authorized Users

Owner: @owner

Authorized Users:
1. @friend (Added by owner on Oct 11, 2025)
   Note: Can help test features
2. @coworker (Added by owner on Oct 10, 2025)
```

**Revoking Access:**
```
Owner: !revoke @friend
Bot: ✅ Authorization revoked for friend.
```

## Setup Instructions

### 1. Run Migration
```bash
npm run migration:run
```

This creates:
- `owner_discord_id` column in `discord_bots`
- `discord_bot_authorized_users` table
- Unique index on `(bot_id, discord_user_id)`
- Foreign key with CASCADE delete

### 2. Seed Bot with Owner Discord ID

Run the seed script:
```bash
npm run seed:discord-bot
```

**New prompts include:**
```
📝 To find your Discord User ID:
   1. Enable Developer Mode in Discord (Settings > Advanced > Developer Mode)
   2. Right-click your username and select "Copy User ID"

Your Discord User ID: 123456789012345678
```

### 3. Start Application
```bash
npm run start:stonkss-api
```

Bot will automatically start with authorization enabled.

## Finding Your Discord User ID

### Enable Developer Mode
1. Open Discord Settings
2. Navigate to **Advanced** (under App Settings)
3. Toggle **Developer Mode** ON

### Copy Your User ID
1. Go to any server or DM
2. Right-click your username/avatar
3. Select **Copy User ID**
4. Your ID will be a long number like `123456789012345678`

## Security Considerations

### Authorization Checks
- **Owner**: Always authorized (checked first)
- **Authorized Users**: Checked against `discord_bot_authorized_users` table
- **Everyone Else**: Denied access with error message
- **Help Command**: Public access (no auth check)

### Discord User IDs
- **Immutable**: Discord user IDs never change
- **Snowflakes**: 64-bit integers (stored as varchar for compatibility)
- **Unique**: One user ID per Discord account forever

### Data Privacy
- Only stores Discord user IDs and usernames (public data)
- No sensitive Discord credentials stored
- Bot token encrypted (separate from this system)

### Cascade Deletes
- When a bot is deleted, all authorized users are automatically removed
- Prevents orphaned authorization records

## Technical Details

### Entity Relationships
```
User (Stonkss AI)
  └── DiscordBot
        ├── ownerDiscordId (Discord user ID)
        └── DiscordBotAuthorizedUsers[]
              ├── discordUserId (Discord user ID)
              └── discordUsername
```

### Authorization Logic
```typescript
async isAuthorized(botUserId, discordUserId): Promise<boolean> {
  // Get bot record
  const bot = await getBot(botUserId);
  
  // Check if owner
  if (bot.ownerDiscordId === discordUserId) {
    return true;
  }
  
  // Check if in authorized users table
  const authorized = await findAuthorizedUser(bot.id, discordUserId);
  return authorized !== null;
}
```

### Message Handler Flow
```typescript
private async handleMessage(message, userId) {
  // Ignore bots
  if (message.author.bot) return;
  
  // Parse command
  const command = parseCommand(message.content);
  
  // Check authorization (except help)
  if (command !== 'help') {
    const isAuthorized = await this.authorizationService.isAuthorized(
      userId,
      message.author.id,
      message.author.username
    );
    
    if (!isAuthorized) {
      await message.reply('❌ Not authorized');
      return;
    }
  }
  
  // Execute command
  await this.executeCommand(command, ...);
}
```

## Migration Path

### Existing Bots Without owner_discord_id

**Option 1: Manual Update**
```sql
UPDATE discord_bots 
SET owner_discord_id = '123456789012345678' 
WHERE user_id = 'your-user-uuid';
```

**Option 2: Re-run Seed Script**
```bash
npm run seed:discord-bot
```
The script will update existing bot with new owner Discord ID.

**Option 3: GraphQL Mutation (Future)**
```graphql
mutation {
  updateDiscordBot(
    botId: "uuid",
    ownerDiscordId: "123456789012345678"
  )
}
```

## Future Enhancements

### Permission Levels
Add `permission_level` column:
- `OWNER` - Full control, can authorize/revoke
- `ADMIN` - All commands, cannot manage users
- `USER` - Basic commands only
- `READONLY` - Help command only

### Per-Channel Authorization
Track which channels users can use:
```sql
ALTER TABLE discord_bot_authorized_users 
ADD COLUMN allowed_channels TEXT[];
```

### Temporary Access
Add expiration dates:
```sql
ALTER TABLE discord_bot_authorized_users 
ADD COLUMN expires_at TIMESTAMP;
```

### Audit Trail
Track all authorization changes:
```sql
CREATE TABLE discord_authorization_audit (
  id UUID PRIMARY KEY,
  bot_id UUID,
  discord_user_id VARCHAR(255),
  action VARCHAR(50), -- 'AUTHORIZED', 'REVOKED'
  performed_by VARCHAR(255),
  created_at TIMESTAMP
);
```

## Troubleshooting

### "You are not authorized" Error

**Check:**
1. Owner Discord ID is set in database
2. Your Discord user ID matches owner Discord ID
3. You're in the authorized users table (if not owner)

**Fix:**
```sql
-- Check owner Discord ID
SELECT owner_discord_id FROM discord_bots WHERE user_id = 'your-user-id';

-- Check authorized users
SELECT * FROM discord_bot_authorized_users WHERE bot_id = 'bot-uuid';
```

### Owner Can't Authorize Others

**Check:**
- Owner is sending command in Discord
- Command format is correct: `!authorize @username`
- Bot has permission to read messages

### Already Authorized Error

**Cause**: User is already in authorized users table

**Fix**: Use `!revoke @user` first, then `!authorize @user` again

## Testing Checklist

- [ ] Owner can use all commands
- [ ] Unauthorized user gets error message
- [ ] Owner can authorize another user
- [ ] Authorized user can use commands
- [ ] Owner can revoke authorization
- [ ] Revoked user gets error message
- [ ] Owner can list authorized users
- [ ] Help command works for everyone
- [ ] Multiple bots work independently
- [ ] Deleting bot removes authorized users

## Files Modified

### Created
- ✅ `src/discord/entities/discord-bot-authorized-user.entity.ts`
- ✅ `src/discord/services/discord-authorization.service.ts`
- ✅ `src/migrations/1728660000000-AddDiscordBotAuthorizationSystem.ts`

### Modified
- ✅ `src/discord/entities/discord-bot.entity.ts` - Added `ownerDiscordId` column
- ✅ `src/discord/services/discord-client.service.ts` - Added auth checks and admin commands
- ✅ `src/discord/discord.module.ts` - Added new service and entity
- ✅ `src/config/database.config.ts` - Added new entity to imports
- ✅ `src/scripts/seed-discord-bot.ts` - Added owner Discord ID prompt

## API Reference

### DiscordAuthorizationService

```typescript
class DiscordAuthorizationService {
  /**
   * Check if Discord user is authorized to use bot
   * @returns true if owner or in authorized users table
   */
  async isAuthorized(
    botUserId: string,
    discordUserId: string,
    discordUsername?: string
  ): Promise<boolean>

  /**
   * Check if Discord user is the bot owner
   */
  async isOwner(
    botUserId: string,
    discordUserId: string
  ): Promise<boolean>

  /**
   * Grant bot access to a Discord user
   * @throws Error if user already authorized
   */
  async authorizeUser(
    botUserId: string,
    discordUserId: string,
    discordUsername?: string,
    authorizedBy?: string,
    notes?: string
  ): Promise<void>

  /**
   * Revoke bot access from a Discord user
   * @throws Error if user not authorized
   */
  async revokeUser(
    botUserId: string,
    discordUserId: string
  ): Promise<void>

  /**
   * List all authorized users for a bot
   */
  async listAuthorizedUsers(
    botUserId: string
  ): Promise<DiscordBotAuthorizedUser[]>

  /**
   * Get bot owner's Discord user ID
   */
  async getOwnerDiscordId(
    botUserId: string
  ): Promise<string | null>
}
```
