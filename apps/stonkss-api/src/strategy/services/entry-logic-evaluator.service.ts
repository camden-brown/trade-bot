import { Injectable } from '@nestjs/common';

/**
 * Service for applying entry logic rules
 *
 * Entry Logic:
 * - ALL required conditions must pass
 * - At least ONE optional condition must pass (if any exist)
 * - Both requirements must be met
 */
@Injectable()
export class EntryLogicEvaluator {
  /**
   * Determine if entry should be allowed based on required/optional condition results
   */
  shouldEnter(
    requiredPassedCount: number,
    requiredFailedCount: number,
    optionalPassedCount: number,
    optionalTotalCount: number,
  ): boolean {
    const allRequiredPass = this.allRequiredConditionsPass(requiredFailedCount);
    const anyOptionalPass = this.anyOptionalConditionPass(optionalPassedCount, optionalTotalCount);

    return allRequiredPass && anyOptionalPass;
  }

  /**
   * Build comprehensive failure reasons for entry rejection
   */
  buildFailureReasons(
    requiredFailureReasons: string[],
    optionalPassedCount: number,
    optionalTotalCount: number,
  ): string[] {
    const reasons: string[] = [];

    if (requiredFailureReasons.length > 0) {
      reasons.push(...requiredFailureReasons);
    }

    if (optionalTotalCount > 0 && optionalPassedCount === 0) {
      reasons.push('No optional conditions passed (at least one required)');
    }

    return reasons;
  }

  /**
   * Check if all required conditions passed
   */
  private allRequiredConditionsPass(failedCount: number): boolean {
    return failedCount === 0;
  }

  /**
   * Check if at least one optional condition passed (or no optional conditions exist)
   */
  private anyOptionalConditionPass(passedCount: number, totalCount: number): boolean {
    return totalCount === 0 || passedCount > 0;
  }
}
