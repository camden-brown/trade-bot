import { Injectable } from '@nestjs/common';
import { PriceData, SupportResistanceResult, TechnicalIndicator } from '../interfaces/indicator-types.interface';
import { findLocalMaxima, findLocalMinima, roundTo } from '../utils/calculation.utils';

/**
 * Support and Resistance Level Detector
 * 
 * Identifies key support and resistance levels based on local maxima and minima
 * in historical price data. These levels represent areas where price has
 * historically reversed direction.
 */
@Injectable()
export class SupportResistanceCalculator implements TechnicalIndicator<SupportResistanceResult> {
  readonly name = 'SupportResistance';

  /**
   * Calculate support and resistance levels
   * 
   * @param data Price data (array of PriceData or closing prices)
   * @param window Window size for detecting local peaks/valleys (default: 5)
   * @param clusterThreshold Percentage threshold for clustering similar levels (default: 0.02 = 2%)
   * @returns Support and resistance calculation result
   */
  calculate(
    data: PriceData[] | number[],
    window: number = 5,
    clusterThreshold: number = 0.02
  ): SupportResistanceResult {
    // Extract closing prices if PriceData format
    const closingPrices = Array.isArray(data) && typeof data[0] === 'object' 
      ? (data as PriceData[]).map(d => d.close)
      : data as number[];

    if (closingPrices.length < window * 2 + 1) {
      throw new Error(`Insufficient data for support/resistance calculation. Need at least ${window * 2 + 1} prices.`);
    }

    const currentPrice = closingPrices[closingPrices.length - 1];

    // Find local maxima (resistance) and minima (support)
    const resistanceLevels = this.clusterLevels(
      findLocalMaxima(closingPrices, window),
      clusterThreshold
    );
    const supportLevels = this.clusterLevels(
      findLocalMinima(closingPrices, window),
      clusterThreshold
    );

    // Sort levels
    const sortedResistance = resistanceLevels.sort((a, b) => a - b);
    const sortedSupport = supportLevels.sort((a, b) => a - b);

    // Find nearest levels
    const nearestResistance = this.findNearestAbove(currentPrice, sortedResistance);
    const nearestSupport = this.findNearestBelow(currentPrice, sortedSupport);

    return {
      support: sortedSupport,
      resistance: sortedResistance,
      currentPrice: roundTo(currentPrice, 2),
      nearestSupport: nearestSupport ? roundTo(nearestSupport, 2) : null,
      nearestResistance: nearestResistance ? roundTo(nearestResistance, 2) : null,
    };
  }

  /**
   * Cluster similar price levels together
   * This reduces noise by grouping levels that are very close to each other
   */
  private clusterLevels(levels: number[], threshold: number): number[] {
    if (levels.length === 0) return [];

    const sorted = [...levels].sort((a, b) => a - b);
    const clustered: number[] = [];
    let currentCluster: number[] = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const percentDiff = Math.abs(sorted[i] - currentCluster[0]) / currentCluster[0];

      if (percentDiff <= threshold) {
        // Add to current cluster
        currentCluster.push(sorted[i]);
      } else {
        // Start new cluster
        clustered.push(this.averageCluster(currentCluster));
        currentCluster = [sorted[i]];
      }
    }

    // Don't forget the last cluster
    clustered.push(this.averageCluster(currentCluster));

    return clustered;
  }

  /**
   * Calculate average of clustered levels
   */
  private averageCluster(cluster: number[]): number {
    return cluster.reduce((sum, val) => sum + val, 0) / cluster.length;
  }

  /**
   * Find nearest level above current price
   */
  private findNearestAbove(price: number, levels: number[]): number | null {
    const above = levels.filter(level => level > price);
    return above.length > 0 ? above[0] : null;
  }

  /**
   * Find nearest level below current price
   */
  private findNearestBelow(price: number, levels: number[]): number | null {
    const below = levels.filter(level => level < price);
    return below.length > 0 ? below[below.length - 1] : null;
  }
}
