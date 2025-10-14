import { InputType, Field } from '@nestjs/graphql';

/**
 * Input type for saving Alpaca API credentials.
 */
@InputType()
export class SaveAlpacaCredentialsInput {
  /** User ID who owns these credentials */
  @Field()
  userId!: string;

  /** Alpaca API Key ID (starts with PK for paper, AK for live) */
  @Field()
  apiKeyId!: string;

  /** Alpaca API Secret Key */
  @Field()
  apiSecret!: string;

  /** Whether to use paper trading (default: true for PK keys, false for AK keys) */
  @Field({ nullable: true })
  isPaper?: boolean;
}
