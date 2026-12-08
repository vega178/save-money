import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { AutoMoveRule } from './entities/auto-move-rule.entity';
import { Goal } from './entities/goal.entity';
import { GoalsService } from './goals.service';
import { UpsertAutoMoveDto } from './dto/auto-move.dto';
import { dueDates, localToday, nextOccurrence } from './utils/schedule';

/** Most missed runs replayed for one rule in one pass (e.g. after the server was down). */
export const MAX_CATCH_UP_RUNS = 8;

export interface AutoMoveRunReport {
  rulesChecked: number;
  movesCreated: number;
  rulesPaused: number;
}

@Injectable()
export class AutoMovesService {
  private readonly logger = new Logger(AutoMovesService.name);

  constructor(
    @InjectRepository(AutoMoveRule)
    private readonly ruleRepository: Repository<AutoMoveRule>,

    @InjectRepository(Goal)
    private readonly goalRepository: Repository<Goal>,

    private readonly goalsService: GoalsService,
  ) {}

  // ── Rule management ───────────────────────────────────────────────────────

  async findForGoal(goalId: number): Promise<AutoMoveRule | null> {
    return this.ruleRepository.findOne({ where: { goalId } });
  }

  /**
   * Creates or replaces the goal's rule. The first run is the next matching day after today,
   * so saving a rule never moves money immediately.
   */
  async upsert(goal: Goal, dto: UpsertAutoMoveDto, now: Date = new Date()): Promise<AutoMoveRule> {
    if (goal.status !== 'active') {
      throw new BadRequestException(
        goal.status === 'promoted' ? 'This goal already reached its target.' : 'Restore the goal before automating it.',
      );
    }

    const schedule =
      dto.frequency === 'weekly'
        ? { frequency: 'weekly' as const, weekday: this.require(dto.weekday, 'weekday is required for a weekly rule'), daysOfMonth: null }
        : {
            frequency: 'monthly' as const,
            weekday: null,
            daysOfMonth: [...this.require(dto.daysOfMonth, 'daysOfMonth is required for a monthly rule')].sort((a, b) => a - b),
          };

    const existing = await this.findForGoal(goal.id);
    const rule = existing ?? this.ruleRepository.create({ goalId: goal.id, paused: false, lastRunDate: null });
    Object.assign(rule, schedule, {
      amount: dto.amount,
      nextRunDate: nextOccurrence(schedule, localToday(now)),
    });
    return this.ruleRepository.save(rule);
  }

  /** Pausing keeps the rule; resuming starts again from the next matching day (missed days are not replayed). */
  async setPaused(goal: Goal, paused: boolean, now: Date = new Date()): Promise<AutoMoveRule> {
    const rule = await this.getOrThrow(goal.id);
    if (!paused && goal.status !== 'active') {
      throw new BadRequestException('Only active goals can resume auto-moves.');
    }
    rule.paused = paused;
    rule.pausedReason = null;
    if (!paused) rule.nextRunDate = nextOccurrence(rule, localToday(now));
    return this.ruleRepository.save(rule);
  }

  async remove(goalId: number): Promise<void> {
    await this.ruleRepository.remove(await this.getOrThrow(goalId));
  }

  // ── Scheduler entry point ─────────────────────────────────────────────────

  /**
   * Adds every due auto-move up to today. Safe to call repeatedly: the unique (ruleId, date)
   * index on moves means a run that already happened is skipped, not duplicated.
   */
  async runDue(now: Date = new Date()): Promise<AutoMoveRunReport> {
    const today = localToday(now);
    const rules = await this.ruleRepository.find({ where: { paused: false, nextRunDate: LessThanOrEqual(today) } });
    const report: AutoMoveRunReport = { rulesChecked: rules.length, movesCreated: 0, rulesPaused: 0 };

    for (const rule of rules) {
      try {
        await this.runRule(rule, today, report);
      } catch (err) {
        // One broken rule must not stop the others.
        this.logger.error(`Auto-move rule ${rule.id} failed: ${(err as Error).message}`);
      }
    }

    if (report.movesCreated || report.rulesPaused) {
      this.logger.log(`Auto-moves: ${report.movesCreated} created, ${report.rulesPaused} rules paused`);
    }
    return report;
  }

  private async runRule(rule: AutoMoveRule, today: string, report: AutoMoveRunReport): Promise<void> {
    const { dates, next } = dueDates(rule, rule.nextRunDate, today, MAX_CATCH_UP_RUNS);
    let goal = await this.goalRepository.findOne({ where: { id: rule.goalId } });

    for (const date of dates) {
      if (!goal || goal.status !== 'active') break;

      const { progress } = await this.goalsService.getWithProgress(goal);
      // Never overshoot: the last move tops the goal up exactly.
      const amount = Math.min(rule.amount, progress.remaining);
      if (amount <= 0) break;

      try {
        const result = await this.goalsService.addMove(goal, { amount, date, source: 'auto' }, rule.id);
        goal = { ...goal, status: result.goal.status } as Goal;
        rule.lastRunDate = date;
        report.movesCreated++;
      } catch (err) {
        const e = err as { code?: string; driverError?: { code?: string } };
        if ((e.code ?? e.driverError?.code) !== 'ER_DUP_ENTRY') throw err;
        // Already recorded by an earlier run; move on.
      }
    }

    rule.nextRunDate = next;
    if (!goal || goal.status !== 'active') {
      rule.paused = true;
      rule.pausedReason = goal?.status === 'promoted' ? 'goal_reached' : 'goal_inactive';
      report.rulesPaused++;
    }
    await this.ruleRepository.save(rule);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private async getOrThrow(goalId: number): Promise<AutoMoveRule> {
    const rule = await this.findForGoal(goalId);
    if (!rule) throw new NotFoundException(`Goal ${goalId} has no auto-move`);
    return rule;
  }

  private require<T>(value: T | undefined | null, message: string): T {
    if (value === undefined || value === null) throw new BadRequestException(message);
    return value;
  }
}
