import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Goal } from './entities/goal.entity';
import { Move } from './entities/move.entity';
import { User } from '../users/entities/user.entity';
import { CreateGoalDto, UpdateGoalDto } from './dto/create-goal.dto';
import { CreateMoveDto, CreateWithdrawalDto } from './dto/create-move.dto';
import { amountToNextRank, computeGoalProgress, GoalProgress, isoDay } from './utils/goal-progress';
import { localToday, nextOccurrence, weeklyTempo } from './utils/schedule';
import { AutoMoveRule } from './entities/auto-move-rule.entity';

/** A goal as returned by the API: its columns plus computed progress (moves are not embedded). */
export type GoalWithProgress = Omit<Goal, 'moves' | 'user'> & { progress: GoalProgress; autoMove?: AutoMoveRule | null };

export const SUMMARY_MONTHS = 6;

const sumAmounts = (moves: { amount: number }[]) => moves.reduce((s, m) => s + Number(m.amount), 0);

export interface GoalsSummary {
  /** The currency most goals use; the chart and lists below are limited to it when goals mix currencies. */
  currency: string;
  mixedCurrencies: boolean;
  totals: { currency: string; saved: number; target: number; savedThisMonth: number }[];
  activeCount: number;
  promotedCount: number;
  archivedCount: number;
  closestToPromotion: GoalWithProgress[];
  nextMoves: { goal: GoalWithProgress; amount: number; toRank: number }[];
  monthlyMoves: { year: number; month: number; label: string; total: number }[];
  recentMoves: { id: number; goalId: number; goalName: string; amount: number; currency: string; date: string; source: string }[];
  /** Consecutive weeks with at least one move. */
  tempo: { weeks: number; thisWeekDone: boolean };
}

@Injectable()
export class GoalsService {
  constructor(
    @InjectRepository(Goal)
    private readonly goalRepository: Repository<Goal>,

    @InjectRepository(Move)
    private readonly moveRepository: Repository<Move>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(AutoMoveRule)
    private readonly ruleRepository: Repository<AutoMoveRule>,
  ) {}

  // ── Ownership ─────────────────────────────────────────────────────────────

  async findById(id: number): Promise<Goal> {
    const goal = await this.goalRepository.findOne({ where: { id } });
    if (!goal) throw new NotFoundException(`Goal with id ${id} not found`);
    return goal;
  }

  /** Throws ForbiddenException unless the requesting user owns the goal (admins always pass). */
  async assertGoalOwnership(goalId: number, requestingUserId: number, isAdmin: boolean): Promise<Goal> {
    const goal = await this.findById(goalId);
    if (!isAdmin && goal.userId !== requestingUserId) {
      throw new ForbiddenException('You do not have permission to access this goal.');
    }
    return goal;
  }

  // ── Goals ─────────────────────────────────────────────────────────────────

