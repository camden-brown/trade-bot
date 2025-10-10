import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import type { SchwabToken } from '../../schwab/entities/schwab-token.entity';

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

  @OneToMany('SchwabToken', (schwabToken: SchwabToken) => schwabToken.user)
  schwabTokens!: SchwabToken[];
}
