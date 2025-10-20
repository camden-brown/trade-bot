import {
  LLMToolSchema,
  LLMToolParameter,
  LLMToolSchemaConverter,
  OpenAIFunction,
  AnthropicTool,
} from '../interfaces/llm-tool.interface';

/**
 * Utility for converting generic LLM tool schemas to provider-specific formats
 *
 * This converter transforms our generic tool definitions into the specific
 * formats required by OpenAI and Anthropic function calling APIs.
 */
export class LLMToolSchemaConverterImpl implements LLMToolSchemaConverter {
  /**
   * Convert generic schema to OpenAI function calling format
   */
  toOpenAI(schema: LLMToolSchema): OpenAIFunction {
    return {
      name: schema.name,
      description: schema.description,
      parameters: {
        type: 'object',
        properties: this.convertParametersToOpenAI(schema.parameters),
        required: schema.requiredParameters,
      },
    };
  }

  /**
   * Convert generic schema to Anthropic tool format
   */
  toAnthropic(schema: LLMToolSchema): AnthropicTool {
    return {
      name: schema.name,
      description: schema.description,
      input_schema: {
        type: 'object',
        properties: this.convertParametersToAnthropic(schema.parameters),
        required: schema.requiredParameters,
      },
    };
  }

  /**
   * Convert generic parameters to OpenAI format
   */
  private convertParametersToOpenAI(
    parameters: Record<string, LLMToolParameter>,
  ): Record<string, unknown> {
    const openAIParams: Record<string, unknown> = {};

    for (const [key, param] of Object.entries(parameters)) {
      openAIParams[key] = this.convertSingleParameterToOpenAI(param);
    }

    return openAIParams;
  }

  /**
   * Convert generic parameters to Anthropic format
   */
  private convertParametersToAnthropic(
    parameters: Record<string, LLMToolParameter>,
  ): Record<string, unknown> {
    const anthropicParams: Record<string, unknown> = {};

    for (const [key, param] of Object.entries(parameters)) {
      anthropicParams[key] = this.convertSingleParameterToAnthropic(param);
    }

    return anthropicParams;
  }

  /**
   * Convert a single parameter to OpenAI format
   */
  private convertSingleParameterToOpenAI(param: LLMToolParameter): unknown {
    const openAIParam: Record<string, unknown> = {
      type: param.type,
      description: param.description,
    };

    // Add optional constraints
    if (param.enum) {
      openAIParam.enum = param.enum;
    }
    if (param.minimum !== undefined) {
      openAIParam.minimum = param.minimum;
    }
    if (param.maximum !== undefined) {
      openAIParam.maximum = param.maximum;
    }
    if (param.format) {
      openAIParam.format = param.format;
    }

    // Handle array items
    if (param.type === 'array' && param.items) {
      openAIParam.items = this.convertSingleParameterToOpenAI(param.items);
    }

    // Handle object properties
    if (param.type === 'object' && param.properties) {
      openAIParam.properties = this.convertParametersToOpenAI(param.properties);
      // Extract required properties for nested objects
      const requiredProps = Object.entries(param.properties)
        .filter(([, prop]) => prop.required)
        .map(([name]) => name);
      if (requiredProps.length > 0) {
        openAIParam.required = requiredProps;
      }
    }

    return openAIParam;
  }

  /**
   * Convert a single parameter to Anthropic format
   */
  private convertSingleParameterToAnthropic(param: LLMToolParameter): unknown {
    const anthropicParam: Record<string, unknown> = {
      type: param.type,
      description: param.description,
    };

    // Add optional constraints
    if (param.enum) {
      anthropicParam.enum = param.enum;
    }
    if (param.minimum !== undefined) {
      anthropicParam.minimum = param.minimum;
    }
    if (param.maximum !== undefined) {
      anthropicParam.maximum = param.maximum;
    }
    if (param.format) {
      anthropicParam.format = param.format;
    }

    // Handle array items
    if (param.type === 'array' && param.items) {
      anthropicParam.items = this.convertSingleParameterToAnthropic(param.items);
    }

    // Handle object properties
    if (param.type === 'object' && param.properties) {
      anthropicParam.properties = this.convertParametersToAnthropic(param.properties);
      // Extract required properties for nested objects
      const requiredProps = Object.entries(param.properties)
        .filter(([, prop]) => prop.required)
        .map(([name]) => name);
      if (requiredProps.length > 0) {
        anthropicParam.required = requiredProps;
      }
    }

    return anthropicParam;
  }
}

/**
 * Singleton instance for easy use
 */
export const toolSchemaConverter = new LLMToolSchemaConverterImpl();
