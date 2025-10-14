import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration to rename integration_tokens table to oauth_tokens
 *
 * This reflects the purpose of the table more accurately - it stores
 * OAuth 2.0 tokens (access tokens, refresh tokens, expiration times)
 * for third-party authentication providers.
 */
export class RenameIntegrationTokensToOAuthTokens1760461852105 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Rename the table
    await queryRunner.renameTable('integration_tokens', 'oauth_tokens');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert the table name
    await queryRunner.renameTable('oauth_tokens', 'integration_tokens');
  }
}
