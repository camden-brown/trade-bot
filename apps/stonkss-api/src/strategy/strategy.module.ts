import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TradingStrategy, StrategyEntryCondition, StrategyExitCondition } from './entities';
import {
  StrategyConditionEvaluationService,
  StrategyEvaluationService,
  TradingStrategyService,
  ConditionResultAggregator,
  ConditionFilter,
  EntryLogicEvaluator,
  EvaluationResultFactory,
  EntryConditionEvaluator,
  ExitConditionEvaluator,
} from './services';
import { TechnicalAnalysisModule } from './technical-analysis';

@Module({
  imports: [
    TypeOrmModule.forFeature([TradingStrategy, StrategyEntryCondition, StrategyExitCondition]),
    TechnicalAnalysisModule,
  ],
  providers: [
    StrategyConditionEvaluationService,
    StrategyEvaluationService,
    TradingStrategyService,
    ConditionResultAggregator,
    ConditionFilter,
    EntryLogicEvaluator,
    EvaluationResultFactory,
    EntryConditionEvaluator,
    ExitConditionEvaluator,
  ],
  exports: [
    StrategyConditionEvaluationService,
    StrategyEvaluationService,
    TradingStrategyService,
    TechnicalAnalysisModule,
  ],
})
export class StrategyModule {}
