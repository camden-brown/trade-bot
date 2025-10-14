import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as cronParser from 'cron-parser';
import { Scanner } from '../trading/entities/scanner.entity';
import { ScannerSymbol } from '../trading/entities/scanner-symbol.entity';

export interface ScannerExecutionResult {
  scannerId: string;
  scannerName: string;
  success: boolean;
  symbolsAnalyzed: number;
  duration: number;
  error?: string;
}

export interface OrchestrationResult {
  executionTime: Date;
  totalScanners: number;
  scannersExecuted: number;
  results: ScannerExecutionResult[];
  summary: {
    successful: number;
    failed: number;
    totalDuration: number;
  };
}

@Injectable()
export class ScannerOrchestratorService {
  private readonly logger = new Logger(ScannerOrchestratorService.name);

  constructor(
    @InjectRepository(Scanner)
    private scannerRepo: Repository<Scanner>,
    @InjectRepository(ScannerSymbol)
    private scannerSymbolRepo: Repository<ScannerSymbol>,
  ) {}

  /**
   * Main orchestrator - called every minute by Cloud Scheduler
   * Determines which scanners should run based on their cron expressions
   */
  async executeScheduledScanners(targetTime?: Date): Promise<OrchestrationResult> {
    const executionTime = targetTime || new Date();
    this.logger.log(`[Orchestrator] Starting execution at ${executionTime.toISOString()}`);

    const scanners = await this.getActiveScanners();
    const scannersToRun = this.filterScheduledScanners(scanners, executionTime);
    const executionResults = await this.executeScanners(scannersToRun);
    const summary = this.calculateSummary(executionResults);

    this.logCompletionSummary(summary);

    return {
      executionTime,
      totalScanners: scanners.length,
      scannersExecuted: scannersToRun.length,
      results: executionResults,
      summary,
    };
  }

  /**
   * Fetch all active scanners from the database
   */
  private async getActiveScanners(): Promise<Scanner[]> {
    const scanners = await this.scannerRepo.find({
      where: { isActive: true },
      relations: ['strategy', 'user'],
    });

    this.logger.log(`[Orchestrator] Found ${scanners.length} active scanners`);
    return scanners;
  }

  /**
   * Filter scanners that should run at the given time based on their cron expressions
   */
  private filterScheduledScanners(scanners: Scanner[], executionTime: Date): Scanner[] {
    const scannersToRun = scanners.filter((scanner) =>
      this.isScannerScheduled(scanner, executionTime),
    );

    this.logger.log(`[Orchestrator] ${scannersToRun.length} scanners scheduled to run`);

    if (scannersToRun.length > 0) {
      this.logger.log(`[Orchestrator] Executing: ${scannersToRun.map((s) => s.name).join(', ')}`);
    }

    return scannersToRun;
  }

  /**
   * Check if a scanner is scheduled to run at the given time
   * Returns false if the cron expression is invalid
   */
  private isScannerScheduled(scanner: Scanner, executionTime: Date): boolean {
    try {
      return this.shouldRunNow(scanner.cronExpression, executionTime);
    } catch (error) {
      this.logger.error(
        `[Orchestrator] Invalid cron expression for scanner ${scanner.id}: ${scanner.cronExpression}`,
        error,
      );
      return false;
    }
  }

  /**
   * Execute all scanners in parallel and return their results
   */
  private async executeScanners(scanners: Scanner[]): Promise<ScannerExecutionResult[]> {
    const settledResults = await Promise.allSettled(
      scanners.map((scanner) => this.executeScanner(scanner)),
    );

    return settledResults.map((result, index) =>
      this.convertToExecutionResult(result, scanners[index]),
    );
  }

  /**
   * Convert a Promise settlement result to a ScannerExecutionResult
   */
  private convertToExecutionResult(
    result: PromiseSettledResult<ScannerExecutionResult>,
    scanner: Scanner,
  ): ScannerExecutionResult {
    if (result.status === 'fulfilled') {
      return result.value;
    }

    return {
      scannerId: scanner.id,
      scannerName: scanner.name,
      success: false,
      symbolsAnalyzed: 0,
      duration: 0,
      error: result.reason?.message || 'Unknown error',
    };
  }

  /**
   * Calculate summary statistics from execution results
   */
  private calculateSummary(results: ScannerExecutionResult[]): {
    successful: number;
    failed: number;
    totalDuration: number;
  } {
    return {
      successful: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
      totalDuration: results.reduce((sum, r) => sum + r.duration, 0),
    };
  }

