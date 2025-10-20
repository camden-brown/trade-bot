import { Injectable, Logger } from '@nestjs/common';
import { AlpacaApiService } from '../../alpaca/alpaca-api.service';
import {
  AlpacaSnapshot,
  AlpacaPosition,
  AlpacaOrder,
  AlpacaAccount,
} from '../../alpaca/interfaces/alpaca.interface';
import {
  LLMTool,
  LLMToolSchema,
  LLMToolResult,
  LLMToolContext,
} from '../interfaces/llm-tool.interface';

/**
 * Alpaca Market Data Tool - Direct Alpaca API access for optimal performance
 *
 * This tool provides direct access to Alpaca's market data APIs without
 * abstraction layers, ensuring maximum performance and full feature access.
 */

export interface AlpacaMarketDataParams {
  symbols: string[];
  includeQuotes?: boolean;
  includePositions?: boolean;
  includeOrders?: boolean;
  includeAccount?: boolean;
}

export interface AlpacaMarketDataResult {
  quotes?: AlpacaSnapshot[];
  positions?: AlpacaPosition[];
  orders?: AlpacaOrder[];
  account?: AlpacaAccount;
  marketStatus: {
    isOpen: boolean;
    nextOpen?: Date;
    nextClose?: Date;
  };
  timestamp: Date;
}

@Injectable()
export class AlpacaMarketDataTool
  implements LLMTool<AlpacaMarketDataParams, AlpacaMarketDataResult>
{
  private readonly logger = new Logger(AlpacaMarketDataTool.name);

  readonly schema: LLMToolSchema = {
    name: 'alpaca_market_data',
    description:
      'Get comprehensive market data from Alpaca: quotes, positions, orders, and account info. Optimized for trading decisions and portfolio analysis.',
    parameters: {
      symbols: {
        type: 'array',
        description: 'Stock symbols to get market data for (e.g., ["AAPL", "TSLA", "NVDA"])',
        items: {
          type: 'string',
          description: 'Stock symbol (e.g., "AAPL")',
        },
      },
      includeQuotes: {
        type: 'boolean',
        description: 'Include real-time quotes and market data (default: true)',
      },
      includePositions: {
        type: 'boolean',
        description: 'Include current portfolio positions (default: true)',
      },
      includeOrders: {
        type: 'boolean',
        description: 'Include current open orders (default: true)',
      },
      includeAccount: {
        type: 'boolean',
        description: 'Include account balance and info (default: true)',
      },
    },
    requiredParameters: ['symbols'],
  };

  constructor(private readonly alpacaService: AlpacaApiService) {}

  async execute(
    params: AlpacaMarketDataParams,
    context: LLMToolContext,
  ): Promise<LLMToolResult<AlpacaMarketDataResult>> {
    try {
      this.logger.debug(`Fetching Alpaca market data`, {
        userId: context.userId,
        symbols: params.symbols,
      });

      const result: AlpacaMarketDataResult = {
        marketStatus: this.getMarketStatus(),
        timestamp: new Date(),
      };

      // Get quotes using Alpaca's snapshot API
      if (params.includeQuotes !== false && params.symbols.length > 0) {
        const snapshots = await this.alpacaService.getSnapshots(context.userId, params.symbols);
        result.quotes = Object.values(snapshots); // Convert Record<string, AlpacaSnapshot> to AlpacaSnapshot[]
      }

      // Get positions directly from Alpaca
      if (params.includePositions !== false) {
        result.positions = await this.alpacaService.getPositions(context.userId);
      }

      // Get orders directly from Alpaca
      if (params.includeOrders !== false) {
        result.orders = await this.alpacaService.getOrders(context.userId);
      }

      // Get account directly from Alpaca
      if (params.includeAccount !== false) {
        result.account = await this.alpacaService.getAccount(context.userId);
      }

      this.logger.log(`Successfully retrieved Alpaca market data`, {
        userId: context.userId,
        symbolsCount: params.symbols.length,
        quotesCount: result.quotes?.length || 0,
        positionsCount: result.positions?.length || 0,
        ordersCount: result.orders?.length || 0,
        hasAccount: !!result.account,
      });

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      this.logger.error(`Failed to get Alpaca market data`, {
        userId: context.userId,
        error: error instanceof Error ? error.message : 'Unknown error',
        symbols: params.symbols,
      });

      return {
        success: false,
        error: {
          code: 'ALPACA_MARKET_DATA_ERROR',
          message: `Failed to retrieve market data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      };
    }
  }

  private getMarketStatus() {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const currentTime = now.getHours() * 100 + now.getMinutes(); // HHMM format

    // Market hours: Monday-Friday, 9:30 AM - 4:00 PM ET
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const isMarketHours = currentTime >= 930 && currentTime <= 1600;

    return {
      isOpen: isWeekday && isMarketHours,
    };
  }
}
