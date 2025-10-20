# Alpaca Authentication Error Handling

## Overview

This document describes how the system handles Alpaca API authentication failures, including expired or invalid credentials.

## Problem Statement

Alpaca API keys can become invalid for several reasons:
- User revokes API keys from their Alpaca dashboard
- Keys are deleted/regenerated
- Account restrictions or suspensions
- Incorrect key entry or corruption

When credentials become invalid, the API returns **401 Unauthorized** or **403 Forbidden** errors. Without proper handling, this causes:
- Repeated failed API calls
- Poor user experience
- Wasted API quota
- Unclear error messages

## Solution Architecture

### 1. Error Detection & Classification

**AlpacaErrorHandler** (`alpaca/utils/alpaca-error-handler.ts`) provides utilities for:

```typescript
// Check if error is authentication-related (401/403)
AlpacaErrorHandler.isAuthError(error)

// Check if error is rate limiting (429)
AlpacaErrorHandler.isRateLimitError(error)

// Check if error is transient and retryable (5xx)
AlpacaErrorHandler.isRetryableError(error)

// Parse error into structured format
const apiError = AlpacaErrorHandler.parseError(error, 'operation context');
```

### 1.5 Automatic Retry on 401 Errors

**New Feature**: The service automatically retries once on 401 (Unauthorized) errors.

401 errors indicate authentication failure, which can sometimes be transient:
- Expired session that needs refresh
- Temporary authentication server issues
- Race conditions in token validation

**Retry Logic** (`executeWithRetry` method):
1. First attempt fails with 401
2. System logs retry attempt
3. Fresh headers are generated
4. Second attempt is made
5. If second attempt succeeds → credentials marked valid
6. If second attempt fails → credentials marked invalid, user notified

### 2. Credential Validity Tracking

The `user_api_keys` table tracks credential validity:

```typescript
export class UserApiKey {
  // Whether the API key is currently valid
  isValid!: boolean;

  // Timestamp of last validation attempt
  lastValidatedAt?: Date;
}
```

**States:**
- `isValid: true` - Credentials are working (last API call succeeded)
- `isValid: false` - Credentials failed authentication (needs user attention)

### 3. Automatic Invalidation

When Alpaca returns 401/403, **AlpacaApiService** automatically:

1. **Detects auth error** using `AlpacaErrorHandler.isAuthError()`
2. **Marks credentials invalid** in database via `markCredentialsInvalid()`
3. **Throws clear exception** with user-friendly message
4. **Logs warning** for monitoring

```typescript
private async handleApiError(error: unknown, userId: string, operation: string): Promise<never> {
  const apiError = AlpacaErrorHandler.parseError(error, operation);

  if (apiError.isAuthError) {
    await this.markCredentialsInvalid(userId);
    AlpacaErrorHandler.handleAuthError(userId, 'Alpaca');
  }

  throw error;
}
```

### 4. Automatic Revalidation

On **successful** API calls, credentials are marked valid:

```typescript
async getAccount(userId: string): Promise<AlpacaAccount> {
  try {
    const response = await firstValueFrom(this.httpService.get<AlpacaAccount>(url, { headers }));
    
    // Mark credentials as valid after successful call
    await this.markCredentialsValid(userId);
    
    return response.data;
  } catch (error) {
    return this.handleApiError(error, userId, 'Fetch Alpaca account');
  }
}
```

## User Experience Flow

### Scenario 1: Forbidden Error (403)

1. **User makes request** (e.g., "get my portfolio balance")
2. **AlpacaApiService calls Alpaca API**
3. **Alpaca returns 403 Forbidden**
4. **System:**
   - Marks credentials as invalid (`isValid = false`)
   - Logs warning with user ID
   - Throws `UnauthorizedException` with message:
   ```
   Alpaca authentication failed for user <userId>.
   Your API credentials may be invalid or expired.
   Please update your Alpaca API keys.
   ```
5. **Frontend can check** `isValid` field and prompt user to update keys
6. **Subsequent requests** can be blocked until credentials are updated

### Scenario 1a: Unauthorized Error with Retry (401)

1. **User makes request** (e.g., "get my portfolio balance")
2. **AlpacaApiService calls Alpaca API**
3. **Alpaca returns 401 Unauthorized**
4. **System automatically retries:**
   - Logs retry attempt
   - Generates fresh headers
   - Makes second API call
