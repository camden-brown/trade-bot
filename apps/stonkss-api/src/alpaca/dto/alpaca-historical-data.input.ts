import { InputType, Field, ObjectType } from '@nestjs/graphql';
import { AlpacaTimeframe } from '../interfaces/alpaca.interface';

/**
 * Input type for fetching historical market data.
 */
@InputType()
export class AlpacaHistoricalBarsInput {
  @Field(() => String, { description: 'Stock symbol (e.g., AAPL, TSLA)' })
  symbol!: string;

  @Field(() => String, { description: 'Timeframe for bars (e.g., 1Day, 1Hour, 5Min)' })
  timeframe!: AlpacaTimeframe;

  @Field(() => String, {
    nullable: true,
    description: 'Start date (RFC-3339 format or YYYY-MM-DD)',
  })
  start?: string;

  @Field(() => String, { nullable: true, description: 'End date (RFC-3339 format or YYYY-MM-DD)' })
  end?: string;

  @Field(() => Number, { nullable: true, description: 'Maximum number of bars to return' })
  limit?: number;

  @Field(() => String, {
    nullable: true,
    description: 'Price adjustment (raw, split, dividend, all)',
  })
  adjustment?: string;

  @Field(() => String, { nullable: true, description: 'Data feed (sip or iex)' })
  feed?: string;
}

/**
 * GraphQL object type for historical market data response.
 */
@ObjectType()
export class AlpacaHistoricalDataType {
  @Field(() => String, { description: 'Stock symbol' })
  symbol!: string;

  @Field(() => String, { description: 'Timeframe used' })
  timeframe!: string;

  @Field(() => [String], { description: 'Array of timestamps (ISO 8601 format)' })
  timestamps!: string[];

  @Field(() => [Number], { description: 'Array of opening prices' })
  open!: number[];

  @Field(() => [Number], { description: 'Array of high prices' })
  high!: number[];

  @Field(() => [Number], { description: 'Array of low prices' })
  low!: number[];

  @Field(() => [Number], { description: 'Array of closing prices' })
  close!: number[];

  @Field(() => [Number], { description: 'Array of volumes' })
  volume!: number[];

  @Field(() => Number, { description: 'Total number of bars returned' })
  barCount!: number;
}
