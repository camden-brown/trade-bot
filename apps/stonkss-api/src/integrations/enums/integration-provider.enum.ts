/**
 * Enum for all supported third-party integration providers.
 * Used for type-safe provider identification across the application.
 */
export enum IntegrationProvider {
  SCHWAB = 'schwab', // Charles Schwab brokerage
  FINNHUB = 'finnhub', // Finnhub market data
}
