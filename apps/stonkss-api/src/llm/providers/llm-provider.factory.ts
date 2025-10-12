import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { IntegrationProvider } from '../../integrations/enums/integration-provider.enum';
import { BaseLLMProvider } from './base-llm.provider';
import { LLMProviderConfig } from '../interfaces/llm.interface';
import { OpenAIProvider } from './openai.provider';

/**
 * Factory service for creating LLM provider instances.
 *
 * This service handles the instantiation of provider-specific implementations
 * based on the IntegrationProvider enum value.
 *
 * @remarks
 * Adding a new LLM provider:
 * 1. Create provider class extending BaseLLMProvider
 * 2. Add provider enum value to IntegrationProvider
 * 3. Add case in createProvider() switch statement
 *
 * @example
 * ```typescript
 * const provider = this.providerFactory.createProvider({
 *   provider: IntegrationProvider.OPENAI,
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
      case IntegrationProvider.OPENAI:
        return new OpenAIProvider(config, this.httpService);

      case IntegrationProvider.ANTHROPIC:
        throw new Error('Anthropic provider not yet implemented');

      case IntegrationProvider.GROK:
        throw new Error('Grok provider not yet implemented');

      case IntegrationProvider.GOOGLE:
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
  getSupportedProviders(): IntegrationProvider[] {
    return [
      IntegrationProvider.OPENAI,
      // IntegrationProvider.ANTHROPIC, // Coming soon
      // IntegrationProvider.GROK, // Coming soon
      // IntegrationProvider.GOOGLE, // Coming soon
    ];
  }
}
