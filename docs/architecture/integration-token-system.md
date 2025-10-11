# Integration Token System Architecture

## Overview

The Integration Token System provides a **generic, reusable infrastructure** for managing OAuth tokens from any third-party integration provider (Schwab, Finnhub, etc.).

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                  Integration Module                          │
│  (src/integrations/)                                        │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  IntegrationTokenService (Generic Token CRUD)        │  │
│  │  - saveTokens()                                      │  │
│  │  - getTokens()                                       │  │
│  │  - updateTokens()                                    │  │
│  │  - deleteTokens()                                    │  │
│  │  - isAuthenticated()                                 │  │
│  │  - areTokensExpired()                                │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ▲                                  │
│                           │                                  │
│  ┌────────────────────────┴──────────────────────────────┐  │
┌─────────────────────────────────────────────────────────┐
│         IntegrationProvider Enum (Type Safety)          │
├─────────────────────────────────────────────────────────┤
│  │  - SCHWAB                                            │  │
│  │  - FINNHUB                                           │  │
│  │  (More providers added as needed)                    │  │
└─────────────────────────────────────────────────────────┘
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  IntegrationToken Entity (Database Model)            │  │
│  │  Table: integration_tokens                           │  │
│  │  - id, userId, provider                              │  │
│  │  - accessToken, refreshToken, expiresAt              │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                           ▲
                           │ Delegates to
                           │
          ┌────────────────┴───────────────┐
          │                                │
┌─────────┴─────────┐          ┌──────────┴──────────┐
│  SchwabModule     │          │  FinnhubModule      │
│                   │          │                     │
│ SchwabTokenService│          │ FinnhubApiService   │
│  (Delegates)      │          │  (Uses API keys)    │
└───────────────────┘          └─────────────────────┘
```

## Key Components

### 1. IntegrationProvider Enum

**Location**: `src/integrations/enums/integration-provider.enum.ts`

```typescript
export enum IntegrationProvider {
  SCHWAB = 'schwab',    // Charles Schwab brokerage
  FINNHUB = 'finnhub',  // Finnhub market data
}
```

**Purpose**: Type-safe provider names to prevent typos and ensure consistency.

### 2. IntegrationTokens Interface

**Location**: `src/integrations/interfaces/integration-tokens.interface.ts`

```typescript
export interface IntegrationTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  expires_at?: number;
  scope: string;
}
```

**Purpose**: Generic token structure that all OAuth providers extend.

### 3. IntegrationToken Entity

**Location**: `src/integrations/entities/integration-token.entity.ts`

```typescript
@Entity('integration_tokens')
export class IntegrationToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 50 })
  provider!: string;  // Uses IntegrationProvider enum values

  @Column({ type: 'text' })
  accessToken!: string;

  @Column({ type: 'text' })
  refreshToken!: string;

  // ... other fields
}
```

**Database**: `integration_tokens` table with foreign key to `user` table.

### 4. IntegrationTokenService

**Location**: `src/integrations/services/integration-token.service.ts`

**Methods**:
- `saveTokens(userId, provider, tokens)` - Save new OAuth tokens
- `getTokens(userId, provider)` - Get most recent tokens
- `updateTokens(userId, provider, tokens)` - Update or create tokens
- `deleteTokens(userId, provider)` - Delete all tokens for a provider
- `isAuthenticated(userId, provider)` - Check if user has tokens
- `areTokensExpired(userId, provider)` - Check token expiration

**Purpose**: Centralized token CRUD operations for all integrations.

## Design Patterns

### Service Delegation Pattern

Integration-specific services delegate token management to `IntegrationTokenService`:

```typescript
@Injectable()
export class SchwabTokenService {
  private readonly PROVIDER = IntegrationProvider.SCHWAB;

  constructor(
    private readonly integrationTokenService: IntegrationTokenService,
  ) {}

  async saveTokens(userId: string, tokens: SchwabTokens): Promise<void> {
    await this.integrationTokenService.saveTokens(
      userId,
      this.PROVIDER,
      tokens,
    );
  }

  // Other methods delegate similarly...
}
```

**Benefits**:
- ✅ No duplicate code across services
- ✅ Single source of truth for token logic
- ✅ Easy to add new integrations
- ✅ Consistent error handling

### Interface Extension Pattern

Service-specific token interfaces extend the generic interface:

```typescript
// Generic interface
export interface IntegrationTokens {
  access_token: string;
  refresh_token: string;
  // ... common fields
}

