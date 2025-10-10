import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { SchwabApiService } from './schwab-api.service';
import { SchwabAuthService } from './schwab-auth.service';
import {
  SchwabAccountType,
  SchwabOrderType,
  SchwabQuoteType,
  SchwabAuthUrlType,
} from './schwab.type';

@Resolver()
export class SchwabResolver {
  constructor(
    private readonly schwabApiService: SchwabApiService,
    private readonly schwabAuthService: SchwabAuthService,
  ) {}

  @Query(() => [SchwabAccountType])
  async getAccounts(): Promise<SchwabAccountType[]> {
    return this.schwabApiService.getAccounts();
  }

  @Query(() => [SchwabOrderType])
  async getOrders(@Args('accountNumber') accountNumber: string): Promise<SchwabOrderType[]> {
    return this.schwabApiService.getOrders(accountNumber);
  }

  @Query(() => SchwabQuoteType)
  async getQuote(@Args('symbol') symbol: string): Promise<SchwabQuoteType> {
    return this.schwabApiService.getQuote(symbol);
  }

  @Query(() => [SchwabQuoteType])
  async getQuotes(
    @Args('symbols', { type: () => [String] }) symbols: string[],
  ): Promise<SchwabQuoteType[]> {
    return this.schwabApiService.getQuotes(symbols);
  }

  @Mutation(() => SchwabOrderType)
  async placeOrder(
    @Args('accountNumber') accountNumber: string,
    @Args('symbol') symbol: string,
    @Args('quantity') quantity: number,
    @Args('price') price: number,
    @Args('type') type: 'MARKET' | 'LIMIT',
    @Args('side') side: 'BUY' | 'SELL',
  ): Promise<SchwabOrderType> {
    const orderData = { symbol, quantity, price, type, side };
    return this.schwabApiService.placeOrder(accountNumber, orderData);
  }

  @Query(() => SchwabAuthUrlType)
  async getAuthUrl(): Promise<SchwabAuthUrlType> {
    return this.schwabAuthService.getAuthorizationUrl();
  }
}
