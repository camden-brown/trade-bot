/**
 * Position sizing methods for calculating trade quantities
 */
export enum PositionSizingMethod {
  /**
   * Divides allocated cash equally among all trades
   */
  EQUAL_WEIGHT = 'EQUAL_WEIGHT',

  /**
   * Allocates more cash to higher confidence trades
   * HIGH confidence gets 3x weight, MEDIUM gets 2x, LOW gets 1x
   */
  CONFIDENCE_BASED = 'CONFIDENCE_BASED',

  /**
   * Allocates more cash to better risk/reward ratios
   */
  RISK_BASED = 'RISK_BASED',

  /**
   * Uses AI-suggested quantities without modification
   */
  CUSTOM = 'CUSTOM',
}
