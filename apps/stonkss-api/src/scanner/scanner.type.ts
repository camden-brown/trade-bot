import { ObjectType, Field, Int, Float } from '@nestjs/graphql';
import { TradingStrategyType } from '../strategy/strategy.type';

@ObjectType()
export class ScannerSymbolType {
  @Field()
  id!: string;

  @Field()
  scannerId!: string;

  @Field()
  symbol!: string;

  @Field()
  isActive!: boolean;

  @Field()
  addedAt!: Date;

  @Field()
  updatedAt!: Date;
}

@ObjectType()
export class ScannerType {
  @Field()
  id!: string;

  @Field()
  userId!: string;

  @Field()
  strategyId!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  isActive!: boolean;

  @Field()
  cronExpression!: string;

  @Field({ nullable: true })
  brokerId?: string;

  @Field(() => String, { nullable: true })
  brokerProvider?: string;

  @Field()
  autoExecute!: boolean;

  @Field(() => Float)
  allocatedCash!: number;

  @Field(() => String)
  positionSizingMethod!: string;

  @Field(() => Int)
  maxPositionsCount!: number;

  @Field(() => [ScannerSymbolType], {
    description: 'Symbols being monitored by this scanner',
  })
  symbols?: ScannerSymbolType[];

  @Field(() => TradingStrategyType, {
    description: 'Trading strategy used by this scanner',
    nullable: true,
  })
  strategy?: TradingStrategyType;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}

@ObjectType()
export class ScannerExecutionResultType {
  @Field()
  scannerId!: string;

  @Field()
  scannerName!: string;

  @Field()
  success!: boolean;

  @Field(() => Int)
  symbolsAnalyzed!: number;

  @Field()
  duration!: number;

  @Field({ nullable: true })
  error?: string;
}

@ObjectType()
export class ScannerSummaryType {
  @Field(() => Int)
  successful!: number;

  @Field(() => Int)
  failed!: number;

  @Field()
  totalDuration!: number;
}

@ObjectType()
export class OrchestrationResultType {
  @Field()
  executionTime!: Date;

  @Field(() => Int)
  totalScanners!: number;

  @Field(() => Int)
  scannersExecuted!: number;

  @Field(() => [ScannerExecutionResultType])
  results!: ScannerExecutionResultType[];

  @Field(() => ScannerSummaryType)
  summary!: ScannerSummaryType;
}

@ObjectType()
export class ScannerSchedulePreviewType {
  @Field()
  scannerId!: string;

  @Field()
  scannerName!: string;

  @Field()
  cronExpression!: string;

  @Field({ nullable: true })
  strategyName?: string;

  @Field(() => [Date], { nullable: true })
  nextRuns?: Date[];

  @Field({ nullable: true })
  error?: string;
}

@ObjectType()
export class ExecuteScannerResponseType {
  @Field()
  success!: boolean;

  @Field()
  message!: string;

  @Field(() => OrchestrationResultType)
  result!: OrchestrationResultType;
}

@ObjectType()
export class GetScheduleResponseType {
  @Field()
  success!: boolean;

  @Field(() => Int)
  nextHours!: number;

  @Field(() => [ScannerSchedulePreviewType])
  scanners!: ScannerSchedulePreviewType[];
}
