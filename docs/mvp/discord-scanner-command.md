# Discord Scanner Command Feature Proposal

## Overview

A Discord channel command that allows users to execute AI-powered technical analysis on their trading scanners directly from Discord. The command will leverage existing scanner infrastructure, integrate with Alpaca historical data, and use LLM services to provide intelligent trading recommendations.

## Feature Specification

### Command Syntax

```
!scanner <strategy_name>
```

**Example:**

```
!scanner "Oversold RSI Bounce"
```

### Core Functionality

1. **Scanner Lookup**: Validate that the requesting user owns a scanner with the specified strategy name
2. **Symbol Retrieval**: Fetch all symbols associated with the user's scanner
3. **Historical Data Collection**: Retrieve price history and volume data for each symbol via Alpaca API
4. **Technical Analysis**: Calculate technical indicators (RSI, MACD, MA/EMA, Fibonacci levels, Support/Resistance)
5. **AI Analysis**: Use RAG approach to provide entry/exit recommendations based on technical and fundamental analysis
6. **Response Delivery**: Format and send analysis results back to the Discord channel

## Technical Architecture

### Component Integration

#### Existing Services

- **Discord Bot Service**: Handle command parsing and response formatting
- **Scanner Service**: Retrieve user scanners and associated symbols
- **Alpaca API Service**: Fetch historical market data
- **LLM Service**: Process AI prompts and generate trading recommendations
- **User Service**: Validate user permissions and scanner ownership

#### New Components

##### DiscordScannerCommandHandler

```typescript
// Location: src/discord/handlers/scanner-command.handler.ts
export class DiscordScannerCommandHandler {
  constructor(
    private scannerService: ScannerService,
    private alpacaApiService: AlpacaApiService,
    private llmService: LlmService,
    private userService: UserService,
  ) {}

  async executeCommand(userId: string, strategyName: string, channelId: string): Promise<void>;
}
```

##### TechnicalAnalysisService

```typescript
// Location: src/strategy/services/technical-analysis.service.ts
export class TechnicalAnalysisService {
  calculateRSI(prices: number[], period: number): number[];
  calculateMACD(prices: number[]): MACDResult;
  calculateMovingAverages(prices: number[], periods: number[]): MAResult;
  calculateFibonacciLevels(high: number, low: number): FibonacciLevels;
  identifySupportResistance(prices: number[], volumes: number[]): SRLevels;
}
```

##### ScannerAnalysisService

```typescript
// Location: src/scanner/services/scanner-analysis.service.ts
export class ScannerAnalysisService {
  async analyzeSymbols(symbols: string[], strategy: TradingStrategy): Promise<AnalysisResult[]>;
}
```

##### TradeExecutionService

```typescript
// Location: src/broker/services/trade-execution.service.ts
export class TradeExecutionService {
  constructor(
    private brokerFactory: BrokerFactory,
    private scannerService: ScannerService,
    private userService: UserService,
  ) {}

  async executeTradeRecommendation(
    userId: string,
    scannerId: string,
    tradeRecommendation: TradeRecommendation,
  ): Promise<ExecutionResult>;

  async validateTradeExecution(
    userId: string,
    trade: TradeRecommendation,
    scanner: Scanner,
  ): Promise<ValidationResult>;

  async validateUserAuthorization(
    discordUserId: string,
    scannerId: string,
    brokerAccountId: string,
  ): Promise<AuthorizationResult>;

  async validateAccountFunds(
    brokerAccountId: string,
    trades: TradeRecommendation[],
  ): Promise<FundValidationResult>;
}
```

##### DiscordTradeInteractionHandler

````typescript
```typescript
// Location: src/discord/handlers/trade-interaction.handler.ts
export class DiscordTradeInteractionHandler {
  async handleExecuteTradeButton(
    interaction: ButtonInteraction,
    tradeId: string
  ): Promise<void>

  async handleSelectIndividualTrades(
    interaction: ButtonInteraction,
    trades: TradeRecommendation[]
  ): Promise<void>

  async handleExecuteAllHighConfidence(
    interaction: ButtonInteraction,
    trades: TradeRecommendation[]
  ): Promise<void>

  async confirmTradeExecution(
    interaction: ButtonInteraction,
    trade: TradeRecommendation,
  ): Promise<void>;

  async validateAndConfirmExecution(
    interaction: ButtonInteraction,
    trades: TradeRecommendation[],
    scannerId: string,
  ): Promise<void>;
}
````

##### DiscordEmbedFormatter

```typescript
// Location: src/discord/services/embed-formatter.service.ts
export class DiscordEmbedFormatter {
  formatTradeRecommendations(
    trades: TradeRecommendation[],
    strategy: string,
    marketContext: string,
  ): MessageOptions;

  private createSingleEmbedFormat(trades: TradeRecommendation[]): EmbedBuilder;
  private createMultiEmbedFormat(trades: TradeRecommendation[]): EmbedBuilder[];
  private createHybridFormat(trades: TradeRecommendation[]): MessageOptions;

