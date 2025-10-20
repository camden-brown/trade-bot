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
      // The SDK automatically includes the anthropic-version header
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

  /**
   * Send a chat message to Claude and get a response.
   *
   * @param prompt - User prompt
   * @param systemPrompt - System prompt for context
   * @param maxTokens - Maximum tokens for response (default: 1024)
   * @returns Claude's response text
   *
   * @remarks
   * Available models:
   * - claude-3-5-sonnet-20241022 (latest, most capable)
   * - claude-3-opus-20240229 (most intelligent)
   * - claude-3-sonnet-20240229 (balanced)
   * - claude-3-haiku-20240307 (fastest, cheapest)
   */
  async chat(prompt: string, systemPrompt?: string, maxTokens = 1024): Promise<string> {
    try {
      this.logger.debug(`Sending chat request to Claude`);

      const response = await this.client.messages.create({
        model: this.config.defaultModel || 'claude-sonnet-4-5-20250929',
        max_tokens: maxTokens,
        ...(systemPrompt && { system: systemPrompt }),
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      const textContent = response.content.find((block) => block.type === 'text');
      if (!textContent || textContent.type !== 'text') {
        throw new Error('No text content in Claude response');
      }

      return textContent.text;
    } catch (error) {
      this.logger.error('Claude chat request failed', error);
      throw error;
    }
  }
}
