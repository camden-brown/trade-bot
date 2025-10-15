import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import {
  AlpacaAccount,
  AlpacaOrder,
  AlpacaPosition,
  AlpacaSnapshot,
  AlpacaBarsResponse,
  AlpacaPlaceOrderParams,
  AlpacaHistoricalBarsParams,
  AlpacaHistoricalData,
  AlpacaTimeframe,
} from './interfaces/alpaca.interface';
import {
  AlpacaCredentials,
  AlpacaCredentialsHelper,
} from './interfaces/alpaca-credentials.interface';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { OAuthProvider } from '../oauth/enums/oauth-provider.enum';

/**
 * Alpaca API Service
 *
 * Handles all direct API communication with Alpaca Markets API.
 * Supports both paper trading and live trading environments.
 *
 * API Documentation: https://alpaca.markets/docs/api-references/trading-api/
 */
@Injectable()
export class AlpacaApiService {
  private readonly logger = new Logger(AlpacaApiService.name);

  // API endpoints
  private readonly paperTradingUrl = 'https://paper-api.alpaca.markets';
  private readonly liveTradingUrl = 'https://api.alpaca.markets';
  private readonly dataUrl = 'https://data.alpaca.markets';

  constructor(
    private readonly httpService: HttpService,
    @InjectRepository(UserApiKey)
    private readonly userApiKeyRepository: Repository<UserApiKey>,
  ) {}

  /**
   * Get API base URL based on credentials.
   */
  private getTradingUrl(isPaper: boolean): string {
    return isPaper ? this.paperTradingUrl : this.liveTradingUrl;
  }

  /**
   * Get Alpaca API credentials from database for a user.
   * Credentials are stored as encrypted JSON in the UserApiKey table.
   */
  private async getCredentials(userId: string): Promise<AlpacaCredentials> {
    const userApiKey = await this.userApiKeyRepository.findOne({
      where: {
        userId,
        provider: OAuthProvider.ALPACA,
      },
    });

    if (!userApiKey) {
      throw new UnauthorizedException(
        `Alpaca API credentials not found for user ${userId}. Please add your Alpaca API keys first.`,
      );
    }

    try {
      const credentials = AlpacaCredentialsHelper.deserialize(userApiKey.apiKey);

      if (!AlpacaCredentialsHelper.isValid(credentials)) {
        throw new Error('Invalid credentials format');
      }

      return credentials;
    } catch (error) {
      this.logger.error(`Failed to parse Alpaca credentials for user ${userId}`, error);
      throw new UnauthorizedException(`Invalid Alpaca credentials format for user ${userId}`);
    }
  }

  /**
   * Create authorization headers for Alpaca API.
   */
  private async getHeaders(userId: string): Promise<Record<string, string>> {
    const credentials = await this.getCredentials(userId);

    return {
      'APCA-API-KEY-ID': credentials.apiKeyId,
      'APCA-API-SECRET-KEY': credentials.apiSecret,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Get account information.
   * @param userId - User identifier
   * @returns Account details including balances and buying power
   */
  async getAccount(userId: string): Promise<AlpacaAccount> {
    try {
      const credentials = await this.getCredentials(userId);
      const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/account`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca account for user ${userId}`);

      const response = await firstValueFrom(this.httpService.get<AlpacaAccount>(url, { headers }));

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca account for user ${userId}`, error);
      throw error;
    }
  }

  /**
   * Get all orders for the account.
   * @param userId - User identifier
   * @param status - Filter by order status (open, closed, all)
   * @param limit - Maximum number of orders to return
   * @returns Array of orders
   */
  async getOrders(
    userId: string,
    status: 'open' | 'closed' | 'all' = 'all',
    limit = 100,
  ): Promise<AlpacaOrder[]> {
    try {
      const credentials = await this.getCredentials(userId);
      const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/orders`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca orders for user ${userId} (status: ${status})`);

      const response = await firstValueFrom(
        this.httpService.get<AlpacaOrder[]>(url, {
          headers,
          params: { status, limit },
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca orders for user ${userId}`, error);
      throw error;
    }
  }

