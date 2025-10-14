# LLM API Key Management via GraphQL

This guide shows how to manage LLM API keys using the GraphQL API.

## Available Operations

### Queries

#### 1. Get Supported LLM Providers

Returns a list of all supported LLM providers in the system.

```graphql
query {
  supportedLLMProviders
}
```

**Response:**
```json
{
  "data": {
    "supportedLLMProviders": ["openai", "anthropic"]
  }
}
```

#### 2. Get User's Configured Providers

Returns which providers a specific user has API keys configured for.

```graphql
query {
  userLLMProviders(userId: "user-uuid-here")
}
```

**Response:**
```json
{
  "data": {
    "userLLMProviders": ["openai", "anthropic"]
  }
}
```

### Mutations

#### 1. Save/Update API Key

Saves or updates a user's API key for a specific provider. The key is automatically encrypted at rest.

```graphql
mutation {
  saveLLMApiKey(input: {
    userId: "user-uuid-here"
    provider: "anthropic"
    apiKey: "sk-ant-api03-..."
  }) {
    id
    userId
    provider
    isValid
    lastValidatedAt
    createdAt
    updatedAt
  }
}
```

**Response:**
```json
{
  "data": {
    "saveLLMApiKey": {
      "id": "api-key-uuid",
      "userId": "user-uuid-here",
      "provider": "anthropic",
      "isValid": true,
      "lastValidatedAt": null,
      "createdAt": "2025-10-14T12:00:00.000Z",
      "updatedAt": "2025-10-14T12:00:00.000Z"
    }
  }
}
```

#### 2. Validate API Key

Validates an existing API key by making a test request to the provider's API. Updates the validation status in the database.

```graphql
mutation {
  validateLLMApiKey(input: {
    userId: "user-uuid-here"
    provider: "anthropic"
  }) {
    provider
    isValid
    message
  }
}
```

**Response (Success):**
```json
{
  "data": {
    "validateLLMApiKey": {
      "provider": "anthropic",
      "isValid": true,
      "message": "API key is valid"
    }
  }
}
```

**Response (Invalid Key):**
```json
{
  "data": {
    "validateLLMApiKey": {
      "provider": "anthropic",
      "isValid": false,
      "message": "API key validation failed"
    }
  }
}
```

**Response (Key Not Found):**
```json
{
  "data": {
    "validateLLMApiKey": {
      "provider": "anthropic",
      "isValid": false,
      "message": "No API key found for provider anthropic"
    }
  }
}
```

#### 3. Delete API Key

Removes a user's API key for a specific provider.

```graphql
mutation {
  deleteLLMApiKey(
    userId: "user-uuid-here"
    provider: "anthropic"
  )
}
```

**Response:**
```json
{
  "data": {
    "deleteLLMApiKey": true
  }
}
```

## Complete Example Workflow

### 1. Check Supported Providers

```graphql
query {
  supportedLLMProviders
}
```

### 2. Save an OpenAI API Key

```graphql
mutation {
  saveLLMApiKey(input: {
    userId: "550e8400-e29b-41d4-a716-446655440000"
    provider: "openai"
    apiKey: "sk-proj-abc123..."
  }) {
    id
    provider
    isValid
    createdAt
  }
}
```

### 3. Save a Claude API Key

```graphql
mutation {
  saveLLMApiKey(input: {
    userId: "550e8400-e29b-41d4-a716-446655440000"
    provider: "anthropic"
    apiKey: "sk-ant-api03-xyz789..."
  }) {
    id
    provider
    isValid
    createdAt
  }
}
```

### 4. Validate Claude API Key

```graphql
mutation {
  validateLLMApiKey(input: {
    userId: "550e8400-e29b-41d4-a716-446655440000"
    provider: "anthropic"
  }) {
    provider
    isValid
    message
  }
}
```

### 5. Check User's Configured Providers

```graphql
query {
  userLLMProviders(userId: "550e8400-e29b-41d4-a716-446655440000")
}
```

Expected response: `["openai", "anthropic"]`

## GraphQL Playground

When the server is running, access the GraphQL Playground at:

```
http://localhost:3000/graphql
```

The playground provides:
- Auto-complete for queries and mutations
- Interactive schema documentation
- Query history
- Variable support

## TypeScript Client Example

```typescript
import { ApolloClient, gql } from '@apollo/client';

const client = new ApolloClient({
  uri: 'http://localhost:3000/graphql',
});

// Validate API key
const VALIDATE_KEY = gql`
  mutation ValidateApiKey($input: ValidateApiKeyInput!) {
    validateLLMApiKey(input: $input) {
      provider
      isValid
      message
    }
  }
`;

const result = await client.mutate({
  mutation: VALIDATE_KEY,
  variables: {
    input: {
      userId: 'user-uuid',
      provider: 'anthropic',
    },
  },
});

console.log(result.data.validateLLMApiKey);
// { provider: 'anthropic', isValid: true, message: 'API key is valid' }
```

## Security Considerations

### API Key Storage
- API keys are **encrypted at rest** using AES-256-GCM
- Keys are **never returned** in query responses (only metadata is exposed)
- Each user's keys are **isolated** and can only be accessed by that user

### Validation Costs
- OpenAI validation: ~$0.00001 per validation
- Anthropic validation: ~$0.00001 per validation (uses minimal tokens)

### Best Practices
1. **Validate on save**: Always validate keys immediately after saving
2. **Re-validate periodically**: Set up scheduled validation to detect revoked keys
3. **Handle failures gracefully**: Check `isValid` field before using a provider
4. **Monitor validation timestamps**: Use `lastValidatedAt` to detect stale keys

## Error Handling

The resolver provides user-friendly error messages:

```typescript
// Key not found
{
  isValid: false,
  message: "No API key found for provider anthropic"
}

// Validation failed
{
  isValid: false,
  message: "API key validation failed"
}

// General error
{
  isValid: false,
  message: "Error validating API key"
}
```

## Related Documentation

- [LLM Integration Architecture](../architecture/llm-integration.md)
- [Claude API Key Setup](./claude-api-key-setup.md)
- [Encryption Guide](./encryption.md)

## Support

For issues or questions:
- Check server logs for detailed error messages
- Verify database connectivity
- Ensure encryption keys are configured
- Confirm provider API credentials are valid
