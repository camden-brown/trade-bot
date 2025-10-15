import { BrokerProvider } from '../enums/broker-provider.enum';

/**
 * Generic account balance information.
 * Applicable to both traditional and crypto brokers.
 */
export interface BrokerBalance {
  /** Available cash balance */
  cash: number;
  /** Margin/credit balance (0 for crypto exchanges) */
  margin?: number;
  /** Total account value including positions */
  total: number;
  /** Currency code (USD, EUR, BTC, etc.) */
  currency?: string;
}

/**
 * Generic broker account information.
 * Abstraction layer for accounts from any broker.
 */
export interface BrokerAccount {
  /** Broker-specific account identifier */
  accountNumber: string;
  /** Type of account (margin, cash, futures, spot, etc.) */
  accountType: string;
  /** Account balances */
  balances: BrokerBalance;
  /** Broker provider this account belongs to */
  provider: BrokerProvider;
  /** Additional broker-specific metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Generic order side enumeration.
 */
export enum OrderSide {
  BUY = 'BUY',
  SELL = 'SELL',
}

/**
 * Generic order type enumeration.
 */
export enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT',
  STOP = 'STOP',
  STOP_LIMIT = 'STOP_LIMIT',
}

/**
 * Generic order status enumeration.
 */
export enum OrderStatus {
  PENDING = 'PENDING',
  OPEN = 'OPEN',
  FILLED = 'FILLED',
  PARTIALLY_FILLED = 'PARTIALLY_FILLED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED',
}

/**
 * Generic order information.
 * Abstraction layer for orders from any broker.
 */
export interface BrokerOrder {
  /** Broker-specific order identifier */
  id: string;
  /** Order status */
  status: OrderStatus;
  /** Trading symbol/pair (AAPL, BTC-USD, etc.) */
  symbol: string;
  /** Order quantity */
  quantity: number;
  /** Order price (null for market orders) */
  price?: number;
  /** Order type */
  type: OrderType;
  /** Order side (buy/sell) */
  side: OrderSide;
  /** Timestamp when order was created */
  createdAt: Date;
  /** Timestamp when order was filled (if applicable) */
  filledAt?: Date;
  /** Filled quantity (for partial fills) */
  filledQuantity?: number;
  /** Average fill price */
  averageFillPrice?: number;
  /** Broker provider this order belongs to */
  provider: BrokerProvider;
  /** Additional broker-specific metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Generic quote/ticker information.
 * Abstraction layer for market data from any broker.
 */
export interface BrokerQuote {
  /** Trading symbol/pair */
  symbol: string;
  /** Current bid price */
  bidPrice?: number;
  /** Current ask price */
  askPrice?: number;
  /** Last traded price */
  lastPrice: number;
  /** Price change from previous close */
  change?: number;
  /** Percentage change from previous close */
  changePercent?: number;
  /** Trading volume */
  volume?: number;
  /** Quote timestamp */
  timestamp: Date;
  /** Broker provider this quote is from */
  provider: BrokerProvider;
  /** Additional broker-specific metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Generic position information.
 * Represents holdings in an account.
 */
export interface BrokerPosition {
  /** Trading symbol/pair */
  symbol: string;
  /** Quantity held */
  quantity: number;
  /** Average cost basis */
  averagePrice: number;
  /** Current market value */
  marketValue: number;
  /** Unrealized profit/loss */
  unrealizedPnL: number;
  /** Unrealized profit/loss percentage */
  unrealizedPnLPercent: number;
  /** Broker provider this position is from */
  provider: BrokerProvider;
  /** Additional broker-specific metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Parameters for placing an order.
 */
export interface PlaceOrderParams {
  symbol: string;
  quantity: number;
  price?: number;
  type: OrderType;
  side: OrderSide;
  /** Additional broker-specific parameters */
  metadata?: Record<string, unknown>;
}

/**
 * Abstract interface for broker service implementations.
 * All broker integrations must implement this interface.
 */
export interface IBrokerService {
  /**
   * Get all accounts for a user.
   * @param userId - User identifier
   * @returns Array of broker accounts
   */
  getAccounts(userId: string): Promise<BrokerAccount[]>;

  /**
   * Get a specific account by account number.
   * @param userId - User identifier
   * @param accountNumber - Account identifier
   * @returns Broker account details
   */
  getAccount(userId: string, accountNumber: string): Promise<BrokerAccount>;

  /**
   * Get orders for a specific account.
   * @param userId - User identifier
   * @param accountNumber - Account identifier
   * @returns Array of orders
   */
  getOrders(userId: string, accountNumber: string): Promise<BrokerOrder[]>;

  /**
   * Get a single quote for a symbol.
   * @param userId - User identifier
   * @param symbol - Trading symbol
   * @returns Quote data
   */
  getQuote(userId: string, symbol: string): Promise<BrokerQuote>;

  /**
   * Get multiple quotes for symbols.
   * @param userId - User identifier
   * @param symbols - Array of trading symbols
   * @returns Array of quotes
   */
  getQuotes(userId: string, symbols: string[]): Promise<BrokerQuote[]>;

  /**
   * Place an order.
   * @param userId - User identifier
   * @param accountNumber - Account identifier
   * @param params - Order parameters
   * @returns Created order
   */
  placeOrder(userId: string, accountNumber: string, params: PlaceOrderParams): Promise<BrokerOrder>;

  /**
   * Get positions for a specific account.
   * @param userId - User identifier
   * @param accountNumber - Account identifier
   * @returns Array of positions
   */
  getPositions(userId: string, accountNumber: string): Promise<BrokerPosition[]>;

  /**
   * Check if user is authenticated with this broker.
   * @param userId - User identifier
   * @returns True if authenticated
   */
  isAuthenticated(userId: string): Promise<boolean>;

  /**
   * Get the broker provider identifier.
   * @returns Broker provider enum value
   */
  getProvider(): BrokerProvider;
}
