import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableColumn } from 'typeorm';

export class CreateCommunityAndUpdateRelationships1760450179807 implements MigrationInterface {
  name = 'CreateCommunityAndUpdateRelationships1760450179807';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create communities table
    await queryRunner.createTable(
      new Table({
        name: 'communities',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'ownerId',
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
            name: 'isPublic',
            type: 'boolean',
            default: false,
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

    // 2. Add foreign key from communities to user (owner)
    await queryRunner.createForeignKey(
      'communities',
      new TableForeignKey({
        columnNames: ['ownerId'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    // 3. Add ownerId column to trading_strategies as NULLABLE first
    await queryRunner.addColumn(
      'trading_strategies',
      new TableColumn({
        name: 'ownerId',
        type: 'uuid',
        isNullable: true,
      }),
    );

    // 4. Migrate existing data from user_trading_strategies join table
    // Assign each strategy to the first user in the join table, or delete orphaned strategies
    const userTradingStrategiesTable = await queryRunner.getTable('user_trading_strategies');
    if (userTradingStrategiesTable) {
      // Copy ownerId from the join table (taking the first user if multiple)
      await queryRunner.query(`
                UPDATE trading_strategies ts
                SET "ownerId" = (
                    SELECT "userId"
                    FROM user_trading_strategies uts
                    WHERE uts."strategyId" = ts.id
                    LIMIT 1
                )
                WHERE EXISTS (
                    SELECT 1
                    FROM user_trading_strategies uts
                    WHERE uts."strategyId" = ts.id
                )
            `);

      // Delete strategies that have no owner in the join table
      await queryRunner.query(`
                DELETE FROM trading_strategies ts
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM user_trading_strategies uts
                    WHERE uts."strategyId" = ts.id
                )
            `);

      // Now drop the join table
      await queryRunner.dropTable('user_trading_strategies', true);
    }

    // 5. Make ownerId NOT NULL now that data is migrated
    await queryRunner.changeColumn(
      'trading_strategies',
      'ownerId',
      new TableColumn({
        name: 'ownerId',
        type: 'uuid',
        isNullable: false,
      }),
    );

    // 5. Add foreign key from trading_strategies to user (owner)
    await queryRunner.createForeignKey(
      'trading_strategies',
      new TableForeignKey({
        columnNames: ['ownerId'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    // 6. Add communityId column to user table
    await queryRunner.addColumn(
      'user',
      new TableColumn({
        name: 'communityId',
        type: 'uuid',
        isNullable: true,
      }),
    );

    // 7. Add foreign key from user to communities
    await queryRunner.createForeignKey(
      'user',
      new TableForeignKey({
        columnNames: ['communityId'],
        referencedTableName: 'communities',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Drop foreign key from user to communities
    const userTable = await queryRunner.getTable('user');
    if (userTable) {
      const communityForeignKey = userTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('communityId') !== -1,
      );
      if (communityForeignKey) {
        await queryRunner.dropForeignKey('user', communityForeignKey);
      }
    }

    // 2. Drop communityId column from user
    await queryRunner.dropColumn('user', 'communityId');

    // 3. Drop foreign key from trading_strategies to user
    const tradingStrategiesTable = await queryRunner.getTable('trading_strategies');
    if (tradingStrategiesTable) {
      const ownerForeignKey = tradingStrategiesTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('ownerId') !== -1,
      );
      if (ownerForeignKey) {
        await queryRunner.dropForeignKey('trading_strategies', ownerForeignKey);
      }
    }

    // 4. Drop ownerId column from trading_strategies
    await queryRunner.dropColumn('trading_strategies', 'ownerId');

    // 5. Recreate user_trading_strategies join table
    await queryRunner.createTable(
      new Table({
        name: 'user_trading_strategies',
        columns: [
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
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'user_trading_strategies',
      new TableForeignKey({
        columnNames: ['userId'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'user_trading_strategies',
      new TableForeignKey({
        columnNames: ['strategyId'],
        referencedTableName: 'trading_strategies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    // 6. Drop foreign key from communities to user
    const communitiesTable = await queryRunner.getTable('communities');
    if (communitiesTable) {
      const ownerForeignKey = communitiesTable.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('ownerId') !== -1,
      );
      if (ownerForeignKey) {
        await queryRunner.dropForeignKey('communities', ownerForeignKey);
      }
    }

    // 7. Drop communities table
    await queryRunner.dropTable('communities', true);
  }
}