  /**
   * Place an order.
   * @param userId - User identifier
   * @param params - Order parameters
   * @returns Created order
   */
  async placeOrder(userId: string, params: AlpacaPlaceOrderParams): Promise<AlpacaOrder> {
    try {
      const credentials = await this.getCredentials(userId);
      const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/orders`;
      const headers = await this.getHeaders(userId);

      this.logger.log(
        `Placing Alpaca order for user ${userId}: ${params.side} ${params.qty} ${params.symbol}`,
      );

      const response = await firstValueFrom(
        this.httpService.post<AlpacaOrder>(url, params, { headers }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to place Alpaca order for user ${userId}`, error);
      throw error;
    }
  }

  /**
   * Get all positions for the account.
   * @param userId - User identifier
   * @returns Array of positions
   */
  async getPositions(userId: string): Promise<AlpacaPosition[]> {
    try {
      const credentials = await this.getCredentials(userId);
      const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/positions`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca positions for user ${userId}`);

      const response = await firstValueFrom(
        this.httpService.get<AlpacaPosition[]>(url, { headers }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca positions for user ${userId}`, error);
      throw error;
    }
  }

  /**
   * Get latest quote and trade for a symbol.
   * @param userId - User identifier
   * @param symbol - Trading symbol (e.g., 'AAPL')
   * @returns Snapshot with latest trade and quote data
   */
  async getSnapshot(userId: string, symbol: string): Promise<AlpacaSnapshot> {
    try {
      const url = `${this.dataUrl}/v2/stocks/${symbol}/snapshot`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca snapshot for ${symbol}`);

      const response = await firstValueFrom(this.httpService.get<AlpacaSnapshot>(url, { headers }));

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca snapshot for ${symbol}`, error);
      throw error;
    }
  }

  /**
   * Get multiple snapshots at once.
   * @param userId - User identifier
   * @param symbols - Array of trading symbols
   * @returns Map of symbol to snapshot data
   */
  async getSnapshots(userId: string, symbols: string[]): Promise<Record<string, AlpacaSnapshot>> {
    try {
      const url = `${this.dataUrl}/v2/stocks/snapshots`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca snapshots for ${symbols.length} symbols`);

      const response = await firstValueFrom(
        this.httpService.get<Record<string, AlpacaSnapshot>>(url, {
          headers,
          params: { symbols: symbols.join(',') },
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca snapshots`, error);
      throw error;
    }
  }

  /**
   * Get historical bars (candlesticks) for a symbol.
   * @param userId - User identifier
   * @param symbol - Trading symbol
   * @param timeframe - Bar timeframe (1Min, 5Min, 1Hour, 1Day, etc.)
   * @param start - Start date (ISO 8601 format)
   * @param end - End date (ISO 8601 format)
   * @param limit - Maximum number of bars to return
   * @returns Historical bar data
   */
  async getBars(
    userId: string,
    symbol: string,
    timeframe: string,
    start?: string,
    end?: string,
    limit = 1000,
  ): Promise<AlpacaBarsResponse> {
    try {
      const url = `${this.dataUrl}/v2/stocks/bars`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca bars for ${symbol} (${timeframe})`);

      const params: Record<string, string | number> = {
        symbols: symbol,
        timeframe,
        limit,
      };

      if (start) params.start = start;
      if (end) params.end = end;

      const response = await firstValueFrom(
        this.httpService.get<AlpacaBarsResponse>(url, { headers, params }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca bars for ${symbol}`, error);
      throw error;
    }
  }

  /**
   * Get historical bars with advanced parameters.
   * @param userId - User identifier
   * @param params - Historical bars parameters
   * @returns Historical bar data
   */
  async getHistoricalBars(
    userId: string,
    params: AlpacaHistoricalBarsParams,
  ): Promise<AlpacaBarsResponse> {
    try {
      const url = `${this.dataUrl}/v2/stocks/bars`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Fetching Alpaca historical bars for ${params.symbol} (${params.timeframe})`);

      const queryParams: Record<string, string | number> = {
        symbols: params.symbol,
        timeframe: params.timeframe,
        limit: params.limit ?? 1000,
      };

      if (params.start) queryParams.start = params.start;
      if (params.end) queryParams.end = params.end;
      if (params.adjustment) queryParams.adjustment = params.adjustment;
      if (params.feed) queryParams.feed = params.feed;
      if (params.sort) queryParams.sort = params.sort;

      const response = await firstValueFrom(
        this.httpService.get<AlpacaBarsResponse>(url, { headers, params: queryParams }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch Alpaca historical bars for ${params.symbol}`, error);
      throw error;
    }
  }

  /**
   * Get historical data formatted for technical analysis (e.g., RSI calculation).
   * Returns arrays of OHLCV data that can be directly used by indicator libraries.
   * @param userId - User identifier
   * @param params - Historical bars parameters
   * @returns Formatted historical data with arrays suitable for technical indicators
   */
  async getHistoricalDataForAnalysis(
    userId: string,
    params: AlpacaHistoricalBarsParams,
  ): Promise<AlpacaHistoricalData> {
    try {
      const barsResponse = await this.getHistoricalBars(userId, params);
      const bars = barsResponse.bars[params.symbol];

      if (!bars || bars.length === 0) {
        throw new Error(`No historical data found for ${params.symbol}`);
      }

      // Transform bars into arrays for technical analysis
      const historicalData: AlpacaHistoricalData = {
        symbol: params.symbol,
        timeframe: params.timeframe,
        timestamps: bars.map((bar) => new Date(bar.t)),
        open: bars.map((bar) => bar.o),
        high: bars.map((bar) => bar.h),
        low: bars.map((bar) => bar.l),
        close: bars.map((bar) => bar.c),
        volume: bars.map((bar) => bar.v),
        barCount: bars.length,
      };

      this.logger.log(
        `Transformed ${historicalData.barCount} bars for ${params.symbol} into analysis format`,
      );

      return historicalData;
    } catch (error) {
      this.logger.error(`Failed to get historical data for analysis: ${params.symbol}`, error);
      throw error;
    }
  }

  /**
   * Get recent historical data for a symbol.
   * Convenience method that fetches the last N bars.
   * @param userId - User identifier
   * @param symbol - Trading symbol
   * @param timeframe - Bar timeframe
   * @param barCount - Number of bars to fetch (default: 100)
   * @returns Historical data for analysis
   */
  async getRecentHistoricalData(
    userId: string,
    symbol: string,
    timeframe: AlpacaTimeframe,
    barCount = 100,
  ): Promise<AlpacaHistoricalData> {
    return this.getHistoricalDataForAnalysis(userId, {
      symbol,
      timeframe,
      limit: barCount,
      sort: 'desc', // Get most recent first, then we'll reverse it
    });
  }

  /**
   * Get historical data within a specific date range.
   * @param userId - User identifier
   * @param symbol - Trading symbol
   * @param timeframe - Bar timeframe
   * @param startDate - Start date (ISO 8601 format or Date object)
   * @param endDate - End date (ISO 8601 format or Date object)
   * @returns Historical data for analysis
   */
  async getHistoricalDataByDateRange(
    userId: string,
    symbol: string,
    timeframe: AlpacaTimeframe,
    startDate: string | Date,
    endDate: string | Date,
  ): Promise<AlpacaHistoricalData> {
    const start = typeof startDate === 'string' ? startDate : startDate.toISOString();
    const end = typeof endDate === 'string' ? endDate : endDate.toISOString();

    return this.getHistoricalDataForAnalysis(userId, {
      symbol,
      timeframe,
      start,
      end,
      limit: 10000, // Maximum allowed by Alpaca
    });
  }

  /**
   * Cancel an order.
   * @param userId - User identifier
   * @param orderId - Order ID to cancel
   */
  async cancelOrder(userId: string, orderId: string): Promise<void> {
    try {
      const credentials = await this.getCredentials(userId);
      const url = `${this.getTradingUrl(credentials.isPaper ?? true)}/v2/orders/${orderId}`;
      const headers = await this.getHeaders(userId);

      this.logger.log(`Cancelling Alpaca order ${orderId} for user ${userId}`);

      await firstValueFrom(this.httpService.delete(url, { headers }));
    } catch (error) {
      this.logger.error(`Failed to cancel Alpaca order ${orderId}`, error);
      throw error;
    }
  }

  /**
   * Check if user has valid Alpaca credentials.
   * @param userId - User identifier
   * @returns True if authenticated
   */
  async isAuthenticated(userId: string): Promise<boolean> {
    try {
      await this.getAccount(userId);
      return true;
    } catch (error) {
      return false;
    }
  }
}
