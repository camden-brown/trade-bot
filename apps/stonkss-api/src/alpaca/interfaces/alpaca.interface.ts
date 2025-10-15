/**
 * Alpaca-specific type definitions and interfaces.
 * These interfaces map directly to Alpaca's API responses.
 */

/**
 * Alpaca account information from /v2/account endpoint.
 */
export interface AlpacaAccount {
  id: string;
  account_number: string;
  status: string;
  crypto_status?: string;
  currency: string;
  buying_power: string;
  cash: string;
  portfolio_value: string;
  pattern_day_trader: boolean;
  trade_suspended_by_user: boolean;
  trading_blocked: boolean;
  transfers_blocked: boolean;
  account_blocked: boolean;
  created_at: string;
  shorting_enabled: boolean;
  long_market_value: string;
  short_market_value: string;
  equity: string;
  last_equity: string;
  multiplier: string;
  initial_margin: string;
  maintenance_margin: string;
  last_maintenance_margin: string;
  daytrade_count: number;
  daytrading_buying_power: string;
  regt_buying_power: string;
}

/**
 * Alpaca order from /v2/orders endpoint.
 */
export interface AlpacaOrder {
  id: string;
  client_order_id: string;
  created_at: string;
  updated_at: string;
  submitted_at: string;
  filled_at: string | null;
  expired_at: string | null;
  canceled_at: string | null;
  failed_at: string | null;
  replaced_at: string | null;
  replaced_by: string | null;
  replaces: string | null;
  asset_id: string;
  symbol: string;
  asset_class: string;
  notional: string | null;
  qty: string;
  filled_qty: string;
  filled_avg_price: string | null;
  order_class: string;
  order_type: string;
  type: string;
  side: string;
  time_in_force: string;
  limit_price: string | null;
  stop_price: string | null;
  status: string;
  extended_hours: boolean;
  legs: AlpacaOrder[] | null;
  trail_percent: string | null;
  trail_price: string | null;
  hwm: string | null;
}

/**
 * Alpaca position from /v2/positions endpoint.
 */
export interface AlpacaPosition {
  asset_id: string;
  symbol: string;
  exchange: string;
  asset_class: string;
  avg_entry_price: string;
  qty: string;
  side: string;
  market_value: string;
  cost_basis: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  unrealized_intraday_pl: string;
  unrealized_intraday_plpc: string;
  current_price: string;
  lastday_price: string;
  change_today: string;
}

/**
 * Alpaca quote from market data API.
 */
export interface AlpacaQuote {
  symbol: string;
  bid?: number;
  ask?: number;
  bidSize?: number;
  askSize?: number;
  timestamp: string;
}

/**
 * Alpaca trade (last price) from market data API.
 */
export interface AlpacaTrade {
  symbol: string;
  price: number;
  size: number;
  timestamp: string;
  exchange?: string;
  conditions?: string[];
}

/**
 * Alpaca snapshot combining latest trade and quote.
 */
export interface AlpacaSnapshot {
  symbol: string;
  latestTrade: AlpacaTrade;
  latestQuote: AlpacaQuote;
  minuteBar?: AlpacaBar;
  dailyBar?: AlpacaBar;
  prevDailyBar?: AlpacaBar;
}

/**
 * Alpaca bar (candlestick) data.
 */
export interface AlpacaBar {
  t: string; // timestamp
  o: number; // open
  h: number; // high
  l: number; // low
  c: number; // close
  v: number; // volume
  n?: number; // number of trades
  vw?: number; // volume weighted average price
}

/**
 * Alpaca historical bars response.
 */
export interface AlpacaBarsResponse {
  bars: {
    [symbol: string]: AlpacaBar[];
  };
  next_page_token?: string;
}

/**
 * Timeframe options for historical bars.
 */
export type AlpacaTimeframe =
  | '1Min'
  | '5Min'
  | '15Min'
  | '30Min'
  | '1Hour'
  | '2Hour'
  | '4Hour'
  | '1Day'
  | '1Week'
  | '1Month';

/**
 * Parameters for fetching historical bars.
 */
export interface AlpacaHistoricalBarsParams {
  symbol: string;
  timeframe: AlpacaTimeframe;
  start?: string; // ISO 8601 format (e.g., '2024-01-01T00:00:00Z')
  end?: string; // ISO 8601 format
  limit?: number; // Max 10,000
  adjustment?: 'raw' | 'split' | 'dividend' | 'all'; // Default: 'split'
  feed?: 'iex' | 'sip'; // Default: 'iex' for free tier
  sort?: 'asc' | 'desc'; // Default: 'asc'
}

/**
 * Simplified historical bars response for technical analysis.
 * Contains arrays of OHLCV data suitable for indicator calculation.
 */
export interface AlpacaHistoricalData {
  symbol: string;
  timeframe: AlpacaTimeframe;
  timestamps: Date[];
  open: number[];
  high: number[];
  low: number[];
  close: number[];
  volume: number[];
  barCount: number;
}

/**
 * Parameters for placing an order with Alpaca.
 */
export interface AlpacaPlaceOrderParams {
  symbol: string;
  qty?: number;
  notional?: number;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop' | 'stop_limit' | 'trailing_stop';
  time_in_force: 'day' | 'gtc' | 'opg' | 'cls' | 'ioc' | 'fok';
  limit_price?: number;
  stop_price?: number;
  trail_price?: number;
  trail_percent?: number;
  extended_hours?: boolean;
  client_order_id?: string;
  order_class?: 'simple' | 'bracket' | 'oco' | 'oto';
  take_profit?: {
    limit_price: number;
  };
  stop_loss?: {
    stop_price: number;
    limit_price?: number;
  };
}
