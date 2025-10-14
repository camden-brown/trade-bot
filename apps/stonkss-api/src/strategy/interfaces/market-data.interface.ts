/**
 * Market data snapshot for a symbol
 * 
 * Contains real-time and historical price data, technical indicators,
 * and volume information needed for strategy evaluation.
 */
export interface MarketData {
  /** Stock symbol (e.g., 'AAPL', 'TSLA') */
  symbol: string;
  
  /** Current market price */
  currentPrice: number;
  
  /** Previous day's closing price */
  previousClose?: number;
  
  /** Current trading volume */
  volume?: number;
  
  /** Average volume over a period (e.g., 30-day average) */
  averageVolume?: number;
  
  /** Relative Strength Index (0-100) */
  rsi?: number;
  
  /** MACD indicator values */
  macd?: {
    value: number;
    signal: number;
    histogram: number;
  };
  
  /** Moving averages by period (key = period in days, value = price) */
  movingAverages?: {
    [period: number]: number;
  };
  
  /** 52-week high price */
  high52Week?: number;
  
  /** 52-week low price */
  low52Week?: number;
  
  /** Timestamp of the data snapshot */
  timestamp: Date;
}

/**
 * Position data for exit condition evaluation
 * 
 * Contains information about an open trading position
 * used to determine when to exit the trade.
 */
export interface PositionData {
  /** Price at which the position was entered */
  entryPrice: number;
  
  /** Current market price */
  currentPrice: number;
  
  /** Date/time when position was opened */
  entryDate: Date;
  
  /** Highest price reached since entry (for trailing stops) */
  highestPrice?: number;
  
  /** Identified support level for the symbol */
  supportLevel?: number;
  
  /** Identified resistance level for the symbol */
  resistanceLevel?: number;
}

/**
 * Result of evaluating a single condition
 * 
 * Indicates whether a condition passed and provides
 * context about the evaluation.
 */
export interface ConditionEvaluationResult {
  /** Whether the condition passed (true) or failed (false) */
  passed: boolean;
  
  /** Human-readable explanation of why the condition passed/failed */
  reason: string;
  
  /** Confidence level of the signal (0-100), if applicable */
  confidence?: number;
}
