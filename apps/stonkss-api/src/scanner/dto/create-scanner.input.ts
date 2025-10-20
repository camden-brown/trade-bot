import { InputType, Field, Int, Float } from '@nestjs/graphql';
import { BrokerProvider, PositionSizingMethod } from '../../shared/enums';

@InputType()
export class CreateScannerInput {
  @Field()
  userId!: string;

  @Field()
  strategyId!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ defaultValue: true })
  isActive!: boolean;

  @Field({ defaultValue: '*/5 * * * *' })
  cronExpression!: string;

  @Field(() => [String])
  symbols!: string[];

  @Field({ nullable: true })
  brokerId?: string;

  @Field(() => String, { nullable: true })
  brokerProvider?: BrokerProvider;

  @Field({ defaultValue: false })
  autoExecute!: boolean;

  @Field(() => Float, { defaultValue: 10000.0 })
  allocatedCash!: number;

  @Field(() => String, { defaultValue: PositionSizingMethod.EQUAL_WEIGHT })
  positionSizingMethod!: PositionSizingMethod;

  @Field(() => Int, { defaultValue: 10 })
  maxPositionsCount!: number;
}
