/**
 * Generic interfaces for LLM (Large Language Model) integrations.
 * These interfaces provide a provider-agnostic abstraction layer for API key management.
 */

import { OAuthProvider } from '../../oauth';

/**
 * Configuration for LLM provider
 */
export interface LLMProviderConfig {
  provider: OAuthProvider;
  apiKey: string;
  baseUrl?: string;
  defaultModel?: string;
  organizationId?: string; // For providers like OpenAI
}
