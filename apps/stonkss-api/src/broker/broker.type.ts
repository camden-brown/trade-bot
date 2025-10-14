import { ObjectType, Field, Float, registerEnumType } from '@nestjs/graphql';
import { BrokerProvider } from './enums/broker-provider.enum';
import {
  OrderSide,
  OrderType,
  OrderStatus,
  PeriodType,
  FrequencyType,
} from './interfaces/broker.interface';

/**
 * Register enums for GraphQL
 */
registerEnumType(BrokerProvider, {
  name: 'BrokerProvider',
  description: 'Supported broker providers',
});

registerEnumType(OrderSide, {
  name: 'OrderSide',
  description: 'Order side (buy/sell)',
});

registerEnumType(OrderType, {
  name: 'OrderType',
  description: 'Order type (market, limit, etc.)',
});

registerEnumType(OrderStatus, {
  name: 'OrderStatus',
  description: 'Order status',
});

registerEnumType(PeriodType, {
  name: 'PeriodType',
  description: 'Time period for historical data (day, week, month, year, ytd)',
});

registerEnumType(FrequencyType, {
  name: 'FrequencyType',
  description: 'Candle frequency/interval (minute, hour, daily, weekly, monthly)',
});

/**
 * GraphQL type for broker account balance
 */
@ObjectType()
export class BrokerBalanceType {
  @Field(() => Float)
  cash!: number;

  @Field(() => Float, { nullable: true })
  margin?: number;

  @Field(() => Float)
  total!: number;

  @Field({ nullable: true })
  currency?: string;
}

/**
 * GraphQL type for broker account
 */
@ObjectType()
export class BrokerAccountType {
  @Field()
  accountNumber!: string;

  @Field()
  accountType!: string;

  @Field(() => BrokerBalanceType)
  balances!: BrokerBalanceType;

  @Field(() => BrokerProvider)
  provider!: BrokerProvider;
}

/**
 * GraphQL type for broker order
 */
@ObjectType()
export class BrokerOrderType {
  @Field()
  id!: string;

  @Field(() => OrderStatus)
  status!: OrderStatus;

  @Field()
  symbol!: string;

  @Field(() => Float)
  quantity!: number;

  @Field(() => Float, { nullable: true })
  price?: number;

  @Field(() => OrderType)
  type!: OrderType;

  @Field(() => OrderSide)
  side!: OrderSide;

  @Field()
  createdAt!: Date;

  @Field({ nullable: true })
  filledAt?: Date;

  @Field(() => Float, { nullable: true })
  filledQuantity?: number;

  @Field(() => Float, { nullable: true })
  averageFillPrice?: number;

  @Field(() => BrokerProvider)
  provider!: BrokerProvider;
}

/**
 * GraphQL type for broker quote
 */
@ObjectType()
export class BrokerQuoteType {
  @Field()
  symbol!: string;

  @Field(() => Float, { nullable: true })
  bidPrice?: number;

  @Field(() => Float, { nullable: true })
  askPrice?: number;

  @Field(() => Float)
  lastPrice!: number;

  @Field(() => Float, { nullable: true })
  change?: number;

  @Field(() => Float, { nullable: true })
  changePercent?: number;

  @Field(() => Float, { nullable: true })
  volume?: number;

  @Field()
  timestamp!: Date;

  @Field(() => BrokerProvider)
  provider!: BrokerProvider;
}

/**
 * GraphQL type for broker position
 */
@ObjectType()
export class BrokerPositionType {
  @Field()
  symbol!: string;

  @Field(() => Float)
  quantity!: number;

  @Field(() => Float)
  averagePrice!: number;

  @Field(() => Float)
  marketValue!: number;

  @Field(() => Float)
  unrealizedPnL!: number;

  @Field(() => Float)
  unrealizedPnLPercent!: number;

  @Field(() => BrokerProvider)
  provider!: BrokerProvider;
}

/**
 * GraphQL type for a single candlestick/OHLCV bar
 */
@ObjectType()
export class BrokerCandleType {
  @Field(() => Float)
  open!: number;

  @Field(() => Float)
  high!: number;

  @Field(() => Float)
  low!: number;

  @Field(() => Float)
  close!: number;

  @Field(() => Float)
  volume!: number;

  @Field()
  timestamp!: Date;
}

/**
 * GraphQL type for historical price data response
 */
@ObjectType()
export class BrokerHistoricalDataType {
  @Field()
  symbol!: string;

  @Field(() => [BrokerCandleType])
  candles!: BrokerCandleType[];

  @Field()
  isEmpty!: boolean;

  @Field(() => BrokerProvider)
  provider!: BrokerProvider;
}
