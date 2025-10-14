import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

/**
 * Entity for communities that users can join
 *
 * A community is owned by a user and can have multiple members.
 * Members can trigger trades based on the community owner's scanners.
 */
@Entity('communities')
export class Community {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  ownerId!: string;

  @ManyToOne(() => User, (user: User) => user.ownedCommunities)
  @JoinColumn({ name: 'ownerId' })
  owner!: User;

  @OneToMany(() => User, (user: User) => user.community)
  members!: User[];

  // ==================== Basic Info ====================

  @Column({ length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ default: false })
  isPublic!: boolean;

  // ==================== Timestamps ====================

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
