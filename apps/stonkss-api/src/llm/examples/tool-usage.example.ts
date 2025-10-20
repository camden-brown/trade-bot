/**
 * Example: Using LLM Tools for Market Analysis
 *
 * This example demonstrates how to use the provider-agnostic LLM tools
 * to perform comprehensive market analysis with function calling.
 */

import { toolSchemaConverter } from '../tools';
import { LLMToolSchema } from '../interfaces/llm-tool.interface';
import { TechnicalIndicator, BrokerProvider } from '../../shared/enums';

/**
 * Example usage of the LLM tools system
 */
export class LLMToolsExample {
  /**
   * Example 1: Convert a single tool schema to OpenAI format
   */
  static convertSchemaToOpenAI(schema: LLMToolSchema) {
    return toolSchemaConverter.toOpenAI(schema);
  }

  /**
   * Example 2: Convert a single tool schema to Anthropic format
   */
  static convertSchemaToAnthropic(schema: LLMToolSchema) {
    return toolSchemaConverter.toAnthropic(schema);
  }

  /**
   * Example 3: LLM Function Call Simulation
   *
   * This shows the JSON structure that an LLM would generate when calling functions
   */
  static simulateLLMFunctionCall() {
    const llmFunctionCalls = [
      {
        name: 'getHistoricalData',
        arguments: {
          symbol: 'AAPL',
          timeframe: '1Day',
          period: 50,
        },
      },
      {
        name: 'calculateTechnicalIndicators',
        arguments: {
          symbol: 'AAPL',
          indicators: [TechnicalIndicator.RSI, TechnicalIndicator.MACD, TechnicalIndicator.SMA],
          rsiPeriod: 14,
          movingAveragePeriods: [20, 50],
        },
      },
      {
        name: 'getMarketContext',
        arguments: {
          symbols: ['AAPL', 'MSFT', 'GOOGL'],
          includeQuotes: true,
          includePositions: true,
          brokerProvider: BrokerProvider.ALPACA,
        },
      },
    ];

    console.log('LLM Function Calls:', JSON.stringify(llmFunctionCalls, null, 2));
    return llmFunctionCalls;
  }

  /**
   * Example 4: Expected tool execution workflow
   */
  static describeWorkflow() {
    return {
      description: 'Typical LLM tool execution workflow',
      steps: [
        {
          step: 1,
          action: 'LLM receives user request for market analysis',
          example: 'User: "Analyze AAPL stock with technical indicators"',
        },
        {
          step: 2,
          action: 'LLM decides which tools to call',
          tools: ['getHistoricalData', 'calculateTechnicalIndicators', 'getMarketContext'],
        },
        {
          step: 3,
          action: 'Execute tools in sequence or parallel',
          note: 'Tools return structured data with success/error status',
        },
        {
          step: 4,
          action: 'LLM processes tool results and provides analysis',
          example: 'RSI shows overbought conditions, MACD indicates bearish crossover...',
        },
      ],
    };
  }
}
