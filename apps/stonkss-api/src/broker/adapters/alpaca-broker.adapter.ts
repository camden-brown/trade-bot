import { Injectable, Logger } from '@nestjs/common';
import { AlpacaApiService } from '../../alpaca/alpaca-api.service';
import {
  IBrokerService,
  BrokerAccount,
  BrokerOrder,
  BrokerQuote,
  BrokerPosition,
  PlaceOrderParams,
  OrderStatus,
  OrderType,
  OrderSide,
  BrokerHistoricalData,
  HistoricalDataParams,
  FrequencyType,
} from '../interfaces/broker.interface';
import { BrokerProvider } from '../enums/broker-provider.enum';
import {
  AlpacaOrder,
  AlpacaPosition,
  AlpacaBar,
  AlpacaSnapshot,
} from '../../alpaca/interfaces/alpaca.interface';

/**
 * Alpaca broker adapter implementing the generic broker interface.
 *
 * This adapter translates between Alpaca-specific APIs and the generic
 * broker interface, allowing Alpaca to work seamlessly with the unified
 * broker resolver.
 */
@Injectable()
export class AlpacaBrokerAdapter implements IBrokerService {
  private readonly logger = new Logger(AlpacaBrokerAdapter.name);

  constructor(private readonly alpacaApiService: AlpacaApiService) {}

  getProvider(): BrokerProvider {
    return BrokerProvider.ALPACA;
  }

  async getAccounts(userId: string): Promise<BrokerAccount[]> {
    const account = await this.alpacaApiService.getAccount(userId);

    // Alpaca has a single account per API key
    return [
      {
        accountNumber: account.account_number,
        accountType: account.pattern_day_trader ? 'Pattern Day Trader' : 'Standard',
        balances: {
          cash: parseFloat(account.cash),
          margin: parseFloat(account.daytrading_buying_power),
          total: parseFloat(account.portfolio_value),
          currency: account.currency,
        },
        provider: BrokerProvider.ALPACA,
        metadata: {
          status: account.status,
          buyingPower: account.buying_power,
          daytradeCount: account.daytrade_count,
          patternDayTrader: account.pattern_day_trader,
        },
      },
    ];
  }