  private determineOptimalFormat(
    tradeCount: number,
    totalContentLength: number,
  ): 'single' | 'multi' | 'hybrid';
}
```

````

### Data Flow

1. **Command Reception**: Discord bot receives `!scanner` command
2. **User Validation**: Verify Discord user is linked to a system user
3. **Scanner Lookup**: Find scanner by strategy name for the authenticated user
4. **Symbol Collection**: Extract all symbols from the scanner's watchlist
5. **Historical Data Fetch**: Request price/volume history for each symbol from Alpaca
6. **Technical Calculation**: Compute all technical indicators for each symbol
7. **RAG Prompt Construction**: Build comprehensive prompt with:
   - Strategy description and criteria
   - Historical price data
   - Technical indicator values
   - Current market context (market hours status, recent volatility, sector performance)
8. **AI Analysis**: Send prompt to LLM service for entry/exit recommendations
9. **Trade Generation**: Parse AI recommendations into structured trade objects with specific entry/exit points
10. **Position Sizing**: Calculate trade quantities based on scanner's allocated cash and sizing method
11. **Discord Embed Creation**: Format trade recommendations using optimal embed strategy based on count and complexity
12. **Channel Response**: Send formatted analysis with appropriate embed structure and interactive buttons

### Provider-Agnostic RAG Tool System

#### Design Philosophy

To enable comparison between different LLMs (OpenAI vs Anthropic) and maintain flexibility, we'll implement a **provider-agnostic tool definition system**. This allows the same trading analysis tools to work with any LLM provider without duplicating logic.

#### Generic Tool Interface

```typescript
// src/llm/interfaces/llm-tool.interface.ts

/**
 * Generic tool definition that works across all LLM providers
 */
export interface LLMTool {
  name: string;
  description: string;
  parameters: LLMToolParameterSchema;
}

export interface LLMToolParameterSchema {
  type: 'object';
  properties: Record<string, LLMToolParameter>;
  required?: string[];
}

export interface LLMToolParameter {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description: string;
  enum?: string[];
  items?: LLMToolParameter;
}

/**
 * Result from a tool execution
 */
export interface LLMToolResult {
  toolName: string;
  result: any;
  error?: string;
}
```

#### Trading Analysis Tools

```typescript
// src/strategy/services/trading-analysis-tools.service.ts

export const TRADING_TOOLS: LLMTool[] = [
  {
    name: 'getHistoricalData',
    description: 'Fetches historical price and volume data for a stock symbol',
    parameters: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Stock symbol (e.g., AAPL, MSFT)',
        },
        timeframe: {
          type: 'string',
          description: 'Timeframe for data (e.g., 1Day, 1Hour, 15Min)',
          enum: ['1Day', '1Hour', '15Min', '5Min'],
        },
        limit: {
          type: 'number',
          description: 'Number of bars to retrieve (default: 100)',
        },
      },
      required: ['symbol', 'timeframe'],
    },
  },
  {
    name: 'calculateTechnicalIndicators',
    description: 'Calculates technical indicators (RSI, MACD, MA, etc.) for a symbol',
    parameters: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Stock symbol',
        },
        indicators: {
          type: 'array',
          description: 'List of indicators to calculate',
          items: {
            type: 'string',
            enum: ['RSI', 'MACD', 'SMA_20', 'SMA_50', 'EMA_12', 'EMA_26', 'FIBONACCI', 'SUPPORT_RESISTANCE'],
          },
        },
      },
      required: ['symbol', 'indicators'],
    },
  },
  {
    name: 'getMarketContext',
    description: 'Gets current market context (hours, volatility, sector performance)',
    parameters: {
      type: 'object',
      properties: {
        includeVolatility: {
          type: 'boolean',
          description: 'Include VIX and volatility data',
        },
        includeSectorPerformance: {
          type: 'boolean',
          description: 'Include sector ETF performance',
        },
      },
      required: [],
    },
  },
];
```

#### Provider Adapters

Each LLM provider maps generic tools to their specific format:

```typescript
// OpenAI Format
export class OpenAIProvider extends BaseLLMProvider {
  private convertToolToOpenAIFunction(tool: LLMTool) {
    return {
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    };
  }

  async chat(messages: Message[], tools?: LLMTool[]): Promise<ChatResponse> {
    const openaiTools = tools?.map(t => this.convertToolToOpenAIFunction(t));
    // Call OpenAI API with converted tools
  }
}

// Anthropic Format
export class AnthropicProvider extends BaseLLMProvider {
  private convertToolToAnthropicTool(tool: LLMTool) {
    return {
      name: tool.name,
      description: tool.description,
      input_schema: tool.parameters,
    };
  }

  async chat(messages: Message[], tools?: LLMTool[]): Promise<ChatResponse> {
    const anthropicTools = tools?.map(t => this.convertToolToAnthropicTool(t));
    // Call Anthropic API with converted tools
  }
}
```

#### Tool Execution Handler

```typescript
// src/strategy/services/trading-analysis-tools.service.ts

@Injectable()
export class TradingAnalysisToolsService {
  constructor(
    private alpacaService: AlpacaApiService,
    private technicalAnalysisService: TechnicalAnalysisService,
  ) {}

