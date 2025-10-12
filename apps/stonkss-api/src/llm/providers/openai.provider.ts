import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { BaseLLMProvider } from './base-llm.provider';
import { LLMProviderConfig } from '../interfaces/llm.interface';

/**
 * OpenAI provider implementation for API key validation.
 *
 * @see https://platform.openai.com/docs/api-reference
 */
@Injectable()
export class OpenAIProvider extends BaseLLMProvider {
  private readonly logger = new Logger(OpenAIProvider.name);
  private readonly baseUrl: string;

  constructor(
    config: LLMProviderConfig,
    private readonly httpService: HttpService,
  ) {
    super(config);
    this.baseUrl = config.baseUrl || 'https://api.openai.com/v1';
  }

  /**
   * Validates the OpenAI API key by making a test request to the models endpoint.
   *
   * @returns True if API key is valid
   */
  async validateApiKey(): Promise<boolean> {
    try {
      await firstValueFrom(
        this.httpService.get(`${this.baseUrl}/models`, {
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
            ...(this.config.organizationId && {
              'OpenAI-Organization': this.config.organizationId,
            }),
          },
        }),
      );
      return true;
    } catch (error) {
      this.logger.error('OpenAI API key validation failed', error);
      return false;
    }
  }
}
