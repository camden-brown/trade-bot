import { InputType, Field, Float } from '@nestjs/graphql';
import { OrderType, OrderSide } from '../interfaces/broker.interface';

/**
 * Input for placing an order through any broker
 */
@InputType()
export class PlaceOrderInput {
  @Field()
  userId!: string;

  @Field()
  provider!: string; // BrokerProvider as string

  @Field()
  accountNumber!: string;

  @Field()
  symbol!: string;

  @Field(() => Float)
  quantity!: number;

  @Field(() => Float, { nullable: true })
  price?: number;

  @Field(() => String)
  type!: OrderType;

  @Field(() => String)
  side!: OrderSide;
}