  async executeTool(toolName: string, parameters: any): Promise<LLMToolResult> {
    switch (toolName) {
      case 'getHistoricalData':
        const { symbol, timeframe, limit = 100 } = parameters;
        const data = await this.alpacaService.getHistoricalBars(userId, {
          symbol,
          timeframe,
          limit,
        });
        return { toolName, result: data };

      case 'calculateTechnicalIndicators':
        const { symbol, indicators } = parameters;
        // Fetch price data first
        const prices = await this.getPriceData(symbol);
        // Calculate requested indicators
        const results = {};
        for (const indicator of indicators) {
          results[indicator] = await this.calculateIndicator(indicator, prices);
        }
        return { toolName, result: results };

      case 'getMarketContext':
        const context = await this.getMarketContext(parameters);
        return { toolName, result: context };

      default:
        return { toolName, result: null, error: 'Unknown tool' };
    }
  }
}
```

#### Benefits of This Approach

1. **Provider Independence**: Same tools work with OpenAI, Anthropic, or any future LLM
2. **Easy Comparison**: Run same analysis with different providers to compare quality
3. **Single Source of Truth**: Tool logic lives in one place, not duplicated per provider
4. **Maintainability**: Add new tools once, automatically work with all providers
5. **Testing**: Test tool execution independently of LLM provider
6. **Flexibility**: Switch providers without changing trading logic

#### Usage Example

```typescript
// Scanner command handler can use any provider
const tools = TRADING_TOOLS;
const messages = [{ role: 'user', content: tradingAnalysisPrompt }];

// Try with OpenAI
const openaiResponse = await openaiProvider.chat(messages, tools);
const openaiRecommendations = parseRecommendations(openaiResponse);

// Compare with Anthropic
const anthropicResponse = await anthropicProvider.chat(messages, tools);
const anthropicRecommendations = parseRecommendations(anthropicResponse);

// Use whichever gives better results, or combine them
const finalRecommendations = selectBestRecommendations(
  openaiRecommendations,
  anthropicRecommendations
);
```

### Cash Allocation & Position Sizing

#### Position Sizing Methods

**Equal Weight (Default)**: Divides allocated cash equally among all trades
- Example: $100k ÷ 5 trades = $20k per trade
- AAPL @ $150: 133 shares ($19,950)
- Simple and balanced approach

**Confidence-Based**: Allocates more cash to higher confidence trades
- HIGH confidence gets 3x weight, MEDIUM gets 2x, LOW gets 1x
- Example: HIGH trades get ~$43k each, MEDIUM gets ~$29k, LOW gets ~$14k

**Risk-Based**: Allocates more cash to better risk/reward ratios
- Trades with R/R of 1:3 get more allocation than 1:1.5
- Optimizes for potential return relative to risk

**Custom**: Uses AI-suggested quantities without modification
- Allows for more nuanced position sizing based on market analysis
- May not utilize full allocated cash

#### Cash Allocation Configuration

Users configure cash allocation per scanner:
```typescript
// Example scanner configuration
{
  name: "Oversold RSI Bounce",
  allocatedCash: 100000, // $100k for this strategy
  positionSizingMethod: "EQUAL_WEIGHT",
  maxPositionsCount: 10, // Max 10 positions at once
  brokerType: "ALPACA"
}
```

### Trade Execution Workflow

#### User Interaction Flow

1. **Command Execution**: User runs `!scanner "Strategy Name"`
2. **Analysis Display**: Bot sends summary message + individual trade embeds
3. **Trade Selection**: User clicks "Execute Trade" button on desired trades
4. **Authorization Validation**: System verifies user is bot owner or on authorized user list
5. **Fund Validation**: Check account buying power and calculate approved/rejected trades
6. **Confirmation Dialog**: Bot shows validated trade details with any fund-related rejections
7. **Final User Confirmation**: User confirms execution of approved trades
8. **Order Generation**: Convert approved trade recommendations to broker-specific orders
9. **Execution**: Submit validated orders to broker (Alpaca paper trading initially)
10. **Status Update**: Update Discord with execution status, rejections, and order details

#### Trade Recommendation Processing

```typescript
// AI Response parsing
interface AIAnalysisResponse {
  overallMarketSentiment: string;
  recommendedTrades: TradeRecommendation[];
  marketWarnings?: string[];
  analysisTimestamp: Date;
}

// RAG-generated broker order
interface BrokerOrderRequest {
  symbol: string;
  side: 'buy' | 'sell' | 'sell_short';
  type: 'market' | 'limit' | 'stop_limit';
  qty: number;
  limit_price?: number;
  stop_price?: number;
  time_in_force: 'day' | 'gtc' | 'ioc' | 'fok';
  extended_hours?: boolean;
  client_order_id: string; // Track Discord interaction
}

// Authorization and validation interfaces
interface AuthorizationResult {
  isAuthorized: boolean;
  discordUserId: string;
  isOwner: boolean;
  errors?: string[];
}

