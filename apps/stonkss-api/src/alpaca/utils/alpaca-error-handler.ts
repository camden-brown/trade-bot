import { AxiosError } from 'axios';
import { UnauthorizedException, Logger } from '@nestjs/common';

export interface AlpacaApiError {
  code?: number;
  message: string;
  isAuthError: boolean;
  isRateLimitError: boolean;
  shouldRetry: boolean;
}

/**
 * Utility for handling Alpaca API errors consistently
 *
 * Alpaca API error codes:
 * - 401: Unauthorized (invalid/expired API keys)
 * - 403: Forbidden (insufficient permissions or account restrictions)
 * - 429: Rate limit exceeded
 * - 500: Internal server error (transient, can retry)
 */
export class AlpacaErrorHandler {
  private static readonly logger = new Logger(AlpacaErrorHandler.name);

  /**
   * Check if error is an authentication/authorization error (401/403)
   */
  static isAuthError(error: unknown): boolean {
    if (!this.isAxiosError(error)) {
      return false;
    }

    const status = error.response?.status;
    return status === 401 || status === 403;
  }

  /**
   * Check if error is a rate limit error (429)
   */
  static isRateLimitError(error: unknown): boolean {
    if (!this.isAxiosError(error)) {
      return false;
    }

    return error.response?.status === 429;
  }

  /**
   * Check if error is transient and should be retried
   */
  static isRetryableError(error: unknown): boolean {
    if (!this.isAxiosError(error)) {
      return false;
    }

    const status = error.response?.status;

    // Retry on rate limits (with backoff) and server errors
    return status === 429 || (status !== undefined && status >= 500 && status < 600);
  }

  /**
   * Type guard for Axios errors
   */
  private static isAxiosError(error: unknown): error is AxiosError {
    return (
      typeof error === 'object' &&
      error !== null &&
      'isAxiosError' in error &&
      error.isAxiosError === true
    );
  }

  /**
   * Parse Alpaca API error into structured format
   */
  static parseError(error: unknown, context: string): AlpacaApiError {
    if (!this.isAxiosError(error)) {
      return {
        message: error instanceof Error ? error.message : 'Unknown error',
        isAuthError: false,
        isRateLimitError: false,
        shouldRetry: false,
      };
    }

    const status = error.response?.status;
    const data = error.response?.data as { message?: string; code?: number } | undefined;

    const apiError: AlpacaApiError = {
      code: status,
      message: data?.message || error.message || 'Alpaca API request failed',
      isAuthError: this.isAuthError(error),
      isRateLimitError: this.isRateLimitError(error),
      shouldRetry: this.isRetryableError(error),
    };

    // Log appropriately based on error type
    if (apiError.isAuthError) {
      this.logger.warn(
        `${context}: Authentication error (${status}) - ${apiError.message}`,
        JSON.stringify({
          status,
          message: apiError.message,
          responseData: data,
          url: error.config?.url,
          method: error.config?.method?.toUpperCase(),
        }),
      );
    } else if (apiError.isRateLimitError) {
      this.logger.warn(`${context}: Rate limit exceeded - ${apiError.message}`);
    } else if (apiError.shouldRetry) {
      this.logger.warn(`${context}: Transient error (${status}), can retry - ${apiError.message}`);
    } else {
      this.logger.error(`${context}: ${apiError.message}`, error);
    }

    return apiError;
  }

  /**
   * Handle authentication errors by throwing appropriate exception
   */
  static handleAuthError(userId: string, provider: string): never {
    throw new UnauthorizedException(
      `${provider} authentication failed for user ${userId}. ` +
        `Your API credentials may be invalid or expired. ` +
        `Please update your ${provider} API keys.`,
    );
  }

  /**
   * Get user-friendly error message based on error type
   */
  static getUserMessage(error: AlpacaApiError, provider: string): string {
    if (error.isAuthError) {
      return `${provider} authentication failed. Your API credentials may be invalid or expired. Please update your API keys.`;
    }

    if (error.isRateLimitError) {
      return `${provider} rate limit exceeded. Please try again in a few moments.`;
    }

    if (error.shouldRetry) {
      return `${provider} service is temporarily unavailable. Please try again shortly.`;
    }

    return `${provider} request failed: ${error.message}`;
  }
}