  async findByUserId(userId: number): Promise<GoalWithProgress[]> {
    const goals = await this.goalRepository.find({
      where: { userId },
      relations: ['moves'],
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const rules = goals.length ? await this.ruleRepository.find({ where: { goalId: In(goals.map((g) => g.id)) } }) : [];
    const ruleByGoal = new Map(rules.map((r) => [r.goalId, r]));
    return goals.map((g) => ({ ...this.withProgress(g, g.moves ?? []), autoMove: ruleByGoal.get(g.id) ?? null }));
  }

  async getWithProgress(goal: Goal): Promise<GoalWithProgress> {
    const moves = await this.moveRepository.find({ where: { goalId: goal.id } });
    return this.withProgress(goal, moves);
  }

  async createForUser(userId: number, dto: CreateGoalDto): Promise<GoalWithProgress> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User with id ${userId} not found`);

    const kind = dto.kind ?? 'standard';
    if (kind === 'castle' && (await this.goalRepository.count({ where: { userId, kind: 'castle' } })) > 0) {
      throw new ConflictException('You already have a Castle. Raise its target instead of building a second one.');
    }

    const goal = await this.goalRepository.save(
      this.goalRepository.create({
        userId,
        name: dto.name,
        targetAmount: dto.targetAmount,
        currency: (dto.currency ?? 'COP').toUpperCase(),
        targetDate: dto.targetDate ? dto.targetDate.slice(0, 10) : null,
        status: 'active',
        kind,
      }),
    );
    return this.withProgress(goal, []);
  }

  async update(goal: Goal, dto: UpdateGoalDto): Promise<GoalWithProgress> {
    if (dto.name !== undefined) goal.name = dto.name;
    if (dto.targetAmount !== undefined) goal.targetAmount = dto.targetAmount;
    if (dto.currency !== undefined) goal.currency = dto.currency.toUpperCase();
    if (dto.targetDate !== undefined) goal.targetDate = dto.targetDate ? dto.targetDate.slice(0, 10) : null;
    if (dto.status !== undefined) goal.status = dto.status;

    const moves = await this.moveRepository.find({ where: { goalId: goal.id } });
    // A target change can promote the goal or undo a promotion, unless the caller set the status explicitly.
    if (dto.status === undefined) this.syncPromotion(goal, moves);

    const saved = await this.goalRepository.save(goal);
    return this.withProgress(saved, moves);
  }

  async remove(goal: Goal): Promise<void> {
    if (goal.kind === 'castle') {
      const moves = await this.moveRepository.find({ where: { goalId: goal.id } });
      if (sumAmounts(moves) > 0) {
        throw new BadRequestException('Your Castle still holds money. Withdraw it before deleting the Castle.');
      }
    }
    await this.goalRepository.remove(goal);
  }

  // ── Moves ─────────────────────────────────────────────────────────────────

  async findMoves(goalId: number): Promise<Move[]> {
    return this.moveRepository.find({
      where: { goalId },
      order: { date: 'DESC', id: 'DESC' },
    });
  }

  async addMove(
    goal: Goal,
    dto: CreateMoveDto,
    ruleId: number | null = null,
  ): Promise<{ move: Move; goal: GoalWithProgress }> {
    const move = await this.moveRepository.save(
      this.moveRepository.create({
        goalId: goal.id,
        amount: dto.amount,
        source: dto.source ?? 'manual',
        date: (dto.date ?? localToday()).slice(0, 10),
        ruleId,
      }),
    );
    const moves = await this.moveRepository.find({ where: { goalId: goal.id } });
    if (this.syncPromotion(goal, moves)) await this.goalRepository.save(goal);
    return { move, goal: this.withProgress(goal, moves) };
  }

  async removeMove(goal: Goal, moveId: number): Promise<void> {
    const moves = await this.moveRepository.find({ where: { goalId: goal.id } });
    const move = moves.find((m) => m.id === moveId);
    if (!move) throw new NotFoundException(`Move with id ${moveId} not found on goal ${goal.id}`);
    // Removing a deposit must not leave the goal below zero (money already withdrawn).
    if (sumAmounts(moves) - Number(move.amount) < 0) {
      throw new BadRequestException('Remove the withdrawal first: this move paid for money already taken out.');
    }
    // Filter before removing: TypeORM's remove() clears the entity's id.
    const rest = moves.filter((m) => m !== move);
    await this.moveRepository.remove(move);

    if (this.syncPromotion(goal, rest)) await this.goalRepository.save(goal);
  }

  /**
   * Takes money out of a goal. The Castle needs a reason and its name typed again;
   * a withdrawal can never exceed what the goal holds. A promoted goal drops back to active,
   * and an auto-move that paused because the goal was reached starts again so the goal refills.
   */
  async withdraw(
    goal: Goal,
    dto: CreateWithdrawalDto,
    now: Date = new Date(),
  ): Promise<{ move: Move; goal: GoalWithProgress }> {
    const reason = dto.reason?.trim() || null;
    if (goal.kind === 'castle') {
      if (!reason) throw new BadRequestException('Say what the money from your Castle is for.');
      if ((dto.confirmName ?? '').trim().toLowerCase() !== goal.name.trim().toLowerCase()) {
        throw new BadRequestException(`Type "${goal.name}" to confirm the withdrawal.`);
      }
    }

    const existing = await this.moveRepository.find({ where: { goalId: goal.id } });
    const saved = sumAmounts(existing);
    // Compare in cents so floating-point sums do not refuse an exact "take it all".
    if (Math.round(dto.amount * 100) > Math.round(saved * 100)) {
      throw new BadRequestException(`You can withdraw at most ${saved} from this goal.`);
    }

    const today = localToday(now);
    const move = await this.moveRepository.save(
      this.moveRepository.create({
        goalId: goal.id,
        amount: -dto.amount,
        source: 'withdrawal',
        date: today,
        ruleId: null,
        note: reason,
      }),
    );
    const moves = [...existing, move];
    if (this.syncPromotion(goal, moves)) await this.goalRepository.save(goal);

    if (goal.status === 'active') {
      const rule = await this.ruleRepository.findOne({ where: { goalId: goal.id } });
      if (rule && rule.paused && rule.pausedReason === 'goal_reached') {
        rule.paused = false;
        rule.pausedReason = null;
        rule.nextRunDate = nextOccurrence(rule, today);
        await this.ruleRepository.save(rule);
      }
    }
    return { move, goal: this.withProgress(goal, moves) };
  }

  // ── Summary (dashboard) ───────────────────────────────────────────────────

  async getSummary(userId: number, now: Date = new Date()): Promise<GoalsSummary> {
    const goals = await this.goalRepository.find({
      where: { userId },
      relations: ['moves'],
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    const withProgress = goals.map((g) => this.withProgress(g, g.moves ?? []));
    const live = withProgress.filter((g) => g.status !== 'archived');
    const active = live.filter((g) => g.status === 'active');

    // Primary currency: the one most live goals use (COP when there are none).
    const counts = new Map<string, number>();
    for (const g of live.length ? live : withProgress) counts.set(g.currency, (counts.get(g.currency) ?? 0) + 1);
    const currency = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'COP';

    // Calendar months follow the server's local time, like the dates users pick for their moves.
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const totalsMap = new Map<string, { currency: string; saved: number; target: number; savedThisMonth: number }>();
    for (const g of live) {
      const t = totalsMap.get(g.currency) ?? { currency: g.currency, saved: 0, target: 0, savedThisMonth: 0 };
      t.saved += g.progress.saved;
      t.target += g.targetAmount;
      const goal = goals.find((x) => x.id === g.id);
      t.savedThisMonth += (goal?.moves ?? [])
        .filter((m) => isoDay(m.date).slice(0, 7) === thisMonth)
        .reduce((s, m) => s + Number(m.amount), 0);
      totalsMap.set(g.currency, t);
    }

    const closestToPromotion = [...active]
      .sort((a, b) => b.progress.percent - a.progress.percent || a.progress.remaining - b.progress.remaining)
      .slice(0, 3);

    const nextMoves = active
      .map((g) => ({ goal: g, amount: amountToNextRank(g.targetAmount, g.progress.saved), toRank: g.progress.rank + 1 }))
      .filter((m) => m.amount > 0)
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 3);

    // Monthly totals for the primary currency over the last SUMMARY_MONTHS months, zero-filled.
    const months: GoalsSummary['monthlyMoves'] = [];
    for (let i = SUMMARY_MONTHS - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() - i, 1));
      months.push({
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
        total: 0,
      });
    }
    const monthIndex = new Map(months.map((m, i) => [`${m.year}-${String(m.month).padStart(2, '0')}`, i]));

    const allMoves = goals.flatMap((g) => (g.moves ?? []).map((m) => ({ m, g })));
    // The chart and the tempo count money moved in; withdrawals only lower the totals above.
    const deposits = allMoves.filter(({ m }) => Number(m.amount) > 0);
    for (const { m, g } of deposits) {
      if (g.currency !== currency) continue;
      const idx = monthIndex.get(isoDay(m.date).slice(0, 7));
      if (idx !== undefined) months[idx].total += Number(m.amount);
    }

    const recentMoves = allMoves
      .sort((a, b) => isoDay(b.m.date).localeCompare(isoDay(a.m.date)) || b.m.id - a.m.id)
      .slice(0, 5)
      .map(({ m, g }) => ({
        id: m.id,
        goalId: g.id,
        goalName: g.name,
        amount: Number(m.amount),
        currency: g.currency,
        date: isoDay(m.date),
        source: m.source,
      }));

    return {
      currency,
      mixedCurrencies: totalsMap.size > 1,
      totals: [...totalsMap.values()].sort((a, b) => (a.currency === currency ? -1 : b.currency === currency ? 1 : 0)),
      activeCount: active.length,
      promotedCount: live.length - active.length,
      archivedCount: withProgress.length - live.length,
      closestToPromotion,
      nextMoves,
      monthlyMoves: months,
      recentMoves,
      tempo: weeklyTempo(deposits.map(({ m }) => isoDay(m.date)), localToday(now)),
    };
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Keeps status in step with progress: an active goal that reaches its target becomes
   * 'promoted', and a promoted goal that falls below it (a move removed, target raised)
   * returns to 'active'. Archived goals are left alone. Returns true when status changed.
   */
  private syncPromotion(goal: Goal, moves: Move[]): boolean {
    const saved = sumAmounts(moves);
    const reached = saved >= goal.targetAmount;
    if (goal.status === 'active' && reached) {
      goal.status = 'promoted';
      return true;
    }
    if (goal.status === 'promoted' && !reached) {
      goal.status = 'active';
      return true;
    }
    return false;
  }

  private withProgress(goal: Goal, moves: Move[]): GoalWithProgress {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { moves: _moves, user: _user, ...columns } = goal;
    return { ...columns, progress: computeGoalProgress(goal.targetAmount, moves) };
  }
}
