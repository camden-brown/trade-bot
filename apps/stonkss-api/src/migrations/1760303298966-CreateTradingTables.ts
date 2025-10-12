import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateTradingTables1760303298966 implements MigrationInterface {
  name = 'CreateTradingTables1760303298966';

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
            name: 'userId',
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

    // Create indexes for scanner_symbols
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

    // Create foreign keys
    await queryRunner.createForeignKey(
      'trading_strategies',
      new TableForeignKey({
        name: 'FK_trading_strategies_userId',
        columnNames: ['userId'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION',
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
      'scanner_symbols',
      new TableForeignKey({
        name: 'FK_scanner_symbols_scannerId',
        columnNames: ['scannerId'],
        referencedTableName: 'scanners',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get table metadata to find actual constraint names
    const scannerSymbolsTable = await queryRunner.getTable('scanner_symbols');
    const scannersTable = await queryRunner.getTable('scanners');
    const tradingStrategiesTable = await queryRunner.getTable('trading_strategies');

    // Drop foreign keys using actual constraint names from metadata
    if (scannerSymbolsTable) {
      const scannerSymbolFk = scannerSymbolsTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('scannerId') !== -1,
      );
      if (scannerSymbolFk) {
        await queryRunner.dropForeignKey('scanner_symbols', scannerSymbolFk);
      }
    }

    if (scannersTable) {
      const scannerStrategyFk = scannersTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('strategyId') !== -1,
      );
      if (scannerStrategyFk) {
        await queryRunner.dropForeignKey('scanners', scannerStrategyFk);
      }

      const scannerUserFk = scannersTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('userId') !== -1,
      );
      if (scannerUserFk) {
        await queryRunner.dropForeignKey('scanners', scannerUserFk);
      }
    }

    if (tradingStrategiesTable) {
      const strategyUserFk = tradingStrategiesTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('userId') !== -1,
      );
      if (strategyUserFk) {
        await queryRunner.dropForeignKey('trading_strategies', strategyUserFk);
      }
    }

    // Drop indexes using actual index names from metadata
    if (scannerSymbolsTable) {
      for (const index of scannerSymbolsTable.indices) {
        await queryRunner.dropIndex('scanner_symbols', index);
      }
    }

    // Drop tables (in reverse order due to dependencies)
    await queryRunner.dropTable('scanner_symbols');
    await queryRunner.dropTable('scanners');
    await queryRunner.dropTable('trading_strategies');
  }
}
