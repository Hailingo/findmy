import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { TABLES } from '../tables';

@Entity({ name: TABLES.categories })
@Unique(['userId', 'name'])
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 64 })
  name!: string;
}
