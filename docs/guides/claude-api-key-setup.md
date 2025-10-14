# Claude (Anthropic) API Key Setup

Quick guide for setting up and using Claude API keys with the Stonkss AI platform.

## Prerequisites

1. Anthropic API account with API key
2. User account in Stonkss AI system

## Getting Your Claude API Key

1. Go to [Anthropic Console](https://console.anthropic.com/)
2. Sign up or log in to your account
3. Navigate to API Keys section
4. Create a new API key
5. Copy the key (starts with `sk-ant-`)

## Adding Claude API Key

### Option 1: Using the Management Script

```bash
npm run manage-api-keys
```

Then follow the interactive prompts:
1. Select "Add/Update API Key"
2. Enter your user ID
3. Choose "anthropic" as the provider
4. Paste your Claude API key
5. The system will validate and encrypt the key

### Option 2: Programmatically

```typescript
import { LLMService } from './llm/llm.service';
import { OAuthProvider } from './oauth';

// Save and validate the Claude API key
await llmService.saveUserApiKey(
  userId,
  OAuthProvider.ANTHROPIC,
  'sk-ant-api03-...'
);

// Validate the saved key
const isValid = await llmService.validateApiKey(
  userId,
  OAuthProvider.ANTHROPIC
);
```

## Validation

The system validates Claude API keys by making a minimal test request:
- Uses `claude-3-haiku-20240307` (cheapest model)
- Sends a single-character message
- Requests only 1 token in response
- Costs approximately $0.00001 per validation

## Available Claude Models

When using Claude, you can specify any of these models:

- `claude-3-haiku-20240307` - Fast and cost-effective
- `claude-3-sonnet-20240229` - Balanced performance
- `claude-3-opus-20240229` - Most capable
- `claude-3-5-sonnet-20241022` - Latest and most capable (as of Oct 2024)

## Usage Example

```typescript
// Get user's configured LLM providers
const providers = await llmService.getUserLLMProviders(userId);

// Check if Claude is configured
const claudeProvider = providers.find(p => p.provider === OAuthProvider.ANTHROPIC);

if (claudeProvider && claudeProvider.isValid) {
  console.log('Claude API key is configured and valid');
  console.log('Last validated:', claudeProvider.lastValidatedAt);
}
```

## Security Notes

- API keys are encrypted at rest using AES-256-GCM
- Keys are user-specific and isolated
- Validation status is tracked automatically
- Keys are never exposed in API responses
- Supports zero-downtime encryption key rotation

## Troubleshooting

### Invalid API Key Error

If validation fails:
1. Verify the API key is correct
2. Check that the key hasn't been revoked in Anthropic Console
3. Ensure you have API credits/billing set up
4. Verify network connectivity to `api.anthropic.com`

### Rate Limiting

Anthropic has rate limits based on your account tier:
- Check your current limits in the Anthropic Console
- Monitor usage to avoid hitting limits
- Consider upgrading your tier if needed

## Related Documentation

- [LLM Integration Architecture](../architecture/llm-integration.md)
- [Encryption Guide](./encryption.md)
- [API Key Management Script](./database-console-alternatives.md)

## Support

For Anthropic-specific issues:
- [Anthropic Documentation](https://docs.anthropic.com/)
- [Anthropic Support](https://support.anthropic.com/)

For Stonkss AI platform issues:
- Check application logs
- Review database console alternatives guide
- Contact system administrator
