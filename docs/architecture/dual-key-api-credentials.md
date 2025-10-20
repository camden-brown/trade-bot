# Dual-Key API Credentials Pattern

## Overview

Some third-party services require **two API keys** for authentication (e.g., public/private key pairs, key ID + secret). Instead of creating provider-specific columns, we use a generic pattern with `apiKey` and `secondaryApiKey`.

## Architecture

### Database Schema

```sql
CREATE TABLE user_api_keys (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  provider VARCHAR(50) NOT NULL,
  api_key TEXT NOT NULL,          -- Encrypted: Primary key
  secondary_api_key TEXT,          -- Encrypted: Secondary key (optional)
  is_valid BOOLEAN DEFAULT true,
  last_validated_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Encryption

Both `api_key` and `secondary_api_key` are encrypted at rest using AES-256-GCM via `EncryptedColumnTransformer`:
- Encryption happens automatically on save
- Decryption happens automatically on read
- Encryption key stored in `ENCRYPTION_KEY` environment variable

## Use Cases

### Alpaca (Current Implementation)

**Keys Required:**
- API Key ID (public identifier)
- API Secret (private key)

**Storage:**
- `api_key` = Alpaca API Key ID (e.g., `PKXXXXXXXX`)
- `secondary_api_key` = Alpaca API Secret

**Usage:**
```typescript
const credentials = await getCredentials(userId);
const headers = {
  'APCA-API-KEY-ID': credentials.apiKey,
  'APCA-API-SECRET-KEY': credentials.secondaryApiKey,
};
```

### Future Examples

**AWS Credentials:**
- `api_key` = AWS Access Key ID
- `secondary_api_key` = AWS Secret Access Key

**Stripe:**
- `api_key` = Publishable Key
- `secondary_api_key` = Secret Key

**OAuth Client Credentials:**
- `api_key` = Client ID
- `secondary_api_key` = Client Secret

### Adding a New Dual-Key Provider

To add support for a new provider that needs two keys (e.g., AWS):

**1. Add to `DUAL_KEY_PROVIDERS` array:**
```typescript
// In manage-api-keys.ts
const DUAL_KEY_PROVIDERS = [
  OAuthProvider.ALPACA,
  OAuthProvider.AWS,  // Add new provider
];
```

**2. (Optional) Customize key names:**
```typescript
function getPrimaryKeyName(provider: OAuthProvider): string {
  switch (provider) {
    case OAuthProvider.ALPACA:
      return 'API Key ID';
    case OAuthProvider.AWS:
      return 'Access Key ID';  // Custom name
    default:
      return 'API Key';
  }
}

function getSecondaryKeyName(provider: OAuthProvider): string {
  switch (provider) {
    case OAuthProvider.ALPACA:
      return 'API Secret';
    case OAuthProvider.AWS:
      return 'Secret Access Key';  // Custom name
    default:
      return 'Secondary API Key';
  }
}
```

**3. (Optional) Add display logic:**
```typescript
// In listApiKeys function
if (key.provider === OAuthProvider.AWS) {
  // Custom display for AWS keys
  console.log(`   Region: us-east-1`);  // Example
}
```

**4. Create service layer:**
```typescript
async getAwsCredentials(userId: string): Promise<AwsCredentials> {
  const userApiKey = await this.repository.findOne({
    where: { userId, provider: OAuthProvider.AWS }
  });

  if (!userApiKey?.apiKey || !userApiKey?.secondaryApiKey) {
    throw new UnauthorizedException('AWS credentials not configured');
  }

  return {
    accessKeyId: userApiKey.apiKey,
    secretAccessKey: userApiKey.secondaryApiKey,
  };
}
```

That's it! The script will automatically prompt for both keys when adding AWS credentials.

## Benefits

✅ **Generic Pattern** - Works for any dual-key service
✅ **No Schema Changes** - Reuses existing columns
✅ **Encrypted Storage** - Both keys protected at rest
✅ **Type Safety** - Entity field validation
✅ **Backward Compatible** - Single-key services use `apiKey` only

## Implementation Example

### Management Script Configuration

The `manage-api-keys.ts` script automatically handles dual-key providers:

```typescript
// Define which providers need two keys
const DUAL_KEY_PROVIDERS = [OAuthProvider.ALPACA];

