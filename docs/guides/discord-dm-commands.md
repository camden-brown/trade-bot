# Discord DM-Only Commands

## Overview

Sensitive financial commands automatically respond via Direct Message (DM) to protect your private information. When you use these commands in a server channel, the bot silently ignores them and deletes your command message for privacy.

**All commands display data using beautiful rich Discord embeds** with color-coded borders, emojis, formatted currency, and professional layouts.

## Security Features

### DM-Only Enforcement
- ✅ Commands **only** work in Direct Messages
- ✅ **Silent** in public channels (no response)
- ✅ Automatic deletion of command message in public channels
- ✅ Hidden from public `!help` command
- ✅ Only revealed in DM help message
- ✅ **Multi-broker support** - aggregates data from all connected brokers

### DM-Only Commands

| Command | Description | Brokers |
|---------|-------------|---------|
| `!accounts` | View all accounts with portfolio totals | Schwab, Alpaca |
| `!positions` | View current positions with P/L | Schwab, Alpaca |
| `!orders` | View recent orders with status | Schwab, Alpaca |

## User Experience

### Example 1: Command in Server Channel (Silent)

**User in #trading channel:**
```
User: !accounts
```

**Bot in #trading channel:**
```
[Complete silence - no response]
[User's command message is deleted]
```

**Result:** Command is silently ignored to prevent exposing that financial commands exist

### Example 2: Command in DM (Works)

**User in Bot DM:**
```
User: !accounts
```

**Bot in DM (Rich Embed):**
```
┌─────────────────────────────────────────┐
│ � Your Trading Accounts                │ [Discord Blurple]
├─────────────────────────────────────────┤
│ You have 3 accounts                     │
│                                         │
│ 🏦 Charles Schwab - Individual          │
│ Account: ****1234                       │
│ Cash: $5,000.00                         │
│ Total Value: $15,432.10                 │
│ Status: 🟢 Active                       │
│                                         │
│ 🦙 Alpaca Markets - Margin              │
│ Account: ****5678                       │
│ Cash: $2,500.00                         │
│ Total Value: $8,750.25                  │
│ Status: 🟢 Active                       │
│                                         │
│ 📊 Portfolio Totals                     │
│ 💵 Total Cash: $7,500.00                │
│ 📈 Total Invested: $16,682.35           │
│ 💰 Total Portfolio Value: $24,182.35    │
│                                         │
│ Stonkss AI Trading Bot  •  [timestamp]  │
└─────────────────────────────────────────┘
```

### Example 3: Positions Command in DM

**User in Bot DM:**
```
User: !positions
```

**Bot in DM (Rich Embed):**
```
┌─────────────────────────────────────────┐
│ 📈 Your Open Positions                  │ [Gold Color]
├─────────────────────────────────────────┤
│ You have 3 open positions with a total  │
│ market value of $16,682.35              │
│                                         │
│ 🏦 AAPL                                 │
│ Quantity: 100 shares                    │
│ Current Price: $150.25                  │
│ Market Value: $15,025.00                │
│ 📈 P/L: +$1,025.00 (+7.32%)             │
│                                         │
│ 🦙 TSLA                                 │
│ Quantity: 50 shares                     │
│ Current Price: $220.50                  │
│ Market Value: $11,025.00                │
│ 📉 P/L: -$125.00 (-1.12%)               │
│                                         │
│ Stonkss AI Trading Bot  •  [timestamp]  │
└─────────────────────────────────────────┘
```

### Example 4: Orders Command in DM

**User in Bot DM:**
```
User: !orders
```

**Bot in DM (Rich Embed):**
```
┌─────────────────────────────────────────┐
│ 📋 Your Recent Orders                   │ [Pink Color]
├─────────────────────────────────────────┤
│ You have 2 recent orders (1 filled)     │
│                                         │
│ 🏦 AAPL - 🟢 BUY                        │
│ Quantity: 10 shares                     │
│ Type: LIMIT                             │
│ Price: $145.00                          │
│ Status: ✅ FILLED                       │
│                                         │
│ 🦙 MSFT - 🔴 SELL                       │
│ Quantity: 25 shares                     │
│ Type: MARKET                            │
│ Price: Market                           │
│ Status: ⏳ PENDING                      │
│                                         │
│ Stonkss AI Trading Bot  •  [timestamp]  │
└─────────────────────────────────────────┘
```

### Example 5: Help Command in Server vs DM

**In Server Channel:**
```
User: !help

Bot: 📚 Available Commands

Market Data:
• !price SYMBOL - Get current stock price

💡 Tip: DM me directly to access account and financial commands
```

**In Direct Message:**
```
User: !help

Bot: 📚 Available Commands

Market Data:
• !price SYMBOL - Get current stock price

🔒 Financial Commands (DM Only):
• !accounts - View all accounts and portfolio totals
• !positions - View current positions with profit/loss
• !orders - View recent orders with status
```

