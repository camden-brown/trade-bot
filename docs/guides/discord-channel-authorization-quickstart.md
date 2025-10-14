# Discord Channel Authorization - Quick Start

## 🎯 Quick Example

Let's set up your bot to only respond in a `#bot-commands` channel.

### Step 1: Get Your Channel ID

1. **Enable Developer Mode** (one-time setup)
   - Open Discord Settings
   - Go to Advanced
   - Toggle on "Developer Mode"

2. **Copy Channel ID**
   - Right-click on `#bot-commands` channel
   - Select "Copy ID"
   - You'll get something like: `123456789012345678`

### Step 2: Authorize the Channel

In any channel where your bot can currently respond:

```
!authchannel 123456789012345678
```

Bot responds:
```
✅ Channel <#123456789012345678> authorized for bot responses.
```

### Step 3: Test It

**In #bot-commands:**
```
You: !ping
Bot: Pong! 🏓
```

**In any other channel:**
```
You: !ping
Bot: (no response - silently ignores)
```

**In DMs:**
```
You: !accounts
Bot: � Your Trading Accounts
     [Shows your accounts - DMs always work!]
```

## ✅ That's it!

Your bot now only responds in `#bot-commands` for server commands.

## 🔄 Common Operations

### Add another channel
```
!authchannel 987654321098765432
```

### See all authorized channels
```
!authchannel list
```

### Remove a channel
```
!deauthchannel 123456789012345678
```

### Remove all restrictions (respond everywhere)
```
!authchannel clear
```

## 💡 Pro Tips

### Getting Current Channel ID Fast

Want to authorize the channel you're currently in?

1. Send any message in the channel
2. Right-click your message → Copy Message Link
3. The link looks like: `https://discord.com/channels/SERVER_ID/CHANNEL_ID/MESSAGE_ID`
4. Copy the `CHANNEL_ID` part
5. Use it: `!authchannel CHANNEL_ID`

### Testing Your Setup

```bash
# 1. List current config
!authchannel list

# 2. Test in authorized channel
!ping  # Should work

# 3. Test in random channel
!ping  # Should be silent

# 4. Test in DM
!accounts  # Should work (DMs always work)
```

### Organizing Multiple Bots

If you run multiple bots:
- Bot A → `#day-trading` only
- Bot B → `#swing-trading` only
- Bot C → `#news` only

Each bot can have different channel restrictions!

## 🚨 Common Mistakes

### ❌ Bot not responding anywhere?

You probably authorized a channel then deleted it.

**Fix:**
```
!authchannel clear
```

### ❌ Forgot which channels are authorized?

**Check:**
```
!authchannel list
```

### ❌ Can't run !authchannel?

Only the bot **owner** can manage channels. Check:
```
!help
```

If you see "Admin Commands" section, you're the owner.

## 🎓 Learn More

Full documentation: [Discord Channel Authorization Guide](./discord-channel-authorization.md)

---

**Quick Reference Card:**

| Command | What It Does |
|---------|-------------|
| `!authchannel <id>` | Authorize a channel |
| `!authchannel list` | Show authorized channels |
| `!authchannel clear` | Allow all channels |
| `!deauthchannel <id>` | Remove a channel |

**Remember:** DMs always work, regardless of channel restrictions! 🔒
