# Alpaca Credentials Setup Guide

## Overview

Alpaca credentials are stored using the standard `apiKey` and `secondaryApiKey` columns:
- `apiKey` = Alpaca API Key ID
- `secondaryApiKey` = Alpaca API Secret

This approach is clean, generic, and works for any service that requires two API keys.

## Database Schema

```sql
-- Generic columns that work for Alpaca and other dual-key services
api_key           TEXT (encrypted) -- For Alpaca: API Key ID
secondary_api_key TEXT (encrypted) -- For Alpaca: API Secret
```

## Adding Alpaca Credentials

### Option 1: Using the Management Script (Recommended)

```bash
npm run manage-api-keys
```

Then:
1. Select `1. Add API Key`
2. Enter your User ID (UUID)
3. Select `3. alpaca` from the provider list
4. Enter your Alpaca API Key ID (starts with `PK` for paper trading)
5. Enter your Alpaca API Secret

**Example:**
```
Enter User ID (UUID): c29780b1-620a-40fe-bbfc-69319315d9ef
Select provider (number): 3
Enter Alpaca API Key ID: PKXXXXXXXXXXXXXXXX
Enter Alpaca API Secret: your-secret-here
```

### Option 2: Using GraphQL Mutation

```graphql
mutation UpdateAlpacaCredentials {
  updateUserApiKey(
    id: "your-api-key-record-id"
    input: {
      apiKey: "PKXXXXXXXXXXXXXXXX"
      secondaryApiKey: "your-secret-here"
    }
  ) {
    id
    provider
    isValid
    lastValidatedAt
  }
}
```

## Getting Alpaca API Keys

1. **Sign up for Alpaca**: https://alpaca.markets/
2. **Navigate to Paper Trading**: https://app.alpaca.markets/paper/dashboard/overview
3. **Generate API Keys**:
   - Go to Settings → API Keys
   - Click "Generate New Key"
   - Save both the Key ID and Secret Key (you won't see the secret again!)

**Paper Trading Keys:**
- Key ID starts with `PK`
- Free to use
- Uses simulated money
- Perfect for testing

**Live Trading Keys:**
- Key ID starts with `AK`
- Requires funded account
- Uses real money
- ⚠️ Use with caution

## Checking Credentials

### List all API keys:
```bash
npm run manage-api-keys
# Select option 2
# Enter user ID or leave empty for all users
```

### Check specific user:
```bash
npm run check-credentials <user-id>
```

Example output:
```
Provider: alpaca
  ID: d2d7f24b-2ae1-40ef-8f6b-e080759daacf
  Valid: ✅
  Last Validated: Fri Oct 17 2025 18:30:00 GMT-0500
  Account Type: Paper Trading
  Key ID: PK...1234
  Secret: abcd...xyz9
```

## Troubleshooting

The system automatically validates credentials on first use:
- ✅ On success: `isValid = true`, `lastValidatedAt` updated
- ❌ On failure: `isValid = false`, user gets clear error message

### Manual validation:
```bash
npm run manage-api-keys
# Select option 4
# Enter user ID and provider
```

## Troubleshooting

### "Alpaca authentication failed"

**Cause:** Invalid or expired credentials

**Solution:**
1. Check if credentials are marked invalid: `npm run manage-api-keys` → option 2
2. Verify your API keys in Alpaca dashboard
3. Update credentials using management script
4. Try the request again

### "Alpaca API credentials are incomplete"

**Cause:** Missing `apiKey` or `secondaryApiKey` in database

**Solution:**
1. Add credentials using: `npm run manage-api-keys`
2. Make sure both API Key ID and API Secret are provided

## Security Notes

🔒 **All Alpaca credentials are encrypted at rest** using AES-256-GCM encryption:
- `api_key` (Alpaca Key ID) - Encrypted
- `secondary_api_key` (Alpaca Secret) - Encrypted

🔐 **Encryption key**: Stored in `ENCRYPTION_KEY` environment variable

⚠️ **Never commit** `.env` file or expose encryption keys

## Paper vs Live Trading

The system automatically detects the account type based on the Key ID prefix:
- **PK** prefix = Paper Trading (simulated money, free to use)
- **AK** prefix = Live Trading (real money, requires funded account)

No need to specify this manually - it's determined from the API Key ID.

## Testing

Use the test user for development:
```
User ID: c29780b1-620a-40fe-bbfc-69319315d9ef
```

Get paper trading keys from Alpaca and add them:
```bash
npm run manage-api-keys
```

Then test the scanner:
```
!scanner "Oversold RSI Bounce"
```

This will fetch real market data from Alpaca using the paper trading API.
