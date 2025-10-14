import { Resolver, Mutation, Query, Args, Int } from '@nestjs/graphql';
import { Logger } from '@nestjs/common';
import { ScannerOrchestratorService } from './scanner-orchestrator.service';
import { ExecuteScannerResponseType, GetScheduleResponseType } from './scanner.type';
import { ExecuteScannerInput } from './dto/execute-scanner.input';

@Resolver()
export class ScannerResolver {
  private readonly logger = new Logger(ScannerResolver.name);

  constructor(private scannerOrchestratorService: ScannerOrchestratorService) {}

  /**
   * Manual trigger mutation for testing
   * 
   * Example GraphQL mutation:
   * mutation {
   *   executeScanners {
   *     success
   *     message
   *     result {
   *       executionTime
   *       totalScanners
   *       scannersExecuted
   *       results {
   *         scannerId
   *         scannerName
   *         success
   *         symbolsAnalyzed
   *         duration
   *       }
   *       summary {
   *         successful
   *         failed
   *         totalDuration
   *       }
   *     }
   *   }
   * }
   */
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

  /**
   * Test specific time execution
   * 
   * Example GraphQL mutation:
   * mutation {
   *   executeScannersAt(time: "2025-10-12T14:30:00Z") {
   *     success
   *     message
   *     result {
   *       executionTime
   *       scannersExecuted
   *     }
   *   }
   * }
   * 
   * Useful for testing if scanners would run at a specific time
   */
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

  /**
   * Get preview of upcoming scanner executions
   * 
   * Example GraphQL query:
   * query {
   *   scannerSchedule(hours: 24) {
   *     success
   *     nextHours
   *     scanners {
   *       scannerId
   *       scannerName
   *       cronExpression
   *       strategyName
   *       nextRuns
   *       error
   *     }
   *   }
   * }
   * 
   * Shows when each scanner will run next
   */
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
