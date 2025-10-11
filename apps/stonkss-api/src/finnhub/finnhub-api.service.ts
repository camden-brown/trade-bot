import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { FinnhubQuote, FinnhubQuoteResponse } from './interfaces/finnhub.interface';

/**
 * Service for interacting with Finnhub API for market data.
 * Requires user's Finnhub API key for requests.
 */
@Injectable()
export class FinnhubApiService {
  private readonly logger = new Logger(FinnhubApiService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Get real-time quote for a stock symbol
   */
  async getQuote(symbol: string, apiKey: string): Promise<FinnhubQuoteResponse> {
    try {
      const url = `https://finnhub.io/api/v1/quote`;
      const response = await firstValueFrom(
        this.httpService.get<FinnhubQuote>(url, {
          params: {
            symbol: symbol.toUpperCase(),
            token: apiKey,
          },
        }),
      );

      const data = response.data;
      const change = data.c - data.pc;
      const changePercent = (change / data.pc) * 100;

      this.logger.log(`Fetched quote for ${symbol}: $${data.c}`);

      return {
        symbol: symbol.toUpperCase(),
        currentPrice: data.c,
        high: data.h,
        low: data.l,
        open: data.o,
        previousClose: data.pc,
        change: parseFloat(change.toFixed(2)),
        changePercent: parseFloat(changePercent.toFixed(2)),
        timestamp: data.t,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to fetch quote for ${symbol}`, errorMessage);
      throw new Error(`Failed to fetch quote for ${symbol}`);
    }
  }

  /**
   * Validate Finnhub API key by making a test request
   */
  async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      await this.getQuote('AAPL', apiKey);
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error('Invalid Finnhub API key', errorMessage);
      return false;
    }
  }
}
