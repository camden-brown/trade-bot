import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';

export class AddDiscordBotAuthorizationSystem1728660000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add owner_discord_id column to discord_bots table
    await queryRunner.addColumn(
      'discord_bots',
      new TableColumn({
        name: 'owner_discord_id',
        type: 'varchar',
        length: '255',
        isNullable: true, // Allow null for existing records during migration
      }),
    );

    // Create discord_bot_authorized_users table
    await queryRunner.createTable(
      new Table({
        name: 'discord_bot_authorized_users',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'bot_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'discord_user_id',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'discord_username',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'authorized_by',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create unique index on bot_id and discord_user_id
    await queryRunner.createIndex(
      'discord_bot_authorized_users',
      new TableIndex({
        name: 'IDX_discord_bot_authorized_users_bot_discord_user',
        columnNames: ['bot_id', 'discord_user_id'],
        isUnique: true,
      }),
    );

    // Create foreign key to discord_bots
    await queryRunner.createForeignKey(
      'discord_bot_authorized_users',
      new TableForeignKey({
        name: 'FK_discord_bot_authorized_users_bot',
        columnNames: ['bot_id'],
        referencedTableName: 'discord_bots',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key
    await queryRunner.dropForeignKey(
      'discord_bot_authorized_users',
      'FK_discord_bot_authorized_users_bot',
    );

    // Drop index
    await queryRunner.dropIndex(
      'discord_bot_authorized_users',
      'IDX_discord_bot_authorized_users_bot_discord_user',
    );

    // Drop discord_bot_authorized_users table
    await queryRunner.dropTable('discord_bot_authorized_users');

    // Drop owner_discord_id column from discord_bots
    await queryRunner.dropColumn('discord_bots', 'owner_discord_id');
  }
}
