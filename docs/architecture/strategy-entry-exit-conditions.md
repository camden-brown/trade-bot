# Strategy Entry/Exit Conditions Architecture

## Overview

The entry/exit point system uses **separate tables with strong typing** rather than JSONB fields. This provides better data integrity, queryability, and type safety while maintaining flexibility through condition-specific parameters.

## Database Schema

### Core Tables

```
trading_strategies
├── id (uuid)
├── owner_id (uuid)
├── name
├── description
├── is_active
├── stop_loss_percentage (optional)
├── take_profit_percentage (optional)
├── trailing_stop_enabled
├── trailing_stop_percentage (optional)
├── min_daily_volume (optional)
├── min_stock_price (optional)
├── max_stock_price (optional)
├── created_at
└── updated_at

strategy_entry_conditions
├── id (uuid)
├── strategy_id (FK → trading_strategies)
├── condition_type (ENUM)
├── parameters (JSONB)
├── is_required (boolean)
├── priority (integer)
├── is_enabled (boolean)
├── created_at
└── updated_at

strategy_exit_conditions
├── id (uuid)
├── strategy_id (FK → trading_strategies)
├── condition_type (ENUM)
├── parameters (JSONB)
├── priority (integer)
├── is_enabled (boolean)
├── created_at
└── updated_at
```

## Enum Types

### Entry Condition Types

```typescript
enum StrategyEntryConditionType {
  RSI = 'rsi',
  MACD = 'macd',
  MOVING_AVERAGE = 'moving_average',
  VOLUME = 'volume',
  PRICE_BREAKOUT = 'price_breakout',
  SUPPORT_LEVEL = 'support_level',
  RESISTANCE_LEVEL = 'resistance_level',
  BOLLINGER_BANDS = 'bollinger_bands',
  STOCHASTIC = 'stochastic',
  PRICE_RANGE = 'price_range',
  FUNDAMENTAL_PE = 'fundamental_pe',
  FUNDAMENTAL_MARKET_CAP = 'fundamental_market_cap',
  CUSTOM = 'custom',
}
```

### Exit Condition Types

```typescript
enum StrategyExitConditionType {
  TIME_BASED = 'time_based',
  PROFIT_TARGET = 'profit_target',
  TRAILING_STOP = 'trailing_stop',
  SUPPORT_BREAK = 'support_break',
  RESISTANCE_BREAK = 'resistance_break',
  RSI_THRESHOLD = 'rsi_threshold',
  VOLUME_DROP = 'volume_drop',
  MARKET_CLOSE = 'market_close',
  MAX_HOLDING_PERIOD = 'max_holding_period',
  CUSTOM = 'custom',
}
```

## Type-Safe Parameters

Each condition type has a strongly-typed parameter interface. See `condition-parameters.interface.ts` for all types.

### Example: RSI Entry Condition

```typescript
interface RsiEntryParameters {
  min: number;        // Buy when RSI below this
  max: number;        // Buy when RSI above this
  period?: number;    // RSI period (default 14)
}

// Usage
const rsiCondition = {
  conditionType: StrategyEntryConditionType.RSI,
  parameters: {
    min: 30,
    max: 70,
    period: 14
  },
  isRequired: true,
  priority: 1,
  isEnabled: true
};
```

### Example: Profit Target Exit Condition

```typescript
interface ProfitTargetExitParameters {
  percentage: number;           // Target profit percentage
  positionSizeToExit?: number;  // What % of position to sell
}

// Usage
const profitTargetCondition = {
  conditionType: StrategyExitConditionType.PROFIT_TARGET,
  parameters: {
    percentage: 10.0,
    positionSizeToExit: 50  // Sell half at 10% profit
  },
  priority: 1,
  isEnabled: true
};
```

## Design Decisions

### Why Separate Tables Instead of JSONB?

**✅ Advantages:**