interface FundValidationResult {
  hasSufficientFunds: boolean;
  availableCash: number;
  requiredFunds: number;
  buyingPower: number;
  rejectedTrades: TradeRecommendation[];
  approvedTrades: TradeRecommendation[];
  warnings?: string[];
}

interface ValidationResult {
  isValid: boolean;
  authorization: AuthorizationResult;
  funds: FundValidationResult;
  errors: string[];
  warnings: string[];
}
````

#### Broker Integration Workflow

1. **Scanner Configuration**: User sets preferred broker and account details
2. **Trade Generation**: AI recommendations converted to structured trades
3. **User Selection**: Discord button interactions for trade selection
4. **Pre-execution Validation**:
   - Verify Discord user is bot owner or authorized user
   - Check account buying power and available funds
   - Confirm market hours and trading permissions
5. **Order Generation**: Use RAG approach to convert recommendation to broker order:
   - Input: TradeRecommendation + Scanner broker settings + Account info
   - AI Prompt: "Generate {broker_type} API order for this trade recommendation..."
   - Output: Broker-specific order payload
6. **Execution**: Submit approved trades to appropriate broker adapter
7. **Monitoring**: Track order status and update Discord with execution results

### Validation & Security Framework

#### User Authorization Checks

```typescript
export class BotAuthorizationService {
  async validateBotAccess(discordUserId: string): Promise<boolean> {
    // Check if user is bot owner or on authorized user list
    const botConfig = await this.configService.getBotConfiguration();

    // Bot owner has full access
    if (discordUserId === botConfig.ownerId) {
      return true;
    }

    // Check authorized users list
    if (botConfig.authorizedUsers.includes(discordUserId)) {
      return true;
    }

    throw new UnauthorizedException('User not authorized to use bot commands');
  }
}
```

}

interface BotConfiguration {
ownerId: string; // Discord user ID of bot owner
authorizedUsers: string[]; // List of Discord user IDs with bot access
}

````

#### Position Sizing Service

```typescript
export class PositionSizingService {
  calculatePositionSizes(
    trades: TradeRecommendation[],
    scanner: Scanner
  ): TradeRecommendation[] {
    const { allocatedCash, positionSizingMethod, maxPositionsCount } = scanner;

    // Limit trades to max positions
    const limitedTrades = trades.slice(0, maxPositionsCount);

    switch (positionSizingMethod) {
      case 'EQUAL_WEIGHT':
        return this.equalWeightSizing(limitedTrades, allocatedCash);

      case 'CONFIDENCE_BASED':
        return this.confidenceBasedSizing(limitedTrades, allocatedCash);

      case 'RISK_BASED':
        return this.riskBasedSizing(limitedTrades, allocatedCash);

      case 'CUSTOM':
        return limitedTrades; // Keep AI-suggested quantities

      default:
        return this.equalWeightSizing(limitedTrades, allocatedCash);
    }
  }

  private equalWeightSizing(trades: TradeRecommendation[], totalCash: number): TradeRecommendation[] {
    const cashPerTrade = totalCash / trades.length;

    return trades.map(trade => ({
      ...trade,
      quantity: Math.floor(cashPerTrade / trade.entryPrice)
    }));
  }

  private confidenceBasedSizing(trades: TradeRecommendation[], totalCash: number): TradeRecommendation[] {
    const confidenceWeights = { HIGH: 3, MEDIUM: 2, LOW: 1 };
    const totalWeight = trades.reduce((sum, trade) => sum + confidenceWeights[trade.confidence], 0);

    return trades.map(trade => {
      const weight = confidenceWeights[trade.confidence] / totalWeight;
      const allocatedCash = totalCash * weight;
      return {
        ...trade,
        quantity: Math.floor(allocatedCash / trade.entryPrice)
      };
    });
  }

  private riskBasedSizing(trades: TradeRecommendation[], totalCash: number): TradeRecommendation[] {
    // Allocate more capital to trades with better risk/reward ratios
    const totalRiskReward = trades.reduce((sum, trade) => sum + trade.riskReward, 0);

    return trades.map(trade => {
      const weight = trade.riskReward / totalRiskReward;
      const allocatedCash = totalCash * weight;
      return {
        ...trade,
        quantity: Math.floor(allocatedCash / trade.entryPrice)
      };
    });
  }
}
```

#### Fund Validation Service

```typescript
export class FundValidationService {
  async validateSufficientFunds(
    brokerAccountId: string,
    trades: TradeRecommendation[],
  ): Promise<FundValidationResult> {
    // 1. Get current account balance and buying power
    const accountInfo = await this.brokerService.getAccountInfo(brokerAccountId);

    // 2. Calculate total required funds for all trades
    const totalRequired = trades.reduce((sum, trade) => {
      return sum + trade.entryPrice * trade.quantity;
    }, 0);

    // 3. Separate trades into approved/rejected based on funds
    const approvedTrades: TradeRecommendation[] = [];
    const rejectedTrades: TradeRecommendation[] = [];
    let runningTotal = 0;

    // Sort trades by confidence and risk/reward ratio
    const sortedTrades = trades.sort((a, b) => {
      const confidenceWeight = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return (
        confidenceWeight[b.confidence] * b.riskReward -
        confidenceWeight[a.confidence] * a.riskReward
      );
    });

    for (const trade of sortedTrades) {
      const tradeCost = trade.entryPrice * trade.quantity;
      if (runningTotal + tradeCost <= accountInfo.buyingPower) {
        approvedTrades.push(trade);
        runningTotal += tradeCost;
      } else {
        rejectedTrades.push(trade);
      }
    }

    return {
      hasSufficientFunds: approvedTrades.length > 0,
      availableCash: accountInfo.cash,
      requiredFunds: totalRequired,
      buyingPower: accountInfo.buyingPower,
      approvedTrades,
      rejectedTrades,
      warnings:
        rejectedTrades.length > 0
          ? [`${rejectedTrades.length} trades rejected due to insufficient funds`]
          : undefined,
    };
  }
}
```