// Provider-specific key names
function getPrimaryKeyName(provider: OAuthProvider): string {
  switch (provider) {
    case OAuthProvider.ALPACA:
      return 'API Key ID';
    default:
      return 'API Key';
  }
}

function getSecondaryKeyName(provider: OAuthProvider): string {
  switch (provider) {
    case OAuthProvider.ALPACA:
      return 'API Secret';
    default:
      return 'Secondary API Key';
  }
}
```

**Adding a new dual-key provider:**
1. Add provider to `DUAL_KEY_PROVIDERS` array
2. (Optional) Add custom key names in `getPrimaryKeyName` and `getSecondaryKeyName`
3. (Optional) Add provider-specific display logic in `listApiKeys`

### Entity (Already Exists)

```typescript
@Entity('user_api_keys')
export class UserApiKey {
  @Column({
    name: 'api_key',
    type: 'text',
    transformer: EncryptedColumnTransformer,
  })
  apiKey!: string;

  @Column({
    name: 'secondary_api_key',
    type: 'text',
    nullable: true,
    transformer: EncryptedColumnTransformer,
  })
  secondaryApiKey?: string;
}
```

### Service Layer

```typescript
async getCredentials(userId: string): Promise<ServiceCredentials> {
  const userApiKey = await this.repository.findOne({
    where: { userId, provider: 'SERVICE_NAME' }
  });

  if (!userApiKey?.apiKey || !userApiKey?.secondaryApiKey) {
    throw new UnauthorizedException('Incomplete credentials');
  }

  return {
    primaryKey: userApiKey.apiKey,
    secretKey: userApiKey.secondaryApiKey,
  };
}
```

### Adding Credentials

```typescript
const newKey = repository.create({
  userId,
  provider: OAuthProvider.SERVICE_NAME,
  apiKey: primaryKeyValue,
  secondaryApiKey: secretKeyValue,
  isValid: true,
});

await repository.save(newKey);
```

## Migration Notes

If you previously stored dual keys in serialized JSON format in `api_key`:

**Before:**
```json
// api_key column contained:
{
  "keyId": "PKXXXXXXXX",
  "secret": "secret-value"
}
```

**After:**
```
api_key = "PKXXXXXXXX"
secondary_api_key = "secret-value"
```

This eliminates JSON parsing errors and improves type safety.

## Validation

The system tracks credential validity:

```typescript
interface CredentialStatus {
  isValid: boolean;
  lastValidatedAt?: Date;
}
```

On successful API call:
```typescript
await repository.update(
  { userId, provider },
  { isValid: true, lastValidatedAt: new Date() }
);
```

On authentication failure:
```typescript
await repository.update(
  { userId, provider },
  { isValid: false, lastValidatedAt: new Date() }
);
```

## Single-Key Services

Services that only need one API key (OpenAI, Anthropic, Finnhub):
- Use `api_key` only
- Leave `secondary_api_key` as `null`
- No changes to existing implementation

## Security Best Practices

🔒 **Always encrypt both keys** at rest
🔐 **Never log decrypted keys** in production
⚠️ **Validate on first use** to detect invalid credentials early
🚨 **Mark invalid immediately** on auth failures
✅ **Track validation timestamps** for monitoring

## References

- Entity: `apps/stonkss-api/src/users/entities/user-api-keys.entity.ts`
- Alpaca Service: `apps/stonkss-api/src/alpaca/alpaca-api.service.ts`
- Management Script: `apps/stonkss-api/src/scripts/manage-api-keys.ts`
- Setup Guide: `docs/guides/alpaca-credentials-setup.md`
