import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { OAuthProvider } from '../../oauth/enums/oauth-provider.enum';
import { EncryptedColumnTransformer } from '../../common/utils/encrypted-column.transformer';

/**
 * Entity for storing simple, static API keys for third-party services.
 *
 * **USE THIS TABLE FOR**: Simple API keys that don't require OAuth flow
 * - Static API keys that don't expire
 * - API keys that don't need refresh tokens
 * - Single-string authentication credentials
 * - Keys that can be validated independently
 *
 * **EXAMPLES**: OpenAI API keys (sk-proj-...), Finnhub API keys, Stripe keys, SendGrid keys
 *
 *
 * **SECURITY**: API keys should be encrypted at rest. Consider using encryption
 * middleware or database-level encryption for the `api_key` column.
 *
 * @see IntegrationToken - For OAuth 2.0 tokens with refresh/expiry
 */
@Entity('user_api_keys')
export class UserApiKey {
  /** Unique identifier for the API key record */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** User ID who owns this API key */
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  /** Reference to the user entity */
  @ManyToOne(() => User, (user) => user.integrationTokens)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  /**
   * Integration provider name (e.g., 'openai', 'finnhub')
   * @see OAuthProvider enum for available providers
   */
  @Column({
    name: 'provider',
    type: 'varchar',
    length: 50,
  })
  provider!: OAuthProvider;

  /**
   * The actual API key string
   * For Alpaca: This is the API Key ID
   * Automatically encrypted at rest using AES-256-GCM encryption
   * @see EncryptedColumnTransformer
   */
  @Column({
    name: 'api_key',
    type: 'text',
    transformer: EncryptedColumnTransformer,
  })
  apiKey!: string;

  /**
   * Secondary API key for services that require two keys
   * For Alpaca: This is the API Secret
   * Automatically encrypted at rest using AES-256-GCM encryption
   * @see EncryptedColumnTransformer
   */
  @Column({
    name: 'secondary_api_key',
    type: 'text',
    nullable: true,
    transformer: EncryptedColumnTransformer,
  })
  secondaryApiKey?: string;

  /**
   * Whether the API key is currently valid
   * Set to false if key fails validation or is revoked
   */
  @Column({ name: 'is_valid', type: 'boolean', default: true })
  isValid!: boolean;

  /**
   * Timestamp of the last successful validation of this key
   * Used to track key health and trigger re-validation
   */
  @Column({
    name: 'last_validated_at',
    type: 'timestamp',
    nullable: true,
  })
  lastValidatedAt?: Date;

  /** Timestamp when the API key was first stored */
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  /** Timestamp when the API key was last updated */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