### Response Formatting & Trade Execution

#### Discord Embed Structure

Each trade recommendation will be presented as an interactive Discord embed:

```typescript
interface TradeRecommendation {
  symbol: string;
  action: 'BUY' | 'SELL' | 'SELL_SHORT';
  entryPrice: number;
  exitTargets: {
    target1: number; // Primary profit target
    target2?: number; // Secondary profit target
    stopLoss: number;
  };
  quantity: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  reasoning: string;
  technicalSetup: string;
  riskReward: number;
}
```

**Discord Embed Formats:**

**Option 1: Single Embed with Multiple Trades** (Recommended for 3-8 trades)

```
Title: "Scanner Analysis: Oversold RSI Bounce - 5 Trade Opportunities ($100k allocated)"
Color: Blue (neutral) or Green/Red based on overall market sentiment
Description: "Market is showing oversold conditions. RSI below 30 on multiple symbols."
Fields:
  📈 AAPL - BUY: 133 shares @ $150.25 | Target $158.50 | Stop $145.00 | R/R 1:1.8 🟢 HIGH
  📈 MSFT - BUY: 70 shares @ $285.75 | Target $295.00 | Stop $278.50 | R/R 1:1.3 🟡 MED
  📈 GOOGL - BUY: 159 shares @ $125.50 | Target $132.75 | Stop $120.25 | R/R 1:1.4 🟢 HIGH
Footer: "Equal Weight Sizing | $100k total | $20k per trade"
Buttons: [Execute All High] [Select Individual] [View Analysis] [Change Sizing]
```

**Option 2: Individual Trade Embeds** (For detailed analysis or 8+ trades)

- Summary embed with market overview
- Individual trade embeds (max 10 per message)
- Each with dedicated execute/dismiss buttons

**Option 3: Hybrid Approach** (Dynamic based on trade count and complexity)

- ≤ 6 simple trades: Single condensed embed
- 7-10 trades: Single embed + overflow embed
- 10+ trades or complex analysis: Summary + individual embeds

**Discord Limitations:**

- Embed character limit: 6000 total, 4096 description, 1024 per field
- Message limit: 10 embeds per message
- Button limit: 25 buttons per message (5 rows × 5 buttons)#### Broker Integration

```typescript
// Enhanced scanner entity with broker selection
interface Scanner {
  // ... existing fields
  brokerId?: string; // Reference to user's preferred broker account
  brokerType: 'ALPACA' | 'SCHWAB' | 'INTERACTIVE_BROKERS'; // Broker provider
  autoExecute: boolean; // Whether to auto-execute high-confidence trades
  // Cash allocation settings
  allocatedCash: number; // Total cash allocated to this scanner (e.g., 100000)
  positionSizingMethod: 'EQUAL_WEIGHT' | 'RISK_BASED' | 'CONFIDENCE_BASED' | 'CUSTOM';
  maxPositionsCount: number; // Maximum number of simultaneous positions (e.g., 10)
}
```

### Database Schema Extensions

#### Scanner Enhancement

```sql
-- Add broker integration and cash allocation fields to scanners table
ALTER TABLE scanners
ADD COLUMN broker_id VARCHAR(255),
ADD COLUMN broker_type VARCHAR(50) CHECK (broker_type IN ('ALPACA', 'SCHWAB', 'INTERACTIVE_BROKERS')),
ADD COLUMN auto_execute BOOLEAN DEFAULT FALSE,
ADD COLUMN allocated_cash DECIMAL(15,2) DEFAULT 10000.00,
ADD COLUMN position_sizing_method VARCHAR(20) DEFAULT 'EQUAL_WEIGHT' CHECK (position_sizing_method IN ('EQUAL_WEIGHT', 'RISK_BASED', 'CONFIDENCE_BASED', 'CUSTOM')),
ADD COLUMN max_positions_count INTEGER DEFAULT 10;
```

#### Trading Strategy Enhancement

```sql
-- Add AI prompt template field to trading_strategies table
ALTER TABLE trading_strategies
ADD COLUMN ai_prompt_template TEXT;

-- Example value:
-- "Using Technical analysis, I'm looking for long positions for these stocks because they are oversold due to the RSI breaking beneath 30. Can you provide Entry and Exits for these stocks based of technical and fundamental analysis? Technical analysis should include but not limited to supports and resistances, MA and EMA, MACD, and Fibonacci Retracements."
```

