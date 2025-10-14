# Discord Channel Authorization

## Overview

Channel authorization allows bot owners to restrict which channels the bot will respond to commands in. This is useful for:

- **Keeping bot responses organized** - Limit bot activity to specific channels like `#bot-commands` or `#trading`
- **Reducing noise** - Prevent bot from responding in every channel where users might type commands
- **Channel-specific bots** - Set up different bots for different purposes in different channels
- **Privacy control** - Keep certain commands visible only in private/admin channels

## How It Works

### Default Behavior
By default, bots respond to commands in **all channels** where they have permissions (no restrictions).

### With Channel Authorization
Once you authorize specific channels, the bot will **only respond in those channels** and silently ignore commands elsewhere.

**Important Notes:**
- Channel restrictions **only apply to server channels**, not DMs
- DM-only commands (like financial commands) always work in DMs regardless of channel authorization
- The bot silently ignores commands in unauthorized channels (no error message)
- Only the bot owner can manage authorized channels

## Commands

### Authorize the Current Channel (Easiest)

Simply use `!authchannel` in the channel you want to authorize:

```
!authchannel
```

**Response:**
```
✅ This channel (<#123456789012345678>) is now authorized for bot responses.
💡 Use `!authchannel list` to see all authorized channels.
```

### Authorize a Specific Channel by ID

```
!authchannel <channel_id>
```

**Example:**
```
!authchannel 123456789012345678
```

**Response:**
```
✅ Channel <#123456789012345678> authorized for bot responses.
💡 Use `!authchannel list` to see all authorized channels.
```

### List Authorized Channels

```
!authchannel list
```

**Response (with restrictions):**
```
🔒 **Authorized Channels:**
• <#123456789012345678>
• <#987654321098765432>

💡 Use `!authchannel` to add the current channel.
💡 Use `!deauthchannel <channel_id>` to remove a channel.
💡 Use `!authchannel clear` to allow all channels.
```

**Response (no restrictions):**
```
✅ Bot can respond in **all channels** (no restrictions set).
💡 Use `!authchannel` in a channel to restrict bot responses to that channel.
```

### Remove All Restrictions

```
!authchannel clear
```

**Response:**
```
✅ Channel restrictions cleared. Bot will now respond in **all channels**.
```

### Remove Current Channel Authorization (Easiest)

Simply use `!deauthchannel` in the channel you want to deauthorize:

```
!deauthchannel
```

**Response:**
```
✅ This channel removed from authorized list.
💡 Use `!authchannel list` to see remaining authorized channels.
```

### Remove a Specific Channel by ID

```
!deauthchannel <channel_id>
```

**Example:**
```
!deauthchannel 123456789012345678
```

**Response:**
```
✅ Channel <#123456789012345678> removed from authorized list.
💡 Use `!authchannel list` to see remaining authorized channels.
```

## Getting Channel IDs (Optional)

**Note:** You usually don't need channel IDs anymore! Just use `!authchannel` in the channel itself.

If you do need to authorize a channel you're not currently in:

### Method 1: Enable Developer Mode

1. Open Discord Settings → Advanced
2. Enable "Developer Mode"
3. Right-click any channel → "Copy ID"
4. Use: `!authchannel <paste_id_here>`

## Use Cases

### Example 1: Dedicated Bot Channel (Easiest)

```
# Go to your #bot-commands channel and simply type:
!authchannel

# Done! The bot now only responds in #bot-commands
```

### Example 2: Multiple Trading Channels

```
# Navigate to each channel and authorize it:
# In #day-trading:
!authchannel

# In #swing-trading:
!authchannel

# In #options:
!authchannel

# List to verify from any channel:
!authchannel list
```

### Example 3: Temporary Restriction

```
# In #testing channel, restrict bot to just this channel:
!authchannel

# Later, from anywhere, open it back up to all channels:
!authchannel clear
```

### Example 4: Using Channel IDs (Advanced)

If you need to authorize channels you're not currently in:

```
# Get channel IDs via Developer Mode
!authchannel 111111111111111111  # Authorize #day-trading
!authchannel 222222222222222222  # Authorize #swing-trading
```

## Architecture

### Database Schema

```sql
-- Column added to discord_bots table
authorized_channel_ids TEXT[]  -- Array of Discord channel IDs, NULL = all channels allowed
```

### Authorization Flow

```
User sends command in channel
         ↓
Check user authorization ✅
         ↓
Is this a server message? 
         ↓ YES                      ↓ NO (DM)
Check authorized_channel_ids     Allow (skip check)
         ↓
NULL or empty? → Allow all
Has channel ID? → Allow this channel
Not in list? → Silently ignore
```

### Code Implementation

```typescript
// In discord-client.service.ts
if (message.guild) {
  const isChannelAuthorized = await this.authorizationService.isChannelAuthorized(
    userId,
    message.channelId,
  );
  if (!isChannelAuthorized) {
    this.logger.debug(
      `Ignoring command !${command} in unauthorized channel ${message.channelId}`,
    );
    return; // Silently ignore
  }
}
```

## API Methods

### `isChannelAuthorized(botUserId: string, channelId: string): Promise<boolean>`

