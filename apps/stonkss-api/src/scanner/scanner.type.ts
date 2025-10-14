import { ObjectType, Field, Int } from '@nestjs/graphql';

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