#### Scanner Analysis History (Optional)

```sql
-- Track analysis requests for performance monitoring
CREATE TABLE scanner_analysis_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  scanner_id UUID NOT NULL REFERENCES scanners(id),
  strategy_name VARCHAR(255) NOT NULL,
  symbols_analyzed TEXT[], -- Array of symbols
  analysis_duration_ms INTEGER,
  discord_channel_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (scanner_id) REFERENCES scanners(id)
);
```

---

## Technical Considerations

### Performance

- **Batch Processing**: Group symbol requests to optimize Alpaca API usage
- **Caching Strategy**: Cache historical data and technical indicators with appropriate TTL
- **Async Processing**: Use background jobs for large scanner analysis
- **Rate Limiting**: Implement per-user command cooldowns

### Error Handling

- **Market Data Failures**: Graceful degradation when data is unavailable
- **AI Service Failures**: Fallback to basic technical analysis summary
- **Scanner Not Found**: Clear error messaging with suggestions
- **Permission Validation**: Ensure users can only access their own scanners

### Security

- **Bot Authorization**:
  - Verify Discord user is bot owner or on authorized user list
  - Simple single-check authorization for all bot commands
  - Configurable authorized user management
- **Financial Safety**:
  - Real-time fund validation before order submission
  - Account balance verification with broker APIs
  - Automatic rejection of trades exceeding available funds
- **Channel Permissions**: Respect Discord channel access controls
- **Data Privacy**: Ensure analysis results are only shared with authorized users
- **Audit Trail**: Log all authorization attempts and trade validations

### Scalability

- **Symbol Limits**: Cap maximum symbols per analysis request
- **Queue Management**: Implement job queuing for high-volume usage
- **Resource Monitoring**: Track API usage and system resource consumption

## Success Metrics

### Functional Success

- [ ] Command correctly identifies user scanners
- [ ] Historical data retrieval success rate > 95%
- [ ] Technical indicator calculations are accurate
- [ ] AI analysis provides actionable entry/exit points with specific prices
- [ ] Discord embeds display correctly with interactive buttons
- [ ] Trade execution integrates successfully with broker APIs
- [ ] Order generation matches trade recommendations accurately
- [ ] User authorization validation prevents unauthorized access
- [ ] Fund validation accurately identifies insufficient funds

### User Experience Success

- [ ] Clear error messages for invalid commands
- [ ] Intuitive command syntax and button interactions
- [ ] Readable trade recommendations with specific entry/exit points
- [ ] Seamless trade execution flow from Discord to broker
- [ ] Clear confirmation and status messages for trade execution
- [ ] Consistent response formatting across different scanner sizes

## Future Enhancements

### Phase 2 Features

- **Custom Indicators**: Allow users to specify additional technical indicators
- **Timeframe Selection**: Support different analysis timeframes (1D, 1H, 15M)
- **Alert Integration**: Automatic notifications when scanner conditions are met
- **Historical Backtesting**: Show how strategy would have performed historically

### Advanced Features

- **Multi-Strategy Analysis**: Compare multiple strategies on the same symbols
- **Portfolio Integration**: Factor in existing positions for recommendations
- **Risk Management**: Include position sizing and risk metrics
- **Real-time Updates**: Live monitoring of scanner conditions

## Dependencies

### External APIs

- **Alpaca Markets API**: Historical data and technical analysis
- **LLM Service**: AI-powered analysis (Claude/OpenAI)

### Internal Services

- **Scanner Service**: User scanner management
- **User Service**: Authentication and authorization
- **Discord Service**: Bot command handling and response formatting

### Technical Dependencies

- **Technical Indicators Library**: `technicalindicators` or similar
- **Data Processing**: Enhanced DataFrame-like operations for time series
- **Queue System**: Background job processing (optional for Phase 1)

## Risk Assessment

### High Risk

- **API Rate Limits**: Alpaca historical data limits could impact performance
- **AI Response Quality**: LLM analysis may not always provide actionable insights
- **Market Data Costs**: High-frequency usage could increase data costs

### Medium Risk

- **Discord Message Limits**: Large analysis results may exceed Discord character limits
- **User Expectation Management**: Users may expect real-time or guaranteed profitable recommendations
- **Technical Indicator Accuracy**: Complex calculations need thorough validation

### Low Risk

- **Scanner Integration**: Leverages existing, stable scanner infrastructure
- **User Authentication**: Builds on established Discord user mapping
- **Database Schema**: Minimal schema changes with backward compatibility

## Conclusion

The Discord Scanner Command feature represents a natural evolution of the existing scanner and Discord bot infrastructure. By combining real-time market data, technical analysis, and AI-powered insights, it provides users with a powerful tool for making informed trading decisions directly from their Discord workflow.

The phased implementation approach allows for incremental value delivery while maintaining system stability and performance. The feature aligns with the existing architectural patterns and leverages established services, minimizing implementation risk while maximizing user value.

## Implementation Checklist

### Existing Infrastructure ✅

