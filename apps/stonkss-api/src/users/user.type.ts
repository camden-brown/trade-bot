import { ObjectType, Field, ID } from '@nestjs/graphql';
import { UserApiKeyType } from '../llm/llm.type';
import { BrokerAccountType } from '../broker/broker.type';
import { ScannerType } from '../scanner/scanner.type';
import { TradingStrategyType } from '../strategy/strategy.type';

@ObjectType()
export class UserType {
  @Field(() => ID)
  id!: string;

  @Field()
  firstName!: string;

  @Field()
  lastName!: string;

  @Field()
  isActive!: boolean;

  @Field(() => [UserApiKeyType], {
    description: 'API keys configured for this user (keys are masked)',
  })
  apiKeys?: UserApiKeyType[];

  @Field(() => [BrokerAccountType], {
    description: 'Brokerage accounts from all connected brokers',
  })
  brokerageAccounts?: BrokerAccountType[];

  @Field(() => [ScannerType], {
    description: 'Scanners created by this user',
  })
  scanners?: ScannerType[];

  @Field(() => [TradingStrategyType], {
    description: 'Trading strategies owned by this user',
  })
  strategies?: TradingStrategyType[];
}
