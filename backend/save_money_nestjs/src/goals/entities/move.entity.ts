import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Goal } from './goal.entity';

/** Sources a client may set on a deposit. Withdrawals are created only by the withdrawal endpoint. */
export const DEPOSIT_SOURCES = ['manual', 'auto', 'roundup'] as const;
export const MOVE_SOURCES = [...DEPOSIT_SOURCES, 'withdrawal'] as const;
export type MoveSource = (typeof MOVE_SOURCES)[number];

/** A single contribution ("move") toward a goal. Withdrawals are stored as negative amounts. */
// One auto-move per rule per day, so a re-run of the scheduler can never double-save. NULL ruleIds (manual moves) never collide.
@Entity('moves')
@Index(['ruleId', 'date'], { unique: true })
export class Move {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  goalId: number;

  @ManyToOne(() => Goal, (goal) => goal.moves, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'goalId' })
  goal: Goal;

  @Column({ type: 'double' })
  amount: number;

  @Column({ type: 'varchar', length: 16, default: 'manual' })
  source: MoveSource;

  @Column({ type: 'date' })
  date: string;

  /** The auto-move rule that created this move, if any. */
  @Column({ type: 'int', nullable: true })
  ruleId: number | null;

  /** Why money was withdrawn (withdrawals only). */
  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
