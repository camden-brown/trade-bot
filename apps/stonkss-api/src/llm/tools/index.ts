/**
 * LLM Tools Export
 *
 * Exports all available LLM tools for easy import and registration
 */

import { GetHistoricalDataTool } from './get-historical-data.tool';
import { CalculateTechnicalIndicatorsTool } from './calculate-technical-indicators.tool';
import { GetMarketContextTool } from './get-market-context.tool';
export { GetHistoricalDataTool } from './get-historical-data.tool';
export { CalculateTechnicalIndicatorsTool } from './calculate-technical-indicators.tool';
export { GetMarketContextTool } from './get-market-context.tool';
export { LLMToolSchemaConverterImpl, toolSchemaConverter } from './schema-converter.util';

export const LLM_TOOLS = [
  GetHistoricalDataTool,
  CalculateTechnicalIndicatorsTool,
  GetMarketContextTool,
] as const;
