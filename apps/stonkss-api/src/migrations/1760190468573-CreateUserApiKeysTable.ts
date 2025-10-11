import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateUserApiKeysTable1760190468573 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_api_keys',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'provider',
            type: 'varchar',
            length: '50',
            isNullable: false,
          },
          {
            name: 'api_key',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'is_valid',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'last_validated_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
        ],
        uniques: [
          {
            name: 'uq_user_provider',
            columnNames: ['user_id', 'provider'],
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'user_api_keys',
      new TableForeignKey({
        name: 'fk_user_api_keys_user',
        columnNames: ['user_id'],
        referencedTableName: 'user',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'user_api_keys',
      new TableIndex({
        name: 'idx_user_api_keys_user_provider',
        columnNames: ['user_id', 'provider'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('user_api_keys', 'idx_user_api_keys_user_provider');
    await queryRunner.dropForeignKey('user_api_keys', 'fk_user_api_keys_user');
    await queryRunner.dropTable('user_api_keys');
  }
}