Based on the current codebase, we already have significant infrastructure in place:

#### Already Implemented

- ✅ **Discord Authorization System** (`discord-authorization.service.ts`)
  - Bot owner and authorized user validation
  - Channel authorization management
  - User permission checking
- ✅ **Scanner Infrastructure** (`scanner` module)
  - Scanner entity with user and strategy relations
  - Scanner symbols management
  - Scanner orchestrator service
- ✅ **Alpaca Integration** (`alpaca-api.service.ts`)
  - Historical data fetching (`getHistoricalBars()`)
  - Account information retrieval
  - Order placement
  - Position management
- ✅ **Broker Abstraction** (`broker` module)
  - Broker service factory
  - Generic broker interfaces
  - Broker adapters for multiple providers
- ✅ **LLM Service** (`llm` module)
  - API key management
  - Provider factory (OpenAI, Anthropic)
  - API key validation
- ✅ **Discord Bot Infrastructure** (`discord` module)
  - Bot lifecycle management
  - Command service
  - DM service
  - Help service
- ✅ **Trading Strategy** (`strategy` module)
  - Strategy entities
  - Strategy interfaces

#### Missing Components (Need to Build)

- ❌ **Technical Analysis Service** - Calculate RSI, MACD, MA/EMA, Fibonacci, S/R
- ❌ **Position Sizing Service** - Equal-weight, confidence-based, risk-based sizing
- ❌ **Discord Embed Formatter** - Format trade recommendations for Discord
- ❌ **Scanner Command Handler** - Handle `!scanner` command
- ❌ **Trade Interaction Handler** - Handle button clicks for trade execution
- ❌ **Fund Validation Service** - Check buying power and validate trades
- ❌ **AI Prompt Integration** - Need to add chat/completion methods to LLM providers
- ❌ **Scanner Enhancements** - Add broker and cash allocation fields to Scanner entity

---

### Step-by-Step Implementation Guide

#### Step 1: Prepare the Database 🗄️

- [ ] Add new fields to scanner table for broker settings and cash allocation
  - **Note**: Scanner entity already exists at `src/scanner/entities/scanner.entity.ts`
  - Need to add: `brokerId`, `brokerType`, `autoExecute`, `allocatedCash`, `positionSizingMethod`, `maxPositionsCount`
- [ ] Add AI prompt template field to trading strategies
  - **Note**: TradingStrategy entity exists at `src/strategy/entities/trading-strategy.entity.ts`
  - Need to add: `aiPromptTemplate`
- [ ] Run database migrations to apply changes
- [ ] Verify database updates are working correctly

#### Step 2: Build Position Sizing Logic 💰

- [ ] Create `PositionSizingService` in `src/strategy/services/`
  - **New file needed**: No existing position sizing logic
- [ ] Implement equal-weight method (split cash evenly)
- [ ] Implement confidence-based method (more cash to high-confidence trades)
- [ ] Implement risk-based method (more cash to better risk/reward trades)
- [ ] Test position sizing calculations with sample data

#### Step 3: Add Technical Analysis Capabilities 📊

- [ ] Install technical indicators library
  - Run: `npm install technicalindicators`
- [ ] Create `TechnicalAnalysisService` in `src/strategy/services/`
  - **New file needed**: No existing technical analysis service
- [ ] Implement RSI, MACD, moving averages calculations
- [ ] Add support and resistance level detection
- [ ] Add Fibonacci retracement calculations
- [ ] Test all indicator calculations for accuracy

#### Step 4: Leverage Existing Authorization 🔐

- [ ] Use existing `DiscordAuthorizationService`
  - **Already exists**: `src/discord/services/discord-authorization.service.ts`
  - Has `isAuthorized()` method we can use directly
  - Already handles bot owner and authorized user checks
- [ ] No new authorization code needed! ✅

#### Step 5: Implement Fund Validation 💵

- [ ] Create `FundValidationService` in `src/broker/services/`
  - **Can leverage**: Existing broker interfaces and adapters
  - **New logic needed**: Approve/reject trades based on available funds
- [ ] Use existing broker service to get account info
  - **Already exists**: `broker.getAccountInfo()` method available
- [ ] Add logic to prioritize trades by confidence and risk/reward
- [ ] Test fund validation with different scenarios

#### Step 6: Leverage Existing Alpaca Integration 📈

- [ ] Use existing `AlpacaApiService`
  - **Already exists**: `src/alpaca/alpaca-api.service.ts`
  - Has `getHistoricalBars()` method for historical data
  - Already handles authentication and API calls
- [ ] May need to add batching wrapper for multiple symbols
  - **Enhancement needed**: Add convenience method to fetch multiple symbols at once
- [ ] Use existing caching if available, or add simple TTL cache
- [ ] Test bulk data retrieval

#### Step 7: Build AI Analysis System 🤖

- [ ] Create provider-agnostic tool definition system
  - **New file needed**: `src/llm/interfaces/llm-tool.interface.ts`
  - Define generic tool schema that works with both OpenAI and Anthropic
  - Tools for: `getHistoricalData`, `calculateTechnicalIndicators`, `getMarketContext`
