import { Entity, Column, PrimaryGeneratedColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { IntegrationToken } from '../../integrations/entities/integration-token.entity';
import { UserApiKey } from './user-api-keys.entity';
import { TradingStrategy } from '../../trading/entities/trading-strategy.entity';
import { Scanner } from '../../trading/entities/scanner.entity';
import { Community } from './community.entity';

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

  @OneToMany(() => TradingStrategy, (strategy: TradingStrategy) => strategy.owner)
  ownedStrategies!: TradingStrategy[];

  @OneToMany(() => Scanner, (scanner: Scanner) => scanner.user)
  scanners!: Scanner[];

  @Column({ nullable: true })
  communityId?: string;

  @ManyToOne(() => Community, (community: Community) => community.members, { nullable: true })
  @JoinColumn({ name: 'communityId' })
  community?: Community;

  @OneToMany(() => Community, (community: Community) => community.owner)
  ownedCommunities!: Community[];
}
