# Discord DM-Only Commands

## Overview

Sensitive financial commands automatically respond via Direct Message (DM) to protect your private information. When you use these commands in a server channel, the bot will acknowledge your request publicly but send the actual data privately.

## Security Features

### DM-Only Enforcement
- ✅ Commands **only** work in Direct Messages
- ✅ **Silent** in public channels (no response)
- ✅ Automatic deletion of command message in public channels
- ✅ Hidden from public `!help` command
- ✅ Only revealed in DM help message

### DM-Only Commands

| Command | Description | Requires |
|---------|-------------|----------|
| `!balance` | View account balances | Schwab Auth |
| `!accounts` | List your Schwab accounts | Schwab Auth |
| `!positions` | View current positions | Schwab Auth |
| `!orders` | View recent orders | Schwab Auth (future) |
| `!transactions` | View transaction history | Schwab Auth (future) |

## User Experience

### Example 1: Command in Server Channel (Silent)

**User in #trading channel:**
```
User: !balance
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

**Bot in DM:**
```
Bot: 📊 Your Schwab Accounts

1. Checking Account (****1234)
   Type: CHECKING
   Status: Active

2. Brokerage Account (****5678)
   Type: BROKERAGE
   Status: Active
```

### Example 3: Help Command in Server vs DM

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
• !balance - Check account balances
• !accounts - List your Schwab accounts
• !positions - View current positions
```

### Example 4: Error in DM

**User in Bot DM:**
```
User: !balance
```

**Bot in DM:**
```
Bot: ❌ An error occurred while processing your request. Please try again later.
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
• !balance - Check account balances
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
        User->>ServerChannel: !balance
        Bot->>ServerChannel: [Delete command silently]
        Note over Bot: No response - command ignored
    else Command in DM
        User->>DM: !balance
        Bot->>DM: 💰 Account Balance<br/>$5,432.10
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

### Adding New DM-Only Commands

To mark a command as DM-only:

1. **Add to command routing:**
```typescript
case 'your-command':
  await this.handleSensitiveCommand('your-command', args, message, userId);
  break;
```

2. **Add to DM-only list:**
```typescript
private isDMOnlyCommand(command: string): boolean {
  const dmOnlyCommands = [
    'balance',
    'accounts',
    'positions',
    'your-command', // Add here
  ];
  return dmOnlyCommands.includes(command);
}
```

3. **Implement handler:**
```typescript
private async handleYourCommand(dmChannel: DMChannel, userId: string): Promise<void> {
  // Fetch sensitive data
  const data = await this.yourService.getData(userId);
  
  // Format and send via DM
  await dmChannel.send(`🔒 Your Sensitive Data:\n${data}`);
}
```

## Security Best Practices

### ✅ Do's
- **Always** use DMs for account balances, positions, and orders
- **Delete** the user's command message in public channels silently
- **Hide** financial commands from public help
- **Reveal** financial commands only in DM help
- **Log** DM command usage for audit trails
- **Stay silent** when financial commands used in public

### ❌ Don'ts
- **Never** send account numbers or balances in public channels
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
🔐 You need to authenticate with Schwab first. Use the GraphQL API to set up your connection.
```

## Privacy Guarantees

| Action | Public Channel | Direct Message |
|--------|----------------|----------------|
| Command sent | ✅ Command deleted | ✅ Executed |
| Acknowledgment | ❌ Complete silence | ❌ Not needed |
| Account data | ❌ Never exposed | ✅ Sent privately |
| Error messages | ❌ No response | ✅ Detailed |
| Help listing | ❌ Hidden | ✅ Shown |

## Future Enhancements

### Phase 1 (Current)
- ✅ DM-only enforcement for financial commands
- ✅ Silent command deletion in public channels
- ✅ Context-aware help (public vs DM)
- ✅ Authorization checks
- ✅ Complete stealth in public channels

### Phase 2 (Planned)
- [ ] Transaction confirmation via DM reactions
- [ ] PIN verification for high-value operations
- [ ] Session timeout for DM commands
- [ ] Encrypted DM content (bot-side)

### Phase 3 (Future)
- [ ] Multi-factor DM authentication
- [ ] Biometric verification integration
- [ ] End-to-end encryption for messages
- [ ] Audit log dashboard

## Testing Checklist

- [ ] Command in public channel → No response (silent)
- [ ] Command message deleted in public channel
- [ ] Command in DM → Response in DM
- [ ] `!help` in server → No financial commands shown
- [ ] `!help` in DM → Financial commands shown
- [ ] Unauthorized user → Blocked properly (even in DM)
- [ ] Authorization checks pass in both contexts

## Related Documentation

- [Discord Authorization System](./discord-authorization.md)
- [Discord Bot Setup](./discord-bot-setup.md)
- [Schwab Integration](../architecture/trading-strategy.md)

---

**Security Note**: Always ensure DM-only commands go through the same authorization checks as public commands. The communication channel changes, but security requirements remain the same.
