import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { BudgetPriority } from '@/shared/types/budget';
import { Category } from './Category';
import { TABLES } from '../tables';

/** A monthly spending limit, overall or for one category. */
@Entity({ name: TABLES.budgets })
export class Budget {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 255 })
  goal!: string;

  @Column({ type: 'varchar', length: 16, default: 'required' })
  priority!: BudgetPriority;

  /** Null means the limit applies to all expenses. */
  @Column({ type: 'uuid', nullable: true })
  categoryId!: string | null;

  // Deleting a category deletes its budgets: a "Food" limit has no meaning
  // without Food, and turning it into an overall limit would be wrong.
  @ManyToOne(() => Category, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'categoryId' })
  category!: Category | null;

  /** Positive monthly limit. */
  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