  async getAccount(userId: string, accountNumber: string): Promise<BrokerAccount> {
    const accounts = await this.getAccounts(userId);
    const account = accounts.find((acc) => acc.accountNumber === accountNumber);

    if (!account) {
      throw new Error(`Alpaca account ${accountNumber} not found`);
    }

    return account;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getOrders(userId: string, _accountNumber: string): Promise<BrokerOrder[]> {
    const alpacaOrders = await this.alpacaApiService.getOrders(userId, 'all');

    return alpacaOrders.map((order: AlpacaOrder) => ({
      id: order.id,
      status: this.mapAlpacaOrderStatus(order.status),
      symbol: order.symbol,
      quantity: parseFloat(order.qty),
      price: order.limit_price ? parseFloat(order.limit_price) : undefined,
      type: this.mapOrderType(order.type),
      side: this.mapOrderSide(order.side),
      createdAt: new Date(order.created_at),
      filledAt: order.filled_at ? new Date(order.filled_at) : undefined,
      filledQuantity: parseFloat(order.filled_qty),
      averageFillPrice: order.filled_avg_price ? parseFloat(order.filled_avg_price) : undefined,
      provider: BrokerProvider.ALPACA,
      metadata: {
        clientOrderId: order.client_order_id,
        timeInForce: order.time_in_force,
        extendedHours: order.extended_hours,
      },
    }));
  }

  async getQuote(userId: string, symbol: string): Promise<BrokerQuote> {
    const snapshot = await this.alpacaApiService.getSnapshot(userId, symbol);

    const prevClose = snapshot.prevDailyBar?.c || snapshot.latestTrade.price;
    const change = snapshot.latestTrade.price - prevClose;
    const changePercent = (change / prevClose) * 100;

    return {
      symbol: snapshot.symbol,
      bidPrice: snapshot.latestQuote.bid,
      askPrice: snapshot.latestQuote.ask,
      lastPrice: snapshot.latestTrade.price,
      change,
      changePercent,
      volume: snapshot.dailyBar?.v,
      timestamp: new Date(snapshot.latestTrade.timestamp),
      provider: BrokerProvider.ALPACA,
      metadata: {
        exchange: snapshot.latestTrade.exchange,
      },
    };
  }

  async getQuotes(userId: string, symbols: string[]): Promise<BrokerQuote[]> {
    const snapshots = await this.alpacaApiService.getSnapshots(userId, symbols);

    return Object.entries(snapshots).map(([symbol, snapshot]: [string, AlpacaSnapshot]) => {
      const prevClose = snapshot.prevDailyBar?.c || snapshot.latestTrade.price;
      const change = snapshot.latestTrade.price - prevClose;
      const changePercent = (change / prevClose) * 100;

      return {
        symbol,
        bidPrice: snapshot.latestQuote.bid,
        askPrice: snapshot.latestQuote.ask,
        lastPrice: snapshot.latestTrade.price,
        change,
        changePercent,
        volume: snapshot.dailyBar?.v,
        timestamp: new Date(snapshot.latestTrade.timestamp),
        provider: BrokerProvider.ALPACA,
      };
    });
  }

  async placeOrder(
    userId: string,
    accountNumber: string,
    params: PlaceOrderParams,
  ): Promise<BrokerOrder> {
    const alpacaOrder = await this.alpacaApiService.placeOrder(userId, {
      symbol: params.symbol,
      qty: params.quantity,
      side: params.side === OrderSide.BUY ? 'buy' : 'sell',
      type: this.mapToAlpacaOrderType(params.type),
      time_in_force: 'day',
      limit_price: params.price,
    });

    return {
      id: alpacaOrder.id,
      status: this.mapAlpacaOrderStatus(alpacaOrder.status),
      symbol: alpacaOrder.symbol,
      quantity: parseFloat(alpacaOrder.qty),
      price: alpacaOrder.limit_price ? parseFloat(alpacaOrder.limit_price) : undefined,
      type: this.mapOrderType(alpacaOrder.type),
      side: this.mapOrderSide(alpacaOrder.side),
      createdAt: new Date(alpacaOrder.created_at),
      provider: BrokerProvider.ALPACA,
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getPositions(userId: string, _accountNumber: string): Promise<BrokerPosition[]> {
    const alpacaPositions = await this.alpacaApiService.getPositions(userId);

    return alpacaPositions.map((position: AlpacaPosition) => ({
      symbol: position.symbol,
      quantity: parseFloat(position.qty),
      averagePrice: parseFloat(position.avg_entry_price),
      marketValue: parseFloat(position.market_value),
      unrealizedPnL: parseFloat(position.unrealized_pl),
      unrealizedPnLPercent: parseFloat(position.unrealized_plpc) * 100,
      provider: BrokerProvider.ALPACA,
      metadata: {
        side: position.side,
        exchange: position.exchange,
        currentPrice: position.current_price,
        changeToday: position.change_today,
      },
    }));
  }

  async isAuthenticated(userId: string): Promise<boolean> {
    return this.alpacaApiService.isAuthenticated(userId);
  }

  async getHistoricalData(
    userId: string,
    symbol: string,
    params?: HistoricalDataParams,
  ): Promise<BrokerHistoricalData> {
    const timeframe = this.mapToAlpacaTimeframe(params?.frequencyType, params?.frequency);

    // Calculate date range
    let start: string | undefined;
    let end: string | undefined;

    if (params?.startDate) {
      start = params.startDate.toISOString();
    }
    if (params?.endDate) {
      end = params.endDate.toISOString();
    }

    // Default to last 30 days if no dates provided
    if (!start && !end) {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      start = thirtyDaysAgo.toISOString();
      end = now.toISOString();
    }

    const response = await this.alpacaApiService.getBars(userId, symbol, timeframe, start, end);

    const bars = response.bars[symbol] || [];

    return {
      symbol,
      candles: bars.map((bar: AlpacaBar) => ({
        open: bar.o,
        high: bar.h,
        low: bar.l,
        close: bar.c,
        volume: bar.v,
        timestamp: new Date(bar.t),
      })),
      isEmpty: bars.length === 0,
      provider: BrokerProvider.ALPACA,
    };
  }

  /**
   * Map Alpaca order status to generic order status.
   */
  private mapAlpacaOrderStatus(status: string): OrderStatus {
    switch (status.toLowerCase()) {
      case 'new':
      case 'accepted':
      case 'pending_new':
        return OrderStatus.PENDING;
      case 'partially_filled':
        return OrderStatus.PARTIALLY_FILLED;
      case 'filled':
        return OrderStatus.FILLED;
      case 'canceled':
      case 'pending_cancel':
        return OrderStatus.CANCELLED;
      case 'rejected':
      case 'suspended':
        return OrderStatus.REJECTED;
      case 'expired':
        return OrderStatus.EXPIRED;
      default:
        return OrderStatus.OPEN;
    }
  }

  /**
   * Map Alpaca order type to generic order type.
   */
  private mapOrderType(type: string): OrderType {
    switch (type.toLowerCase()) {
      case 'market':
        return OrderType.MARKET;
      case 'limit':
        return OrderType.LIMIT;
      case 'stop':
        return OrderType.STOP;
      case 'stop_limit':
        return OrderType.STOP_LIMIT;
      default:
        return OrderType.MARKET;
    }
  }

  /**
   * Map generic order type to Alpaca order type.
   */
  private mapToAlpacaOrderType(type: OrderType): 'market' | 'limit' | 'stop' | 'stop_limit' {
    switch (type) {
      case OrderType.MARKET:
        return 'market';
      case OrderType.LIMIT:
        return 'limit';
      case OrderType.STOP:
        return 'stop';
      case OrderType.STOP_LIMIT:
        return 'stop_limit';
      default:
        return 'market';
    }
  }

  /**
   * Map Alpaca order side to generic order side.
   */
  private mapOrderSide(side: string): OrderSide {
    return side.toLowerCase() === 'buy' ? OrderSide.BUY : OrderSide.SELL;
  }

  /**
   * Map frequency type to Alpaca timeframe string.
   */
  private mapToAlpacaTimeframe(frequencyType?: FrequencyType, frequency?: number): string {
    if (!frequencyType) return '1Day';

    const freq = frequency || 1;

    switch (frequencyType) {
      case FrequencyType.MINUTE:
        return `${freq}Min`;
      case FrequencyType.HOUR:
        return `${freq}Hour`;
      case FrequencyType.DAILY:
        return '1Day';
      case FrequencyType.WEEKLY:
        return '1Week';
      case FrequencyType.MONTHLY:
        return '1Month';
      default:
        return '1Day';
    }
  }
}
