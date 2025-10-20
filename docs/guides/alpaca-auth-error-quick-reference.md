# Quick Reference: Implementing Auth Error Handling

## Pattern Overview

**UPDATED**: All Alpaca API methods now use `executeWithRetry()` for automatic 401 retry:

```typescript
async someApiMethod(userId: string, params: SomeParams): Promise<SomeResult> {
  // Setup credentials and URL outside executeWithRetry
  const credentials = await this.getAlpacaCredentials(userId);
  const url = `${this.baseUrl}/some/endpoint`;
  
  // Wrap API call in executeWithRetry (handles 401 retry automatically)
  return this.executeWithRetry(userId, 'Operation description', async (headers) => {
    const response = await firstValueFrom(
      this.httpService.get<SomeResult>(url, { headers })
    );
    return response.data;
  });
}
```

**What executeWithRetry does:**
- ✅ Automatically retries once on 401 Unauthorized errors
- ✅ Marks credentials valid on success
- ✅ Marks credentials invalid on persistent auth failures (double 401 or 403)
- ✅ Provides clear error messages to users

## Checklist for Each Method

✅ **All methods updated** (as of this guide):
- ✅ Import `AlpacaErrorHandler` at top of file
- ✅ All methods use `executeWithRetry()` wrapper
- ✅ Credentials/URL setup moved outside executeWithRetry
- ✅ Automatic 401 retry implemented
- ✅ Credential validity tracking on all paths
- [ ] Remove redundant error logging (handled by `handleApiError`)
- [ ] Test with mocked 401 response to verify credentials marked invalid

## Example Methods to Update

### GET Request (Read Operations)

```typescript
async getOrders(userId: string, status: 'open' | 'closed' | 'all' = 'all'): Promise<AlpacaOrder[]> {
  try {
    const credentials = await this.getCredentials(userId);
    const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/orders`;
    const headers = await this.getHeaders(userId);

    const response = await firstValueFrom(
      this.httpService.get<AlpacaOrder[]>(url, { headers, params: { status } })
    );

    await this.markCredentialsValid(userId); // ✅ Add this
    
    return response.data;
  } catch (error) {
    return this.handleApiError(error, userId, 'Fetch orders'); // ✅ Replace throw
  }
}
```

### POST Request (Write Operations)

```typescript
async placeOrder(userId: string, params: AlpacaPlaceOrderParams): Promise<AlpacaOrder> {
  try {
    const credentials = await this.getCredentials(userId);
    const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/orders`;
    const headers = await this.getHeaders(userId);

    this.logger.log(`Placing order for user ${userId}: ${params.symbol} ${params.side}`);

    const response = await firstValueFrom(
      this.httpService.post<AlpacaOrder>(url, params, { headers })
    );

    await this.markCredentialsValid(userId); // ✅ Add this
    
    return response.data;
  } catch (error) {
    return this.handleApiError(error, userId, 'Place order'); // ✅ Replace throw
  }
}
```

### Historical Data (Data API)

```typescript
async getHistoricalData(userId: string, params: AlpacaHistoricalBarsParams): Promise<AlpacaBarsResponse> {
  try {
    const headers = await this.getHeaders(userId);
    const url = `${this.dataUrl}/v2/stocks/${params.symbol}/bars`;

    const response = await firstValueFrom(
      this.httpService.get<AlpacaBarsResponse>(url, {
        headers,
        params: {
          timeframe: params.timeframe,
          start: params.start,
          end: params.end,
          limit: params.limit,
        },
      })
    );

    await this.markCredentialsValid(userId); // ✅ Add this
    
    return response.data;
  } catch (error) {
    return this.handleApiError(error, userId, 'Fetch historical data'); // ✅ Replace throw
  }
}
```

## What Gets Handled Automatically

The `handleApiError` method automatically:

✅ Detects auth errors (401/403)  
✅ Marks credentials invalid in database  
✅ Logs appropriate warnings/errors  
✅ Throws `UnauthorizedException` with user-friendly message  
✅ Preserves original error for non-auth issues  

## What You Need to Do

You only need to:

1. Call `markCredentialsValid(userId)` on success
2. Call `handleApiError(error, userId, 'context')` in catch block
3. Provide descriptive context string (shown in logs)

## Testing

### Unit Test

```typescript
it('should mark credentials invalid on 401', async () => {
  // Arrange
  mockHttpService.get.mockRejectedValue(createAxiosError(401));

  // Act & Assert
  await expect(alpacaApiService.getAccount(userId))
    .rejects.toThrow(UnauthorizedException);

  // Verify
  const creds = await userApiKeyRepository.findOne({
    where: { userId, provider: OAuthProvider.ALPACA }
  });
  expect(creds.isValid).toBe(false);
});
```

### Integration Test

```typescript
it('should handle auth error in Discord scanner command', async () => {
  // Simulate invalid credentials
  await markAlpacaCredentialsInvalid(userId);

  // Trigger scanner command
  const message = createMockDiscordMessage('!scanner "Test Strategy"');
  
  await scannerHandler.handle([], message, userId);

  // Verify user-friendly error message
  expect(message.reply).toHaveBeenCalledWith(
    expect.objectContaining({
      embeds: expect.arrayContaining([
        expect.objectContaining({
          title: expect.stringContaining('Authentication')
        })
      ])
    })
  );
});
```

## Common Mistakes

### ❌ Don't mark valid before API call

```typescript
// WRONG - marks valid even if call fails
await this.markCredentialsValid(userId);
const response = await apiCall();
```

### ❌ Don't throw raw errors

```typescript
// WRONG - doesn't detect auth errors or mark invalid
catch (error) {
  this.logger.error('Failed', error);
  throw error;
}
```

### ❌ Don't mark invalid on all errors

```typescript
// WRONG - marks invalid on rate limits, server errors, etc.
catch (error) {
  await this.markCredentialsInvalid(userId);
  throw error;
}
```

### ✅ Correct pattern

```typescript
// CORRECT - marks valid only after success, detects auth errors properly
try {
  const response = await apiCall();
  await this.markCredentialsValid(userId);
  return response.data;
} catch (error) {
  return this.handleApiError(error, userId, 'Operation context');
}
```

## Rollout Strategy

1. **Start with read operations** (getAccount, getOrders, getPositions)
2. **Then write operations** (placeOrder, cancelOrder)
3. **Finally data API** (historical data, quotes, snapshots)
4. **Monitor error rates** after each deployment
5. **Verify credentials marked invalid** when auth fails

## Quick Commands

### Check if pattern is applied

```bash
# Find methods that throw raw errors (need updating)
grep -n "throw error" apps/stonkss-api/src/alpaca/alpaca-api.service.ts

# Find methods with handleApiError (already updated)
grep -n "handleApiError" apps/stonkss-api/src/alpaca/alpaca-api.service.ts
```

### Database verification

```sql
-- Check how many users have invalid Alpaca credentials
SELECT COUNT(*) 
FROM user_api_keys 
WHERE provider = 'ALPACA' AND "isValid" = false;

-- See when credentials were last validated
SELECT 
  "userId", 
  "isValid", 
  "lastValidatedAt",
  NOW() - "lastValidatedAt" as "time_since_validation"
FROM user_api_keys
WHERE provider = 'ALPACA'
ORDER BY "lastValidatedAt" DESC;
```

## Related Files

- `alpaca-api.service.ts` - Main service (update methods here)
- `alpaca-error-handler.ts` - Error detection utilities
- `user-api-keys.entity.ts` - Credential validity tracking
- `alpaca-auth-error-handling.md` - Comprehensive documentation
