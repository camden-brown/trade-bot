import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OAuthProvider } from '../../oauth/enums/oauth-provider.enum';
import { LLMProviderFactory } from '../providers/llm-provider.factory';
import { AnthropicProvider } from '../providers/anthropic.provider';
import { UserApiKey } from '../../users/entities/user-api-keys.entity';

interface TechnicalIndicators {
  rsi?: unknown;
  macd?: unknown;
  movingAverages?: unknown;
  supportResistance?: unknown;
  fibonacci?: unknown;
}

interface StrategyInfo {
  name?: string;
  description?: string;
}

export interface TradingRecommendation {
  recommendation: string;
  confidence: number;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  reasoning: string;
}

/**
 * Trading Analysis Service using Claude AI
 *
 * Provides AI-powered analysis of technical indicators to generate
 * trading recommendations with entry/exit points
 */
@Injectable()
export class TradingAnalysisService {
  private readonly logger = new Logger(TradingAnalysisService.name);

  constructor(
    @InjectRepository(UserApiKey)
    private readonly userApiKeyRepository: Repository<UserApiKey>,
    private readonly providerFactory: LLMProviderFactory,
  ) {}

  /**
   * Analyze a symbol using Claude AI
   */
  async analyzeTradingOpportunity(
    userId: string,
    symbol: string,
    currentPrice: number,
    technicalIndicators: TechnicalIndicators,
    strategy?: StrategyInfo,
  ): Promise<TradingRecommendation> {
    try {
      const provider = await this.getClaudeProvider(userId);

      const systemPrompt = this.buildSystemPrompt();
      const userPrompt = this.buildAnalysisPrompt(
        symbol,
        currentPrice,
        technicalIndicators,
        strategy,
      );

      this.logger.log(`Analyzing ${symbol} with Claude AI for user ${userId}`);

      const response = await provider.chat(userPrompt, systemPrompt, 1500);

      return this.parseClaudeResponse(response, currentPrice);
    } catch (error) {
      this.logger.error(`Failed to analyze ${symbol} with Claude:`, error);

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new Error(
        `AI analysis failed for ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Get Claude provider for user
   */
  private async getClaudeProvider(userId: string): Promise<AnthropicProvider> {
    const apiKeyRecord = await this.userApiKeyRepository.findOne({
      where: { userId, provider: OAuthProvider.ANTHROPIC },
    });

    if (!apiKeyRecord) {
      throw new NotFoundException(
        `No Claude API key found for user ${userId}. Please configure your Claude API key first.`,
      );
    }

    if (!apiKeyRecord.isValid) {
      throw new Error('Claude API key is invalid. Please update your API key.');
    }

    const provider = this.providerFactory.createProvider({
      provider: OAuthProvider.ANTHROPIC,
      apiKey: apiKeyRecord.apiKey,
      defaultModel: 'claude-sonnet-4-5-20250929',
    });

    if (!(provider instanceof AnthropicProvider)) {
      throw new Error('Failed to create Anthropic provider');
    }

    return provider;
  }

  /**
   * Build system prompt for Claude
   */
  private buildSystemPrompt(): string {
    return `You are an expert trading analyst specializing in technical analysis. Your role is to:

1. Analyze technical indicators starting with weekly and daily timeframes (RSI, MACD, Moving Averages: 100 and 200, Exponential Moving Averages: 9, 20, 50, 100, 200, Support/Resistance, Fibonacci levels)
2. Suggest specific entry points, stop losses, and take profit targets for EVERY symbol
3. Explain your reasoning in concise bullet points

IMPORTANT FORMAT REQUIREMENTS:
- Your response must follow this exact JSON format
- Use precise numerical values for prices
- Confidence should be 0-100
- Reasoning should be 2-4 concise bullet points
- ALWAYS provide entry, stopLoss, and takeProfit values (never null)

Response format:
{
  "recommendation": "BUY|SELL",
  "confidence": <number 0-100>,
  "entry": <number>,
  "stopLoss": <number>,
  "takeProfit": <number>,
  "reasoning": "<bullet point 1> • <bullet point 2> • <bullet point 3>"
}

Trading Rules:
- For Entry: use MACD and other key supports such as:
  • Fibonacci levels: 0.886, 0.706, 0.618, 0.5, 0.382, 0.236 (with 0.618 and 0.5 being the strongest)
  • MA 100 and 200
  • EMA 9, 20, 50, 100, 200
  
- For Exits: use key resistances such as:
  • Fibonacci levels: 0.886, 0.706, 0.618, 0.5, 0.382, 0.236 (with 0.618 and 0.5 being the strongest)
  • MA 100 and 200
  • EMA 9, 20, 50, 100, 200
  
- ALWAYS provide specific price levels - never use null
- Use risk/reward ratios of 1:2 at minimum
- Combine multiple indicators for higher confidence
- If uncertain, default to BUY with lower confidence and conservative targets`;
  }

  /**
   * Build analysis prompt with all context
   */
  private buildAnalysisPrompt(
    symbol: string,
    currentPrice: number,
    indicators: TechnicalIndicators,
    strategy?: StrategyInfo,
  ): string {
    const strategyContext = strategy?.name
      ? `\nTrading Strategy: ${strategy.name}\n${strategy.description || ''}\n`
      : '';

    return `Analyze ${symbol} for trading opportunities.

Current Price: $${currentPrice.toFixed(2)}
${strategyContext}
Technical Indicators:
${JSON.stringify(indicators, null, 2)}

Provide a trading recommendation with specific entry, stop loss, and take profit levels.
Respond ONLY with the JSON format specified in the system prompt.`;
  }

  /**
   * Parse Claude's response into structured format
   */
  private parseClaudeResponse(response: string, currentPrice: number): TradingRecommendation {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in Claude response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Ensure we always have entry, stopLoss, and takeProfit
      const recommendation = parsed.recommendation === 'SELL' ? 'SELL' : 'BUY';
      const entry = parsed.entry ? parseFloat(parsed.entry) : currentPrice;
      const stopLoss = parsed.stopLoss
        ? parseFloat(parsed.stopLoss)
        : recommendation === 'BUY'
          ? currentPrice * 0.97
          : currentPrice * 1.03;
      const takeProfit = parsed.takeProfit
        ? parseFloat(parsed.takeProfit)
        : recommendation === 'BUY'
          ? currentPrice * 1.05
          : currentPrice * 0.95;

      return {
        recommendation,
        confidence: Math.min(Math.max(parsed.confidence || 50, 0), 100),
        entry,
        stopLoss,
        takeProfit,
        reasoning: parsed.reasoning || 'Analysis based on technical indicators',
      };
    } catch (error) {
      this.logger.error('Failed to parse Claude response:', error);
      this.logger.debug('Raw response:', response);

      return this.createFallbackRecommendation(response, currentPrice);
    }
  }

  /**
   * Create fallback recommendation if parsing fails
   */
  private createFallbackRecommendation(
    response: string,
    currentPrice: number,
  ): TradingRecommendation {
    const recommendation = response.toUpperCase().includes('SELL') ? 'SELL' : 'BUY';

    const reasoning = response.substring(0, 200).replace(/\n/g, ' ');

    return {
      recommendation,
      confidence: 50,
      entry: currentPrice,
      stopLoss: recommendation === 'BUY' ? currentPrice * 0.97 : currentPrice * 1.03,
      takeProfit: recommendation === 'BUY' ? currentPrice * 1.05 : currentPrice * 0.95,
      reasoning,
    };
  }
}
