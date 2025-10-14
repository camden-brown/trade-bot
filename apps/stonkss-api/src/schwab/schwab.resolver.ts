import { Resolver, Query, Mutation, Args, Int, Float } from '@nestjs/graphql';
import { SchwabApiService } from './schwab-api.service';
import { SchwabAuthService } from './schwab-auth.service';
import {
  SchwabAccountType,
  SchwabOrderType,
  SchwabQuoteType,
  SchwabAuthUrlType,
  SchwabPriceHistoryType,
  SchwabMoverType,
  SchwabOptionChainType,
} from './schwab.type';
import {
  OrderType,
  OrderSide,
  PeriodType,
  FrequencyType,
  MarketIndex,
  MoverDirection,
  MoverChange,
  ContractType,
  OptionRange,
} from './enums/schwab.enum';

@Resolver()
export class SchwabResolver {
  constructor(
    private readonly schwabApiService: SchwabApiService,
    private readonly schwabAuthService: SchwabAuthService,
  ) {}

  @Query(() => [SchwabAccountType])
  async getAccounts(@Args('userId') userId: string): Promise<SchwabAccountType[]> {
    return this.schwabApiService.getAccounts(userId);
  }

  @Query(() => [SchwabOrderType])
  async getOrders(
    @Args('userId') userId: string,
    @Args('accountNumber') accountNumber: string,
  ): Promise<SchwabOrderType[]> {
    return this.schwabApiService.getOrders(userId, accountNumber);
  }

  @Query(() => SchwabQuoteType)
  async getQuote(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
  ): Promise<SchwabQuoteType> {
    return this.schwabApiService.getQuote(userId, symbol);
  }

  @Query(() => [SchwabQuoteType])
  async getQuotes(
    @Args('userId') userId: string,
    @Args('symbols', { type: () => [String] }) symbols: string[],
  ): Promise<SchwabQuoteType[]> {
    return this.schwabApiService.getQuotes(userId, symbols);
  }

  @Mutation(() => SchwabOrderType)
  async placeOrder(
    @Args('userId') userId: string,
    @Args('accountNumber') accountNumber: string,
    @Args('symbol') symbol: string,
    @Args('quantity') quantity: number,
    @Args('price') price: number,
    @Args('type', { type: () => OrderType }) type: OrderType,
    @Args('side', { type: () => OrderSide }) side: OrderSide,
  ): Promise<SchwabOrderType> {
    const orderData = { symbol, quantity, price, type, side };
    return this.schwabApiService.placeOrder(userId, accountNumber, orderData);
  }

  @Query(() => SchwabAuthUrlType)
  async getAuthUrl(): Promise<SchwabAuthUrlType> {
    return this.schwabAuthService.getAuthorizationUrl();
  }

  @Mutation(() => String)
  async exchangeCodeForToken(
    @Args('userId') userId: string,
    @Args('code') code: string,
    @Args('codeVerifier') codeVerifier: string,
  ): Promise<string> {
    await this.schwabAuthService.exchangeCodeForToken(userId, code, codeVerifier);
    return 'Token exchanged successfully';
  }

  @Query(() => Boolean)
  async isAuthenticated(@Args('userId') userId: string): Promise<boolean> {
    return this.schwabAuthService.isAuthenticated(userId);
  }

  @Mutation(() => String)
  async logout(@Args('userId') userId: string): Promise<string> {
    await this.schwabAuthService.logout(userId);
    return 'Logged out successfully';
  }

  /**
   * Get historical price data for technical analysis
   * Example: getPriceHistory(userId: "123", symbol: "AAPL", periodType: "month", period: 1, frequencyType: "daily", frequency: 1)
   */
  @Query(() => SchwabPriceHistoryType)
  async getPriceHistory(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
    @Args('periodType', { type: () => PeriodType, nullable: true }) periodType?: PeriodType,
    @Args('period', { type: () => Int, nullable: true }) period?: number,
    @Args('frequencyType', { type: () => FrequencyType, nullable: true })
    frequencyType?: FrequencyType,
    @Args('frequency', { type: () => Int, nullable: true }) frequency?: number,
    @Args('startDate', { type: () => Float, nullable: true }) startDate?: number,
    @Args('endDate', { type: () => Float, nullable: true }) endDate?: number,
    @Args('needExtendedHoursData', { type: () => Boolean, nullable: true })
    needExtendedHoursData?: boolean,
    @Args('needPreviousClose', { type: () => Boolean, nullable: true }) needPreviousClose?: boolean,
  ): Promise<SchwabPriceHistoryType> {
    return this.schwabApiService.getPriceHistory(userId, symbol, {
      periodType,
      period,
      frequencyType,
      frequency,
      startDate,
      endDate,
      needExtendedHoursData,
      needPreviousClose,
    });
  }

  /**
   * Get market movers (top gainers, losers, most active)
   * Example: getMovers(userId: "123", index: "$SPX", direction: "up", change: "percent")
   */
  @Query(() => [SchwabMoverType])
  async getMovers(
    @Args('userId') userId: string,
    @Args('index', { type: () => MarketIndex }) index: MarketIndex,
    @Args('direction', { type: () => MoverDirection, nullable: true }) direction?: MoverDirection,
    @Args('change', { type: () => MoverChange, nullable: true }) change?: MoverChange,
  ): Promise<SchwabMoverType[]> {
    return this.schwabApiService.getMovers(userId, index, direction, change);
  }

  /**
   * Get option chain data for a symbol
   * Example: getOptionChain(userId: "123", symbol: "AAPL", contractType: "CALL", strikeCount: 10)
   */
  @Query(() => SchwabOptionChainType)
  async getOptionChain(
    @Args('userId') userId: string,
    @Args('symbol') symbol: string,
    @Args('contractType', { type: () => ContractType, nullable: true }) contractType?: ContractType,
    @Args('strikeCount', { type: () => Int, nullable: true }) strikeCount?: number,
    @Args('includeQuotes', { type: () => Boolean, nullable: true }) includeQuotes?: boolean,
    @Args('range', { type: () => OptionRange, nullable: true }) range?: OptionRange,
  ): Promise<SchwabOptionChainType> {
    const optionChain = await this.schwabApiService.getOptionChain(userId, symbol, {
      contractType,
      strikeCount,
      includeQuotes,
      range,
    });

    // Convert complex nested maps to JSON strings for GraphQL
    return {
      ...optionChain,
      callExpDateMapJson: optionChain.callExpDateMap
        ? JSON.stringify(optionChain.callExpDateMap)
        : undefined,
      putExpDateMapJson: optionChain.putExpDateMap
        ? JSON.stringify(optionChain.putExpDateMap)
        : undefined,
    };
  }
}
