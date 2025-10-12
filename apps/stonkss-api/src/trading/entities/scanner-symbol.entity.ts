import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Scanner } from './scanner.entity';

/**
 * Join table entity for Scanner <-> Symbol relationship
 *
 * Each row represents a stock symbol being monitored by a specific scanner.
 */
@Entity('scanner_symbols')
@Index(['scannerId', 'symbol'], { unique: true })
export class ScannerSymbol {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  scannerId!: string;

  @ManyToOne(() => Scanner, (scanner: Scanner) => scanner.symbols, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'scannerId' })
  scanner!: Scanner;

  @Column({ length: 10 })
  @Index()
  symbol!: string;

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  addedAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
