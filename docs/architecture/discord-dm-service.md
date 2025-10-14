# Discord DM Service - Architecture

## Overview

The `DiscordDMService` is a dedicated service that handles all Direct Message-only commands for financial and sensitive operations. It enforces strict privacy by ensuring these commands only work in DMs, never in public channels.

## Purpose

**Separation of Concerns**: Isolates DM-specific logic from the main command routing service, making the codebase:
- More maintainable
- Easier to test
- Clearer in intent
- Simpler to extend

## Architecture

```
┌─────────────────────────────────┐
│   DiscordClientService          │
│   (Main command router)         │
└────────────┬────────────────────┘
             │
             │ Routes DM commands
             ▼
┌─────────────────────────────────┐
│   DiscordDMService              │
│   (DM-only command handler)     │
└────────────┬────────────────────┘
             │
             │ Delegates to
             ▼
┌─────────────────────────────────┐
│   SchwabApiService (Future)     │
│   (Financial data provider)     │
└─────────────────────────────────┘
```

## Service Responsibilities

### DiscordDMService

1. **Command Filtering**: Determines which commands are DM-only
2. **Context Enforcement**: Silently ignores DM commands in public channels
3. **Privacy Protection**: Auto-deletes command messages in public
4. **Command Execution**: Handles DM command logic
5. **Error Handling**: Manages DM-specific errors gracefully

### Integration Points

```typescript
// In DiscordClientService
if (this.dmService.isDMOnlyCommand(command)) {
  await this.dmService.handleSensitiveCommand(command, args, message, userId);
}
```

## DM-Only Commands

| Command | Description | Status |
|---------|-------------|--------|
| `!balance` | Account balances | Placeholder |
| `!accounts` | Schwab account list | Placeholder |
| `!positions` | Current positions | Placeholder |
| `!orders` | Recent orders | Placeholder |
| `!transactions` | Transaction history | Placeholder |
| `!withdraw` | Withdrawal requests | Planned |
| `!transfer` | Account transfers | Planned |

## Command Flow

```mermaid
sequenceDiagram
    participant User
    participant ClientService
    participant DMService
    participant SchwabAPI

    User->>ClientService: !balance
    ClientService->>DMService: isDMOnlyCommand('balance')
    DMService-->>ClientService: true
    ClientService->>DMService: handleSensitiveCommand(...)
    
    alt In Server
        DMService->>DMService: Delete message
        DMService-->>ClientService: Return (silent)
    else In DM
        DMService->>SchwabAPI: getAccounts(userId)
        SchwabAPI-->>DMService: Account data
        DMService->>User: Send formatted response
    end
```

## Key Methods

### `isDMOnlyCommand(command: string): boolean`

Checks if a command should only work in DMs.

```typescript
isDMOnlyCommand('balance') // true
isDMOnlyCommand('price')   // false
```

### `handleSensitiveCommand(command, args, message, userId): Promise<void>`

Main handler for DM-only commands. Enforces DM requirement and routes to specific handlers.

**Behavior**:
- In server: Delete message, log, return silently
- In DM: Execute command, send response

## Privacy Enforcement

### Silent Mode in Server Channels

```typescript
if (message.guild) {
  this.logger.debug(`Ignoring sensitive command !${command} in server channel - DM required`);
  
  try {
    await message.delete();
  } catch (error) {
    this.logger.warn(`Could not delete command message - bot may lack permissions`);
  }
  
  return; // Complete silence - no response
}
```

### Why Silent?

1. **No Evidence**: Command attempt leaves no public trace
2. **No Discovery**: Attackers don't know financial commands exist
3. **No Social Engineering**: Users' financial activity stays private
4. **Better UX**: Users learn to DM through help command hint

## Extending the Service

### Adding a New DM-Only Command

1. **Add to command list:**
```typescript
private readonly dmOnlyCommands = [
  'balance',
  'accounts',
  'positions',
  'your-new-command', // Add here
];
```

2. **Add case in handleSensitiveCommand:**
```typescript
switch (command) {
  case 'balance':
    await this.handleBalanceCommand(dmChannel, userId);
    break;
  case 'your-new-command':
    await this.handleYourNewCommand(dmChannel, userId);
    break;
}
```

3. **Implement handler method:**
```typescript
private async handleYourNewCommand(dmChannel: DMChannel, userId: string): Promise<void> {
  this.logger.log(`Handling !your-new-command for user ${userId} in DM`);
  
  // Your logic here
  const data = await this.someService.getData(userId);
  
  await dmChannel.send(`🔒 Your Data:\n${data}`);
}
```

## Integrating with Schwab API

### Example: Implementing Real Balance Command

