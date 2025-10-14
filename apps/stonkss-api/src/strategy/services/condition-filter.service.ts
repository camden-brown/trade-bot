import { Injectable } from '@nestjs/common';
import { StrategyEntryCondition } from '../entities/strategy-entry-condition.entity';
import { StrategyExitCondition } from '../entities/strategy-exit-condition.entity';

/**
 * Helper service for filtering and sorting strategy conditions
 */
@Injectable()
export class ConditionFilter {
  /**
   * Get only enabled entry conditions from a strategy
   */
  getEnabledEntryConditions(conditions: StrategyEntryCondition[]): StrategyEntryCondition[] {
    return conditions.filter((c) => c.isEnabled);
  }

  /**
   * Get only enabled exit conditions from a strategy, sorted by priority
   */
  getEnabledExitConditionsSortedByPriority(
    conditions: StrategyExitCondition[],
  ): StrategyExitCondition[] {
    return conditions.filter((c) => c.isEnabled).sort((a, b) => a.priority - b.priority);
  }

  /**
   * Partition entry conditions into required and optional groups
   */
  partitionEntryConditions(conditions: StrategyEntryCondition[]): {
    required: StrategyEntryCondition[];
    optional: StrategyEntryCondition[];
  } {
    return {
      required: conditions.filter((c) => c.isRequired),
      optional: conditions.filter((c) => !c.isRequired),
    };
  }
}
