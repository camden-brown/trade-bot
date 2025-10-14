import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { BaseLLMProvider } from './base-llm.provider';
import { LLMProviderConfig } from '../interfaces/llm.interface';

/**
 * Anthropic Claude provider implementation for API key validation.
 *
 * @see https://docs.anthropic.com/en/api/getting-started
 */
@Injectable()
export class AnthropicProvider extends BaseLLMProvider {
  private readonly logger = new Logger(AnthropicProvider.name);
  private readonly client: Anthropic;

  constructor(config: LLMProviderConfig) {
    super(config);
    this.client = new Anthropic({
      apiKey: config.apiKey,
      ...(config.baseUrl && { baseURL: config.baseUrl }),
    });
  }

  /**
   * Validates the Anthropic API key by making a minimal test request.
   *
   * Uses a very short message with claude-3-haiku-20240307 (cheapest model)
   * to minimize validation costs.
   *
   * @returns True if API key is valid
   */
  async validateApiKey(): Promise<boolean> {
    try {
      await this.client.messages.create({
        model: this.config.defaultModel || 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [
          {
            role: 'user',
            content: 'Hi',
          },
        ],
      });
      return true;
    } catch (error) {
      this.logger.error('Anthropic API key validation failed', error);
      return false;
    }
  }
}
