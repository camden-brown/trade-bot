import { Resolver, Mutation, Query, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { ScannerService } from './scanner.service';
import { ScannerOrchestratorService } from './scanner-orchestrator.service';
import {
  ScannerType,
  ScannerSymbolType,
  ExecuteScannerResponseType,
  GetScheduleResponseType,
} from './scanner.type';
import { CreateScannerInput } from './dto/create-scanner.input';
import { ExecuteScannerInput } from './dto/execute-scanner.input';
import { AddSymbolsInput } from './dto/add-symbols.input';
import { TradingStrategyService } from '../strategy/services/trading-strategy.service';
import { TradingStrategyType } from '../strategy/strategy.type';

@Resolver(() => ScannerType)
export class ScannerResolver {
  private readonly logger = new Logger(ScannerResolver.name);

  constructor(
    private scannerService: ScannerService,
    private scannerOrchestratorService: ScannerOrchestratorService,
    private tradingStrategyService: TradingStrategyService,
  ) {}

  @Mutation(() => ScannerType, {
    description: 'Create a new scanner with specified strategy and symbols',
  })
  async createScanner(@Args('input') input: CreateScannerInput): Promise<ScannerType> {
    this.logger.log(`Creating scanner: ${input.name}`);
    return this.scannerService.create(input);
  }

  @Query(() => [ScannerType], {
    description: 'Get all scanners',
  })
  async scanners(): Promise<ScannerType[]> {
    return this.scannerService.findAll();
  }

  @Query(() => ScannerType, {
    description: 'Get a specific scanner by ID',
  })
  async scanner(@Args('id') id: string): Promise<ScannerType> {
    return this.scannerService.findOne(id);
  }

  @ResolveField(() => [ScannerSymbolType])
  async symbols(@Parent() scanner: ScannerType): Promise<ScannerSymbolType[]> {
    const fullScanner = await this.scannerService.findOne(scanner.id);
    return fullScanner.symbols || [];
  }

  @ResolveField(() => TradingStrategyType, { nullable: true })
  async strategy(@Parent() scanner: ScannerType): Promise<TradingStrategyType | null> {
    return this.tradingStrategyService.findOne(scanner.strategyId);
  }

  @Mutation(() => Boolean, {
    description: 'Delete a scanner',
  })
  async deleteScanner(@Args('id') id: string): Promise<boolean> {
    this.logger.log(`Deleting scanner: ${id}`);
    return this.scannerService.remove(id);
  }

  @Mutation(() => ScannerType, {
    description: 'Add symbols to an existing scanner',
  })
  async addSymbolsToScanner(@Args('input') input: AddSymbolsInput): Promise<ScannerType> {
    this.logger.log(`Adding symbols to scanner: ${input.scannerId}`);
    return this.scannerService.addSymbols(input.scannerId, input.symbols);
  }

  @Mutation(() => ScannerType, {
    description: 'Remove a symbol from a scanner',
  })
  async removeSymbolFromScanner(
    @Args('scannerId') scannerId: string,
    @Args('symbol') symbol: string,
  ): Promise<ScannerType> {
    this.logger.log(`Removing symbol ${symbol} from scanner: ${scannerId}`);
    return this.scannerService.removeSymbol(scannerId, symbol);
  }

  @Mutation(() => ScannerType, {
    description: 'Remove all symbols from a scanner',
  })
  async removeAllSymbolsFromScanner(@Args('scannerId') scannerId: string): Promise<ScannerType> {
    this.logger.log(`Removing all symbols from scanner: ${scannerId}`);
    return this.scannerService.removeAllSymbols(scannerId);
  }

  @Mutation(() => ExecuteScannerResponseType, {
    description: 'Manually trigger scanner execution for all scheduled scanners at current time',
  })
  async executeScanners(
    @Args('input', { nullable: true }) input?: ExecuteScannerInput,
  ): Promise<ExecuteScannerResponseType> {
    this.logger.log('[GraphQL] Manual execution triggered');

    const targetTime = input?.targetTime ? new Date(input.targetTime) : undefined;

    const result = await this.scannerOrchestratorService.executeScheduledScanners(targetTime);

    return {
      success: true,
      message: `Executed ${result.scannersExecuted} of ${result.totalScanners} scanners`,
      result,
    };
  }

  @Mutation(() => ExecuteScannerResponseType, {
    description: 'Test scanner execution at a specific time to see which scanners would run',
  })
  async executeScannersAt(@Args('time') time: string): Promise<ExecuteScannerResponseType> {
    this.logger.log(`[GraphQL] Testing execution at ${time}`);

    const targetTime = new Date(time);

    if (isNaN(targetTime.getTime())) {
      throw new Error('Invalid time format. Use ISO 8601 format (e.g., 2025-10-12T14:30:00Z)');
    }

    const result = await this.scannerOrchestratorService.executeScheduledScanners(targetTime);

    return {
      success: true,
      message: `Would execute ${result.scannersExecuted} of ${result.totalScanners} scanners at ${targetTime.toISOString()}`,
      result,
    };
  }

  @Query(() => GetScheduleResponseType, {
    description: 'Get preview of upcoming scanner executions for the next N hours',
  })
  async scannerSchedule(
    @Args('hours', { type: () => Int, defaultValue: 24, nullable: true }) hours?: number,
  ): Promise<GetScheduleResponseType> {
    this.logger.log('[GraphQL] Getting schedule preview');

    const hoursNum = hours || 24;

    const preview = await this.scannerOrchestratorService.getSchedulePreview(hoursNum);

    return {
      success: true,
      nextHours: hoursNum,
      scanners: preview,
    };
  }
}
