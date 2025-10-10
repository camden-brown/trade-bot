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
}
