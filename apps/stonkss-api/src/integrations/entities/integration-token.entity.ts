import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { EncryptedColumnTransformer } from '../../common/utils/encrypted-column.transformer';

/**
 * Entity for storing OAuth 2.0 tokens from third-party integrations.
 *
 * **USE THIS TABLE FOR**: OAuth integrations that require token refresh and expiration tracking
 * - Access tokens that expire
 * - Refresh tokens for renewing access
 * - Token expiration times
 * - OAuth scope information
 *
 * **EXAMPLES**: Schwab OAuth, Google OAuth, GitHub OAuth, any OAuth 2.0 flow
 *
 * **DO NOT USE FOR**: Simple API keys that don't expire/refresh
 * For simple API keys, use the `UserApiKey` entity instead.
 *
 * @see UserApiKey - For simple, static API keys
 */
@Entity('integration_tokens')
export class IntegrationToken {
  /** Unique identifier for the token record */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** User ID who owns these OAuth tokens */
  @Column({ unique: true })
  userId!: string;

  /** Reference to the user entity */
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  /** Integration provider name (e.g., 'schwab', 'google', 'github') */
  @Column()
  provider!: string;

  /**
   * OAuth access token used for API requests
   * Automatically encrypted at rest using AES-256-GCM encryption
   * @see EncryptedColumnTransformer
   */
  @Column({
    type: 'text',
    transformer: EncryptedColumnTransformer,
  })
  accessToken!: string;

  /**
   * OAuth refresh token used to obtain new access tokens
   * Automatically encrypted at rest using AES-256-GCM encryption
   * @see EncryptedColumnTransformer
   */
  @Column({
    type: 'text',
    transformer: EncryptedColumnTransformer,
  })
  refreshToken!: string;

  /** OAuth token type, typically 'Bearer' */
  @Column()
  tokenType!: string;

  /** Number of seconds until the access token expires */
  @Column()
  expiresIn!: number;

  /** Unix timestamp when the access token expires */
  @Column()
  expiresAt!: number;

  /** OAuth scope/permissions granted by the token */
  @Column()
  scope!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
