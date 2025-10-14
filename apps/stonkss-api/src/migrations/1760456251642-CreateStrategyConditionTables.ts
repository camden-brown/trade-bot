import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateStrategyConditionTables1760456251642 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add basic risk management fields to trading_strategies
    await queryRunner.addColumns('trading_strategies', [
      new TableColumn({
        name: 'stop_loss_percentage',
        type: 'decimal',
        precision: 5,
        scale: 2,
        isNullable: true,
        comment: 'Stop loss percentage (e.g., 2.00 = 2% stop loss)',
      }),
      new TableColumn({
        name: 'take_profit_percentage',
        type: 'decimal',
        precision: 5,
        scale: 2,
        isNullable: true,
        comment: 'Take profit percentage (e.g., 5.00 = 5% take profit)',
      }),
      new TableColumn({
        name: 'trailing_stop_enabled',
        type: 'boolean',
        default: false,
        isNullable: false,
        comment: 'Enable dynamic trailing stop loss',
      }),
      new TableColumn({
        name: 'trailing_stop_percentage',
        type: 'decimal',
        precision: 5,
        scale: 2,
        isNullable: true,
        comment: 'Trailing stop percentage (e.g., 1.00 = 1% trailing)',
      }),
      new TableColumn({
        name: 'min_daily_volume',
        type: 'bigint',
        isNullable: true,
        comment: 'Minimum daily volume requirement for entry',
      }),
      new TableColumn({
        name: 'min_stock_price',
        type: 'decimal',
        precision: 10,
        scale: 2,
        isNullable: true,
        comment: 'Minimum stock price for entry',
      }),
      new TableColumn({
        name: 'max_stock_price',
        type: 'decimal',
        precision: 10,
        scale: 2,
        isNullable: true,
        comment: 'Maximum stock price for entry',
      }),
    ]);

    // Create enum types for condition types
    await queryRunner.query(`
      CREATE TYPE strategy_entry_condition_type AS ENUM (
        'rsi',
        'macd',
        'moving_average',
        'volume',
        'price_breakout',
        'support_level',
        'resistance_level',
        'bollinger_bands',
        'stochastic',
        'price_range',
        'fundamental_pe',
        'fundamental_market_cap',
        'custom'
      );
    `);

    await queryRunner.query(`
      CREATE TYPE strategy_exit_condition_type AS ENUM (
        'time_based',
        'profit_target',
        'trailing_stop',
        'support_break',
        'resistance_break',
        'rsi_threshold',
        'volume_drop',
        'market_close',
        'max_holding_period',
        'custom'
      );
    `);

    // Create strategy_entry_conditions table
    await queryRunner.createTable(
      new Table({
        name: 'strategy_entry_conditions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'strategy_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'condition_type',
            type: 'strategy_entry_condition_type',
            isNullable: false,
          },
          {
            name: 'parameters',
            type: 'jsonb',
            isNullable: false,
            default: "'{}'",
            comment: 'Condition-specific parameters (e.g., RSI thresholds)',
          },
          {
            name: 'is_required',
            type: 'boolean',
            default: true,
            isNullable: false,
            comment: 'If true, all required conditions must pass; if false, any can pass',
          },
          {
            name: 'priority',
            type: 'integer',
            default: 0,
            isNullable: false,
            comment: 'Evaluation order (lower = evaluated first)',
          },
          {
            name: 'is_enabled',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'NOW()',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'NOW()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create strategy_exit_conditions table
    await queryRunner.createTable(
      new Table({
        name: 'strategy_exit_conditions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'strategy_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'condition_type',
            type: 'strategy_exit_condition_type',
            isNullable: false,
          },
          {
            name: 'parameters',
            type: 'jsonb',
            isNullable: false,
            default: "'{}'",
            comment: 'Condition-specific parameters (e.g., profit target percentage)',
          },
          {
            name: 'priority',
            type: 'integer',
            default: 0,
            isNullable: false,
            comment: 'Evaluation order (lower = evaluated first)',
          },
          {
            name: 'is_enabled',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'NOW()',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'NOW()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Add foreign keys
    await queryRunner.createForeignKey(
      'strategy_entry_conditions',
      new TableForeignKey({
        columnNames: ['strategy_id'],
        referencedTableName: 'trading_strategies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        name: 'fk_entry_conditions_strategy',
      }),
    );

    await queryRunner.createForeignKey(
      'strategy_exit_conditions',
      new TableForeignKey({
        columnNames: ['strategy_id'],
        referencedTableName: 'trading_strategies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        name: 'fk_exit_conditions_strategy',
      }),
    );

    // Add indexes for better query performance
    await queryRunner.createIndex(
      'strategy_entry_conditions',
      new TableIndex({
        name: 'idx_entry_conditions_strategy_id',
        columnNames: ['strategy_id'],
      }),
    );

    await queryRunner.createIndex(
      'strategy_entry_conditions',
      new TableIndex({
        name: 'idx_entry_conditions_type',
        columnNames: ['condition_type'],
      }),
    );

    await queryRunner.createIndex(
      'strategy_entry_conditions',
      new TableIndex({
        name: 'idx_entry_conditions_enabled',
        columnNames: ['is_enabled'],
      }),
    );

    await queryRunner.createIndex(
      'strategy_exit_conditions',
      new TableIndex({
        name: 'idx_exit_conditions_strategy_id',
        columnNames: ['strategy_id'],
      }),
    );

    await queryRunner.createIndex(
      'strategy_exit_conditions',
      new TableIndex({
        name: 'idx_exit_conditions_type',
        columnNames: ['condition_type'],
      }),
    );

    await queryRunner.createIndex(
      'strategy_exit_conditions',
      new TableIndex({
        name: 'idx_exit_conditions_enabled',
        columnNames: ['is_enabled'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.dropIndex('strategy_entry_conditions', 'idx_entry_conditions_strategy_id');
    await queryRunner.dropIndex('strategy_entry_conditions', 'idx_entry_conditions_type');
    await queryRunner.dropIndex('strategy_entry_conditions', 'idx_entry_conditions_enabled');
    await queryRunner.dropIndex('strategy_exit_conditions', 'idx_exit_conditions_strategy_id');
    await queryRunner.dropIndex('strategy_exit_conditions', 'idx_exit_conditions_type');
    await queryRunner.dropIndex('strategy_exit_conditions', 'idx_exit_conditions_enabled');

    // Drop foreign keys
    await queryRunner.dropForeignKey('strategy_entry_conditions', 'fk_entry_conditions_strategy');
    await queryRunner.dropForeignKey('strategy_exit_conditions', 'fk_exit_conditions_strategy');

    // Drop tables
    await queryRunner.dropTable('strategy_entry_conditions');
    await queryRunner.dropTable('strategy_exit_conditions');

    // Drop enum types
    await queryRunner.query('DROP TYPE IF EXISTS strategy_entry_condition_type');
    await queryRunner.query('DROP TYPE IF EXISTS strategy_exit_condition_type');

    // Drop columns from trading_strategies
    await queryRunner.dropColumns('trading_strategies', [
      'stop_loss_percentage',
      'take_profit_percentage',
      'trailing_stop_enabled',
      'trailing_stop_percentage',
      'min_daily_volume',
      'min_stock_price',
      'max_stock_price',
    ]);
  }
}
