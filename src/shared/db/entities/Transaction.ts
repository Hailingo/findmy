import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Budget } from './Budget';
import { Category } from './Category';
import type { TransactionType } from '@/shared/types/transaction';
import { TABLES } from '../tables';

@Entity({ name: TABLES.transactions })
@Index(['userId', 'date', 'id'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  /** Null when the transaction has no category or its category was deleted. */
  @Column({ type: 'uuid', nullable: true })
  categoryId!: string | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categoryId' })
  category!: Category | null;

  /**
   * The budget this expense counts toward. Null means it is not attached and
   * counts toward budgets by category instead (also after the budget is deleted).
   */
  @Column({ type: 'uuid', nullable: true })
  budgetId!: string | null;

  @ManyToOne(() => Budget, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'budgetId' })
  budget!: Budget | null;

  @Column({ type: 'varchar', length: 16 })
  type!: TransactionType;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  /** Positive number; `type` decides whether it is income or expense. */
  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount!: string;

  /** Calendar day (YYYY-MM-DD). */
  @Column({ type: 'date' })
  date!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