  /**
   * Log completion summary to console
   */
  private logCompletionSummary(summary: {
    successful: number;
    failed: number;
    totalDuration: number;
  }): void {
    this.logger.log(
      `[Orchestrator] Completed: ${summary.successful} successful, ${summary.failed} failed (${summary.totalDuration}ms total)`,
    );
  }

  /**
   * Check if a scanner should run based on its cron expression
   * Compares the cron schedule against the current time (rounded to the minute)
   */
  private shouldRunNow(cronExpression: string, now: Date): boolean {
    const currentMinute = this.roundToMinute(now);
    const nextScheduledTime = this.getNextScheduledTime(cronExpression, currentMinute);
    const matches = this.timesMatch(nextScheduledTime, currentMinute);

    if (matches) {
      this.logger.debug(
        `[Cron] Expression "${cronExpression}" matches ${currentMinute.toISOString()}`,
      );
    }

    return matches;
  }

  /**
   * Round a date down to the start of the minute (removes seconds and milliseconds)
   */
  private roundToMinute(date: Date): Date {
    const rounded = new Date(date);
    rounded.setSeconds(0, 0);
    return rounded;
  }

  /**
   * Get the next scheduled time for a cron expression after a given date
   */
  private getNextScheduledTime(cronExpression: string, afterDate: Date): Date {
    const oneMinuteBefore = new Date(afterDate.getTime() - 60000);
    const interval = cronParser.default.parse(cronExpression, {
      currentDate: oneMinuteBefore,
    });
    return interval.next().toDate();
  }

  /**
   * Check if two dates represent the same minute
   */
  private timesMatch(date1: Date, date2: Date): boolean {
    return date1.getTime() === date2.getTime();
  }

  /**
   * Execute a single scanner - analyze all its symbols
   */
  private async executeScanner(scanner: Scanner): Promise<ScannerExecutionResult> {
    const startTime = Date.now();
    this.logScannerStart(scanner);

    try {
      const symbols = await this.getActiveScannerSymbols(scanner.id);

      if (symbols.length === 0) {
        return this.createEmptyResult(scanner, startTime);
      }

      this.logSymbolsToAnalyze(scanner, symbols);

      await this.analyzeAllSymbols(scanner, symbols);

      const duration = Date.now() - startTime;
      this.logScannerCompletion(scanner, symbols.length, duration);

      return this.createSuccessResult(scanner, symbols.length, duration);
    } catch (error) {
      return this.createErrorResult(scanner, error, startTime);
    }
  }

  /**
   * Get all active symbols for a scanner
   */
  private async getActiveScannerSymbols(scannerId: string): Promise<ScannerSymbol[]> {
    return this.scannerSymbolRepo.find({
      where: {
        scannerId,
        isActive: true,
      },
    });
  }

  /**
   * Analyze all symbols for a scanner
   */
  private async analyzeAllSymbols(scanner: Scanner, symbols: ScannerSymbol[]): Promise<void> {
    const results = await Promise.allSettled(
      symbols.map((symbolEntity) => this.analyzeSymbol(scanner, symbolEntity.symbol)),
    );

    const failed = results.filter((r) => r.status === 'rejected').length;

    if (failed > 0) {
      this.logger.warn(
        `[Scanner ${scanner.id}] ${failed} of ${symbols.length} symbols failed analysis`,
      );
    }
  }

  /**
   * Create a result for a scanner with no symbols
   */
  private createEmptyResult(scanner: Scanner, startTime: number): ScannerExecutionResult {
    this.logger.warn(`[Scanner ${scanner.id}] No active symbols to scan`);
    return {
      scannerId: scanner.id,
      scannerName: scanner.name,
      success: true,
      symbolsAnalyzed: 0,
      duration: Date.now() - startTime,
    };
  }

  /**
   * Create a successful execution result
   */
  private createSuccessResult(
    scanner: Scanner,
    symbolCount: number,
    duration: number,
  ): ScannerExecutionResult {
    return {
      scannerId: scanner.id,
      scannerName: scanner.name,
      success: true,
      symbolsAnalyzed: symbolCount,
      duration,
    };
  }