5. **Second attempt succeeds:**
   - Marks credentials as valid
   - Returns data normally
6. **Second attempt fails:**
   - Marks credentials as invalid (`isValid = false`)
   - Logs warning with user ID
   - Throws `UnauthorizedException` with message:
   ```
   Alpaca authentication failed for user <userId>.
   Your API credentials may be invalid or expired.
   Please update your Alpaca API keys.
   ```

### Scenario 2: User Updates Credentials

1. **User updates API keys** via GraphQL mutation
2. **System saves new keys** with `isValid = true` (optimistic)
3. **Next API call** validates keys:
   - **If successful**: Credentials confirmed valid
   - **If fails**: Marked invalid immediately with error message

### Scenario 3: Transient Errors

1. **User makes request**
2. **Alpaca returns 500** (server error)
3. **System detects transient error** (does NOT invalidate credentials)
4. **User receives message**:
   ```
   Alpaca service is temporarily unavailable.
   Please try again shortly.
   ```
5. **Frontend can retry** with exponential backoff

## Error Types & Handling

| HTTP Status | Error Type | Action | Retry? |
|-------------|-----------|--------|--------|
| 401 | Invalid credentials | Mark invalid, notify user | ❌ No |
| 403 | Forbidden/restrictions | Mark invalid, notify user | ❌ No |
| 429 | Rate limit | Log warning, return error | ✅ Yes (with backoff) |
| 500-599 | Server error | Log warning, return error | ✅ Yes (with backoff) |
| Network | Connection failure | Log error, return error | ✅ Yes (limited) |

## Implementation Examples

### Updating Existing Methods

**Before:**
```typescript
async getAccount(userId: string): Promise<AlpacaAccount> {
  try {
    const response = await firstValueFrom(this.httpService.get<AlpacaAccount>(url, { headers }));
    return response.data;
  } catch (error) {
    this.logger.error(`Failed to fetch account`, error);
    throw error; // Generic error, no credential tracking
  }
}
```

**After:**
```typescript
async getAccount(userId: string): Promise<AlpacaAccount> {
  try {
    const response = await firstValueFrom(this.httpService.get<AlpacaAccount>(url, { headers }));
    
    // ✅ Mark credentials valid on success
    await this.markCredentialsValid(userId);
    
    return response.data;
  } catch (error) {
    // ✅ Detect auth errors and mark invalid
    return this.handleApiError(error, userId, 'Fetch Alpaca account');
  }
}
```

### Frontend Integration

**Check credential status before requests:**

```typescript
query GetUserAlpacaCredentials {
  user(id: "user-uuid") {
    apiKeys {
      provider
      isValid
      lastValidatedAt
    }
  }
}
```

**Response:**
```json
{
  "provider": "ALPACA",
  "isValid": false,
  "lastValidatedAt": "2025-10-17T10:30:00Z"
}
```

**Frontend logic:**
```typescript
if (!credentials.isValid) {
  // Show warning banner
  showAlert({
    type: 'warning',
    message: 'Your Alpaca API keys are invalid. Please update them in settings.',
    action: 'Update Keys'
  });
  
  // Prevent API calls until resolved
  return;
}
```

### Discord Bot Integration

The Discord scanner command should handle auth errors gracefully:

```typescript
try {
  const historicalData = await this.alpacaApiService.getHistoricalDataForAnalysis(userId, params);
  // ... process data
} catch (error) {
  if (error instanceof UnauthorizedException) {
    await message.reply({
      embeds: [{
        title: '🔐 Authentication Required',
        description: 'Your Alpaca API credentials are invalid or expired.',
        fields: [{
          name: 'Action Required',
          value: 'Please update your Alpaca API keys using:\n`!config alpaca <api-key> <api-secret>`'
        }],
        color: 0xFF0000
      }]
    });
    return;
  }
  
  // Handle other errors...
}
```

## Database Queries

### Check credential status

```sql
SELECT 
  "userId",
  provider,
  "isValid",
  "lastValidatedAt",
  "createdAt"
FROM user_api_keys
WHERE provider = 'ALPACA'
ORDER BY "lastValidatedAt" DESC;
```

### Find users with invalid credentials

```sql
SELECT 
  u."firstName",
  u."lastName",
  uak."userId",
  uak."lastValidatedAt"
FROM user_api_keys uak
JOIN "user" u ON uak."userId" = u.id
WHERE uak.provider = 'ALPACA'
  AND uak."isValid" = false;
```

