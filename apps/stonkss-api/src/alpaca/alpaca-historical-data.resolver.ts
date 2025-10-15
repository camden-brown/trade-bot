import { Resolver, Query, Args } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { AlpacaApiService } from './alpaca-api.service';
import { AlpacaTimeframe } from './interfaces/alpaca.interface';
import {
  AlpacaHistoricalDataType,
  AlpacaHistoricalBarsInput,
} from './dto/alpaca-historical-data.input';

/**
 * GraphQL resolver for Alpaca historical market data.
 * Provides access to OHLCV data for technical analysis.
 */
@Resolver()
export class AlpacaHistoricalDataResolver {
  private readonly logger = new Logger(AlpacaHistoricalDataResolver.name);

  constructor(private readonly alpacaApiService: AlpacaApiService) {}

  /**
   * Get historical market data formatted for technical analysis.
   * Returns arrays of OHLCV data suitable for indicator calculation.
   */
  @Query(() => AlpacaHistoricalDataType, {
    description: 'Get historical market data formatted for technical analysis (RSI, MACD, etc.)',
  })
  async alpacaHistoricalData(
    @Args('userId') userId: string,
    @Args('input') input: AlpacaHistoricalBarsInput,
  ): Promise<AlpacaHistoricalDataType> {
    const data = await this.alpacaApiService.getHistoricalDataForAnalysis(userId, {
      symbol: input.symbol,
      timeframe: input.timeframe,
      start: input.start,
      end: input.end,
      limit: input.limit,
      adjustment: input.adjustment as 'raw' | 'split' | 'dividend' | 'all' | undefined,
      feed: input.feed as 'iex' | 'sip' | undefined,
    });

    return {
      symbol: data.symbol,
      timeframe: data.timeframe,
      timestamps: data.timestamps.map((d) => d.toISOString()),
      open: data.open,
      high: data.high,
      low: data.low,
      close: data.close,
      volume: data.volume,
      barCount: data.barCount,
    };
  }

  /**
   * Get recent historical data (convenience query).
   * Fetches the last N bars for a symbol.
   */
  @Query(() => AlpacaHistoricalDataType, {
    description: 'Get recent historical data (last N bars)',
  })
  async alpacaRecentData(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
    @Args('timeframe') timeframe: string,
    @Args('barCount', { defaultValue: 100 }) barCount: number,
  ): Promise<AlpacaHistoricalDataType> {
    const data = await this.alpacaApiService.getRecentHistoricalData(
      userId,
      symbol,
      timeframe as AlpacaTimeframe,
      barCount,
    );

    return {
      symbol: data.symbol,
      timeframe: data.timeframe,
      timestamps: data.timestamps.map((d) => d.toISOString()),
      open: data.open,
      high: data.high,
      low: data.low,
      close: data.close,
      volume: data.volume,
      barCount: data.barCount,
    };
  }

  /**
   * Get historical data for a specific date range.
   */
  @Query(() => AlpacaHistoricalDataType, {
    description: 'Get historical data for a date range',
  })
  async alpacaDataByDateRange(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
    @Args('timeframe') timeframe: string,
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
  ): Promise<AlpacaHistoricalDataType> {
    const data = await this.alpacaApiService.getHistoricalDataByDateRange(
      userId,
      symbol,
      timeframe as AlpacaTimeframe,
      new Date(startDate),
      new Date(endDate),
    );

    return {
      symbol: data.symbol,
      timeframe: data.timeframe,
      timestamps: data.timestamps.map((d) => d.toISOString()),
      open: data.open,
      high: data.high,
      low: data.low,
      close: data.close,
      volume: data.volume,
      barCount: data.barCount,
    };
  }
}