  /**
   * Create an error execution result
   */
  private createErrorResult(
    scanner: Scanner,
    error: unknown,
    startTime: number,
  ): ScannerExecutionResult {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;

    this.logger.error(`[Scanner ${scanner.id}] Failed to execute:`, errorStack);

    return {
      scannerId: scanner.id,
      scannerName: scanner.name,
      success: false,
      symbolsAnalyzed: 0,
      duration,
      error: errorMessage,
    };
  }

  /**
   * Log scanner start
   */
  private logScannerStart(scanner: Scanner): void {
    this.logger.log(
      `[Scanner ${scanner.id}] Starting: ${scanner.name} (${scanner.cronExpression})`,
    );
  }

  /**
   * Log symbols to be analyzed
   */
  private logSymbolsToAnalyze(scanner: Scanner, symbols: ScannerSymbol[]): void {
    this.logger.log(
      `[Scanner ${scanner.id}] Analyzing ${symbols.length} symbols: ${symbols.map((s) => s.symbol).join(', ')}`,
    );
  }

  /**
   * Log scanner completion
   */
  private logScannerCompletion(scanner: Scanner, symbolCount: number, duration: number): void {
    this.logger.log(
      `[Scanner ${scanner.id}] Completed in ${duration}ms: ${symbolCount} symbols analyzed`,
    );
  }

  /**
   * Analyze a single symbol using the scanner's strategy
   * TODO: Implement actual strategy execution logic
   */
  private async analyzeSymbol(
    scanner: Scanner,
    symbol: string,
  ): Promise<{ symbol: string; timestamp: Date; analyzed: boolean }> {
    this.logger.debug(`[Scanner ${scanner.id}] Analyzing ${symbol}`);

    // Simulate some work
    await new Promise((resolve) => setTimeout(resolve, 100));

    // TODO: Implement strategy execution
    // 1. Fetch market data for symbol (Schwab API, Finnhub, etc.)
    // 2. Apply trading strategy rules from scanner.strategy
    // 3. Generate signals/alerts based on conditions
    // 4. Store results in database

    return {
      symbol,
      timestamp: new Date(),
      analyzed: true,
    };
  }

  /**
   * Get next execution times for all active scanners
   * Useful for debugging and testing
   */
  async getSchedulePreview(hours: number = 24): Promise<
    Array<{
      scannerId: string;
      scannerName: string;
      cronExpression: string;
      strategyName?: string;
      nextRuns?: Date[];
      error?: string;
    }>
  > {
    const scanners = await this.fetchScannersWithStrategy();
    return scanners.map((scanner) => this.buildScannerPreview(scanner, hours));
  }

  /**
   * Fetch all active scanners with their strategy relation
   */
  private async fetchScannersWithStrategy(): Promise<Scanner[]> {
    return this.scannerRepo.find({
      where: { isActive: true },
      relations: ['strategy'],
    });
  }

  /**
   * Build preview for a single scanner
   */
  private buildScannerPreview(
    scanner: Scanner,
    hours: number,
  ): {
    scannerId: string;
    scannerName: string;
    cronExpression: string;
    strategyName?: string;
    nextRuns?: Date[];
    error?: string;
  } {
    try {
      const nextRuns = this.calculateNextRuns(scanner.cronExpression, hours);

      return {
        scannerId: scanner.id,
        scannerName: scanner.name,
        cronExpression: scanner.cronExpression,
        strategyName: scanner.strategy?.name,
        nextRuns: nextRuns.slice(0, 5), // Show next 5 runs
      };
    } catch (error) {
      return this.buildPreviewError(scanner);
    }
  }

  /**
   * Calculate next run times within the specified time range
   */
  private calculateNextRuns(cronExpression: string, hours: number): Date[] {
    const interval = cronParser.default.parse(cronExpression);
    const nextRuns: Date[] = [];
    const cutoffTime = Date.now() + hours * 60 * 60 * 1000;
    const maxIterations = Math.min(10, hours * 60);

    for (let i = 0; i < maxIterations; i++) {
      const next = interval.next();
      const nextTime = next.toDate();

      if (nextTime.getTime() > cutoffTime) {
        break;
      }

      nextRuns.push(nextTime);
    }

    return nextRuns;
  }

  /**
   * Build error response for invalid cron expression
   */
  private buildPreviewError(scanner: Scanner): {
    scannerId: string;
    scannerName: string;
    cronExpression: string;
    error: string;
  } {
    return {
      scannerId: scanner.id,
      scannerName: scanner.name,
      cronExpression: scanner.cronExpression,
      error: 'Invalid cron expression',
    };
  }
}