### Reset credential validity (admin operation)

```sql
-- Manually mark credentials as valid (use with caution)
UPDATE user_api_keys
SET "isValid" = true,
    "lastValidatedAt" = NOW()
WHERE "userId" = 'user-uuid'
  AND provider = 'ALPACA';
```

## Monitoring & Alerts

### Metrics to track

1. **Auth failure rate**: Track percentage of 401/403 responses
2. **Invalid credential count**: How many users have `isValid = false`
3. **Revalidation time**: Time between invalidation and user fixing credentials
4. **Error distribution**: Breakdown of error types (auth, rate limit, server)

### Alerting thresholds

- **🚨 Critical**: > 10% of users with invalid credentials
- **⚠️ Warning**: Spike in auth errors (> 50 in 5 minutes)
- **ℹ️ Info**: Individual user credential invalidation

## Testing

### Unit Tests

```typescript
describe('AlpacaErrorHandler', () => {
  it('should detect 401 as auth error', () => {
    const error = createAxiosError(401);
    expect(AlpacaErrorHandler.isAuthError(error)).toBe(true);
  });

  it('should detect 403 as auth error', () => {
    const error = createAxiosError(403);
    expect(AlpacaErrorHandler.isAuthError(error)).toBe(true);
  });

  it('should not mark 500 as auth error', () => {
    const error = createAxiosError(500);
    expect(AlpacaErrorHandler.isAuthError(error)).toBe(false);
    expect(AlpacaErrorHandler.isRetryableError(error)).toBe(true);
  });
});
```

### Integration Tests

```typescript
describe('AlpacaApiService - Auth Error Handling', () => {
  it('should mark credentials invalid on 401', async () => {
    // Mock Alpaca API to return 401
    mockAlpacaApi.getAccount.mockRejectedValue(createAxiosError(401));

    try {
      await alpacaApiService.getAccount(userId);
      fail('Should have thrown error');
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
    }

    // Verify credentials marked invalid
    const credentials = await userApiKeyRepository.findOne({
      where: { userId, provider: OAuthProvider.ALPACA }
    });
    expect(credentials.isValid).toBe(false);
  });

  it('should mark credentials valid on success', async () => {
    // Start with invalid credentials
    await markInvalid(userId);

    // Mock successful response
    mockAlpacaApi.getAccount.mockResolvedValue({ /* account data */ });

    await alpacaApiService.getAccount(userId);

    // Verify credentials marked valid
    const credentials = await userApiKeyRepository.findOne({
      where: { userId, provider: OAuthProvider.ALPACA }
    });
    expect(credentials.isValid).toBe(true);
  });
});
```

## Best Practices

### ✅ Do

- Always use `handleApiError()` in catch blocks for API methods
- Mark credentials valid on successful authenticated requests
- Provide clear, actionable error messages to users
- Log auth failures for monitoring
- Check `isValid` before making expensive operations
- Implement retry logic for transient errors (rate limits, server errors)

### ❌ Don't

- Don't invalidate credentials on transient errors (5xx, network issues)
- Don't expose sensitive credential details in error messages
- Don't retry indefinitely on auth failures
- Don't mark credentials valid without successful API response
- Don't skip error classification - always use `AlpacaErrorHandler`

## Migration Path

To update existing Alpaca API methods:

1. **Add import**: `import { AlpacaErrorHandler } from './utils/alpaca-error-handler';`
2. **Update success path**: Add `await this.markCredentialsValid(userId);` after successful API call
3. **Update error handling**: Replace generic `throw error` with `return this.handleApiError(error, userId, 'Operation name');`
4. **Test**: Verify auth errors mark credentials invalid
5. **Deploy**: Roll out gradually, monitor error rates

## Future Enhancements

- **Automatic key rotation**: Generate new keys via Alpaca API (if supported)
- **Webhook notifications**: Alert users when credentials become invalid
- **Grace period**: Allow short window for users to update keys before blocking requests
- **Credential health dashboard**: Admin view of system-wide credential status
- **Proactive validation**: Periodic background job to test credentials before users make requests

## Related Documentation

- [Alpaca Integration Architecture](./alpaca-integration.md)
- [Alpaca Database Credentials](./alpaca-database-credentials.md)
- [Error Handling Best Practices](./error-handling.md)
