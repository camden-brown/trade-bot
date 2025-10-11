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
import { IntegrationProvider } from '../../integrations/enums/integration-provider.enum';

/**
 * Entity for storing user's API keys for third-party services.
 * Encrypted storage for sensitive credentials.
 */
@Entity('user_api_keys')
export class UserApiKey {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.integrationTokens)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    name: 'provider',
    type: 'varchar',
    length: 50,
  })
  provider!: IntegrationProvider;

  @Column({ name: 'api_key', type: 'text' })
  apiKey!: string;

  @Column({ name: 'is_valid', type: 'boolean', default: true })
  isValid!: boolean;

  @Column({
    name: 'last_validated_at',
    type: 'timestamp',
    nullable: true,
  })
  lastValidatedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
