import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { Scanner, ScannerSymbol } from '../../scanner/entities';
import { TechnicalAnalysisService } from '../../strategy/technical-analysis/technical-analysis.service';
import { TradingAnalysisService } from '../../llm/services/trading-analysis.service';
import { AlpacaApiService } from '../../alpaca/alpaca-api.service';
import {
  AlpacaHistoricalBarsParams,
  AlpacaTimeframe,
  AlpacaHistoricalData,
} from '../../alpaca/interfaces/alpaca.interface';
import { PriceData } from '../../strategy/technical-analysis/interfaces/indicator-types.interface';
import {
  DiscordEmbedFormatterService,
  ScannerAnalysisResult as FormatterResult,
} from '../services/discord-embed-formatter.service';

interface ScannerAnalysisResult extends FormatterResult {
  technicalIndicators: TechnicalAnalysisResult;
}

interface TechnicalAnalysisResult {
  rsi: unknown;
  macd: unknown;
  movingAverages: unknown;
  supportResistance: unknown;
  fibonacci: unknown;
}

/**
 * Discord command handler for scanner analysis
 *
 * Executes AI-powered technical analysis on user's scanner symbols
 * and provides trading recommendations through Discord with Claude AI
 */
@Injectable()
export class DiscordScannerCommandHandler extends BaseCommandHandler {
  constructor(
    @InjectRepository(Scanner)
    private scannerRepo: Repository<Scanner>,
    @InjectRepository(ScannerSymbol)
    private scannerSymbolRepo: Repository<ScannerSymbol>,
    private technicalAnalysisService: TechnicalAnalysisService,
    private tradingAnalysisService: TradingAnalysisService,
    private alpacaApiService: AlpacaApiService,
    private embedFormatter: DiscordEmbedFormatterService,
  ) {
    super(DiscordScannerCommandHandler.name);
  }

