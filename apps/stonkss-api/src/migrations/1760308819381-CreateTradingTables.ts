import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateTradingTables1760308819381 implements MigrationInterface {
  name = 'CreateTradingTables1760308819381';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create trading_strategies table
    await queryRunner.createTable(
      new Table({
        name: 'trading_strategies',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create scanners table
    await queryRunner.createTable(
      new Table({
        name: 'scanners',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'userId',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'strategyId',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'name',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'cronExpression',
            type: 'varchar',
            length: '100',
            default: "'*/5 * * * *'",
            isNullable: false,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create scanner_symbols table
    await queryRunner.createTable(
      new Table({
        name: 'scanner_symbols',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'scannerId',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'symbol',
            type: 'varchar',
            length: '10',
            isNullable: false,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'addedAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create user_trading_strategies join table
    await queryRunner.createTable(
      new Table({
        name: 'user_trading_strategies',
        columns: [
          {
            name: 'strategyId',
            type: 'uuid',
            isPrimary: true,
            isNullable: false,
          },
          {
            name: 'userId',
            type: 'uuid',
            isPrimary: true,
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create indexes on scanner_symbols
    await queryRunner.createIndex(
      'scanner_symbols',
      new TableIndex({
        name: 'IDX_scanner_symbols_symbol',
        columnNames: ['symbol'],
      }),
    );

    await queryRunner.createIndex(
      'scanner_symbols',
      new TableIndex({
        name: 'IDX_scanner_symbols_scannerId_symbol',
        columnNames: ['scannerId', 'symbol'],
        isUnique: true,
      }),
    );

    // Create indexes on user_trading_strategies
    await queryRunner.createIndex(
      'user_trading_strategies',
      new TableIndex({
        name: 'IDX_user_trading_strategies_strategyId',
        columnNames: ['strategyId'],
      }),
    );

    await queryRunner.createIndex(
      'user_trading_strategies',
      new TableIndex({
        name: 'IDX_user_trading_strategies_userId',
        columnNames: ['userId'],
      }),
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'scanner_symbols',
      new TableForeignKey({
        name: 'FK_scanner_symbols_scannerId',
        columnNames: ['scannerId'],
        referencedTableName: 'scanners',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'scanners',
      new TableForeignKey({
        name: 'FK_scanners_userId',
        columnNames: ['userId'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION',
      }),
    );

    await queryRunner.createForeignKey(
      'scanners',
      new TableForeignKey({
        name: 'FK_scanners_strategyId',
        columnNames: ['strategyId'],
        referencedTableName: 'trading_strategies',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION',
      }),
    );

    await queryRunner.createForeignKey(
      'user_trading_strategies',
      new TableForeignKey({
        name: 'FK_user_trading_strategies_strategyId',
        columnNames: ['strategyId'],
        referencedTableName: 'trading_strategies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'user_trading_strategies',
      new TableForeignKey({
        name: 'FK_user_trading_strategies_userId',
        columnNames: ['userId'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get table metadata to find actual constraint names
    const scannerSymbolsTable = await queryRunner.getTable('scanner_symbols');
    const scannersTable = await queryRunner.getTable('scanners');
    const userTradingStrategiesTable = await queryRunner.getTable('user_trading_strategies');

    // Drop foreign keys from scanner_symbols
    if (scannerSymbolsTable) {
      const scannerSymbolFk = scannerSymbolsTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('scannerId') !== -1,
      );
      if (scannerSymbolFk) {
        await queryRunner.dropForeignKey('scanner_symbols', scannerSymbolFk);
      }
    }

    // Drop foreign keys from scanners
    if (scannersTable) {
      const userIdFk = scannersTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('userId') !== -1,
      );
      if (userIdFk) {
        await queryRunner.dropForeignKey('scanners', userIdFk);
      }

      const strategyIdFk = scannersTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('strategyId') !== -1,
      );
      if (strategyIdFk) {
        await queryRunner.dropForeignKey('scanners', strategyIdFk);
      }
    }

    // Drop foreign keys from user_trading_strategies
    if (userTradingStrategiesTable) {
      for (const foreignKey of userTradingStrategiesTable.foreignKeys) {
        await queryRunner.dropForeignKey('user_trading_strategies', foreignKey);
      }
    }

    // Drop indexes from user_trading_strategies
    if (userTradingStrategiesTable) {
      for (const index of userTradingStrategiesTable.indices) {
        await queryRunner.dropIndex('user_trading_strategies', index);
      }
    }

    // Drop indexes from scanner_symbols
    if (scannerSymbolsTable) {
      for (const index of scannerSymbolsTable.indices) {
        await queryRunner.dropIndex('scanner_symbols', index);
      }
    }

    // Drop tables in reverse order
    await queryRunner.dropTable('user_trading_strategies');
    await queryRunner.dropTable('scanner_symbols');
    await queryRunner.dropTable('scanners');
    await queryRunner.dropTable('trading_strategies');
  }
}