This creates a natural discovery path without exposing financial commands publicly.

## Command Features

### !accounts
**Rich Embed - Discord Blurple (#5865f2)**
- Lists all accounts across all connected brokers
- Shows masked account numbers (****1234)
- Displays cash balance and total value per account
- Account status indicators (🟢 Active)
- **Portfolio Totals** section at bottom:
  - Total Cash across all accounts
  - Total Invested (calculated)
  - Total Portfolio Value (grand total)

### !positions
**Rich Embed - Gold (#fee75c)**
- Aggregates positions from all brokers
- Current price per share (calculated)
- Market value with proper formatting
- Profit/Loss in dollars and percentage
- Visual indicators: 📈 for gains, 📉 for losses
- Summary showing total positions and market value

### !orders
**Rich Embed - Pink (#eb459e)**
- Recent orders from all connected brokers
- Buy/Sell indicators: 🟢 BUY, 🔴 SELL
- Order status emojis:
  - ✅ Filled
  - ⏳ Pending
  - 🔵 Open
  - ❌ Cancelled
  - 🚫 Rejected
  - ⏰ Expired
  - ◐ Partially Filled
- Shows order type, quantity, and price
- Summary with total orders and fill count
```
User: !help

Bot: 📚 Available Commands

Market Data:
• !price SYMBOL - Get current stock price

🔒 Financial Commands (DM Only):
• !accounts - View all accounts and portfolio totals
• !positions - View current positions with profit/loss
• !orders - View recent orders with status
```

This creates a natural discovery path without exposing financial commands publicly.
```

### Example 6: No Brokers Connected

**User in Bot DM:**
```
User: !accounts
```

**Bot in DM:**
```
Bot: ❌ No broker integrations found

To use the !accounts command, please authenticate with a broker using the GraphQL API first.

Supported brokers: Schwab, Alpaca
```

### Example 7: Error Fetching Data

**User in Bot DM:**
```
User: !positions
```

**Bot in DM (Rich Embed with Error):**
```
┌─────────────────────────────────────────┐
│ 📈 Your Open Positions                  │
├─────────────────────────────────────────┤
│ 🏦 Charles Schwab                       │
│ • Position 1, Position 2...             │
│                                         │
│ 🦙 Alpaca Markets                       │
│ ⚠️ Error fetching position data         │
│                                         │
│ Stonkss AI Trading Bot  •  [timestamp]  │
└─────────────────────────────────────────┘
```

## Discovering DM Commands

### Public Help Command
When users type `!help` in a server, they'll see:
```
💡 Tip: DM me directly to access account and financial commands
```

### DM Help Command
When users DM the bot with `!help`, they'll see the full list:
```
🔒 Financial Commands (DM Only):
• !accounts - List your Schwab accounts
• !positions - View current positions
```

This creates a natural discovery path without exposing financial commands publicly.

## Technical Implementation

### Command Flow

```mermaid
sequenceDiagram
    participant User
    participant ServerChannel
    participant Bot
    participant DM

    alt Command in Server
        User->>ServerChannel: !accounts
        Bot->>ServerChannel: [Delete command silently]
        Note over Bot: No response - command ignored
    else Command in DM
        User->>DM: !accounts
        Bot->>DM: � Your Trading Accounts<br/>[Rich Embed with data]
        Note over DM: Sensitive data<br/>sent privately
    end
```

### Architecture

```typescript
// DM-Only Command Pattern
private async handleSensitiveCommand(
  command: string,
  message: Message,
  userId: string,
): Promise<void> {
  // Silently ignore if in server - complete stealth mode
  if (message.guild) {
    this.logger.debug(`Ignoring sensitive command in server - DM required`);
    await message.delete(); // Privacy protection
    return; // No response at all
  }
  
  // Only execute if in DM
  const dmChannel = await message.author.createDM();
  await dmChannel.send('💰 [Sensitive Data Here]');
}
```

### Multi-Broker Support

All commands automatically aggregate data from all authenticated brokers:
- 🏦 **Charles Schwab** - Full brokerage integration
- 🦙 **Alpaca Markets** - Paper and live trading

Each broker's data is clearly labeled with provider emojis and formatted consistently.

### Adding New DM-Only Commands

To mark a command as DM-only:

1. **Add to DM-only list:**
```typescript
private readonly dmOnlyCommands = [
  'accounts',
  'positions',
  'orders',
  'your-command', // Add here
];
```

2. **Add to command routing:**
```typescript
case 'your-command':
  await this.handleYourCommand(dmChannel, userId);
  break;
```

3. **Implement handler with rich embed:**
```typescript
private async handleYourCommand(dmChannel: DMChannel, userId: string): Promise<void> {
  const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);
  
  if (authenticatedBrokers.length === 0) {
    await this.sendNoBrokersMessage(dmChannel, 'your-command');
    return;
  }
  
  const embed = new EmbedBuilder()
    .setTitle('🔒 Your Data')
    .setColor(0x5865f2) // Choose appropriate color
    .setTimestamp()
    .setFooter({ text: 'Stonkss AI Trading Bot' });
  
  // Aggregate data from all brokers
  for (const provider of authenticatedBrokers) {
    const brokerService = this.brokerServiceFactory.getBrokerService(provider);
    const data = await brokerService.getData(userId);
    
    embed.addFields({
      name: `${this.getProviderEmoji(provider)} ${this.formatProviderName(provider)}`,
      value: `Your formatted data here`,
      inline: true,
    });
  }
  
  await dmChannel.send({ embeds: [embed] });
}
```

## Security Best Practices

### ✅ Do's
- **Always** use DMs for account details, positions, and orders
- **Delete** the user's command message in public channels silently
- **Hide** financial commands from public help
- **Reveal** financial commands only in DM help
- **Log** DM command usage for audit trails
- **Stay silent** when financial commands used in public

### ❌ Don'ts
- **Never** send account numbers or financial details in public channels
- **Never** expose transaction details in server messages
- **Never** reply with sensitive data if DM fails
- **Never** skip authorization checks for DM commands
- **Never** acknowledge financial commands publicly (stay silent)

## Error Handling

### DM Blocked
```
❌ I could not send you a DM. Please check that you have DMs enabled from server members.
```

### Rate Limiting
```
⏱️ You're requesting data too quickly. Please wait 30 seconds before trying again.
```

### Not Authenticated
```
❌ No broker integrations found

To use the !accounts command, please authenticate with a broker using the GraphQL API first.

Supported brokers: Schwab, Alpaca
```

## Privacy Guarantees

| Action | Public Channel | Direct Message |
|--------|----------------|----------------|
| Command sent | ✅ Command deleted | ✅ Executed |
| Acknowledgment | ❌ Complete silence | ❌ Not needed |
| Account data | ❌ Never exposed | ✅ Rich embed privately |
| Error messages | ❌ No response | ✅ Detailed |
| Help listing | ❌ Hidden | ✅ Shown |
| Multi-broker data | ❌ Never exposed | ✅ Aggregated view |

## Future Enhancements

### Phase 1 (Current)
- ✅ DM-only enforcement for financial commands
- ✅ Silent command deletion in public channels
- ✅ Context-aware help (public vs DM)
- ✅ Authorization checks
- ✅ Complete stealth in public channels
- ✅ Rich Discord embeds with color-coding
- ✅ Multi-broker data aggregation
- ✅ Formatted currency with thousand separators
- ✅ Provider-specific emojis and branding
- ✅ Portfolio totals and summaries
- ✅ Profit/Loss calculations with indicators

### Phase 2 (Planned)
- [ ] Transaction history command
- [ ] Interactive buttons for quick actions
- [ ] Transaction confirmation via DM reactions
- [ ] PIN verification for high-value operations
- [ ] Session timeout for DM commands

### Phase 3 (Future)
- [ ] Multi-factor DM authentication
- [ ] Biometric verification integration
- [ ] End-to-end encryption for messages
- [ ] Audit log dashboard

## Testing Checklist

- [ ] Command in public channel → No response (silent)
- [ ] Command message deleted in public channel
- [ ] Command in DM → Rich embed response in DM
- [ ] `!help` in server → No financial commands shown
- [ ] `!help` in DM → Financial commands shown
- [ ] No authenticated brokers → Helpful error message
- [ ] Multiple brokers → Data aggregated correctly
- [ ] Currency formatting → Proper thousand separators
- [ ] Portfolio totals → Math calculated correctly
- [ ] Provider emojis → Display correctly
- [ ] Error handling → Graceful per-broker errors
- [ ] Command aliases work correctly

## Rich Embed Color Scheme

| Command | Color | Hex Code | Purpose |
|---------|-------|----------|---------|
| !accounts | Discord Blurple | #5865f2 | Professional account overview |
| !positions | Gold | #fee75c | Highlight active positions |
| !orders | Pink | #eb459e | Stand out for order tracking |
| Success | Green | #57f287 | Positive actions/confirmations |
| Errors | Red | #ed4245 | Error states |

## Related Documentation

- [Discord Authorization System](./discord-authorization.md)
- [Discord Bot Setup](./discord-bot-setup.md)
- [Broker Abstraction Layer](../architecture/broker-abstraction.md)
- [Alpaca Integration Guide](./broker-api-examples.md)

---

**Security Note**: Always ensure DM-only commands go through the same authorization checks as public commands. The communication channel changes, but security requirements remain the same.

**Design Note**: Rich embeds provide a professional, native Discord experience while maintaining data security through DM-only enforcement.
