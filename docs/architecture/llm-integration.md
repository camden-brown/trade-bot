# LLM Integration Module

## Overview

The LLM Integration Module provides API key management for Large Language Models (LLMs) from multiple providers. Each user can configure their own API keys for different providers, with all keys encrypted at rest using AES-256-GCM encryption.

## Supported Providers

### Currently Implemented
- **OpenAI** - GPT models with API key validation
- **Anthropic** - Claude models with API key validation

### Coming Soon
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

### 🔌 GraphQL API
- Full CRUD operations via GraphQL
- Type-safe mutations and queries
- Interactive playground at `/graphql`
- See [LLM GraphQL API Guide](../guides/llm-graphql-api.md) for examples

## Usage

### Via GraphQL (Recommended)

See the [LLM GraphQL API Guide](../guides/llm-graphql-api.md) for complete examples.

**Quick Example:**
```graphql
mutation {
  validateLLMApiKey(input: {
    userId: "user-uuid"
    provider: "anthropic"
  }) {
    provider
    isValid
    message
  }
}
```

### Via Service (Programmatic)

#### 1. Save User API Key

```typescript
import { LLMService } from './llm.service';
import { OAuthProvider } from '../oauth/enums/integration-provider.enum';

// Validates and saves an encrypted API key
await llmService.saveUserApiKey(
  'user-uuid',
  OAuthProvider.OPENAI,
  'sk-proj-...'
);
```

#### 2. Get User's Configured Providers

```typescript
// Get all configured LLM providers for a user
const providers = await llmService.getUserLLMProviders('user-uuid');
// Returns: [OAuthProvider.OPENAI, OAuthProvider.ANTHROPIC]
```

#### 3. Validate API Key

```typescript
// Manually validate an existing API key
const isValid = await llmService.validateApiKey(
  'user-uuid',
  OAuthProvider.OPENAI
);
```

#### 4. Delete API Key

```typescript
// Remove a user's API key for a provider
await llmService.deleteUserApiKey(
  'user-uuid',
  OAuthProvider.OPENAI
);
```

## Adding a New Provider

To add support for a new LLM provider:

### 1. Update the Enum

```typescript
// src/oauth/enums/oauth-provider.enum.ts
export enum OAuthProvider {
  // ... existing providers
  GROK = 'grok', // Example: adding xAI Grok
}
```

### 2. Create Provider Implementation

```typescript
// src/llm/providers/grok.provider.ts
import { Injectable, Logger } from '@nestjs/common';
import { BaseLLMProvider } from './base-llm.provider';
import { LLMProviderConfig } from '../interfaces/llm.interface';

@Injectable()
export class GrokProvider extends BaseLLMProvider {
  private readonly logger = new Logger(GrokProvider.name);
  
  /**
   * Validates the xAI Grok API key by making a test request
   * @returns True if the API key is valid
   */
  async validateApiKey(): Promise<boolean> {
    try {
      // Example: Make a lightweight test request to xAI API
      // Adjust based on actual xAI API documentation
      await this.httpService.get('https://api.x.ai/v1/models', {
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
      }).toPromise();
      return true;
    } catch (error) {
      this.logger.error('Grok API key validation failed', error);
      return false;
    }
  }
}
```

### 3. Update Factory

```typescript
// src/llm/providers/llm-provider.factory.ts
case OAuthProvider.GROK:
  return new GrokProvider(config, this.httpService);
```

### 4. Update Supported Providers List

```typescript
// src/llm/providers/llm-provider.factory.ts
getSupportedProviders(): OAuthProvider[] {
  return [
    OAuthProvider.OPENAI,
    OAuthProvider.ANTHROPIC,
    OAuthProvider.GROK, // Add new provider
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

- [x] Add Anthropic Claude provider ✅ (Completed)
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
- [Integration Providers](../../apps/stonkss-api/s../oauth/enums/integration-provider.enum.ts) - Available providers
- [User API Keys Entity](../../apps/stonkss-api/src/users/entities/user-api-keys.entity.ts) - Database schema
