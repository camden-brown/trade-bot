import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { BrokerServiceFactory } from './broker-service.factory';
import {
  BrokerAccountType,
  BrokerOrderType,
  BrokerQuoteType,
  BrokerPositionType,
  BrokerHistoricalDataType,
} from './broker.type';
import { PlaceOrderInput } from './dto/place-order.input';
import { BrokerProvider } from './enums/broker-provider.enum';
import { PeriodType, FrequencyType, HistoricalDataParams } from './interfaces/broker.interface';

/**
 * Unified GraphQL resolver for all broker operations.
 *
 * This resolver provides a single, consistent API for interacting with
 * multiple broker providers (Schwab, Kraken, Coinbase, etc.).
 *
 * Benefits:
 * - Single API surface for all brokers
 * - Easy to add new broker integrations
 * - Consistent error handling
 * - Type-safe broker operations
 *
 * @example
 * ```graphql
 * query {
 *   brokerAccounts(userId: "123", provider: "schwab") {
 *     accountNumber
 *     provider
 *     balances { total }
 *   }
 * }
 * ```
 */
@Resolver()
export class BrokerResolver {
  private readonly logger = new Logger(BrokerResolver.name);

  constructor(private readonly brokerServiceFactory: BrokerServiceFactory) {}

  /**
   * Get all supported broker providers.
   */
  @Query(() => [String], {
    description: 'Get list of all supported broker providers',
  })
  async supportedBrokerProviders(): Promise<string[]> {
    return this.brokerServiceFactory.getSupportedProviders();
  }

  /**
   * Get all accounts from a specific broker for a user.
   *
   * @param userId - User identifier
   * @param provider - Broker provider (schwab, kraken, etc.)
   * @returns Array of broker accounts
   */
  @Query(() => [BrokerAccountType], {
    description: 'Get all accounts from a specific broker',
  })
  async brokerAccounts(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
  ): Promise<BrokerAccountType[]> {
    this.logger.log(`Getting accounts for user ${userId} from provider ${provider}`);
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.getAccounts(userId);
  }

  /**
   * Get a specific account from a broker.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @param accountNumber - Account identifier
   * @returns Broker account details
   */
  @Query(() => BrokerAccountType, {
    description: 'Get a specific account from a broker',
  })
  async brokerAccount(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
    @Args('accountNumber') accountNumber: string,
  ): Promise<BrokerAccountType> {
    this.logger.log(
      `Getting account ${accountNumber} for user ${userId} from provider ${provider}`,
    );
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.getAccount(userId, accountNumber);
  }

  /**
   * Get orders for a specific account.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @param accountNumber - Account identifier
   * @returns Array of orders
   */
  @Query(() => [BrokerOrderType], {
    description: 'Get orders for a specific broker account',
  })
  async brokerOrders(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
    @Args('accountNumber') accountNumber: string,
  ): Promise<BrokerOrderType[]> {
    this.logger.log(`Getting orders for account ${accountNumber} from provider ${provider}`);
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.getOrders(userId, accountNumber);
  }

  /**
   * Get a single quote from a broker.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @param symbol - Trading symbol
   * @returns Quote data
   */
  @Query(() => BrokerQuoteType, {
    description: 'Get a quote from a specific broker',
  })
  async brokerQuote(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
    @Args('symbol') symbol: string,
  ): Promise<BrokerQuoteType> {
    this.logger.log(`Getting quote for ${symbol} from provider ${provider}`);
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.getQuote(userId, symbol);
  }

  /**
   * Get multiple quotes from a broker.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @param symbols - Array of trading symbols
   * @returns Array of quotes
   */
  @Query(() => [BrokerQuoteType], {
    description: 'Get multiple quotes from a specific broker',
  })
  async brokerQuotes(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
    @Args('symbols', { type: () => [String] }) symbols: string[],
  ): Promise<BrokerQuoteType[]> {
    this.logger.log(`Getting quotes for ${symbols.length} symbols from provider ${provider}`);
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.getQuotes(userId, symbols);
  }

  /**
   * Get positions for a specific account.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @param accountNumber - Account identifier
   * @returns Array of positions
   */
  @Query(() => [BrokerPositionType], {
    description: 'Get positions for a specific broker account',
  })
  async brokerPositions(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
    @Args('accountNumber') accountNumber: string,
  ): Promise<BrokerPositionType[]> {
    this.logger.log(`Getting positions for account ${accountNumber} from provider ${provider}`);
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.getPositions(userId, accountNumber);
  }

  /**
   * Place an order through a broker.
   *
   * @param input - Order parameters including userId, provider, account, etc.
   * @returns Created order
   */
  @Mutation(() => BrokerOrderType, {
    description: 'Place an order through a specific broker',
  })
  async placeBrokerOrder(@Args('input') input: PlaceOrderInput): Promise<BrokerOrderType> {
    this.logger.log(
      `Placing ${input.side} order for ${input.symbol} via provider ${input.provider}`,
    );
    const brokerService = this.brokerServiceFactory.getBrokerService(
      input.provider as BrokerProvider,
    );

    return brokerService.placeOrder(input.userId, input.accountNumber, {
      symbol: input.symbol,
      quantity: input.quantity,
      price: input.price,
      type: input.type,
      side: input.side,
    });
  }

  /**
   * Check if user is authenticated with a broker.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @returns True if authenticated
   */
  @Query(() => Boolean, {
    description: 'Check if user is authenticated with a specific broker',
  })
  async isBrokerAuthenticated(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
  ): Promise<boolean> {
    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);
    return brokerService.isAuthenticated(userId);
  }

  /**
   * Get historical price data (candlesticks) for a symbol.
   *
   * @param userId - User identifier
   * @param provider - Broker provider
   * @param symbol - Trading symbol
   * @param periodType - Period type (day, week, month, year, ytd)
   * @param period - Number of periods
   * @param frequencyType - Frequency type (minute, hour, daily, weekly, monthly)
   * @param frequency - Frequency value (e.g., 5 for 5-minute candles)
   * @param startDate - Start date (ISO string)
   * @param endDate - End date (ISO string)
   * @returns Historical candlestick data
   */
  @Query(() => BrokerHistoricalDataType, {
    description: 'Get historical price data (candlesticks/OHLCV) for a symbol',
  })
  async brokerHistoricalData(
    @Args('userId') userId: string,
    @Args('provider') provider: string,
    @Args('symbol') symbol: string,
    @Args('periodType', { nullable: true }) periodType?: string,
    @Args('period', { nullable: true }) period?: number,
    @Args('frequencyType', { nullable: true }) frequencyType?: string,
    @Args('frequency', { nullable: true }) frequency?: number,
    @Args('startDate', { nullable: true }) startDate?: string,
    @Args('endDate', { nullable: true }) endDate?: string,
  ): Promise<BrokerHistoricalDataType> {
    this.logger.log(
      `Getting historical data for ${symbol} from provider ${provider} (user: ${userId})`,
    );

    const brokerService = this.brokerServiceFactory.getBrokerService(provider as BrokerProvider);

    const params: HistoricalDataParams = {};

    if (periodType) {
      params.periodType = periodType as PeriodType;
    }

    if (period) {
      params.period = period;
    }

    if (frequencyType) {
      params.frequencyType = frequencyType as FrequencyType;
    }

    if (frequency) {
      params.frequency = frequency;
    }

    if (startDate) {
      params.startDate = new Date(startDate);
    }

    if (endDate) {
      params.endDate = new Date(endDate);
    }

    return brokerService.getHistoricalData(userId, symbol, params);
  }
}
