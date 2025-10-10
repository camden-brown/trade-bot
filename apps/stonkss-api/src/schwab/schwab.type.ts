import { ObjectType, Field, Float, Int } from '@nestjs/graphql';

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
export class SchwabBalanceType {
  @Field(() => Float, { nullable: true })
  cash?: number;

  @Field(() => Float, { nullable: true })
  margin?: number;

  @Field(() => Float, { nullable: true })
  total?: number;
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
