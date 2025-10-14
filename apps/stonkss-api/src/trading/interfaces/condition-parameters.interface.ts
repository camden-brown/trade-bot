import { StrategyEntryConditionType, StrategyExitConditionType } from '../enums';

/**
 * Type-safe parameter interfaces for entry conditions
 * Each condition type has its own strongly-typed parameters
 */

export interface RsiEntryParameters {
  min: number;
  max: number;
  period?: number;
}

export interface MacdEntryParameters {
  signal: 'bullish' | 'bearish';
  fastPeriod?: number;
  slowPeriod?: number;
  signalPeriod?: number;
}

export interface MovingAverageEntryParameters {
  period: number;
  crossover: 'above' | 'below';
  type?: 'simple' | 'exponential';
}

export interface VolumeEntryParameters {
  minVolume: number;
  comparisonType?: 'absolute' | 'average' | 'percent_increase';
}

export interface PriceBreakoutEntryParameters {
  level: number;
  direction: 'above' | 'below';
  confirmationPeriod?: number;
}

export interface SupportLevelEntryParameters {
  level: number;
  tolerance?: number;
}

export interface ResistanceLevelEntryParameters {
  level: number;
  tolerance?: number;
}

export interface BollingerBandsEntryParameters {
  period: number;
  standardDeviations: number;
  trigger: 'lower_band' | 'upper_band' | 'middle_band';
}

export interface StochasticEntryParameters {
  kPeriod: number;
  dPeriod: number;
  oversold: number;
  overbought: number;
}

export interface PriceRangeEntryParameters {
  minPrice: number;
  maxPrice: number;
}

export interface FundamentalPeEntryParameters {
  minPE?: number;
  maxPE?: number;
}

export interface FundamentalMarketCapEntryParameters {
  minMarketCap?: number;
  maxMarketCap?: number;
}

export interface CustomEntryParameters {
  [key: string]: unknown;
}

/**
 * Type-safe parameter interfaces for exit conditions
 */

export interface TimeBasedExitParameters {
  maxHoldingPeriodDays: number;
  exitAtMarketClose?: boolean;
}

export interface ProfitTargetExitParameters {
  percentage: number;
  positionSizeToExit?: number;
}

export interface TrailingStopExitParameters {
  percentage: number;
  activationThreshold?: number;
}

export interface SupportBreakExitParameters {
  level: number;
  confirmationPeriod?: number;
}

export interface ResistanceBreakExitParameters {
  level: number;
  confirmationPeriod?: number;
}

export interface RsiThresholdExitParameters {
  threshold: number;
  direction: 'above' | 'below';
}

export interface VolumeDropExitParameters {
  percentageDrop: number;
  comparisonPeriod?: number;
}

export interface MarketCloseExitParameters {
  minutesBeforeClose: number;
}

export interface MaxHoldingPeriodExitParameters {
  days: number;
}

export interface CustomExitParameters {
  [key: string]: unknown;
}

/**
 * Union type for all entry condition parameters
 */
export type EntryConditionParameters =
  | RsiEntryParameters
  | MacdEntryParameters
  | MovingAverageEntryParameters
  | VolumeEntryParameters
  | PriceBreakoutEntryParameters
  | SupportLevelEntryParameters
  | ResistanceLevelEntryParameters
  | BollingerBandsEntryParameters
  | StochasticEntryParameters
  | PriceRangeEntryParameters
  | FundamentalPeEntryParameters
  | FundamentalMarketCapEntryParameters
  | CustomEntryParameters;

/**
 * Union type for all exit condition parameters
 */
export type ExitConditionParameters =
  | TimeBasedExitParameters
  | ProfitTargetExitParameters
  | TrailingStopExitParameters
  | SupportBreakExitParameters
  | ResistanceBreakExitParameters
  | RsiThresholdExitParameters
  | VolumeDropExitParameters
  | MarketCloseExitParameters
  | MaxHoldingPeriodExitParameters
  | CustomExitParameters;

/**
 * Map of entry condition types to their parameter types
 */
export interface EntryConditionParameterMap {
  [StrategyEntryConditionType.RSI]: RsiEntryParameters;
  [StrategyEntryConditionType.MACD]: MacdEntryParameters;
  [StrategyEntryConditionType.MOVING_AVERAGE]: MovingAverageEntryParameters;
  [StrategyEntryConditionType.VOLUME]: VolumeEntryParameters;
  [StrategyEntryConditionType.PRICE_BREAKOUT]: PriceBreakoutEntryParameters;
  [StrategyEntryConditionType.SUPPORT_LEVEL]: SupportLevelEntryParameters;
  [StrategyEntryConditionType.RESISTANCE_LEVEL]: ResistanceLevelEntryParameters;
  [StrategyEntryConditionType.BOLLINGER_BANDS]: BollingerBandsEntryParameters;
  [StrategyEntryConditionType.STOCHASTIC]: StochasticEntryParameters;
  [StrategyEntryConditionType.PRICE_RANGE]: PriceRangeEntryParameters;
  [StrategyEntryConditionType.FUNDAMENTAL_PE]: FundamentalPeEntryParameters;
  [StrategyEntryConditionType.FUNDAMENTAL_MARKET_CAP]: FundamentalMarketCapEntryParameters;
  [StrategyEntryConditionType.CUSTOM]: CustomEntryParameters;
}

/**
 * Map of exit condition types to their parameter types
 */
export interface ExitConditionParameterMap {
  [StrategyExitConditionType.TIME_BASED]: TimeBasedExitParameters;
  [StrategyExitConditionType.PROFIT_TARGET]: ProfitTargetExitParameters;
  [StrategyExitConditionType.TRAILING_STOP]: TrailingStopExitParameters;
  [StrategyExitConditionType.SUPPORT_BREAK]: SupportBreakExitParameters;
  [StrategyExitConditionType.RESISTANCE_BREAK]: ResistanceBreakExitParameters;
  [StrategyExitConditionType.RSI_THRESHOLD]: RsiThresholdExitParameters;
  [StrategyExitConditionType.VOLUME_DROP]: VolumeDropExitParameters;
  [StrategyExitConditionType.MARKET_CLOSE]: MarketCloseExitParameters;
  [StrategyExitConditionType.MAX_HOLDING_PERIOD]: MaxHoldingPeriodExitParameters;
  [StrategyExitConditionType.CUSTOM]: CustomExitParameters;
}

/**
 * Helper type to get the parameter type for a specific entry condition type
 */
export type EntryParametersForType<T extends StrategyEntryConditionType> =
  EntryConditionParameterMap[T];

/**
 * Helper type to get the parameter type for a specific exit condition type
 */
export type ExitParametersForType<T extends StrategyExitConditionType> =
  ExitConditionParameterMap[T];
