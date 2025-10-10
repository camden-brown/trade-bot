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
} from './interfaces/schwab.interface';

@Injectable()
export class SchwabApiService {
  private readonly logger = new Logger(SchwabApiService.name);
  private readonly httpClient: AxiosInstance;

  constructor(private authService: SchwabAuthService) {
    this.httpClient = axios.create({
      baseURL: 'https://api.schwabapi.com/v1',
      timeout: 30000,
    });

    // Add request interceptor to include access token
    this.httpClient.interceptors.request.use(async (config) => {
      const token = await this.authService.getValidAccessToken();
      config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    // Add response interceptor for error handling
    this.httpClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          this.logger.warn('Token expired, attempting refresh');
          try {
            await this.authService.refreshToken();
            // Retry the request with new token
            const token = await this.authService.getValidAccessToken();
            error.config.headers.Authorization = `Bearer ${token}`;
            return this.httpClient.request(error.config);
          } catch (refreshError) {
            this.logger.error('Failed to refresh token', refreshError);
            throw refreshError;
          }
        }
        return Promise.reject(error);
      },
    );
  }

  /**
   * Get account information
   */
  async getAccounts(): Promise<SchwabAccount[]> {
    try {
      const response = await this.httpClient.get('/accounts');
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

  /**
   * Get account details by account number
   */
  async getAccount(accountNumber: string): Promise<SchwabAccount> {
    try {
      const response = await this.httpClient.get(`/accounts/${accountNumber}`);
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

  /**
   * Get orders for an account
   */
  async getOrders(accountNumber: string): Promise<SchwabOrder[]> {
    try {
      const response = await this.httpClient.get(`/accounts/${accountNumber}/orders`);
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

  /**
   * Get market data for symbols
   */
  async getQuotes(symbols: string[]): Promise<SchwabQuote[]> {
    try {
      const symbolsParam = symbols.join(',');
      const response = await this.httpClient.get(`/quotes?symbols=${symbolsParam}`);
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

  /**
   * Get market data for a single symbol
   */
  async getQuote(symbol: string): Promise<SchwabQuote> {
    try {
      const response = await this.httpClient.get(`/quotes/${symbol}`);
      return response.data as SchwabQuote;
    } catch (error) {
      this.logger.error(`Failed to get quote for symbol: ${symbol}`, error);
      throw error;
    }
  }

  /**
   * Place an order (simplified example)
   */
  async placeOrder(accountNumber: string, orderData: SchwabOrderRequest): Promise<SchwabOrder> {
    try {
      const response = await this.httpClient.post(`/accounts/${accountNumber}/orders`, orderData);
      return response.data as SchwabOrder;
    } catch (error) {
      this.logger.error(`Failed to place order for account ${accountNumber}`, error);
      throw error;
    }
  }
}
