import { Injectable, Logger } from '@nestjs/common';
import {
  LLMTool,
  LLMToolSchema,
  LLMToolResult,
  LLMToolContext,
  CalculateTechnicalIndicatorsParams,
  TechnicalIndicatorsResult,
} from '../interfaces/llm-tool.interface';
import { PriceData } from '../../strategy/technical-analysis/interfaces/indicator-types.interface';
import { TechnicalAnalysisService } from '../../strategy/technical-analysis/technical-analysis.service';
import { GetHistoricalDataTool } from './get-historical-data.tool';
import { TechnicalIndicator, MovingAverageType } from '../../shared/enums';
import { AlpacaTimeframe } from '../../alpaca/interfaces/alpaca.interface';

/**
 * Tool for calculating technical indicators
 *
 * Provides LLMs with access to technical analysis calculations including RSI, MACD,
 * moving averages, support/resistance levels, and Fibonacci retracements.
 */
@Injectable()
export class CalculateTechnicalIndicatorsTool
  implements LLMTool<CalculateTechnicalIndicatorsParams, TechnicalIndicatorsResult>
{
  private readonly logger = new Logger(CalculateTechnicalIndicatorsTool.name);

  readonly schema: LLMToolSchema = {
    name: 'calculateTechnicalIndicators',
    description:
      'Calculate technical analysis indicators (RSI, MACD, moving averages, support/resistance, Fibonacci) for a given symbol. Can use provided data or fetch fresh market data.',
    parameters: {
      symbol: {
        type: 'string',
        description: 'Stock symbol to analyze (e.g., "AAPL", "MSFT", "SPY")',
        required: true,
      },
      indicators: {
        type: 'array',
        description: 'Array of indicators to calculate',
        items: {
          type: 'string',
          description: 'Technical indicator name',
          enum: Object.values(TechnicalIndicator),
        },
        required: true,
      },
      timeframe: {
        type: 'string',
        description: 'Time interval for price data (only used if data is not provided)',
        enum: [
          '1Min',
          '5Min',
          '15Min',
          '30Min',
          '1Hour',
          '2Hour',
          '4Hour',
          '1Day',
          '1Week',
          '1Month',
        ],
      },
      period: {
        type: 'number',
        description:
          'Number of periods for data fetching and default indicator periods (default: 100)',
        minimum: 20,
        maximum: 1000,
      },
      rsiPeriod: {
        type: 'number',
        description: 'Period for RSI calculation (default: 14)',
        minimum: 2,
        maximum: 100,
      },
      macdFast: {
        type: 'number',
        description: 'Fast period for MACD calculation (default: 12)',
        minimum: 1,
        maximum: 50,
      },
      macdSlow: {
        type: 'number',
        description: 'Slow period for MACD calculation (default: 26)',
        minimum: 1,
        maximum: 100,
      },
      macdSignal: {
        type: 'number',
        description: 'Signal period for MACD calculation (default: 9)',
        minimum: 1,
        maximum: 50,
      },
      movingAveragePeriods: {
        type: 'array',
        description: 'Array of periods for moving average calculations (default: [20, 50, 200])',
        items: {
          type: 'number',
          description: 'Period value for moving average calculation',
          minimum: 1,
          maximum: 500,
        },
      },
    },
    requiredParameters: ['symbol', 'indicators'],
  };

  constructor(
    private readonly technicalAnalysisService: TechnicalAnalysisService,
    private readonly historicalDataTool: GetHistoricalDataTool,
  ) {}

  async execute(
    params: CalculateTechnicalIndicatorsParams,
    context: LLMToolContext,
  ): Promise<LLMToolResult<TechnicalIndicatorsResult>> {
    const startTime = Date.now();

    try {
      this.logger.debug(`Calculating technical indicators for ${params.symbol}`, {
        userId: context.userId,
        symbol: params.symbol,
        indicators: params.indicators,
      });

      const validation = this.validateParameters(params);
      if (!validation.valid) {
        return {
          success: false,
          error: {
            code: 'INVALID_PARAMETERS',
            message: validation.message!,
          },
        };
      }

      let priceData: PriceData[];
      let timeframe = params.timeframe || '1Day';

      if (params.data && params.data.length > 0) {
        priceData = params.data;
        this.logger.debug(`Using provided price data (${priceData.length} bars)`);
      } else {
        const historicalDataResult = await this.historicalDataTool.execute(
          {
            symbol: params.symbol,
            timeframe: timeframe as AlpacaTimeframe,
            period: params.period || 100,
          },
          context,
        );

        if (!historicalDataResult.success || !historicalDataResult.data) {
          return {
            success: false,
            error: {
              code: 'DATA_FETCH_ERROR',
              message: 'Failed to fetch historical data for technical analysis',
              details: historicalDataResult.error,
            },
          };
        }

        priceData = historicalDataResult.data.bars;
        timeframe = historicalDataResult.data.timeframe;
        this.logger.debug(`Fetched ${priceData.length} bars for analysis`);
      }

      if (priceData.length < 20) {
        return {
          success: false,
          error: {
            code: 'INSUFFICIENT_DATA',
            message: `Insufficient data for technical analysis. Need at least 20 bars, got ${priceData.length}`,
          },
        };
      }

      const calculations: TechnicalIndicatorsResult['calculations'] = {};

      for (const indicator of params.indicators) {
        try {
          switch (indicator) {
            case TechnicalIndicator.RSI: {
              const rsiResult = this.technicalAnalysisService.calculateRSI(
                priceData,
                params.rsiPeriod || 14,
              );
              calculations.rsi = {
                current: rsiResult.current,
                values: rsiResult.values,
                isOverbought: rsiResult.isOverbought,
                isOversold: rsiResult.isOversold,
              };
              break;
            }

            case TechnicalIndicator.MACD: {
              const macdResult = this.technicalAnalysisService.calculateMACD(
                priceData,
                params.macdFast || 12,
                params.macdSlow || 26,
                params.macdSignal || 9,
              );
              calculations.macd = {
                current: macdResult.current,
                bullishCrossover: macdResult.bullishCrossover,
                bearishCrossover: macdResult.bearishCrossover,
              };
              break;
            }

            case TechnicalIndicator.SMA:
            case TechnicalIndicator.EMA: {
              const type =
                indicator === TechnicalIndicator.SMA
                  ? MovingAverageType.SMA
                  : MovingAverageType.EMA;
              const periods = params.movingAveragePeriods || [20, 50, 200];
              const maResults = this.technicalAnalysisService.calculateMultipleMovingAverages(
                priceData,
                periods,
                type,
              );

              if (!calculations.movingAverages) {
                calculations.movingAverages = [];
              }

              Object.entries(maResults).forEach(([periodStr, result]) => {
                calculations.movingAverages!.push({
                  type,
                  period: parseInt(periodStr),
                  current: result.current,
                  values: result.values,
                });
              });
              break;
            }

            case TechnicalIndicator.SUPPORT_RESISTANCE: {
              const srResult = this.technicalAnalysisService.calculateSupportResistance(priceData);
              calculations.supportResistance = {
                support: srResult.support,
                resistance: srResult.resistance,
                nearestSupport: srResult.nearestSupport,
                nearestResistance: srResult.nearestResistance,
              };
              break;
            }

            case TechnicalIndicator.FIBONACCI: {
              const fibResult = this.technicalAnalysisService.calculateFibonacci(priceData);
              calculations.fibonacci = {
                high: fibResult.high,
                low: fibResult.low,
                levels: fibResult.levels,
              };
              break;
            }

            default:
              this.logger.warn(`Unknown indicator requested: ${indicator}`);
          }
        } catch (error) {
          this.logIndicatorCalculationError(indicator, error);
        }
      }

      const result: TechnicalIndicatorsResult = {
        symbol: params.symbol.toUpperCase(),
        timeframe,
        calculations,
        analysisTimestamp: new Date(),
      };

      this.logger.log(`Successfully calculated technical indicators for ${params.symbol}`, {
        userId: context.userId,
        symbol: params.symbol,
        indicatorsCalculated: Object.keys(calculations),
        dataPoints: priceData.length,
      });

      return {
        success: true,
        data: result,
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: params.data ? 'PROVIDED' : 'FETCHED',
          cacheHit: false,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      this.logger.error(
        `Failed to calculate technical indicators for ${params.symbol}: ${errorMessage}`,
        {
          userId: context.userId,
          symbol: params.symbol,
          error: errorMessage,
        },
      );

      return {
        success: false,
        error: {
          code: 'CALCULATION_ERROR',
          message: `Failed to calculate technical indicators: ${errorMessage}`,
          details: error instanceof Error ? error.stack : undefined,
        },
        metadata: {
          executionTimeMs: Date.now() - startTime,
        },
      };
    }
  }

  private validateParameters(params: CalculateTechnicalIndicatorsParams): {
    valid: boolean;
    message?: string;
  } {
    const symbolValidation = this.validateSymbol(params.symbol);
    if (!symbolValidation.valid) return symbolValidation;

    const indicatorsValidation = this.validateIndicators(params.indicators);
    if (!indicatorsValidation.valid) return indicatorsValidation;

    const periodsValidation = this.validatePeriods(params);
    if (!periodsValidation.valid) return periodsValidation;

    return { valid: true };
  }

  private validateSymbol(symbol: string): { valid: boolean; message?: string } {
    if (!symbol || symbol.length === 0 || symbol.length > 10) {
      return {
        valid: false,
        message: 'Symbol must be a non-empty string with maximum 10 characters.',
      };
    }
    return { valid: true };
  }

  private validateIndicators(indicators: TechnicalIndicator[]): { valid: boolean; message?: string } {
    if (!indicators || indicators.length === 0) {
      return {
        valid: false,
        message: 'At least one indicator must be specified.',
      };
    }

    const validIndicators = Object.values(TechnicalIndicator);
    const invalidIndicators = indicators.filter((ind) => !validIndicators.includes(ind));
    if (invalidIndicators.length > 0) {
      return {
        valid: false,
        message: `Invalid indicators: ${invalidIndicators.join(', ')}. Valid options: ${validIndicators.join(', ')}.`,
      };
    }

    return { valid: true };
  }

  private validatePeriods(params: CalculateTechnicalIndicatorsParams): { valid: boolean; message?: string } {
    if (params.rsiPeriod && (params.rsiPeriod < 2 || params.rsiPeriod > 100)) {
      return {
        valid: false,
        message: 'RSI period must be between 2 and 100.',
      };
    }

    if (params.macdFast && params.macdSlow && params.macdFast >= params.macdSlow) {
      return {
        valid: false,
        message: 'MACD fast period must be less than slow period.',
      };
    }

    if (params.movingAveragePeriods) {
      const invalidPeriods = params.movingAveragePeriods.filter((p) => p < 1 || p > 500);
      if (invalidPeriods.length > 0) {
        return {
          valid: false,
          message: `Moving average periods must be between 1 and 500. Invalid: ${invalidPeriods.join(', ')}.`,
        };
      }
    }

    return { valid: true };
  }

  private logIndicatorCalculationError(indicator: TechnicalIndicator, error: unknown): void {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    this.logger.warn(`Failed to calculate ${indicator}: ${errorMessage}`);
  }
}
