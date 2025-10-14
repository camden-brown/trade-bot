import { Injectable, Logger } from '@nestjs/common';
import { SchwabApiService } from '../../schwab/schwab-api.service';
import { SchwabAuthService } from '../../schwab/schwab-auth.service';
import {
  OrderType as SchwabOrderType,
  OrderSide as SchwabOrderSide,
} from '../../schwab/enums/schwab.enum';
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
} from '../interfaces/broker.interface';
import { BrokerProvider } from '../enums/broker-provider.enum';

/**
 * Schwab broker adapter implementing the generic broker interface.
 *
 * This adapter translates between Schwab-specific APIs and the generic
 * broker interface, allowing Schwab to work seamlessly with the unified
 * broker resolver.
 */
@Injectable()
export class SchwabBrokerAdapter implements IBrokerService {
  private readonly logger = new Logger(SchwabBrokerAdapter.name);

  constructor(
    private readonly schwabApiService: SchwabApiService,
    private readonly schwabAuthService: SchwabAuthService,
  ) {}

  getProvider(): BrokerProvider {
    return BrokerProvider.SCHWAB;
  }

  async getAccounts(userId: string): Promise<BrokerAccount[]> {
    const schwabAccounts = await this.schwabApiService.getAccounts(userId);

    return schwabAccounts.map((account) => ({
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      balances: {
        cash: account.balances.cash,
        margin: account.balances.margin,
        total: account.balances.total,
      },
      provider: BrokerProvider.SCHWAB,
    }));
  }

  async getAccount(userId: string, accountNumber: string): Promise<BrokerAccount> {
    const account = await this.schwabApiService.getAccount(userId, accountNumber);

    return {
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      balances: {
        cash: account.balances.cash,
        margin: account.balances.margin,
        total: account.balances.total,
      },
      provider: BrokerProvider.SCHWAB,
    };
  }

  async getOrders(userId: string, accountNumber: string): Promise<BrokerOrder[]> {
    const schwabOrders = await this.schwabApiService.getOrders(userId, accountNumber);

    return schwabOrders.map((order) => ({
      id: order.id,
      status: this.mapSchwabOrderStatus(order.status),
      symbol: order.symbol,
      quantity: order.quantity,
      price: order.price,
      type: this.mapOrderType(order.type),
      side: this.mapOrderSide(order.side),
      createdAt: new Date(order.createdAt),
      provider: BrokerProvider.SCHWAB,
    }));
  }

  async getQuote(userId: string, symbol: string): Promise<BrokerQuote> {
    const schwabQuote = await this.schwabApiService.getQuote(userId, symbol);

    return {
      symbol: schwabQuote.symbol,
      bidPrice: undefined, // Schwab API doesn't provide bid/ask in basic quote
      askPrice: undefined,
      lastPrice: schwabQuote.last,
      change: schwabQuote.change,
      changePercent: undefined, // Not provided in basic Schwab quote
      volume: schwabQuote.volume,
      timestamp: new Date(), // Schwab doesn't provide timestamp in this endpoint
      provider: BrokerProvider.SCHWAB,
    };
  }

  async getQuotes(userId: string, symbols: string[]): Promise<BrokerQuote[]> {
    const schwabQuotes = await this.schwabApiService.getQuotes(userId, symbols);

    return schwabQuotes.map((quote) => ({
      symbol: quote.symbol,
      bidPrice: undefined, // Schwab API doesn't provide bid/ask in basic quote
      askPrice: undefined,
      lastPrice: quote.last,
      change: quote.change,
      changePercent: undefined, // Not provided in basic Schwab quote
      volume: quote.volume,
      timestamp: new Date(), // Schwab doesn't provide timestamp in this endpoint
      provider: BrokerProvider.SCHWAB,
    }));
  }

