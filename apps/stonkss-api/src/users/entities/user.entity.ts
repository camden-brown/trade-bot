import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { SchwabToken } from '../../schwab/entities/schwab-token.entity';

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

  @OneToMany(() => SchwabToken, (schwabToken) => schwabToken.user)
  schwabTokens!: SchwabToken[];
}
