import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Migration to add authorized_channel_ids column to discord_bots table.
 * This allows bot owners to restrict bot responses to specific channels.
 * If null, the bot responds in all channels (default behavior).
 */
export class AddAuthorizedChannelsToDiscordBots1760454611966 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'discord_bots',
      new TableColumn({
        name: 'authorized_channel_ids',
        type: 'text',
        isArray: true,
        isNullable: true,
        comment:
          'Array of Discord channel IDs where the bot is allowed to respond. If null, responds in all channels.',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('discord_bots', 'authorized_channel_ids');
  }
}
