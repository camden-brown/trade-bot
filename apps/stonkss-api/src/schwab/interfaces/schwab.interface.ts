import { IntegrationTokens } from '../../integrations/interfaces/integration-tokens.interface';
import { OrderType, OrderSide, PeriodType, FrequencyType, PutCall } from '../enums/schwab.enum';

export interface SchwabConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  baseUrl: string;
  tokenUrl: string;
  authorizationUrl: string;
}

export interface SchwabTokens extends IntegrationTokens {
  // Schwab-specific token fields can be added here if needed
}

export interface SchwabAccount {
  accountNumber: string;
  accountType: string;
  balances: {
    cash: number;
    margin: number;
    total: number;
  };
}

export interface SchwabOrder {
  id: string;
  status: string;
  symbol: string;
  quantity: number;
  price: number;
  type: string;
  side: string;
  createdAt: string;
}

export interface SchwabAccountResponse {
  accountNumber: string;
  accountType: string;
  balances?: {
    cash?: number;
    margin?: number;
    total?: number;
  };
}

export interface SchwabOrderResponse {
  id: string;
  status: string;
  symbol: string;
  quantity: number;
  price: number;
  type: string;
  side: string;
  createdAt: string;
}

export interface SchwabQuote {
  symbol: string;
  description: string;
  last: number;
  change: number;
  volume: number;
  [key: string]: unknown;
}

export interface SchwabQuotesResponse {
  [symbol: string]: SchwabQuote;
}

export interface SchwabQuoteResponse {
  symbol: string;
  description: string;
  last: number;
  change: number;
  volume: number;
}

export interface SchwabOrderRequest {
  symbol: string;
  quantity: number;
  price: number;
  type: OrderType;
  side: OrderSide;
}

export interface SchwabCandle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  datetime: number; // Unix timestamp in milliseconds
}

export interface SchwabPriceHistory {
  candles: SchwabCandle[];
  symbol: string;
  empty: boolean;
}

export interface SchwabPriceHistoryParams {
  periodType?: PeriodType;
  period?: number;
  frequencyType?: FrequencyType;
  frequency?: number;
  startDate?: number; // Unix timestamp in milliseconds
  endDate?: number; // Unix timestamp in milliseconds
  needExtendedHoursData?: boolean;
  needPreviousClose?: boolean;
}

export interface SchwabMover {
  symbol: string;
  description: string;
  last: number;
  change: number;
  percentChange: number;
  totalVolume: number;
}

export interface SchwabOptionChain {
  symbol: string;
  status: string;
  underlying: {
    symbol: string;
    last: number;
    change: number;
  };
  strategy: string;
  interval: number;
  isDelayed: boolean;
  isIndex: boolean;
  daysToExpiration: number;
  interestRate: number;
  underlyingPrice: number;
  volatility: number;
  callExpDateMap?: Record<string, Record<string, SchwabOption[]>>;
  putExpDateMap?: Record<string, Record<string, SchwabOption[]>>;
}

export interface SchwabOption {
  putCall: PutCall;
  symbol: string;
  description: string;
  exchangeName: string;
  bid: number;
  ask: number;
  last: number;
  mark: number;
  bidSize: number;
  askSize: number;
  bidAskSize: string;
  lastSize: number;
  highPrice: number;
  lowPrice: number;
  openPrice: number;
  closePrice: number;
  totalVolume: number;
  tradeDate: number;
  tradeTimeInLong: number;
  quoteTimeInLong: number;
  netChange: number;
  volatility: number;
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  rho: number;
  openInterest: number;
  timeValue: number;
  theoreticalOptionValue: number;
  theoreticalVolatility: number;
  strikePrice: number;
  expirationDate: number;
  daysToExpiration: number;
  expirationType: string;
  lastTradingDay: number;
  multiplier: number;
  settlementType: string;
  deliverableNote: string;
  isIndexOption: boolean;
  percentChange: number;
  markChange: number;
  markPercentChange: number;
  intrinsicValue: number;
  inTheMoney: boolean;
  mini: boolean;
  nonStandard: boolean;
}