1. **Strong Typing at Database Level**
   - Condition types are ENUMs (can't insert invalid types)
   - Easy to query: "Find all strategies using RSI"
   
2. **Better Data Integrity**
   - Foreign key constraints ensure no orphaned conditions
   - CASCADE delete removes conditions when strategy deleted
   
3. **Queryability**
   ```sql
   -- Easy: Find all strategies with RSI conditions
   SELECT DISTINCT s.* FROM trading_strategies s
   JOIN strategy_entry_conditions c ON c.strategy_id = s.id
   WHERE c.condition_type = 'rsi';
   
   -- Hard with JSONB: Would need complex JSONB operators
   ```

4. **Indexes for Performance**
   - Can index condition_type for fast lookups
   - Can index strategy_id for fast joins
   
5. **Clear Schema Evolution**
   - Add new condition types via migrations
   - Type-safe in TypeScript through enums

**❌ Trade-offs:**

- Requires joins to fetch conditions (acceptable for this use case)
- More tables to maintain (but clearer structure)

### JSONB for Parameters

We still use JSONB for the `parameters` field because:

1. **Each condition type has different parameters**
   - RSI needs min/max/period
   - MACD needs signal type and periods
   - Not practical to create columns for every possibility

2. **TypeScript Type Safety**
   - We provide strongly-typed interfaces for each parameter type
   - Helper types map condition types to their parameters
   - Developers get autocomplete and type checking

3. **Flexibility**
   - Easy to add new parameters without migrations
   - Custom condition types can store arbitrary data

## Usage Examples

### Creating a Strategy with Conditions

```typescript
// Create strategy
const strategy = await strategyRepo.save({
  name: 'RSI Momentum Strategy',
  ownerId: userId,
  stopLossPercentage: 2.0,
  takeProfitPercentage: 5.0,
  minDailyVolume: 1000000,
});

// Add RSI entry condition
await entryConditionRepo.save({
  strategyId: strategy.id,
  conditionType: StrategyEntryConditionType.RSI,
  parameters: {
    min: 30,
    max: 70,
    period: 14
  },
  isRequired: true,
  priority: 1,
});

// Add volume entry condition
await entryConditionRepo.save({
  strategyId: strategy.id,
  conditionType: StrategyEntryConditionType.VOLUME,
  parameters: {
    minVolume: 1000000,
    comparisonType: 'average'
  },
  isRequired: true,
  priority: 2,
});

// Add profit target exit
await exitConditionRepo.save({
  strategyId: strategy.id,
  conditionType: StrategyExitConditionType.PROFIT_TARGET,
  parameters: {
    percentage: 10.0,
    positionSizeToExit: 50
  },
  priority: 1,
});

// Add trailing stop exit
await exitConditionRepo.save({
  strategyId: strategy.id,
  conditionType: StrategyExitConditionType.TRAILING_STOP,
  parameters: {
    percentage: 2.0,
    activationThreshold: 5.0
  },
  priority: 2,
});
```

### Querying Strategies with Relations

```typescript
// Load strategy with all conditions
const strategy = await strategyRepo.findOne({
  where: { id: strategyId },
  relations: ['entryConditions', 'exitConditions'],
});

// Evaluate entry conditions
const requiredConditions = strategy.entryConditions.filter(c => 
  c.isEnabled && c.isRequired
);

const optionalConditions = strategy.entryConditions.filter(c => 
  c.isEnabled && !c.isRequired
);

// All required conditions must pass
const allRequiredPass = await Promise.all(
  requiredConditions.map(c => evaluateCondition(c, marketData))
).then(results => results.every(r => r === true));

// At least one optional condition must pass (if any exist)
const anyOptionalPass = optionalConditions.length === 0 || 
  await Promise.all(
    optionalConditions.map(c => evaluateCondition(c, marketData))
  ).then(results => results.some(r => r === true));

const shouldEnter = allRequiredPass && anyOptionalPass;
```

### Finding Strategies by Condition Type

```typescript
// Find all strategies using RSI
const rsiStrategies = await strategyRepo
  .createQueryBuilder('strategy')
  .innerJoin('strategy.entryConditions', 'condition')
  .where('condition.conditionType = :type', { 
    type: StrategyEntryConditionType.RSI 
  })
  .getMany();

// Find strategies with profit targets > 10%
const highProfitStrategies = await strategyRepo
  .createQueryBuilder('strategy')
  .innerJoin('strategy.exitConditions', 'condition')
  .where('condition.conditionType = :type', { 
    type: StrategyExitConditionType.PROFIT_TARGET 
  })
  .andWhere("condition.parameters->>'percentage' > :pct", { pct: '10' })
  .getMany();
```

## Implementation Checklist

- [x] Create migration with ENUMs and tables
- [x] Create enum files for condition types
- [x] Create entity files for conditions
- [x] Update TradingStrategy entity with relations
- [x] Create TypeScript interfaces for parameters
- [x] Create service methods for condition evaluation
- [ ] Implement scanner logic to use conditions
- [ ] Add GraphQL types and resolvers
- [ ] Create validation for condition parameters
- [ ] Add seed data / example strategies

## Services

### StrategyConditionEvaluationService

Low-level service that evaluates individual conditions against market data.

**Key Methods:**

- `evaluateEntryCondition(condition, marketData)` - Evaluates a single entry condition
- `evaluateExitCondition(condition, positionData, marketData)` - Evaluates a single exit condition

**Supported Entry Conditions:**

- RSI (Relative Strength Index)
- MACD (Moving Average Convergence Divergence)
- Moving Average crossovers
- Volume thresholds
- Price breakouts
- Price ranges

**Supported Exit Conditions:**

- Profit targets
- Trailing stops
- Time-based exits
- RSI thresholds

**Return Value:**

```typescript
interface ConditionEvaluationResult {
  passed: boolean;
  reason: string;
  confidence?: number; // 0-100 score
}
```

### StrategyEvaluationService

High-level service that orchestrates evaluation of entire strategies.

**Key Methods:**

- `evaluateEntry(strategyId, marketData)` - Evaluates all entry conditions for a strategy
- `evaluateExit(strategyId, positionData, marketData)` - Evaluates all exit conditions
- `findEntryOpportunities(marketData)` - Evaluates all active strategies for entry signals
- `evaluateMultipleStrategiesForEntry(strategyIds, marketData)` - Batch evaluation

**Entry Logic:**

- **Required conditions**: ALL must pass
- **Optional conditions**: At least ONE must pass (if any exist)
- Both requirements must be met for `shouldEnter = true`

**Exit Logic:**

- Exit conditions are evaluated by priority
- **Any** passing exit condition triggers an exit
- Multiple conditions can trigger simultaneously

**Return Value:**

```typescript
interface StrategyEntryEvaluationResult {
  shouldEnter: boolean;
  strategy: TradingStrategy;
  requiredConditions: {
    total: number;
    passed: number;
    failed: number;
    results: Array<{ conditionId, conditionType, result }>;
  };
  optionalConditions: {
    total: number;
    passed: number;
    failed: number;
    results: Array<{ conditionId, conditionType, result }>;
  };
  overallConfidence: number;
  failureReasons: string[];
}
```

## Usage Example

```typescript
// Inject services
constructor(
  private readonly strategyEvaluation: StrategyEvaluationService,
) {}

// Evaluate for entry
const marketData: MarketData = {
  symbol: 'AAPL',
  currentPrice: 150.25,
  volume: 50000000,
  rsi: 35,
  macd: {
    value: 1.5,
    signal: 0.8,
    histogram: 0.7,
  },
  movingAverages: {
    50: 148.00,
    200: 145.00,
  },
  timestamp: new Date(),
};

const result = await this.strategyEvaluation.evaluateEntry(
  strategyId,
  marketData,
);

if (result.shouldEnter) {
  console.log(`✅ Entry signal! Confidence: ${result.overallConfidence}%`);
  console.log(`Reasons: ${result.requiredConditions.results
    .filter(r => r.result.passed)
    .map(r => r.result.reason)
    .join(', ')}`);
}
```

## Next Steps

1. **Run the migration**: `npm run migration:run`
2. ~~**Create evaluation service**: Implement logic to evaluate each condition type~~ ✅
3. **Update scanner**: Modify `ScannerOrchestratorService.analyzeSymbol()` to use conditions
4. **Add GraphQL API**: Expose CRUD operations for conditions
5. **Build validation**: Ensure parameters match expected types

## File Locations

- **Migration**: `src/migrations/1760456251642-CreateStrategyConditionTables.ts`
- **Enums**: `src/trading/enums/`
- **Entities**: `src/trading/entities/strategy-{entry|exit}-condition.entity.ts`
- **Interfaces**: `src/trading/interfaces/condition-parameters.interface.ts`
- **Services**: `src/trading/services/strategy-{condition-evaluation|evaluation}.service.ts`
- **Module**: `src/trading/trading.module.ts`
- **Updated**: `src/trading/entities/trading-strategy.entity.ts`