- [ ] Enhance existing LLM providers to add chat/completion methods with tool support
  - **Exists**: `src/llm/providers/anthropic.provider.ts` and `openai.provider.ts`
  - **Missing**: Need to add `chat()` or `complete()` methods that accept tools
  - Map generic tool definitions to provider-specific formats (OpenAI functions vs Anthropic tools)
- [ ] Create trading analysis tools service
  - **New file needed**: `src/strategy/services/trading-analysis-tools.service.ts`
  - Implement tool handlers that both LLMs can call
  - Tools return standardized data format regardless of which LLM called them
- [ ] Create prompt templates for trading analysis
  - **New file needed**: Create templates in `src/strategy/` or `src/scanner/`
- [ ] Build tool result formatter
  - Formats historical data, technical indicators for LLM consumption
  - Ensures consistent format across different tool calls
- [ ] Parse AI responses into structured trade recommendations
  - Handle tool calls and final responses
  - Extract trade recommendations from different LLM response formats
- [ ] Test AI analysis quality with both OpenAI and Anthropic
  - Compare results between providers
  - Validate tool calls work correctly with both

#### Step 8: Create Discord Scanner Command Handler 💬

- [ ] Create `DiscordScannerCommandHandler` in `src/discord/handlers/`
  - **Can reference**: Existing command patterns in `discord-command.service.ts`
  - **New file needed**: Scanner-specific command handler
- [ ] Register `!scanner` command
  - **Update**: `src/discord/services/discord-command.service.ts`
- [ ] Connect services: Scanner → Alpaca → Technical Analysis → AI → Recommendations
- [ ] Add error handling and user-friendly error messages
- [ ] Test command end-to-end

#### Step 9: Design Discord Response Format 🎨

- [ ] Create `DiscordEmbedFormatter` in `src/discord/services/`
  - **Can reference**: Existing Discord service patterns
  - **New file needed**: Embed formatting service
- [ ] Design embed layout with trade details
- [ ] Add interactive buttons using Discord.js ButtonBuilder
- [ ] Handle Discord character limits gracefully
- [ ] Test embed appearance in Discord

#### Step 10: Build Trade Interaction System 🖱️

- [ ] Create `DiscordTradeInteractionHandler` in `src/discord/handlers/`
  - **New file needed**: Button interaction handler
  - **Can reference**: Discord.js interaction patterns
- [ ] Implement button click handlers
- [ ] Add confirmation dialogs before execution
- [ ] Test all button interactions

#### Step 11: Implement Trade Execution 🚀

- [ ] Create `TradeExecutionService` in `src/broker/services/`
  - **Can leverage**: Existing broker service factory and adapters
  - **New logic needed**: Validation pipeline and execution coordination
- [ ] Use existing `DiscordAuthorizationService` for authorization
- [ ] Use new `FundValidationService` for fund checks
- [ ] Use existing broker adapters for order placement
  - **Already exists**: Broker adapters have `placeOrder()` methods
- [ ] Add order status tracking
- [ ] Send execution results back to Discord
- [ ] Test complete execution workflow with paper trading

#### Step 12: Test Everything ✅

- [ ] Test with real scanner data
- [ ] Verify AI analysis quality
- [ ] Test all Discord interactions and buttons
- [ ] Verify trades execute correctly in paper trading
- [ ] Test error scenarios (insufficient funds, invalid symbols, etc.)
- [ ] Get feedback from authorized users

#### Step 13: Document and Deploy 📚

- [ ] Write user guide for the scanner command
- [ ] Document how to configure scanners with cash allocation
- [ ] Create troubleshooting guide
- [ ] Deploy to production
- [ ] Monitor usage and fix any issues

---

### Quick Start (Minimal Version) 🏃‍♂️

Want to get something working quickly? Focus on these core steps:

1. **Database Setup**: Add basic scanner fields (Step 1)
   - **Existing**: Scanner entity structure
   - **Add**: Broker and cash allocation columns
2. **Simple Position Sizing**: Equal-weight only (Step 2 - partial)
   - **New**: Create basic position sizing service
3. **Leverage Authorization**: Use existing auth service (Step 4)
   - **Existing**: `DiscordAuthorizationService` - ready to use! ✅
4. **Basic AI Prompt**: Simple prompt with historical data (Step 7 - basic)
   - **Existing**: Alpaca historical data service ✅
   - **Add**: Chat completion method to LLM providers
5. **Discord Command**: Show recommendations without execution (Steps 8-9)
   - **Existing**: Discord command infrastructure ✅
   - **Add**: Scanner command handler and embed formatter
6. **Manual Testing**: Verify it works end-to-end

Then add trade execution, advanced sizing methods, and fund validation in later iterations.

---



---

### Tips for Success 💡

- **Start Small**: Get the basic flow working before adding complexity
- **Test Incrementally**: Test each step before moving to the next
- **Use Paper Trading**: Always test with paper trading accounts first
- **Get Feedback Early**: Share with users as soon as you have a working prototype
- **Iterate**: Don't try to build everything perfectly the first time
