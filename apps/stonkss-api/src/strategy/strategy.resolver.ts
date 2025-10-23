import { Resolver, Query, Args } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { TradingStrategyService } from './services/trading-strategy.service';
import { TradingStrategyType } from './strategy.type';

@Resolver(() => TradingStrategyType)
export class TradingStrategyResolver {
  private readonly logger = new Logger(TradingStrategyResolver.name);

  constructor(private readonly strategyService: TradingStrategyService) {}

  @Query(() => [TradingStrategyType], {
    description: 'Get all trading strategies',
  })
  async strategies(): Promise<TradingStrategyType[]> {
    return this.strategyService.findAll();
  }

  @Query(() => TradingStrategyType, {
    description: 'Get a specific trading strategy by ID',
    nullable: true,
  })
  async strategy(@Args('id') id: string): Promise<TradingStrategyType | null> {
    return this.strategyService.findOne(id);
  }
}
