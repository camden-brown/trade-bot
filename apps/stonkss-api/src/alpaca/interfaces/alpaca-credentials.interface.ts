/**
 * Alpaca API credentials structure.
 * Since Alpaca requires both an API Key ID and Secret Key,
 * we store them as a JSON object in the UserApiKey.apiKey field.
 */
export interface AlpacaCredentials {
  /** Alpaca API Key ID (starts with PK for paper, AK for live) */
  apiKeyId: string;
  /** Alpaca API Secret Key */
  apiSecret: string;
  /** Whether to use paper trading (default: true) */
  isPaper?: boolean;
}

/**
 * Helper functions for Alpaca credentials
 */
export class AlpacaCredentialsHelper {
  /**
   * Serialize Alpaca credentials to JSON string for database storage
   */
  static serialize(credentials: AlpacaCredentials): string {
    return JSON.stringify(credentials);
  }

  /**
   * Deserialize Alpaca credentials from JSON string
   */
  static deserialize(json: string): AlpacaCredentials {
    const parsed = JSON.parse(json);

    // Set default isPaper based on key prefix if not explicitly set
    if (parsed.isPaper === undefined) {
      parsed.isPaper = parsed.apiKeyId?.startsWith('PK');
    }

    return parsed as AlpacaCredentials;
  }

  /**
   * Validate that credentials have required fields
   */
  static isValid(credentials: AlpacaCredentials): boolean {
    return !!(credentials.apiKeyId && credentials.apiSecret);
  }
}