  async placeOrder(
    userId: string,
    accountNumber: string,
    params: PlaceOrderParams,
  ): Promise<BrokerOrder> {
    const schwabOrder = await this.schwabApiService.placeOrder(userId, accountNumber, {
      symbol: params.symbol,
      quantity: params.quantity,
      price: params.price || 0,
      type: this.mapToSchwabOrderType(params.type),
      side: this.mapToSchwabOrderSide(params.side),
    });

    return {
      id: schwabOrder.id,
      status: this.mapSchwabOrderStatus(schwabOrder.status),
      symbol: schwabOrder.symbol,
      quantity: schwabOrder.quantity,
      price: schwabOrder.price,
      type: this.mapOrderType(schwabOrder.type),
      side: this.mapOrderSide(schwabOrder.side),
      createdAt: new Date(schwabOrder.createdAt),
      provider: BrokerProvider.SCHWAB,
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getPositions(_userId: string, _accountNumber: string): Promise<BrokerPosition[]> {
    this.logger.warn('getPositions not yet implemented for Schwab');
    return [];
  }

  async isAuthenticated(userId: string): Promise<boolean> {
    return this.schwabAuthService.isAuthenticated(userId);
  }

  /**
   * Map Schwab-specific order status to generic OrderStatus enum.
   */
  private mapSchwabOrderStatus(schwabStatus: string): OrderStatus {
    const statusMap: Record<string, OrderStatus> = {
      PENDING: OrderStatus.PENDING,
      OPEN: OrderStatus.OPEN,
      FILLED: OrderStatus.FILLED,
      PARTIALLY_FILLED: OrderStatus.PARTIALLY_FILLED,
      CANCELLED: OrderStatus.CANCELLED,
      REJECTED: OrderStatus.REJECTED,
      EXPIRED: OrderStatus.EXPIRED,
    };

    return statusMap[schwabStatus] || OrderStatus.PENDING;
  }

  /**
   * Map Schwab order type string to generic OrderType enum.
   */
  private mapOrderType(schwabType: string): OrderType {
    const typeMap: Record<string, OrderType> = {
      MARKET: OrderType.MARKET,
      LIMIT: OrderType.LIMIT,
      STOP: OrderType.STOP,
      STOP_LIMIT: OrderType.STOP_LIMIT,
    };

    return typeMap[schwabType] || OrderType.MARKET;
  }

  /**
   * Map generic OrderType to Schwab order type.
   */
  private mapToSchwabOrderType(orderType: OrderType): SchwabOrderType {
    const typeMap: Record<OrderType, SchwabOrderType> = {
      [OrderType.MARKET]: SchwabOrderType.MARKET,
      [OrderType.LIMIT]: SchwabOrderType.LIMIT,
      [OrderType.STOP]: SchwabOrderType.LIMIT, // Schwab doesn't have STOP, use LIMIT
      [OrderType.STOP_LIMIT]: SchwabOrderType.LIMIT, // Map to LIMIT
    };

    return typeMap[orderType];
  }

  /**
   * Map Schwab order side string to generic OrderSide enum.
   */
  private mapOrderSide(schwabSide: string): OrderSide {
    const sideMap: Record<string, OrderSide> = {
      BUY: OrderSide.BUY,
      SELL: OrderSide.SELL,
    };

    return sideMap[schwabSide] || OrderSide.BUY;
  }

  /**
   * Map generic OrderSide to Schwab order side.
   */
  private mapToSchwabOrderSide(orderSide: OrderSide): SchwabOrderSide {
    const sideMap: Record<OrderSide, SchwabOrderSide> = {
      [OrderSide.BUY]: SchwabOrderSide.BUY,
      [OrderSide.SELL]: SchwabOrderSide.SELL,
    };

    return sideMap[orderSide];
  }

  async getHistoricalData(
    userId: string,
    symbol: string,
    params?: import('../interfaces/broker.interface').HistoricalDataParams,
  ): Promise<import('../interfaces/broker.interface').BrokerHistoricalData> {
    // Import Schwab types
    const { PeriodType, FrequencyType } = await import('../../schwab/enums/schwab.enum');

    // Map generic params to Schwab params
    const schwabParams: {
      periodType?: import('../../schwab/enums/schwab.enum').PeriodType;
      period?: number;
      frequencyType?: import('../../schwab/enums/schwab.enum').FrequencyType;
      frequency?: number;
      startDate?: number;
      endDate?: number;
    } = {};

    if (params?.periodType) {
      const periodTypeMap: Record<
        import('../interfaces/broker.interface').PeriodType,
        import('../../schwab/enums/schwab.enum').PeriodType
      > = {
        day: PeriodType.DAY,
        week: PeriodType.MONTH, // Schwab doesn't have week, use month
        month: PeriodType.MONTH,
        year: PeriodType.YEAR,
        ytd: PeriodType.YTD,
      };
      schwabParams.periodType = periodTypeMap[params.periodType];
    }

    if (params?.period) {
      schwabParams.period = params.period;
    }

    if (params?.frequencyType) {
      const frequencyTypeMap: Record<
        import('../interfaces/broker.interface').FrequencyType,
        import('../../schwab/enums/schwab.enum').FrequencyType
      > = {
        minute: FrequencyType.MINUTE,
        hour: FrequencyType.MINUTE, // Schwab uses minute with frequency=60
        daily: FrequencyType.DAILY,
        weekly: FrequencyType.WEEKLY,
        monthly: FrequencyType.MONTHLY,
      };
      schwabParams.frequencyType = frequencyTypeMap[params.frequencyType];

      // If hourly requested, use minute frequency with 60
      if (params.frequencyType === 'hour') {
        schwabParams.frequency = 60;
      }
    }

    if (params?.frequency) {
      schwabParams.frequency = params.frequency;
    }

    // Convert Date to Unix timestamp (milliseconds) for Schwab API
    if (params?.startDate) {
      schwabParams.startDate = params.startDate.getTime();
    }

    if (params?.endDate) {
      schwabParams.endDate = params.endDate.getTime();
    }

    const schwabHistory = await this.schwabApiService.getPriceHistory(userId, symbol, schwabParams);

    return {
      symbol: schwabHistory.symbol,
      candles: schwabHistory.candles.map((candle) => ({
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
        timestamp: new Date(candle.datetime), // Convert Unix timestamp to Date
      })),
      isEmpty: schwabHistory.empty,
      provider: BrokerProvider.SCHWAB,
    };
  }
}
