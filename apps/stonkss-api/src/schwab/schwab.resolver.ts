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
    @Args('type') type: 'MARKET' | 'LIMIT',
    @Args('side') side: 'BUY' | 'SELL',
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
}
