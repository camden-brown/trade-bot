import { Injectable, Logger } from '@nestjs/common';
import {
  LLMTool,
  LLMToolSchema,
  LLMToolResult,
  LLMToolContext,
  GetMarketContextParams,
  MarketContextResult,
} from '../interfaces/llm-tool.interface';
import { AlpacaApiService } from '../../alpaca/alpaca-api.service';

interface IncludeFlags {
  quotes: boolean;
  positions: boolean;
  orders: boolean;
  account: boolean;
}

/**
 * Tool for getting comprehensive market context using native Alpaca data structures.
 * 
 * Optimized for maximum performance by using Alpaca types directly and avoiding
 * unnecessary data transformations. Self-documenting through method abstraction.
 */
@Injectable()
export class GetMarketContextTool implements LLMTool<GetMarketContextParams, MarketContextResult> {
  private readonly logger = new Logger(GetMarketContextTool.name);

  readonly schema: LLMToolSchema = {
    name: 'getMarketContext',
    description:
      'Get comprehensive market context including current quotes, positions, orders, account info, and market status. Uses native Alpaca data structures for optimal performance.',
    parameters: {
      symbols: {
        type: 'array',
        description: 'Array of stock symbols to get quotes for (e.g., ["AAPL", "MSFT", "SPY"])',
        items: {
          type: 'string',
          description: 'Stock symbol',
        },
        required: true,
      },
      includeQuotes: {
        type: 'boolean',
        description: 'Include current market quotes for the specified symbols (default: true)',
      },
      includePositions: {
        type: 'boolean',
        description: 'Include current positions in the account (default: true)',
      },
      includeOrders: {
        type: 'boolean',
        description: 'Include current open orders (default: true)',
      },
      includeAccountBalance: {
        type: 'boolean',
        description: 'Include account balance information (default: true)',
      },
    },
    requiredParameters: ['symbols'],
  };

  constructor(private readonly alpacaService: AlpacaApiService) {}

  async execute(
    params: GetMarketContextParams,
    context: LLMToolContext,
  ): Promise<LLMToolResult<MarketContextResult>> {
    const startTime = Date.now();

    try {
      this.logExecutionStart(params, context);

      const validation = this.validateParameters(params);
      if (!validation.valid) {
        return this.createValidationErrorResult(validation.message!);
      }

      const includeFlags = this.determineIncludeFlags(params);
      const result = this.initializeEmptyResult();

      await this.populateMarketData(result, params, context, includeFlags);
      
      this.finalizeResult(result);
      
      this.logSuccessfulExecution(result, context, params);

      return this.createSuccessResult(result, startTime);
    } catch (error) {
      return this.createErrorResult(error, context, params, startTime);
    }
  }

  private logExecutionStart(params: GetMarketContextParams, context: LLMToolContext): void {
    this.logger.debug(`Getting market context for symbols: ${params.symbols.join(', ')}`, {
      userId: context.userId,
      symbols: params.symbols,
      includeQuotes: params.includeQuotes,
      includePositions: params.includePositions,
      includeOrders: params.includeOrders,
      includeAccountBalance: params.includeAccountBalance,
    });
  }

  private createValidationErrorResult(message: string): LLMToolResult<MarketContextResult> {
    return {
      success: false,
      error: {
        code: 'INVALID_PARAMETERS',
        message,
      },
    };
  }

  private determineIncludeFlags(params: GetMarketContextParams): IncludeFlags {
    return {
      quotes: params.includeQuotes !== false,
      positions: params.includePositions !== false,
      orders: params.includeOrders !== false,
      account: params.includeAccountBalance !== false,
    };
  }

  private initializeEmptyResult(): MarketContextResult {
    return {
      marketStatus: {
        isOpen: false,
        timezone: 'America/New_York',
      },
      contextTimestamp: new Date(),
    };
  }

