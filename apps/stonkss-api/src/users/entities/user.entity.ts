import { Entity, Column, PrimaryGeneratedColumn, OneToMany, ManyToMany } from 'typeorm';
import { IntegrationToken } from '../../integrations/entities/integration-token.entity';
import { UserApiKey } from './user-api-keys.entity';
import { TradingStrategy } from '../../trading/entities/trading-strategy.entity';
import { Scanner } from '../../trading/entities/scanner.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  firstName!: string;

  @Column()
  lastName!: string;

  @Column({ default: true })
  isActive!: boolean;

  @OneToMany(() => IntegrationToken, (token: IntegrationToken) => token.user)
  integrationTokens!: IntegrationToken[];

  @OneToMany(() => UserApiKey, (apiKey: UserApiKey) => apiKey.user)
  userApiKeys!: UserApiKey[];

  @ManyToMany(() => TradingStrategy, (strategy: TradingStrategy) => strategy.users)
  tradingStrategies!: TradingStrategy[];

  @OneToMany(() => Scanner, (scanner: Scanner) => scanner.user)
  scanners!: Scanner[];
}