// Schwab-specific interface
export interface SchwabTokens extends IntegrationTokens {
  // Schwab-specific fields can be added here if needed
}
```

**Benefits**:
- ✅ Ensures consistency across integrations
- ✅ Allows for provider-specific extensions
- ✅ Type safety across the application

## Module Structure

```
src/integrations/
├── entities/
│   └── integration-token.entity.ts      # Database model
├── services/
│   └── integration-token.service.ts     # Generic token service
├── interfaces/
│   └── integration-tokens.interface.ts  # Generic token interface
├── enums/
│   └── integration-provider.enum.ts     # Provider enum
├── integrations.module.ts               # Module definition
└── index.ts                             # Barrel exports
```

## Adding New Integrations

### Step 1: Add Provider to Enum

```typescript
export enum IntegrationProvider {
  SCHWAB = 'schwab',
  FINNHUB = 'finnhub',
  NEW_PROVIDER = 'new_provider',  // Add here
}
```

### Step 2: Create Provider-Specific Interface (Optional)

```typescript
import { IntegrationTokens } from '@integrations';

export interface NewProviderTokens extends IntegrationTokens {
  // Provider-specific fields
}
```

### Step 3: Create Service with Delegation

```typescript
@Injectable()
export class NewProviderTokenService {
  private readonly PROVIDER = IntegrationProvider.NEW_PROVIDER;

  constructor(
    private readonly integrationTokenService: IntegrationTokenService,
  ) {}

  async saveTokens(userId: string, tokens: NewProviderTokens): Promise<void> {
    await this.integrationTokenService.saveTokens(
      userId,
      this.PROVIDER,
      tokens,
    );
  }

  // Delegate other methods similarly
}
```

### Step 4: Register Module

```typescript
@Module({
  imports: [IntegrationsModule],
  providers: [NewProviderTokenService],
  exports: [NewProviderTokenService],
})
export class NewProviderModule {}
```

## Database Schema

### integration_tokens Table

```sql
CREATE TABLE integration_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_type VARCHAR(50) NOT NULL,
  expires_in INTEGER NOT NULL,
  expires_at BIGINT NOT NULL,
  scope TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  
  -- Indexes
  INDEX idx_integration_tokens_user_provider (user_id, provider)
);
```

## Security Considerations

### ⚠️ Production Requirements

1. **Encrypt Tokens at Rest**
   - Use AES-256 encryption for `access_token` and `refresh_token`
   - Store encryption keys in secure vault (AWS KMS, HashiCorp Vault)

2. **Token Rotation**
   - Implement automatic token refresh before expiration
   - Log all token refresh operations

3. **Access Control**
   - Only allow users to access their own tokens
   - Implement row-level security in database

4. **Audit Logging**
   - Log all token access and modifications
   - Track which services access which tokens

## Testing Strategy

### Unit Tests

```typescript
describe('IntegrationTokenService', () => {
  it('should save tokens for a provider', async () => {
    await service.saveTokens(userId, IntegrationProvider.SCHWAB, tokens);
    const saved = await service.getTokens(userId, IntegrationProvider.SCHWAB);
    expect(saved).toMatchObject(tokens);
  });

  it('should return null for non-existent tokens', async () => {
    const tokens = await service.getTokens(userId, IntegrationProvider.FINNHUB);
    expect(tokens).toBeNull();
  });

  it('should check token expiration correctly', async () => {
    await service.saveTokens(userId, provider, expiredTokens);
    const expired = await service.areTokensExpired(userId, provider);
    expect(expired).toBe(true);
  });
});
```

### Integration Tests

```typescript
describe('SchwabTokenService Integration', () => {
  it('should delegate to IntegrationTokenService', async () => {
    await schwabService.saveTokens(userId, tokens);
    
    // Verify tokens were saved with correct provider
    const saved = await integrationService.getTokens(
      userId, 
      IntegrationProvider.SCHWAB
    );
    expect(saved).toBeDefined();
  });
});
```

## Benefits of This Architecture

### 1. Code Reusability ✅
- Token CRUD logic written once, used everywhere
- No duplicate code across integration services

### 2. Type Safety ✅
- `IntegrationProvider` enum prevents typos
- TypeScript enforces correct provider usage
- Compile-time error detection

### 3. Maintainability ✅
- Single source of truth for token operations
- Changes propagate to all integrations automatically
- Clear separation of concerns

### 4. Scalability ✅
- Adding new integrations requires minimal code
- No need to rewrite token management for each provider
- Consistent patterns across all integrations

### 5. Testability ✅
- Easy to mock `IntegrationTokenService`
- Test once, confident everywhere
- Clear boundaries between components

## Related Documentation

- [Discord Bot MVP](../mvp/discord-bot-mvp.md) - Uses this system for Finnhub integration
- [Migration Guide](../migrations/migration-refactor.md) - Database schema creation
- [Copilot Instructions](../../.github/copilot-instructions.md) - Development guidelines

## Version History

- **v1.0** (Oct 2025) - Initial implementation with Schwab and Finnhub support
- Table renamed from `tokens` to `integration_tokens`
- Field renamed from `name` to `provider`
- Extracted generic service from Schwab-specific code

---

**Last Updated**: October 11, 2025
