import { Injectable } from '@nestjs/common';
import { ConditionEvaluationResult } from '../interfaces';

/**
 * Helper service for aggregating and analyzing condition evaluation results
 */
@Injectable()
export class ConditionResultAggregator {
  /**
   * Calculate average confidence from multiple condition results
   */
  calculateAverageConfidence(results: Array<{ result: ConditionEvaluationResult }>): number {
    if (results.length === 0) return 0;

    const confidences = this.extractValidConfidences(results);

    if (confidences.length === 0) return 50;

    const average = confidences.reduce((sum, c) => sum + c, 0) / confidences.length;

    return Math.min(95, average);
  }

  /**
   * Separate results into passed and failed groups
   */
  partitionResults<T extends { result: ConditionEvaluationResult }>(
    results: T[],
  ): { passed: T[]; failed: T[] } {
    return {
      passed: results.filter((r) => r.result.passed),
      failed: results.filter((r) => !r.result.passed),
    };
  }

  /**
   * Extract failure reasons from failed condition results
   */
  extractFailureReasons(
    results: Array<{ conditionType: string; result: ConditionEvaluationResult }>,
  ): string[] {
    return results.map((r) => `Required ${r.conditionType} failed: ${r.result.reason}`);
  }

  /**
   * Extract exit reasons from triggered conditions
   */
  extractExitReasons(results: Array<{ result: ConditionEvaluationResult }>): string[] {
    return results.map((r) => r.result.reason);
  }

  /**
   * Extract valid confidence values, filtering out invalid ones
   */
  private extractValidConfidences(results: Array<{ result: ConditionEvaluationResult }>): number[] {
    return results.map((r) => r.result.confidence ?? 50).filter((c) => c > 0);
  }
}
