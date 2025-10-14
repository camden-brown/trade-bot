/**
 * Enum for all supported OAuth providers.
 * Used for type-safe provider identification across the application.
 */
export enum OAuthProvider {
  SCHWAB = 'schwab', // Charles Schwab brokerage
  ALPACA = 'alpaca', // Alpaca Markets trading API
  FINNHUB = 'finnhub', // Finnhub market data
  OPENAI = 'openai', // OpenAI GPT models
  ANTHROPIC = 'anthropic', // Anthropic Claude models
  GROK = 'grok', // xAI Grok models
  GOOGLE = 'google', // Google Gemini models
}
