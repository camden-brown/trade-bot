# Discord Bot Setup Guide

## Overview
This guide walks you through creating a Discord bot, configuring it, and adding it to your server. This bot will be used with the Stonkss AI platform to receive stock market updates and trading commands.

---

## Prerequisites
- A Discord account
- Administrator permissions on the Discord server where you want to add the bot
- (Later) A Stonkss AI account to connect your bot

---

## Part 1: Creating Your Discord Bot

### Step 1: Access Discord Developer Portal
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Log in with your Discord account
3. Click **"New Application"** in the top right corner

![Discord Developer Portal](https://discord.com/assets/developers.png)

### Step 2: Name Your Application
1. Enter a name for your bot (e.g., "My Stock Bot", "Trading Assistant")
2. Read and accept Discord's Terms of Service
3. Click **"Create"**

> **Note**: This name will be the default bot username, but you can change it later.

### Step 3: Navigate to Bot Settings
1. In the left sidebar, click **"Bot"**
2. You'll see your bot configuration page

Your bot is now created! 🎉

### Step 4: Get Your Bot Token
⚠️ **CRITICAL**: Your bot token is like a password - never share it publicly!

1. Under the **Bot** section, find **"TOKEN"**
2. Click **"Reset Token"**
3. Click **"Yes, do it!"** to confirm
4. Click **"Copy"** to copy your token
5. **Save this token securely** - you'll need it for Stonkss AI

> 💡 **Security Tip**: Store your token in a password manager. If it's ever compromised, you can regenerate it from this page.

### Step 5: Configure Bot Intents

> **Note**: Stay on the **Bot** page in the left sidebar for this step.

Scroll down to the **"Privileged Gateway Intents"** section and toggle ON:
- ✅ **PRESENCE INTENT** (Optional - to see user status)
- ✅ **SERVER MEMBERS INTENT** (Optional - for user management features)
- ✅ **MESSAGE CONTENT INTENT** ⚠️ **REQUIRED** - Allows bot to read message commands

> **Important**: Without MESSAGE CONTENT INTENT enabled, your bot won't be able to see the content of messages and won't respond to commands!

### Step 6: Save Your Changes
Click **"Save Changes"** at the bottom of the Bot page to save your intent settings.

### Step 7: Get Your Application ID
1. Click **"General Information"** in the left sidebar
2. Find **"APPLICATION ID"**
3. Click **"Copy"**
4. **Save this ID** - you'll need it for Stonkss AI

---

## Part 2: Adding Bot to Your Discord Server

### Step 1: Generate Bot Invite URL
You can use either method below:

#### Method A: Using Developer Portal (Recommended)
1. Go to **"OAuth2"** → **"URL Generator"** in the left sidebar
2. Under **"SCOPES"**, select:
   - ✅ `bot`
   - ✅ `applications.commands` (if using slash commands)
3. Under **"BOT PERMISSIONS"**, select:
   - ✅ **Send Messages**
   - ✅ **Embed Links**
   - ✅ **Read Message History**
   - ✅ **Use Slash Commands** (optional)
4. Copy the **"GENERATED URL"** at the bottom

#### Method B: Manual URL Construction
Replace `YOUR_CLIENT_ID` with your Application ID:
```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=274877975552&scope=bot%20applications.commands
```

### Step 2: Invite Bot to Server
1. Paste the generated URL into your browser
2. Select the server you want to add the bot to
3. Click **"Authorize"**
4. Complete the CAPTCHA if prompted

Your bot should now appear in your server's member list! 🎉

> **Note**: The bot will appear offline until you connect it through Stonkss AI.

---

## Part 3: Configuring Your Bot in Stonkss AI

### Step 1: Register on Stonkss AI Platform
1. Create your account at [Stonkss AI Platform]
2. Verify your email
3. Log in to your dashboard

### Step 2: Add Discord Bot Credentials
1. Navigate to **Settings** → **Integrations** → **Discord**
2. Click **"Add Discord Bot"**
3. Enter the following information:
   - **Bot Token**: The token you copied in Part 1, Step 4
   - **Application ID**: The ID you copied in Part 1, Step 6
   - **Bot Name**: (Optional) A friendly name for your reference

4. Click **"Save & Activate"**

### Step 3: Verify Bot Status
- Your bot should now show as **"Online"** in your Discord server
- You should see a green status indicator in Stonkss AI dashboard

---

## Part 4: Testing Your Bot

### Basic Test Commands
Try these commands in your Discord server:

1. **Check if bot is responsive**:
   ```
   !ping
   ```
   Expected response: `Pong! 🏓`

2. **Get stock price**:
   ```
   !price AAPL
   ```
   Expected response:
   ```
   📈 AAPL
   Price: $178.25
   Change: +$2.15 (+1.22%)
   ```

3. **Get help**:
   ```
   !help
   ```
   Shows available commands

---

## Troubleshooting

### Bot Appears Offline
**Possible Causes:**
- Bot token is incorrect
- Bot hasn't been activated in Stonkss AI platform
- Privileged Gateway Intents not enabled

**Solutions:**
1. Double-check bot token in Stonkss AI settings
2. Verify **MESSAGE CONTENT INTENT** is enabled in Discord Developer Portal
3. Try resetting the bot token and updating it in Stonkss AI

### Bot Can't See Messages
**Possible Causes:**
- MESSAGE CONTENT INTENT not enabled
- Bot lacks "Read Messages" permission in channel

**Solutions:**
1. Enable MESSAGE CONTENT INTENT in Discord Developer Portal → Bot section
2. Check channel permissions:
   - Right-click channel → **Edit Channel** → **Permissions**
   - Find your bot role
   - Enable **"View Channel"** and **"Read Message History"**

### Bot Can't Send Messages
**Possible Causes:**
- Missing "Send Messages" permission
- Channel is read-only for bot's role

**Solutions:**
1. Check bot permissions in OAuth2 URL Generator
2. In channel settings, ensure bot has **"Send Messages"** permission
3. Check server-wide role permissions

### "Missing Permissions" Error
**Solution:**
Re-invite the bot with updated permissions:
1. Generate a new invite URL with all required permissions
2. Click the URL (you'll see "Bot already in server")
3. Click **"Continue"** to update permissions
4. Click **"Authorize"**

### Rate Limiting Issues
**Symptoms:**
- Bot responses are delayed
- Some commands don't execute

**Solutions:**
- Discord has rate limits: 50 requests per second
- Stonkss AI automatically handles rate limiting
- If issues persist, contact support

---

## Security Best Practices

### 🔒 Token Security
1. **Never commit tokens to Git**: Add `.env` files to `.gitignore`
2. **Use environment variables**: Store tokens as environment variables
3. **Rotate tokens regularly**: Reset token every 3-6 months
4. **Monitor bot activity**: Check audit logs for suspicious activity

### 🛡️ Permission Management
1. **Principle of Least Privilege**: Only grant necessary permissions
2. **Review permissions regularly**: Audit bot permissions quarterly
3. **Separate bots for separate purposes**: Don't use one bot for everything

### 👥 Server Security
1. **Limit bot to specific channels**: Use channel permissions
2. **Create dedicated bot role**: Easier permission management
3. **Enable 2FA**: Require 2FA for bot management

---

## Advanced Configuration

### Creating a Dedicated Bot Channel
1. Create a new text channel (e.g., `#stock-alerts`)
2. Set channel permissions:
   - **@everyone**: Deny "Send Messages"
   - **Your Bot**: Allow "Send Messages", "Embed Links"
   - **Trusted Role**: Allow "Send Messages"

### Setting Up Bot Roles
1. Go to **Server Settings** → **Roles**
2. Create a new role (e.g., "Stock Bot")
3. Assign minimal required permissions
4. Assign the role to your bot

### Channel-Specific Commands
You can restrict certain commands to specific channels:
1. In Stonkss AI dashboard → **Bot Settings** → **Channel Restrictions**
2. Select allowed channels for each command type
3. Save configuration

---

## Command Reference

### Market Data Commands
| Command | Description | Example |
|---------|-------------|---------|
| `!price SYMBOL` | Get current stock price | `!price TSLA` |
| `!quote SYMBOL` | Get detailed quote | `!quote AAPL` |
| `!chart SYMBOL` | Get price chart (coming soon) | `!chart MSFT` |

### Account Commands (DM Only - Requires Broker Integration)
| Command | Description | Example |
|---------|-------------|---------|
| `!accounts` | View all accounts and portfolio totals | `!accounts` |
| `!positions` | View current positions with P/L | `!positions` |
| `!orders` | View recent orders with status | `!orders` |

### Alert Commands (Coming Soon)
| Command | Description | Example |
|---------|-------------|---------|
| `!alert SYMBOL > PRICE` | Price alert | `!alert AAPL > 200` |
| `!alerts` | List active alerts | `!alerts` |

---

## Support

### Need Help?
- 📧 Email: support@stonkss.ai
- 💬 Discord: [Join our support server]
- 📚 Docs: [docs.stonkss.ai]
- 🐛 Issues: [GitHub Issues]

### Useful Links
- [Discord Developer Documentation](https://discord.com/developers/docs)
- [Discord Bot Best Practices](https://discord.com/developers/docs/topics/community-resources)
- [Stonkss AI Documentation](../README.md)

---

## FAQ

### Can I use one bot in multiple servers?
Yes! The same bot can be invited to multiple servers. Each server will have independent command usage.

### How do I change my bot's avatar?
1. Go to Discord Developer Portal → Your Application → Bot
2. Click on the bot's avatar
3. Upload a new image (recommended: 512x512px)

### Can I customize bot responses?
Custom response templates are coming soon! Currently, responses follow standard formatting.

### Does the bot store my Discord messages?
No. The bot only processes commands (messages starting with `!`). Regular messages are ignored and not logged.

### What happens if I reset my bot token?
You'll need to update the token in Stonkss AI settings. Your bot will go offline until you update it.

### Can I use slash commands instead of `!` prefix?
Slash commands are in development! Stay tuned for updates.

---

## Next Steps

Now that your bot is set up:
1. ✅ Configure additional integrations (Finnhub, Schwab)
2. ✅ Set up price alerts
3. ✅ Invite friends to use bot commands
4. ✅ Explore advanced features

Happy trading! 📈🤖
