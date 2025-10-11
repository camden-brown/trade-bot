import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameTokensToIntegrationTokens1760187379996 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.renameTable('tokens', 'integration_tokens');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.renameTable('integration_tokens', 'tokens');
  }
}
