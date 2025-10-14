import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddEntryExitPointsToTradingStrategies1760455888867 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('trading_strategies', [
      // Exit Point Fields - Stop Loss & Take Profit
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

      // Entry Point Fields - Price & Volume Filters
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

      // Advanced Entry Conditions (JSONB)
      new TableColumn({
        name: 'entry_conditions',
        type: 'jsonb',
        isNullable: true,
        comment: 'Complex entry rules: technical indicators, fundamentals, price action',
      }),

      // Advanced Exit Conditions (JSONB)
      new TableColumn({
        name: 'exit_conditions',
        type: 'jsonb',
        isNullable: true,
        comment: 'Complex exit rules: time-based exits, multiple targets, technical exits',
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumns('trading_strategies', [
      'stop_loss_percentage',
      'take_profit_percentage',
      'trailing_stop_enabled',
      'trailing_stop_percentage',
      'min_daily_volume',
      'min_stock_price',
      'max_stock_price',
      'entry_conditions',
      'exit_conditions',
    ]);
  }
}
