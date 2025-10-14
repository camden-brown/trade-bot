import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { OAuthProvider } from '../../oauth/enums/oauth-provider.enum';
import { BaseLLMProvider } from './base-llm.provider';
import { LLMProviderConfig } from '../interfaces/llm.interface';
import { OpenAIProvider } from './openai.provider';
import { AnthropicProvider } from './anthropic.provider';

/**
 * Factory service for creating LLM provider instances.
 *
 * This service handles the instantiation of provider-specific implementations
 * based on the OAuthProvider enum value.
 *
 * @remarks
 * Adding a new LLM provider:
 * 1. Create provider class extending BaseLLMProvider
 * 2. Add provider enum value to OAuthProvider
 * 3. Add case in createProvider() switch statement
 *
 * @example
 * ```typescript
 * const provider = this.providerFactory.createProvider({
 *   provider: OAuthProvider.OPENAI,
 *   apiKey: 'sk-...',
 *   defaultModel: 'gpt-4o-mini',
 * });
 * ```
 */
@Injectable()
export class LLMProviderFactory {
  private readonly logger = new Logger(LLMProviderFactory.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Creates an LLM provider instance based on configuration.
   *
   * @param config - Provider configuration including type and API key
   * @returns Instance of the appropriate provider implementation
   * @throws {Error} If provider is not supported
   */
  createProvider(config: LLMProviderConfig): BaseLLMProvider {
    this.logger.log(`Creating LLM provider: ${config.provider}`);

    switch (config.provider) {
      case OAuthProvider.OPENAI:
        return new OpenAIProvider(config, this.httpService);

      case OAuthProvider.ANTHROPIC:
        return new AnthropicProvider(config);

      case OAuthProvider.GROK:
        throw new Error('Grok provider not yet implemented');

      case OAuthProvider.GOOGLE:
        throw new Error('Google Gemini provider not yet implemented');

      default:
        throw new Error(`Unsupported LLM provider: ${config.provider}`);
    }
  }

  /**
   * Gets list of all supported LLM providers.
   *
   * @returns Array of supported provider enum values
   */
  getSupportedProviders(): OAuthProvider[] {
    return [
      OAuthProvider.OPENAI,
      OAuthProvider.ANTHROPIC,
      // OAuthProvider.GROK, // Coming soon
      // OAuthProvider.GOOGLE, // Coming soon
    ];
  }
}
