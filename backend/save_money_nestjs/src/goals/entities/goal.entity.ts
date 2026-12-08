import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Move } from './move.entity';

export const GOAL_STATUSES = ['active', 'promoted', 'archived'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

/** 'castle' is the protected emergency fund: one per user, and money leaves it only through a confirmed withdrawal. */
export const GOAL_KINDS = ['standard', 'castle'] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];

/** A savings goal. Each goal is a board of 8 ranks: the pawn advances as money is saved. */
@Entity('goals')
export class Goal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ length: 120 })
  name: string;

  @Column({ type: 'double' })
  targetAmount: number;

  @Column({ length: 3, default: 'COP' })
  currency: string;

  @Column({ type: 'date', nullable: true })
  targetDate: string | null;

  @Column({ type: 'varchar', length: 16, default: 'active' })
  status: GoalStatus;

  @Column({ type: 'varchar', length: 16, default: 'standard' })
  kind: GoalKind;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Move, (move) => move.goal)
  moves: Move[];
}
