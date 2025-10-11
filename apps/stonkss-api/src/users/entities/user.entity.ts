import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { IntegrationToken } from '../../integrations/entities/integration-token.entity';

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
}
