import { ObjectType, Field, ID, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class TradingStrategyType {
  @Field(() => ID)
  id!: string;

  @Field()
  ownerId!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  isActive!: boolean;

  @Field(() => Float, { nullable: true })
  stopLossPercentage?: number;

  @Field(() => Float, { nullable: true })
  takeProfitPercentage?: number;

  @Field()
  trailingStopEnabled!: boolean;

  @Field(() => Float, { nullable: true })
  trailingStopPercentage?: number;

  @Field(() => Int, { nullable: true })
  minDailyVolume?: number;

  @Field(() => Float, { nullable: true })
  minStockPrice?: number;

  @Field(() => Float, { nullable: true })
  maxStockPrice?: number;

  @Field({ nullable: true })
  aiPromptTemplate?: string;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
