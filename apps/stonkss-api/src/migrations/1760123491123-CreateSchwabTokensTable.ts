import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateSchwabTokensTable1760123491123 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'schwab_token',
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
            foreignKeyConstraintName: 'FK_schwab_token_user',
          },
          {
            name: 'accessToken',
            type: 'text',
          },
          {
            name: 'refreshToken',
            type: 'text',
          },
          {
            name: 'tokenType',
            type: 'varchar',
          },
          {
            name: 'expiresIn',
            type: 'int',
          },
          {
            name: 'expiresAt',
            type: 'bigint',
          },
          {
            name: 'scope',
            type: 'varchar',
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
    );

    await queryRunner.createForeignKey(
      'schwab_token',
      new TableForeignKey({
        columnNames: ['userId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'user',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('schwab_token', 'FK_schwab_token_user');
    await queryRunner.dropTable('schwab_token');
  }
}
