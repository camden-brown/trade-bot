/**
 * Enum for all supported broker providers.
 * Used for type-safe broker identification across the application.
 */
export enum BrokerProvider {
  SCHWAB = 'schwab', // Charles Schwab
  ALPACA = 'alpaca', // Alpaca Markets (paper trading)
  KRAKEN = 'kraken', // Kraken (crypto)
  COINBASE = 'coinbase', // Coinbase (crypto)
  ROBINHOOD = 'robinhood', // Robinhood
  INTERACTIVE_BROKERS = 'interactive_brokers', // Interactive Brokers
  TD_AMERITRADE = 'td_ameritrade', // TD Ameritrade
}
