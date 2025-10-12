import { Injectable } from '@nestjs/common';
import { LLMProviderConfig } from '../interfaces/llm.interface';

/**
 * Abstract base class for all LLM provider implementations.
 *
 * This class defines the contract that all LLM providers must implement
 * for API key validation and management.
 *
 * @remarks
 * Each provider implementation should:
 * - Handle API authentication using provider-specific API keys
 * - Implement validation by making a lightweight test request
 * - Implement error handling for invalid keys
 *
 * @example
 * ```typescript
 * export class OpenAIProvider extends BaseLLMProvider {
 *   async validateApiKey(): Promise<boolean> {
 *     // OpenAI-specific validation
 *   }
 * }
 * ```
 */
@Injectable()
export abstract class BaseLLMProvider {
  protected config: LLMProviderConfig;

  constructor(config: LLMProviderConfig) {
    this.config = config;
  }

  /**
   * Validates the API key by making a lightweight test request.
   *
   * @returns Promise resolving to true if API key is valid
   * @throws {Error} If API key is invalid
   */
  abstract validateApiKey(): Promise<boolean>;
}