  private async populateMarketData(
    result: MarketContextResult,
    params: GetMarketContextParams,
    context: LLMToolContext,
    flags: IncludeFlags,
  ): Promise<void> {
    if (flags.quotes && this.hasSymbolsToProcess(params.symbols)) {
      result.quotes = await this.fetchQuotesWithErrorHandling(params.symbols, context);
    }

    if (flags.positions) {
      result.positions = await this.fetchPositionsWithErrorHandling(context);
    }

    if (flags.orders) {
      result.orders = await this.fetchOrdersWithErrorHandling(context);
    }

    if (flags.account) {
      result.account = await this.fetchAccountWithErrorHandling(context);
    }
  }

  private hasSymbolsToProcess(symbols: string[]): boolean {
    return symbols.length > 0;
  }

  private async fetchQuotesWithErrorHandling(symbols: string[], context: LLMToolContext) {
    try {
      const snapshots = await this.alpacaService.getSnapshots(context.userId, symbols);
      return Object.values(snapshots);
    } catch (error) {
      this.logDataFetchWarning('quotes', error);
      return undefined;
    }
  }

  private async fetchPositionsWithErrorHandling(context: LLMToolContext) {
    try {
      return await this.alpacaService.getPositions(context.userId);
    } catch (error) {
      this.logDataFetchWarning('positions', error);
      return undefined;
    }
  }

  private async fetchOrdersWithErrorHandling(context: LLMToolContext) {
    try {
      return await this.alpacaService.getOrders(context.userId);
    } catch (error) {
      this.logDataFetchWarning('orders', error);
      return undefined;
    }
  }

  private async fetchAccountWithErrorHandling(context: LLMToolContext) {
    try {
      return await this.alpacaService.getAccount(context.userId);
    } catch (error) {
      this.logDataFetchWarning('account', error);
      return undefined;
    }
  }

