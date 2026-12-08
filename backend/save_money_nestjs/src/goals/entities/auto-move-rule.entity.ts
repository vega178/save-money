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

export const AUTO_MOVE_FREQUENCIES = ['weekly', 'monthly'] as const;
export type AutoMoveFrequency = (typeof AUTO_MOVE_FREQUENCIES)[number];

/**
 * A standing instruction to add a move to a goal on a schedule.
 * weekly: every `weekday` (0 = Sunday … 6 = Saturday).
 * monthly: on each of `daysOfMonth` (e.g. [15, 30] for paydays); days past the month's end use its last day.
 */
@Entity('auto_move_rules')
@Index(['goalId'], { unique: true })
export class AutoMoveRule {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  goalId: number;

  @ManyToOne(() => Goal, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'goalId' })
  goal: Goal;

  @Column({ type: 'double' })
  amount: number;

  @Column({ type: 'varchar', length: 16 })
  frequency: AutoMoveFrequency;

  @Column({ type: 'tinyint', nullable: true })
  weekday: number | null;

  @Column({ type: 'simple-json', nullable: true })
  daysOfMonth: number[] | null;

  @Column({ default: false })
  paused: boolean;

  /** Set when the rule paused itself, e.g. 'goal_reached'. Cleared on resume. */
  @Column({ type: 'varchar', length: 32, nullable: true })
  pausedReason: string | null;

  /** Next calendar day the rule will add a move. */
  @Column({ type: 'date' })
  nextRunDate: string;

  @Column({ type: 'date', nullable: true })
  lastRunDate: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