Check if a channel is authorized.

**Returns:**
- `true` - Channel is authorized OR no restrictions set
- `false` - Channel is not authorized OR bot not found

### `authorizeChannel(botUserId: string, channelId: string): Promise<boolean>`

Add a channel to the authorized list.

**Returns:**
- `true` - Successfully authorized or already authorized
- `false` - Failed to authorize (bot not found or database error)

### `deauthorizeChannel(botUserId: string, channelId: string): Promise<boolean>`

Remove a channel from the authorized list.

**Returns:**
- `true` - Successfully removed or wasn't in list
- `false` - Failed to remove (bot not found or database error)

### `clearAuthorizedChannels(botUserId: string): Promise<boolean>`

Remove all channel restrictions.

**Returns:**
- `true` - Successfully cleared
- `false` - Failed to clear (bot not found or database error)

### `getAuthorizedChannels(botUserId: string): Promise<string[] | null>`

Get the list of authorized channels.

**Returns:**
- `string[]` - Array of channel IDs (restrictions active)
- `null` - No restrictions (all channels allowed) OR bot not found

## Security Considerations

### ✅ What's Protected

1. **Owner-only commands** - Only the bot owner can manage channel authorization
2. **Silent failures** - Unauthorized channels don't receive error messages (no spam)
3. **DM exception** - DMs always work (financial commands remain accessible)
4. **Logged events** - All channel authorization changes are logged for audit

### ⚠️ Important Notes

1. **Users can still see the bot** - Channel authorization doesn't hide the bot's presence
2. **No partial restrictions** - Once you authorize one channel, bot only works in authorized channels
3. **Clear to reset** - Use `!authchannel clear` to go back to "all channels" mode
4. **Existing users** - Channel restrictions apply to all users (owner and authorized users)

## Migration

### Running the Migration

```bash
# Run the migration to add the column
npm run migration:run
```

### Database Changes

```typescript
// Adds this column to discord_bots table
{
  name: 'authorized_channel_ids',
  type: 'text',
  isArray: true,  // PostgreSQL array
  isNullable: true,
  comment: 'Array of Discord channel IDs where bot is allowed to respond'
}
```

### Rollback

```bash
# If needed, rollback the migration
npm run migration:revert
```

## Testing

### Test Scenario 1: No Restrictions (Default)

```
1. Send !ping in any channel → Bot responds ✅
2. Run !authchannel list → "Bot can respond in all channels" ✅
```

### Test Scenario 2: Authorize One Channel

```
1. In #bot-commands: !authchannel <current_channel_id>
2. Bot responds: "Channel authorized" ✅
3. In #bot-commands: !ping → Bot responds ✅
4. In #general: !ping → No response (silently ignored) ✅
5. DM the bot: !accounts → Bot responds (DMs not affected) ✅
```

### Test Scenario 3: Multiple Channels

```
1. !authchannel 111111111111111111
2. !authchannel 222222222222222222
3. !authchannel list → Shows both channels ✅
4. Test commands in both channels → Both work ✅
5. Test command in different channel → No response ✅
```

### Test Scenario 4: Clear Restrictions

```
1. !authchannel clear
2. !authchannel list → "Bot can respond in all channels" ✅
3. Test !ping in any channel → Bot responds ✅
```

### Test Scenario 5: Remove Specific Channel

```
1. Authorize 2 channels
2. !deauthchannel <one_channel_id>
3. !authchannel list → Shows only 1 channel ✅
4. Test in removed channel → No response ✅
5. Test in remaining channel → Bot responds ✅
```

## Troubleshooting

### Bot not responding anywhere

**Check 1:** List authorized channels
```
!authchannel list
```

**Solution:** Clear restrictions
```
!authchannel clear
```

### Bot not responding in a specific channel

**Check 1:** Is the channel authorized?
```
!authchannel list
```

**Check 2:** Are there any restrictions set?
- If yes, add the channel: `!authchannel <channel_id>`
- If no, check user authorization: `!authorized`

### Can't find channel ID

1. Enable Developer Mode: Settings → Advanced → Developer Mode
2. Right-click channel → Copy ID
3. Paste into command

### Bot responds in DMs but not servers

This is expected if:
- DM-only commands (like `!accounts`) are being used
- Server channel authorization is active

**Solution:** Authorize the server channel for non-DM commands

## Best Practices

### 1. Start Without Restrictions

Test your bot in all channels first, then add restrictions as needed.

### 2. Create Dedicated Bot Channels

Name channels clearly: `#bot-commands`, `#trading-bot`, `#stonkss-ai`

### 3. Document for Users

Post a message explaining which channel to use:
```
📢 Use !help in #bot-commands for all bot commands
```

### 4. Review Periodically

Run `!authchannel list` occasionally to verify your configuration.

### 5. Test After Changes

After authorizing/deauthorizing channels, test in different channels to verify.

---

**Related Documentation:**
- [Discord Authorization](./discord-authorization.md) - User authorization system
- [Discord Bot Setup](./discord-bot-setup.md) - Initial bot configuration
- [Discord DM Commands](./discord-dm-commands.md) - DM-only financial commands
