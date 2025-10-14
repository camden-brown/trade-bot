import { ObjectType, Field } from '@nestjs/graphql';

/**
 * Alpaca credentials status response.
 */
@ObjectType()
export class AlpacaCredentialsStatus {
  /** Whether credentials are configured */
  @Field()
  isConfigured!: boolean;

  /** Whether credentials are valid (if configured) */
  @Field({ nullable: true })
  isValid?: boolean;

  /** Whether using paper trading */
  @Field({ nullable: true })
  isPaper?: boolean;

  /** API Key ID prefix (PK or AK) */
  @Field({ nullable: true })
  apiKeyPrefix?: string;

  /** Last validation timestamp */
  @Field({ nullable: true })
  lastValidatedAt?: Date;
}
