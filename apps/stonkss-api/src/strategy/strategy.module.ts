import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TradingStrategy, StrategyEntryCondition, StrategyExitCondition } from './entities';
import {
  StrategyConditionEvaluationService,
  StrategyEvaluationService,
  ConditionResultAggregator,
  ConditionFilter,
  EntryLogicEvaluator,
  EvaluationResultFactory,
  EntryConditionEvaluator,
  ExitConditionEvaluator,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([TradingStrategy, StrategyEntryCondition, StrategyExitCondition]),
  ],
  providers: [
    StrategyConditionEvaluationService,
    StrategyEvaluationService,
    ConditionResultAggregator,
    ConditionFilter,
    EntryLogicEvaluator,
    EvaluationResultFactory,
    EntryConditionEvaluator,
    ExitConditionEvaluator,
  ],
  exports: [StrategyConditionEvaluationService, StrategyEvaluationService],
})
export class StrategyModule {}
