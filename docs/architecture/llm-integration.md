# LLM Integration Module

## Overview

The LLM Integration Module provides API key management for Large Language Models (LLMs) from multiple providers. Each user can configure their own API keys for different providers, with all keys encrypted at rest using AES-256-GCM encryption.

## Supported Providers

### Currently Implemented
- **OpenAI** - API key validation

### Coming Soon
- **Anthropic** - Claude models
- **xAI** - Grok models
- **Google** - Gemini models

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      LLM Module                              │
├─────────────────────────────────────────────────────────────┤
│  LLMService (API Key Management)                             │
│    ↓                                                         │
│  LLMProviderFactory                                          │
│    ↓                                                         │
│  BaseLLMProvider (Abstract)                                  │
│    ↓                                                         │
│  ┌──────────────┬──────────────┬────────────┬────────────┐  │
│  │ OpenAI      │ Anthropic    │ Grok       │ Gemini     │  │
│  │ Provider    │ Provider     │ Provider   │ Provider   │  │
│  └──────────────┴──────────────┴────────────┴────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Features

### 🔐 Security
- API keys encrypted at rest using AES-256-GCM
- User-specific API keys (each user has their own keys)
- Automatic decryption when validating
- Zero-downtime encryption key rotation support

### 🔄 Provider Agnostic
- Generic interface for all LLM providers
- Easy to add new providers
- Consistent validation API across providers

### ✅ API Key Validation
- Validate API keys before saving
- Track validation status and timestamp
- Automatic re-validation support

## Usage

### 1. Save User API Key

```typescript
import { LLMService } from './llm.service';
import { IntegrationProvider } from '../integrations/enums/integration-provider.enum';

// Validates and saves an encrypted API key
await llmService.saveUserApiKey(
  'user-uuid',
  IntegrationProvider.OPENAI,
  'sk-proj-...'
);
```

### 2. Get User's Configured Providers

```typescript
// Get all configured LLM providers for a user
const providers = await llmService.getUserLLMProviders('user-uuid');
// Returns: [{ id, provider, isValid, lastValidatedAt }]
```

### 3. Validate API Key

```typescript
// Manually validate an existing API key
const isValid = await llmService.validateApiKey(
  'user-uuid',
  IntegrationProvider.OPENAI
);
```

### 4. Delete API Key

```typescript
// Remove a user's API key for a provider
await llmService.deleteUserApiKey(
  'user-uuid',
  IntegrationProvider.OPENAI
);
```

## Adding a New Provider

To add support for a new LLM provider:

### 1. Update the Enum

```typescript
// src/integrations/enums/integration-provider.enum.ts
export enum IntegrationProvider {
  // ... existing providers
  ANTHROPIC = 'anthropic',
}
```

### 2. Create Provider Implementation

```typescript
// src/llm/providers/anthropic.provider.ts
import { Injectable, Logger } from '@nestjs/common';
import { BaseLLMProvider } from './base-llm.provider';

@Injectable()
export class AnthropicProvider extends BaseLLMProvider {
  protected readonly logger = new Logger(AnthropicProvider.name);
  
  /**
   * Validates the Anthropic API key by making a test request
   * @returns True if the API key is valid
   */
  async validateApiKey(): Promise<boolean> {
    try {
      await firstValueFrom(
        this.httpService.get('https://api.anthropic.com/v1/models', {
          headers: {
            'x-api-key': this.config.apiKey,
            'anthropic-version': '2023-06-01',
          },
        }),
      );
      return true;
    } catch (error) {
      this.logger.error('Anthropic API key validation failed', error);
      return false;
    }
  }
}
```

### 3. Update Factory

```typescript
// src/llm/providers/llm-provider.factory.ts
case IntegrationProvider.ANTHROPIC:
  return new AnthropicProvider(config, this.httpService);
```

### 4. Update Supported Providers List

```typescript
// src/llm/providers/llm-provider.factory.ts
getSupportedProviders(): IntegrationProvider[] {
  return [
    IntegrationProvider.OPENAI,
    IntegrationProvider.ANTHROPIC, // Add new provider
  ];
}
```

## Database Schema

```sql
-- User API Keys Table
CREATE TABLE user_api_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL,
  api_key TEXT NOT NULL, -- Encrypted
  is_valid BOOLEAN DEFAULT false,
  last_validated_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, provider)
);
```

## Security Considerations

1. **API Key Storage**: All API keys are encrypted at rest using AES-256-GCM
2. **Key Rotation**: Supports zero-downtime encryption key rotation
3. **User Isolation**: Each user has their own API keys
4. **No Key Exposure**: API responses never return the actual API key
5. **Validation Tracking**: Records when keys were last validated

## Error Handling

The module provides detailed error messages:

- **NotFoundException**: User doesn't have an API key for the requested provider
- **API Errors**: Provider-specific error messages (rate limits, invalid keys, etc.)
- **Validation Errors**: Invalid request parameters

## Future Enhancements

- [ ] Add Anthropic Claude provider
- [ ] Add xAI Grok provider
- [ ] Add Google Gemini provider
- [ ] Add streaming support for real-time responses
- [ ] Add token usage tracking and cost estimation
- [ ] Add rate limiting per user/provider
- [ ] Add caching for frequently requested completions
- [ ] Add retry logic with exponential backoff
- [ ] Add webhook notifications for API key issues
- [ ] Add admin dashboard for monitoring usage

## Contributing

When adding a new provider:
1. Extend `BaseLLMProvider`
2. Implement the `validateApiKey()` method
3. Handle provider-specific error codes
4. Add comprehensive JSDoc comments
5. Update this documentation
6. Add tests

## Related Documentation

- [Encryption Guide](../guides/encryption.md) - How encryption works
- [Integration Providers](../../apps/stonkss-api/src/integrations/enums/integration-provider.enum.ts) - Available providers
- [User API Keys Entity](../../apps/stonkss-api/src/users/entities/user-api-keys.entity.ts) - Database schema