```typescript
// In discord-dm.service.ts constructor
constructor(
  private readonly schwabApiService: SchwabApiService, // Inject
) {}

// Replace placeholder in handleBalanceCommand
private async handleBalanceCommand(dmChannel: DMChannel, userId: string): Promise<void> {
  this.logger.log(`Handling !balance command for user ${userId} in DM`);

  try {
    const accounts = await this.schwabApiService.getAccounts(userId);
    
    if (!accounts || accounts.length === 0) {
      await dmChannel.send(
        '⚠️ No accounts found. Please set up your Schwab integration first.'
      );
      return;
    }

    let response = '💰 **Account Balance**\n\n';
    
    for (const account of accounts) {
      const lastFour = account.accountNumber.slice(-4);
      response += `**${account.accountType}** (****${lastFour})\n`;
      response += `Available: $${account.balances.cash.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}\n`;
      response += `Total: $${account.balances.total.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}\n\n`;
    }

    await dmChannel.send(response);
  } catch (error) {
    this.logger.error(`Failed to fetch account balances: ${error}`);
    await dmChannel.send(
      '❌ Failed to retrieve account balances. Please ensure your Schwab connection is active.'
    );
  }
}
```

## Testing

### Unit Tests (Recommended)

```typescript
describe('DiscordDMService', () => {
  let service: DiscordDMService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [DiscordDMService],
    }).compile();

    service = module.get<DiscordDMService>(DiscordDMService);
  });

  describe('isDMOnlyCommand', () => {
    it('should return true for balance command', () => {
      expect(service.isDMOnlyCommand('balance')).toBe(true);
    });

    it('should return false for price command', () => {
      expect(service.isDMOnlyCommand('price')).toBe(false);
    });
  });

  describe('handleSensitiveCommand', () => {
    it('should silently ignore command in server', async () => {
      const mockMessage = {
        guild: { id: 'server-123' },
        delete: jest.fn(),
        author: { createDM: jest.fn() },
      };

      await service.handleSensitiveCommand(
        'balance',
        [],
        mockMessage as any,
        'user-123',
      );

      expect(mockMessage.delete).toHaveBeenCalled();
      expect(mockMessage.author.createDM).not.toHaveBeenCalled();
    });
  });
});
```

### Manual Testing

1. **Test in Server Channel:**
   ```
   User: !balance
   Expected: Message deleted, no response
   ```

2. **Test in DM:**
   ```
   User: !balance
   Expected: Placeholder message or account data
   ```

3. **Test Unknown DM Command:**
   ```
   User: !withdraw
   Expected: "Command not yet implemented" message
   ```

## Security Considerations

### ✅ Enforced by Service

- DM-only execution
- Auto-deletion in public channels
- Silent failure mode
- Logging for audit trails
- Error handling without data leaks

### ⚠️ Still Required

- Authorization checks (handled by `DiscordAuthorizationService`)
- Rate limiting (future enhancement)
- Input validation (per-command basis)
- Schwab token validation (in API service)

## Performance

### Async Operations

All DM operations are async to prevent blocking:
- Message deletion (fire-and-forget with error handling)
- API calls to Schwab (with timeout)
- DM channel creation (Discord API)

### Logging

Strategic logging for debugging:
- Debug: Command routing decisions
- Log: Successful command executions
- Warn: Permission issues
- Error: API failures or unexpected errors

## Future Enhancements

### Phase 1 (Current)
- ✅ DM-only enforcement
- ✅ Silent mode in public
- ✅ Placeholder commands
- ✅ Extensible architecture

### Phase 2 (Planned)
- [ ] Real Schwab API integration
- [ ] Transaction confirmation flow
- [ ] PIN verification for high-value ops
- [ ] Session timeout

### Phase 3 (Future)
- [ ] Multi-step workflows (e.g., withdrawal wizard)
- [ ] Rich embeds with buttons
- [ ] Receipt generation
- [ ] Scheduled commands (alerts)

## Related Services

| Service | Responsibility |
|---------|----------------|
| `DiscordClientService` | Main command routing |
| `DiscordDMService` | DM-only command handling |
| `DiscordAuthorizationService` | User authorization |
| `DiscordHelpService` | Context-aware help |
| `SchwabApiService` | Financial data API |

## File Structure

```
src/discord/services/
├── discord-client.service.ts       # Main command router
├── discord-dm.service.ts           # DM-only handler ← NEW
├── discord-authorization.service.ts # Auth checks
├── discord-help.service.ts         # Help command
├── discord-command.service.ts      # Public commands
└── discord-bot-lifecycle.service.ts # Bot management
```

---

**Benefits of Separation**:
- ✅ Clear single responsibility
- ✅ Easier to test in isolation
- ✅ Simpler to extend with new DM commands
- ✅ Better code organization
- ✅ Reduced coupling between services
