import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { TABLES } from '../tables';

@Entity({ name: TABLES.sessions })
export class Session {
  /** SHA-256 of the cookie token; the raw token is never stored. */
  @PrimaryColumn({ type: 'varchar' })
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;
}