  private logDataFetchWarning(dataType: string, error: unknown): void {
    this.logger.warn(
      `Failed to fetch ${dataType}: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }

  private finalizeResult(result: MarketContextResult): void {
    result.marketStatus = this.determineCurrentMarketStatus();
  }

  private logSuccessfulExecution(
    result: MarketContextResult,
    context: LLMToolContext,
    params: GetMarketContextParams,
  ): void {
    this.logger.log(`Successfully retrieved market context`, {
      userId: context.userId,
      symbolsRequested: params.symbols.length,
      quotesRetrieved: result.quotes?.length || 0,
      positionsRetrieved: result.positions?.length || 0,
      ordersRetrieved: result.orders?.length || 0,
      hasAccount: !!result.account,
    });
  }

  private createSuccessResult(
    result: MarketContextResult,
    startTime: number,
  ): LLMToolResult<MarketContextResult> {
    return {
      success: true,
      data: result,
      metadata: {
        executionTimeMs: Date.now() - startTime,
        dataSource: 'ALPACA',
        cacheHit: false,
      },
    };
  }

  private createErrorResult(
    error: unknown,
    context: LLMToolContext,
    params: GetMarketContextParams,
    startTime: number,
  ): LLMToolResult<MarketContextResult> {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    this.logger.error(`Failed to get market context: ${errorMessage}`, {
      userId: context.userId,
      symbols: params.symbols,
      error: errorMessage,
    });

    return {
      success: false,
      error: {
        code: 'MARKET_CONTEXT_ERROR',
        message: `Failed to get market context: ${errorMessage}`,
        details: error instanceof Error ? error.stack : undefined,
      },
      metadata: {
        executionTimeMs: Date.now() - startTime,
      },
    };
  }

  private validateParameters(params: GetMarketContextParams): { valid: boolean; message?: string } {
    if (this.isSymbolsArrayInvalid(params.symbols)) {
      return {
        valid: false,
        message: 'At least one symbol must be provided in the symbols array.',
      };
    }

    const invalidSymbol = this.findInvalidSymbol(params.symbols);
    if (invalidSymbol) {
      return {
        valid: false,
        message: `Invalid symbol: "${invalidSymbol}". Symbols must be non-empty strings with maximum 10 characters.`,
      };
    }

    if (this.hasTooManySymbols(params.symbols)) {
      return {
        valid: false,
        message: 'Too many symbols requested. Maximum 50 symbols allowed per request.',
      };
    }

    return { valid: true };
  }

  private isSymbolsArrayInvalid(symbols: string[]): boolean {
    return !symbols || !Array.isArray(symbols) || symbols.length === 0;
  }

  private findInvalidSymbol(symbols: string[]): string | null {
    for (const symbol of symbols) {
      if (this.isSymbolInvalid(symbol)) {
        return symbol;
      }
    }
    return null;
  }

  private isSymbolInvalid(symbol: string): boolean {
    return !symbol || typeof symbol !== 'string' || symbol.length === 0 || symbol.length > 10;
  }

  private hasTooManySymbols(symbols: string[]): boolean {
    return symbols.length > 50;
  }

  private determineCurrentMarketStatus(): MarketContextResult['marketStatus'] {
    const now = new Date();
    const easternTime = this.convertToEasternTime(now);
    const isOpen = this.calculateIsMarketOpen(easternTime);
    const { nextOpen, nextClose } = this.calculateNextMarketEvents(easternTime, isOpen);

    return {
      isOpen,
      nextOpen,
      nextClose,
      timezone: 'America/New_York',
    };
  }

  private convertToEasternTime(date: Date): Date {
    return new Date(date.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  }

  private calculateIsMarketOpen(easternTime: Date): boolean {
    const dayOfWeek = easternTime.getDay();
    const timeOfDay = easternTime.getHours() * 100 + easternTime.getMinutes();
    
    const isWeekday = this.isWeekday(dayOfWeek);
    const isDuringMarketHours = this.isDuringMarketHours(timeOfDay);
    
    return isWeekday && isDuringMarketHours;
  }

  private isWeekday(dayOfWeek: number): boolean {
    return dayOfWeek >= 1 && dayOfWeek <= 5;
  }

  private isDuringMarketHours(timeOfDay: number): boolean {
    return timeOfDay >= 930 && timeOfDay < 1600;
  }

  private calculateNextMarketEvents(
    easternTime: Date,
    isOpen: boolean,
  ): { nextOpen?: Date; nextClose?: Date } {
    if (isOpen) {
      return { nextClose: this.createMarketCloseTime(easternTime) };
    }

    const dayOfWeek = easternTime.getDay();
    const timeOfDay = easternTime.getHours() * 100 + easternTime.getMinutes();

    if (this.isWeekday(dayOfWeek) && timeOfDay < 930) {
      return { nextOpen: this.createMarketOpenTime(easternTime) };
    }

    return { nextOpen: this.createNextWeekdayMarketOpen(easternTime) };
  }

  private createMarketCloseTime(easternTime: Date): Date {
    const nextClose = new Date(easternTime);
    nextClose.setHours(16, 0, 0, 0);
    return nextClose;
  }

  private createMarketOpenTime(easternTime: Date): Date {
    const nextOpen = new Date(easternTime);
    nextOpen.setHours(9, 30, 0, 0);
    return nextOpen;
  }

  private createNextWeekdayMarketOpen(easternTime: Date): Date {
    const dayOfWeek = easternTime.getDay();
    const daysUntilNextWeekday = this.calculateDaysUntilNextWeekday(dayOfWeek);
    
    const nextOpen = new Date(easternTime);
    nextOpen.setDate(nextOpen.getDate() + daysUntilNextWeekday);
    nextOpen.setHours(9, 30, 0, 0);
    
    return nextOpen;
  }

  private calculateDaysUntilNextWeekday(dayOfWeek: number): number {
    if (dayOfWeek === 0) return 1; // Sunday -> Monday
    if (dayOfWeek === 6) return 2; // Saturday -> Monday
    return 1; // Any weekday -> next weekday
  }
}