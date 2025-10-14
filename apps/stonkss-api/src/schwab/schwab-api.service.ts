import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { SchwabAuthService } from './schwab-auth.service';
import {
  SchwabAccount,
  SchwabOrder,
  SchwabAccountResponse,
  SchwabOrderResponse,
  SchwabQuotesResponse,
  SchwabQuote,
  SchwabOrderRequest,
  SchwabPriceHistory,
  SchwabPriceHistoryParams,
  SchwabMover,
  SchwabOptionChain,
} from './interfaces/schwab.interface';
import {
  MarketIndex,
  MoverDirection,
  MoverChange,
  ContractType,
  OptionRange,
  OptionStrategy,
  ExpirationMonth,
  OptionType,
} from './enums/schwab.enum';

@Injectable()
export class SchwabApiService {
  private readonly logger = new Logger(SchwabApiService.name);
  private readonly httpClient: AxiosInstance;

  constructor(private authService: SchwabAuthService) {
    this.httpClient = axios.create({
      baseURL: 'https://api.schwabapi.com/v1',
      timeout: 30000,
    });
  }

  async getAccounts(userId: string): Promise<SchwabAccount[]> {
    try {
      const token = await this.authService.getValidAccessToken(userId);
      const response = await this.httpClient.get('/accounts', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.map((account: SchwabAccountResponse) => ({
        accountNumber: account.accountNumber,
        accountType: account.accountType,
        balances: {
          cash: account.balances?.cash || 0,
          margin: account.balances?.margin || 0,
          total: account.balances?.total || 0,
        },
      }));
    } catch (error) {
      this.logger.error('Failed to get accounts', error);
      throw error;
    }
  }

  async getAccount(userId: string, accountNumber: string): Promise<SchwabAccount> {
    try {
      const token = await this.authService.getValidAccessToken(userId);
      const response = await this.httpClient.get(`/accounts/${accountNumber}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const account = response.data;
      return {
        accountNumber: account.accountNumber,
        accountType: account.accountType,
        balances: {
          cash: account.balances?.cash || 0,
          margin: account.balances?.margin || 0,
          total: account.balances?.total || 0,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get account ${accountNumber}`, error);
      throw error;
    }
  }

  async getOrders(userId: string, accountNumber: string): Promise<SchwabOrder[]> {
    try {
      const token = await this.authService.getValidAccessToken(userId);
      const response = await this.httpClient.get(`/accounts/${accountNumber}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.map((order: SchwabOrderResponse) => ({
        id: order.id,
        status: order.status,
        symbol: order.symbol,
        quantity: order.quantity,
        price: order.price,
        type: order.type,
        side: order.side,
        createdAt: order.createdAt,
      }));
    } catch (error) {
      this.logger.error(`Failed to get orders for account ${accountNumber}`, error);
      throw error;
    }
  }

  async getQuotes(userId: string, symbols: string[]): Promise<SchwabQuote[]> {
    try {
      const token = await this.authService.getValidAccessToken(userId);
      const symbolsParam = symbols.join(',');
      const response = await this.httpClient.get(`/quotes?symbols=${symbolsParam}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const quotesData = response.data as SchwabQuotesResponse;
      return Object.values(quotesData).map((quote: SchwabQuote) => ({
        symbol: quote.symbol,
        description: quote.description,
        last: quote.last,
        change: quote.change,
        volume: quote.volume,
      }));
    } catch (error) {
      this.logger.error(`Failed to get quotes for symbols: ${symbols.join(', ')}`, error);
      throw error;
    }
  }

  async getQuote(userId: string, symbol: string): Promise<SchwabQuote> {
    try {
      const token = await this.authService.getValidAccessToken(userId);
      const response = await this.httpClient.get(`/quotes/${symbol}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data as SchwabQuote;
    } catch (error) {
      this.logger.error(`Failed to get quote for symbol: ${symbol}`, error);
      throw error;
    }
  }

  async placeOrder(
    userId: string,
    accountNumber: string,
    orderData: SchwabOrderRequest,
  ): Promise<SchwabOrder> {
    try {
      const token = await this.authService.getValidAccessToken(userId);
      const response = await this.httpClient.post(`/accounts/${accountNumber}/orders`, orderData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data as SchwabOrder;
    } catch (error) {
      this.logger.error(`Failed to place order for account ${accountNumber}`, error);
      throw error;
    }
  }

  /**
   * Get historical price data for a symbol
   * Used for technical analysis, backtesting, and chart data
   */
  async getPriceHistory(
    userId: string,
    symbol: string,
    params?: SchwabPriceHistoryParams,
  ): Promise<SchwabPriceHistory> {
    try {
      const token = await this.authService.getValidAccessToken(userId);

      // Build query parameters
      const queryParams: Record<string, string> = {};
      if (params?.periodType) queryParams.periodType = params.periodType;
      if (params?.period) queryParams.period = params.period.toString();
      if (params?.frequencyType) queryParams.frequencyType = params.frequencyType;
      if (params?.frequency) queryParams.frequency = params.frequency.toString();
      if (params?.startDate) queryParams.startDate = params.startDate.toString();
      if (params?.endDate) queryParams.endDate = params.endDate.toString();
      if (params?.needExtendedHoursData !== undefined) {
        queryParams.needExtendedHoursData = params.needExtendedHoursData.toString();
      }
      if (params?.needPreviousClose !== undefined) {
        queryParams.needPreviousClose = params.needPreviousClose.toString();
      }

      const response = await this.httpClient.get(`/marketdata/${symbol}/pricehistory`, {
        headers: { Authorization: `Bearer ${token}` },
        params: queryParams,
      });

      this.logger.log(`Retrieved ${response.data.candles?.length || 0} candles for ${symbol}`);

      return response.data as SchwabPriceHistory;
    } catch (error) {
      this.logger.error(`Failed to get price history for symbol: ${symbol}`, error);
      throw error;
    }
  }

  /**
   * Get market movers (top gainers, losers, most active)
   */
  async getMovers(
    userId: string,
    index: MarketIndex,
    direction: MoverDirection = MoverDirection.UP,
    change: MoverChange = MoverChange.PERCENT,
  ): Promise<SchwabMover[]> {
    try {
      const token = await this.authService.getValidAccessToken(userId);

      const response = await this.httpClient.get(`/marketdata/${index}/movers`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { direction, change },
      });

      this.logger.log(`Retrieved ${response.data.length} movers for ${index}`);

      return response.data as SchwabMover[];
    } catch (error) {
      this.logger.error(`Failed to get movers for index: ${index}`, error);
      throw error;
    }
  }

  /**
   * Get option chain data for a symbol
   */
  async getOptionChain(
    userId: string,
    symbol: string,
    params?: {
      contractType?: ContractType;
      strikeCount?: number;
      includeQuotes?: boolean;
      strategy?: OptionStrategy;
      interval?: number;
      strike?: number;
      range?: OptionRange;
      fromDate?: string; // yyyy-MM-dd
      toDate?: string; // yyyy-MM-dd
      volatility?: number;
      underlyingPrice?: number;
      interestRate?: number;
      daysToExpiration?: number;
      expMonth?: ExpirationMonth;
      optionType?: OptionType;
    },
  ): Promise<SchwabOptionChain> {
    try {
      const token = await this.authService.getValidAccessToken(userId);

      // Build query parameters
      const queryParams: Record<string, string> = { symbol };
      if (params?.contractType) queryParams.contractType = params.contractType;
      if (params?.strikeCount) queryParams.strikeCount = params.strikeCount.toString();
      if (params?.includeQuotes !== undefined) {
        queryParams.includeQuotes = params.includeQuotes.toString();
      }
      if (params?.strategy) queryParams.strategy = params.strategy;
      if (params?.interval) queryParams.interval = params.interval.toString();
      if (params?.strike) queryParams.strike = params.strike.toString();
      if (params?.range) queryParams.range = params.range;
      if (params?.fromDate) queryParams.fromDate = params.fromDate;
      if (params?.toDate) queryParams.toDate = params.toDate;
      if (params?.volatility) queryParams.volatility = params.volatility.toString();
      if (params?.underlyingPrice) queryParams.underlyingPrice = params.underlyingPrice.toString();
      if (params?.interestRate) queryParams.interestRate = params.interestRate.toString();
      if (params?.daysToExpiration) {
        queryParams.daysToExpiration = params.daysToExpiration.toString();
      }
      if (params?.expMonth) queryParams.expMonth = params.expMonth;
      if (params?.optionType) queryParams.optionType = params.optionType;

      const response = await this.httpClient.get('/marketdata/chains', {
        headers: { Authorization: `Bearer ${token}` },
        params: queryParams,
      });

      this.logger.log(`Retrieved option chain for ${symbol}`);

      return response.data as SchwabOptionChain;
    } catch (error) {
      this.logger.error(`Failed to get option chain for symbol: ${symbol}`, error);
      throw error;
    }
  }
}
