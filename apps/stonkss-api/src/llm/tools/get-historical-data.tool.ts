import { Injectable, Logger } from '@nestjs/common';
import {
  LLMTool,
  LLMToolSchema,
  LLMToolResult,
  LLMToolContext,
  GetHistoricalDataParams,
  HistoricalDataResult,
} from '../interfaces/llm-tool.interface';
import { PriceData } from '../../strategy/technical-analysis/interfaces/indicator-types.interface';
import { AlpacaApiService } from '../../alpaca/alpaca-api.service';
import { AlpacaTimeframe, AlpacaHistoricalData } from '../../alpaca/interfaces/alpaca.interface';

/**
 * Tool for fetching historical market data
 *
 * Provides LLMs with access to historical price data (OHLCV) for technical analysis
 * and market research. Supports multiple timeframes and broker providers.
 */
@Injectable()
export class GetHistoricalDataTool
  implements LLMTool<GetHistoricalDataParams, HistoricalDataResult>
{
  private readonly logger = new Logger(GetHistoricalDataTool.name);

  readonly schema: LLMToolSchema = {
    name: 'getHistoricalData',
    description:
      'Fetch historical price data (OHLCV bars) for a given symbol and timeframe. Useful for technical analysis, trend analysis, and market research.',
    parameters: {
      symbol: {
        type: 'string',
        description: 'Stock symbol to fetch data for (e.g., "AAPL", "MSFT", "SPY")',
        required: true,
      },
      timeframe: {
        type: 'string',
        description: 'Time interval for each bar/candle',
        enum: [
          '1Min',
          '5Min',
          '15Min',
          '30Min',
          '1Hour',
          '2Hour',
          '4Hour',
          '1Day',
          '1Week',
          '1Month',
        ],
        required: true,
      },
      period: {
        type: 'number',
        description:
          'Number of bars to fetch (e.g., 100 for last 100 bars). Cannot be used with startDate/endDate.',
        minimum: 1,
        maximum: 10000,
      },
      startDate: {
        type: 'string',
        description:
          'Start date for historical data in ISO 8601 format (e.g., "2024-01-01T00:00:00Z"). Cannot be used with period.',
        format: 'date-time',
      },
      endDate: {
        type: 'string',
        description:
          'End date for historical data in ISO 8601 format (e.g., "2024-12-31T23:59:59Z"). Must be used with startDate.',
        format: 'date-time',
      },
      // Removed brokerProvider - this tool is Alpaca-optimized for best performance
    },
    requiredParameters: ['symbol', 'timeframe'],
  };

  constructor(private readonly alpacaService: AlpacaApiService) {}

  async execute(
    params: GetHistoricalDataParams,
    context: LLMToolContext,
  ): Promise<LLMToolResult<HistoricalDataResult>> {
    const startTime = Date.now();

    try {
      this.logger.debug(`Fetching historical data for ${params.symbol} (${params.timeframe})`, {
        userId: context.userId,
        symbol: params.symbol,
        timeframe: params.timeframe,
        period: params.period,
      });

      const validation = this.validateParameters(params);
      if (!validation.valid) {
        return this.createValidationErrorResult(validation.message!);
      }

      const historicalData = await this.fetchFromAlpaca(params, context);
      const dataSource = 'ALPACA';

      const result: HistoricalDataResult = {
        symbol: params.symbol.toUpperCase(),
        timeframe: params.timeframe,
        bars: historicalData,
        totalBars: historicalData.length,
        dataSource,
        fromCache: false, // TODO: Implement caching
      };

      this.logger.log(`Successfully fetched ${historicalData.length} bars for ${params.symbol}`, {
        userId: context.userId,
        symbol: params.symbol,
        timeframe: params.timeframe,
        barsCount: historicalData.length,
      });

      return {
        success: true,
        data: result,
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource,
          cacheHit: false,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      this.logger.error(`Failed to fetch historical data for ${params.symbol}: ${errorMessage}`, {
        userId: context.userId,
        symbol: params.symbol,
        error: errorMessage,
      });

      return {
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: `Failed to fetch historical data: ${errorMessage}`,
          details: error instanceof Error ? error.stack : undefined,
        },
        metadata: {
          executionTimeMs: Date.now() - startTime,
        },
      };
    }
  }

  private validateParameters(params: GetHistoricalDataParams): {
    valid: boolean;
    message?: string;
  } {
    // Check if both period and date range are provided
    if (params.period && (params.startDate || params.endDate)) {
      return {
        valid: false,
        message:
          'Cannot specify both period and date range (startDate/endDate). Use either period for recent data or startDate/endDate for specific date range.',
      };
    }

    // Check if endDate is provided without startDate
    if (params.endDate && !params.startDate) {
      return {
        valid: false,
        message: 'endDate requires startDate to be specified.',
      };
    }

    // Validate date formats if provided
    if (params.startDate && !this.isValidISODate(params.startDate)) {
      return {
        valid: false,
        message: 'startDate must be in ISO 8601 format (e.g., "2024-01-01T00:00:00Z").',
      };
    }

    if (params.endDate && !this.isValidISODate(params.endDate)) {
      return {
        valid: false,
        message: 'endDate must be in ISO 8601 format (e.g., "2024-12-31T23:59:59Z").',
      };
    }

    // Validate symbol format (basic check)
    if (!params.symbol || params.symbol.length === 0 || params.symbol.length > 10) {
      return {
        valid: false,
        message: 'Symbol must be a non-empty string with maximum 10 characters.',
      };
    }

    return { valid: true };
  }

  private isValidISODate(dateString: string): boolean {
    try {
      const date = new Date(dateString);
      return !isNaN(date.getTime()) && dateString.includes('T');
    } catch {
      return false;
    }
  }

  private async fetchFromAlpaca(
    params: GetHistoricalDataParams,
    context: LLMToolContext,
  ): Promise<PriceData[]> {
    // Convert MarketTimeframe enum to AlpacaTimeframe
    const alpacaTimeframe = params.timeframe as AlpacaTimeframe;

    if (params.period) {
      // Fetch recent data by period
      const response = await this.alpacaService.getRecentHistoricalData(
        context.userId,
        params.symbol,
        alpacaTimeframe,
        params.period,
      );
      return this.convertAlpacaHistoricalDataToPriceData(response);
    } else if (params.startDate && params.endDate) {
      // Fetch data by date range
      const startDate = new Date(params.startDate);
      const endDate = new Date(params.endDate);
      const response = await this.alpacaService.getHistoricalDataByDateRange(
        context.userId,
        params.symbol,
        alpacaTimeframe,
        startDate,
        endDate,
      );
      return this.convertAlpacaHistoricalDataToPriceData(response);
    } else {
      // Default to recent 100 bars
      const response = await this.alpacaService.getRecentHistoricalData(
        context.userId,
        params.symbol,
        alpacaTimeframe,
        100,
      );
      return this.convertAlpacaHistoricalDataToPriceData(response);
    }
  }

  private createValidationErrorResult(message: string): LLMToolResult<HistoricalDataResult> {
    return {
      success: false,
      error: {
        code: 'INVALID_PARAMETERS',
        message,
      },
    };
  }

  private convertAlpacaHistoricalDataToPriceData(
    historicalData: AlpacaHistoricalData,
  ): PriceData[] {
    const result: PriceData[] = [];

    for (let i = 0; i < historicalData.timestamps.length; i++) {
      result.push({
        timestamp: historicalData.timestamps[i],
        open: historicalData.open[i],
        high: historicalData.high[i],
        low: historicalData.low[i],
        close: historicalData.close[i],
        volume: historicalData.volume[i],
      });
    }

    return result;
  }
}
