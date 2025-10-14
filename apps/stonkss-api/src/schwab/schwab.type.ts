import { ObjectType, Field, Float, Int, registerEnumType } from '@nestjs/graphql';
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

// Register enums for GraphQL
registerEnumType(OrderType, {
  name: 'OrderType',
  description: 'Order type for placing trades',
});

registerEnumType(OrderSide, {
  name: 'OrderSide',
  description: 'Order side (buy or sell)',
});

registerEnumType(PeriodType, {
  name: 'PeriodType',
  description: 'Period type for price history',
});

registerEnumType(FrequencyType, {
  name: 'FrequencyType',
  description: 'Frequency type for price history candles',
});

registerEnumType(MarketIndex, {
  name: 'MarketIndex',
  description: 'Market index for movers',
});

registerEnumType(MoverDirection, {
  name: 'MoverDirection',
  description: 'Direction for market movers (up or down)',
});

registerEnumType(MoverChange, {
  name: 'MoverChange',
  description: 'Change type for market movers (value or percent)',
});

registerEnumType(ContractType, {
  name: 'ContractType',
  description: 'Option contract type',
});

registerEnumType(OptionRange, {
  name: 'OptionRange',
  description: 'Option range filter',
});

@ObjectType()
export class SchwabBalanceType {
  @Field(() => Float, { nullable: true })
  cash?: number;

  @Field(() => Float, { nullable: true })
  margin?: number;

  @Field(() => Float, { nullable: true })
  total?: number;
}

@ObjectType()
export class SchwabAccountType {
  @Field()
  accountNumber!: string;

  @Field()
  accountType!: string;

  @Field(() => SchwabBalanceType, { nullable: true })
  balances?: SchwabBalanceType;
}

@ObjectType()
export class SchwabOrderType {
  @Field()
  id!: string;

  @Field()
  status!: string;

  @Field()
  symbol!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => Float)
  price!: number;

  @Field()
  type!: string;

  @Field()
  side!: string;

  @Field()
  createdAt!: string;
}

@ObjectType()
export class SchwabQuoteType {
  @Field()
  symbol!: string;

  @Field()
  description!: string;

  @Field(() => Float)
  last!: number;

  @Field(() => Float)
  change!: number;

  @Field(() => Int)
  volume!: number;
}

@ObjectType()
export class SchwabAuthUrlType {
  @Field()
  url!: string;

  @Field()
  codeVerifier!: string;
}

@ObjectType()
export class SchwabCandleType {
  @Field(() => Float)
  open!: number;

  @Field(() => Float)
  high!: number;

  @Field(() => Float)
  low!: number;

  @Field(() => Float)
  close!: number;

  @Field(() => Int)
  volume!: number;

  @Field(() => Float)
  datetime!: number;
}

@ObjectType()
export class SchwabPriceHistoryType {
  @Field(() => [SchwabCandleType])
  candles!: SchwabCandleType[];

  @Field()
  symbol!: string;

  @Field()
  empty!: boolean;
}

@ObjectType()
export class SchwabMoverType {
  @Field()
  symbol!: string;

  @Field()
  description!: string;

  @Field(() => Float)
  last!: number;

  @Field(() => Float)
  change!: number;

  @Field(() => Float)
  percentChange!: number;

  @Field(() => Int)
  totalVolume!: number;
}

@ObjectType()
export class SchwabOptionUnderlyingType {
  @Field()
  symbol!: string;

  @Field(() => Float)
  last!: number;

  @Field(() => Float)
  change!: number;
}

@ObjectType()
export class SchwabOptionType {
  @Field()
  putCall!: string;

  @Field()
  symbol!: string;

  @Field()
  description!: string;

  @Field(() => Float)
  bid!: number;

  @Field(() => Float)
  ask!: number;

  @Field(() => Float)
  last!: number;

  @Field(() => Float)
  mark!: number;

  @Field(() => Int)
  totalVolume!: number;

  @Field(() => Float)
  delta!: number;

  @Field(() => Float)
  gamma!: number;

  @Field(() => Float)
  theta!: number;

  @Field(() => Float)
  vega!: number;

  @Field(() => Float)
  strikePrice!: number;

  @Field(() => Float)
  expirationDate!: number;

  @Field(() => Int)
  daysToExpiration!: number;

  @Field(() => Float)
  volatility!: number;

  @Field()
  inTheMoney!: boolean;
}

@ObjectType()
export class SchwabOptionChainType {
  @Field()
  symbol!: string;

  @Field()
  status!: string;

  @Field(() => SchwabOptionUnderlyingType)
  underlying!: SchwabOptionUnderlyingType;

  @Field()
  strategy!: string;

  @Field(() => Float)
  underlyingPrice!: number;

  @Field(() => Float)
  volatility!: number;

  @Field(() => Int)
  daysToExpiration!: number;

  // Note: callExpDateMap and putExpDateMap are complex nested structures
  // For GraphQL, you may want to simplify or provide specific queries
  // We'll keep them as strings for now and can refine later
  @Field({ nullable: true })
  callExpDateMapJson?: string;

  @Field({ nullable: true })
  putExpDateMapJson?: string;
}