  getCommandName(): string {
    return 'scanner';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    try {
      if (args.length === 0) {
        await this.sendUsageMessage(message);
        return;
      }

      const strategyName = args.join(' ').replace(/['"]/g, '');

      await this.executeAnalysis(message, strategyName, userId);
    } catch (error) {
      this.logger.error('Scanner command failed:', error);
      await this.sendErrorMessage(message, 'Scanner analysis failed. Please try again.');
    }
  }

  private async executeAnalysis(
    message: Message,
    strategyName: string,
    userId: string,
  ): Promise<void> {
    const analysisMessage = await message.reply('🔍 Starting scanner analysis...');

    try {
      const scanner = await this.findUserScanner(userId, strategyName);
      if (!scanner) {
        await analysisMessage.edit(`❌ Scanner with strategy "${strategyName}" not found.`);
        return;
      }

      const symbols = await this.getActiveScannerSymbols(scanner.id);
      if (symbols.length === 0) {
        await analysisMessage.edit(
          `📊 Scanner "${scanner.name}" has no active symbols to analyze.`,
        );
        return;
      }

      await analysisMessage.edit(`📈 Analyzing ${symbols.length} symbols for "${scanner.name}"...`);

      const results = await this.analyzeSymbols(
        symbols.map((s) => s.symbol),
        scanner,
        userId,
      );

      await this.sendAnalysisResults(message, scanner, results, analysisMessage);
    } catch (error) {
      this.logger.error(`Analysis failed for strategy "${strategyName}":`, error);
      await analysisMessage.edit('❌ Analysis failed. Please check your scanner configuration.');
    }
  }

  private async findUserByDiscordId(discordUserId: string): Promise<null> {
    // For now, we'll use the userId passed to the handler (bot owner)
    // In a full implementation, you'd need to map Discord users to system users
    // This is a simplified approach for the MVP
    this.logger.warn(`Discord user ${discordUserId} lookup not implemented - using bot owner`);
    return null; // This will be handled in the calling code
  }

  private async findUserScanner(userId: string, strategyName: string): Promise<Scanner | null> {
    return this.scannerRepo.findOne({
      where: {
        userId,
        name: strategyName,
        isActive: true,
      },
      relations: ['strategy'],
    });
  }

  private async getActiveScannerSymbols(scannerId: string): Promise<ScannerSymbol[]> {
    return this.scannerSymbolRepo.find({
      where: {
        scannerId,
        isActive: true,
      },
    });
  }

  private async analyzeSymbols(
    symbols: string[],
    scanner: Scanner,
    userId: string,
  ): Promise<ScannerAnalysisResult[]> {
    const analysisPromises = symbols.map((symbol) => this.analyzeSymbol(symbol, scanner, userId));
    const results = await Promise.allSettled(analysisPromises);

    return results.map((result, index) => {
      const symbol = symbols[index];
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        this.logger.error(`Analysis failed for ${symbol}:`, result.reason);
        return {
          symbol,
          recommendation: 'Analysis failed',
          confidence: 0,
          technicalIndicators: {
            rsi: null,
            macd: null,
            movingAverages: null,
            supportResistance: null,
            fibonacci: null,
          },
          error: result.reason instanceof Error ? result.reason.message : 'Unknown error',
        };
      }
    });
  }

  private async analyzeSymbol(
    symbol: string,
    scanner: Scanner,
    userId: string,
  ): Promise<ScannerAnalysisResult> {
    try {
      const historicalData = await this.fetchHistoricalData(symbol, userId);
      const technicalIndicators = await this.calculateTechnicalIndicators(symbol, historicalData);
      const currentPrice = this.getCurrentPrice(historicalData);
      const aiAnalysis = await this.performAiAnalysis(
        symbol,
        technicalIndicators,
        scanner,
        currentPrice,
        userId,
      );

      return {
        symbol,
        recommendation: aiAnalysis.recommendation,
        confidence: aiAnalysis.confidence,
        entry: aiAnalysis.entry,
        stopLoss: aiAnalysis.stopLoss,
        takeProfit: aiAnalysis.takeProfit,
        reasoning: aiAnalysis.reasoning,
        currentPrice,
        technicalIndicators: technicalIndicators as TechnicalAnalysisResult,
      };
    } catch (error) {
      throw new Error(
        `Failed to analyze ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private async fetchHistoricalData(symbol: string, userId: string): Promise<AlpacaHistoricalData> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 300); // 300 days to get ~210 trading days for 200-day SMA

    const params: AlpacaHistoricalBarsParams = {
      symbol,
      timeframe: '1Day' as AlpacaTimeframe,
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      limit: 250, // Increased limit to accommodate longer lookback
      feed: 'iex', // Use IEX feed for free tier compatibility
    };

    return this.alpacaApiService.getHistoricalDataForAnalysis(userId, params);
  }

  private async calculateTechnicalIndicators(
    symbol: string,
    historicalData: AlpacaHistoricalData,
  ): Promise<TechnicalAnalysisResult> {
    const priceData = this.transformAlpacaDataToPriceData(historicalData);

    return this.technicalAnalysisService.performComprehensiveAnalysis(
      priceData,
    ) as TechnicalAnalysisResult;
  }

  private transformAlpacaDataToPriceData(historicalData: AlpacaHistoricalData): PriceData[] {
    if (!historicalData?.timestamps || !Array.isArray(historicalData.timestamps)) {
      throw new Error('Invalid historical data format');
    }

    return historicalData.timestamps.map((timestamp, index) => ({
      timestamp,
      open: historicalData.open[index],
      high: historicalData.high[index],
      low: historicalData.low[index],
      close: historicalData.close[index],
      volume: historicalData.volume[index],
    }));
  }

  private getCurrentPrice(historicalData: AlpacaHistoricalData): number {
    if (!historicalData?.close || historicalData.close.length === 0) {
      throw new Error('No price data available');
    }
    return historicalData.close[historicalData.close.length - 1];
  }

  private async performAiAnalysis(
    symbol: string,
    technicalIndicators: TechnicalAnalysisResult,
    scanner: Scanner,
    currentPrice: number,
    userId: string,
  ): Promise<{
    recommendation: string;
    confidence: number;
    entry?: number;
    stopLoss?: number;
    takeProfit?: number;
    reasoning?: string;
  }> {
    try {
      // Use Claude AI for analysis
      const analysis = await this.tradingAnalysisService.analyzeTradingOpportunity(
        userId,
        symbol,
        currentPrice,
        technicalIndicators,
        {
          name: scanner.strategy?.name,
          description: scanner.strategy?.description,
        },
      );

      this.logger.log(`Claude analysis complete for ${symbol}: ${analysis.recommendation}`);

      return {
        recommendation: analysis.recommendation,
        confidence: analysis.confidence,
        entry: analysis.entry,
        stopLoss: analysis.stopLoss,
        takeProfit: analysis.takeProfit,
        reasoning: analysis.reasoning,
      };
    } catch (error) {
      this.logger.warn(
        `Claude analysis failed for ${symbol}, falling back to mock: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );

      // Fallback to mock recommendation if Claude fails
      return this.generateMockRecommendation(technicalIndicators, currentPrice);
    }
  }

  private generateMockRecommendation(
    indicators: TechnicalAnalysisResult,
    currentPrice: number,
  ): {
    recommendation: string;
    confidence: number;
    entry?: number;
    stopLoss?: number;
    takeProfit?: number;
    reasoning?: string;
  } {
    try {
      const rsi = indicators.rsi as { current: number } | undefined;
      const macd = indicators.macd as
        | {
            macd: number;
            signal: number;
            histogram: number;
          }
        | undefined;
      const movingAverages = indicators.movingAverages as
        | {
            sma20?: number;
            sma50?: number;
            sma200?: number;
          }
        | undefined;
      const supportResistance = indicators.supportResistance as
        | {
            support: number[];
            resistance: number[];
          }
        | undefined;

      let recommendation = 'HOLD';
      let confidence = 50;
      let entry: number | undefined;
      let stopLoss: number | undefined;
      let takeProfit: number | undefined;
      const reasons: string[] = [];

      // RSI-based signals
      if (rsi && typeof rsi.current === 'number') {
        if (rsi.current < 30) {
          recommendation = 'BUY';
          confidence += 15;
          reasons.push(`RSI oversold at ${rsi.current.toFixed(1)}`);

          // Entry at current price (oversold condition)
          entry = currentPrice;

          // Stop loss 3% below entry
          stopLoss = currentPrice * 0.97;

          // Take profit at nearest resistance or 5% gain
          if (supportResistance?.resistance && supportResistance.resistance.length > 0) {
            const nearestResistance = supportResistance.resistance
              .filter((r) => r > currentPrice)
              .sort((a, b) => a - b)[0];
            takeProfit = nearestResistance || currentPrice * 1.05;
          } else {
            takeProfit = currentPrice * 1.05;
          }
        } else if (rsi.current > 70) {
          recommendation = 'SELL';
          confidence += 15;
          reasons.push(`RSI overbought at ${rsi.current.toFixed(1)}`);

          // For sell signals, suggest exit at current price
          entry = currentPrice;
        } else if (rsi.current >= 40 && rsi.current <= 60) {
          reasons.push(`RSI neutral at ${rsi.current.toFixed(1)}`);
        }
      }

      // MACD-based signals
      if (macd && typeof macd.histogram === 'number') {
        if (macd.histogram > 0 && macd.macd > macd.signal) {
          if (recommendation === 'HOLD') {
            recommendation = 'BUY';
            confidence = 60;
          } else if (recommendation === 'BUY') {
            confidence += 10;
          }
          reasons.push('MACD bullish crossover');
        } else if (macd.histogram < 0 && macd.macd < macd.signal) {
          if (recommendation === 'HOLD') {
            recommendation = 'SELL';
            confidence = 60;
          } else if (recommendation === 'SELL') {
            confidence += 10;
          }
          reasons.push('MACD bearish crossover');
        }
      }

      // Moving Average trend analysis
      if (movingAverages?.sma20 && movingAverages?.sma50) {
        if (currentPrice > movingAverages.sma20 && movingAverages.sma20 > movingAverages.sma50) {
          if (recommendation === 'BUY') {
            confidence += 10;
          }
          reasons.push('Price above 20 & 50 SMA (uptrend)');
        } else if (
          currentPrice < movingAverages.sma20 &&
          movingAverages.sma20 < movingAverages.sma50
        ) {
          if (recommendation === 'SELL') {
            confidence += 10;
          }
          reasons.push('Price below 20 & 50 SMA (downtrend)');
        }
      }

      // Support/Resistance levels for entry refinement
      if (recommendation === 'BUY' && supportResistance?.support && !entry) {
        const nearestSupport = supportResistance.support
          .filter((s) => s <= currentPrice)
          .sort((a, b) => b - a)[0];

        if (nearestSupport && currentPrice - nearestSupport < currentPrice * 0.02) {
          entry = currentPrice;
          stopLoss = nearestSupport * 0.98;
          reasons.push(`Near support at $${nearestSupport.toFixed(2)}`);
          confidence += 5;
        }
      }

      // Cap confidence at 95
      confidence = Math.min(confidence, 95);

      const reasoning = reasons.length > 0 ? reasons.join(' • ') : 'Neutral market conditions';

      return {
        recommendation,
        confidence,
        entry: entry ? parseFloat(entry.toFixed(2)) : undefined,
        stopLoss: stopLoss ? parseFloat(stopLoss.toFixed(2)) : undefined,
        takeProfit: takeProfit ? parseFloat(takeProfit.toFixed(2)) : undefined,
        reasoning,
      };
    } catch (error) {
      this.logger.error('Error generating mock recommendation:', error);
      return {
        recommendation: 'HOLD',
        confidence: 25,
        reasoning: 'Unable to analyze technical indicators',
      };
    }
  }

  private buildAnalysisPrompt(
    symbol: string,
    technicalIndicators: TechnicalAnalysisResult,
    scanner: Scanner,
  ): string {
    return `
Analyze ${symbol} for trading opportunities based on the following:

Strategy: ${scanner.strategy?.name || 'Unknown'}
Description: ${scanner.strategy?.description || 'No description'}

Technical Indicators:
${JSON.stringify(technicalIndicators, null, 2)}

Provide a concise trading recommendation with:
1. Action (BUY/SELL/HOLD)
2. Confidence level (0-100)
3. Key reasoning (2-3 bullet points)

Format your response as:
RECOMMENDATION: [BUY/SELL/HOLD]
CONFIDENCE: [0-100]
REASONING:
- Point 1
- Point 2
- Point 3
    `.trim();
  }

  private parseAiResponse(response: string): { recommendation: string; confidence: number } {
    const lines = response.split('\n');
    let recommendation = 'HOLD';
    let confidence = 50;

    for (const line of lines) {
      if (line.startsWith('RECOMMENDATION:')) {
        recommendation = line.replace('RECOMMENDATION:', '').trim();
      } else if (line.startsWith('CONFIDENCE:')) {
        const confidenceStr = line.replace('CONFIDENCE:', '').trim();
        confidence = parseInt(confidenceStr, 10) || 50;
      }
    }

    return { recommendation, confidence };
  }

  private async sendAnalysisResults(
    originalMessage: Message,
    scanner: Scanner,
    results: ScannerAnalysisResult[],
    statusMessage: Message,
  ): Promise<void> {
    // Use the embed formatter service
    const formattedResults = this.embedFormatter.createScannerResultsEmbed(
      {
        name: scanner.name,
        strategyName: scanner.strategy?.name,
        strategyDescription: scanner.strategy?.description,
      },
      results,
    );

    await statusMessage.edit({
      content: '✅ Analysis complete!',
      ...formattedResults,
    });
  }

  private async sendUsageMessage(message: Message): Promise<void> {
    const embed = {
      title: '🔍 Scanner Command Usage',
      description: 'Execute AI-powered technical analysis on your trading scanners',
      color: 0x0099ff,
      fields: [
        {
          name: 'Syntax',
          value: '`!scanner <strategy_name>`',
          inline: false,
        },
        {
          name: 'Example',
          value: '`!scanner "Oversold RSI Bounce"`',
          inline: false,
        },
        {
          name: 'What it does',
          value:
            '• Finds your scanner with the specified strategy name\n• Analyzes all symbols using technical indicators\n• Provides AI-generated BUY/SELL/HOLD recommendations',
          inline: false,
        },
      ],
    };

    await message.reply({ embeds: [embed] });
  }

  private async sendErrorMessage(message: Message, errorText: string): Promise<void> {
    const embed = {
      title: '❌ Scanner Command Error',
      description: errorText,
      color: 0xff0000,
    };

    await message.reply({ embeds: [embed] });
  }
}
