/**
 * Provider-agnostic tool definition system for LLM integrations.
 *
 * This interface provides a unified way to define tools that work with both
 * OpenAI and Anthropic function calling APIs, enabling consistent tool
 * definitions across different LLM providers.
 */

import { PriceData } from '../../strategy/technical-analysis/interfaces/indicator-types.interface';
import {
  AlpacaTimeframe,
  AlpacaSnapshot,
  AlpacaPosition,
  AlpacaOrder,
  AlpacaAccount,
} from '../../alpaca/interfaces/alpaca.interface';
import { TechnicalIndicator, MovingAverageType } from '../../shared/enums';

/**
 * Generic parameter schema definition that maps to both OpenAI and Anthropic formats
 */
export interface LLMToolParameter {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description: string;
  required?: boolean;
  enum?: string[] | number[];
  items?: LLMToolParameter; // For array types
  properties?: Record<string, LLMToolParameter>; // For object types
  minimum?: number;
  maximum?: number;
  format?: string; // e.g., 'date', 'date-time', 'uri'
}

/**
 * Tool schema definition that can be converted to provider-specific formats
 */
export interface LLMToolSchema {
  name: string;
  description: string;
  parameters: Record<string, LLMToolParameter>;
  requiredParameters: string[];
}

/**
 * Tool execution result with structured data
 */
export interface LLMToolResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  metadata?: {
    executionTimeMs?: number;
    dataSource?: string;
    cacheHit?: boolean;
  };
}

/**
 * Context information for tool execution
 */
export interface LLMToolContext {
  userId: string;
  sessionId?: string;
  brokerProvider?: string;
  requestId?: string;
  timestamp: Date;
}

/**
 * Base interface for all LLM tool implementations
 */
export interface LLMTool<TParams = Record<string, unknown>, TResult = unknown> {
  readonly schema: LLMToolSchema;
  execute(params: TParams, context: LLMToolContext): Promise<LLMToolResult<TResult>>;
}

// =============================================================================
// SPECIFIC TOOL DATA TYPES
// =============================================================================

/**
 * Historical data request parameters (Alpaca-optimized)
 */
export interface GetHistoricalDataParams {
  symbol: string;
  timeframe: AlpacaTimeframe;
  period?: number; // Number of periods to fetch (e.g., 100 bars)
  startDate?: string; // ISO 8601 format
  endDate?: string; // ISO 8601 format
  // No brokerProvider - Alpaca only for optimal performance
}

/**
 * Historical data response structure
 */
export interface HistoricalDataResult {
  symbol: string;
  timeframe: string;
  bars: PriceData[];
  totalBars: number;
  dataSource: string;
  fromCache: boolean;
}

/**
 * Technical indicators calculation parameters
 */
export interface CalculateTechnicalIndicatorsParams {
  symbol: string;
  indicators: TechnicalIndicator[];
  timeframe?: string;
  period?: number; // Default period for indicators
  data?: PriceData[]; // Optional: provide data instead of fetching
  rsiPeriod?: number;
  macdFast?: number;
  macdSlow?: number;
  macdSignal?: number;
  movingAveragePeriods?: number[];
}

/**
 * Technical indicators calculation result
 */
export interface TechnicalIndicatorsResult {
  symbol: string;
  timeframe: string;
  calculations: {
    rsi?: {
      current: number;
      values: number[];
      isOverbought: boolean;
      isOversold: boolean;
    };
    macd?: {
      current: { macd: number; signal: number; histogram: number };
      bullishCrossover: boolean;
      bearishCrossover: boolean;
    };
    movingAverages?: Array<{
      type: MovingAverageType;
      period: number;
      current: number;
      values: number[];
    }>;
    supportResistance?: {
      support: number[];
      resistance: number[];
      nearestSupport: number | null;
      nearestResistance: number | null;
    };
    fibonacci?: {
      high: number;
      low: number;
      levels: Record<string, number>;
    };
  };
  analysisTimestamp: Date;
}

/**
 * Market context request parameters (Alpaca-optimized)
 */
export interface GetMarketContextParams {
  symbols: string[];
  includeQuotes?: boolean;
  includePositions?: boolean;
  includeOrders?: boolean;
  includeAccountBalance?: boolean;
  // No brokerProvider - Alpaca only for optimal performance
}

/**
 * Market context response structure (using native Alpaca types for optimization)
 */
export interface MarketContextResult {
  quotes?: AlpacaSnapshot[]; // Use Alpaca's rich snapshot data directly
  positions?: AlpacaPosition[]; // Use Alpaca position format directly
  orders?: AlpacaOrder[]; // Use Alpaca order format directly
  account?: AlpacaAccount; // Use Alpaca account format directly
  marketStatus: {
    isOpen: boolean;
    nextOpen?: Date;
    nextClose?: Date;
    timezone: string;
  };
  contextTimestamp: Date;
}

// =============================================================================
// PROVIDER-SPECIFIC CONVERSION TYPES
// =============================================================================

/**
 * OpenAI function calling format
 */
export interface OpenAIFunction {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required: string[];
  };
}

/**
 * Anthropic tool format
 */
export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, unknown>;
    required: string[];
  };
}

/**
 * Converter interface for transforming generic schemas to provider-specific formats
 */
export interface LLMToolSchemaConverter {
  toOpenAI(schema: LLMToolSchema): OpenAIFunction;
  toAnthropic(schema: LLMToolSchema): AnthropicTool;
}
