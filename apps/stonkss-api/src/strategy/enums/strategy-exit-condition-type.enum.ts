export enum StrategyExitConditionType {
  TIME_BASED = 'time_based',
  PROFIT_TARGET = 'profit_target',
  TRAILING_STOP = 'trailing_stop',
  SUPPORT_BREAK = 'support_break',
  RESISTANCE_BREAK = 'resistance_break',
  RSI_THRESHOLD = 'rsi_threshold',
  VOLUME_DROP = 'volume_drop',
  MARKET_CLOSE = 'market_close',
  MAX_HOLDING_PERIOD = 'max_holding_period',
  CUSTOM = 'custom',
}
