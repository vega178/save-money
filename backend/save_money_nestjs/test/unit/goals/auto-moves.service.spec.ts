import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AutoMovesService } from '../../../src/goals/auto-moves.service';
import { GoalsService } from '../../../src/goals/goals.service';
import { AutoMoveRule } from '../../../src/goals/entities/auto-move-rule.entity';
import { Goal } from '../../../src/goals/entities/goal.entity';

// Monday 7 Dec 2026, noon local
const NOW = new Date(2026, 11, 7, 12, 0);

const goal = (overrides: Partial<Goal> = {}) =>
  ({ id: 10, userId: 1, name: 'Laptop', targetAmount: 1000, currency: 'COP', status: 'active', ...overrides }) as Goal;

const rule = (overrides: Partial<AutoMoveRule> = {}) =>
  ({
    id: 3,
    goalId: 10,
    amount: 100,
    frequency: 'weekly',
    weekday: 5,
    daysOfMonth: null,
    paused: false,
    pausedReason: null,
    nextRunDate: '2026-11-27',
    lastRunDate: null,
    ...overrides,
  }) as AutoMoveRule;

describe('AutoMovesService', () => {
  let service: AutoMovesService;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type AnyMock = jest.Mock<(...args: any[]) => any>;
  let ruleRepo: { find: AnyMock; findOne: AnyMock; create: AnyMock; save: AnyMock; remove: AnyMock };
  let goalRepo: { findOne: AnyMock };
  let goals: { getWithProgress: AnyMock; addMove: AnyMock };
  let saved: number;

  beforeEach(async () => {
    ruleRepo = {
      find: jest.fn() as AnyMock,
      findOne: jest.fn() as AnyMock,
      create: jest.fn((x: unknown) => x) as AnyMock,
      save: jest.fn(async (x: unknown) => x) as AnyMock,
      remove: jest.fn() as AnyMock,
    };
    goalRepo = { findOne: jest.fn() as AnyMock };
    saved = 0;
    goals = {
      getWithProgress: jest.fn(async (g: Goal) => ({ ...g, progress: { saved, remaining: Math.max(0, g.targetAmount - saved) } })) as AnyMock,
      addMove: jest.fn(async (g: Goal, dto: { amount: number }) => {
        saved += dto.amount;
        const status = saved >= g.targetAmount ? 'promoted' : 'active';
        return { move: { id: Math.random() }, goal: { ...g, status } };
      }) as AnyMock,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutoMovesService,
        { provide: getRepositoryToken(AutoMoveRule), useValue: ruleRepo },
        { provide: getRepositoryToken(Goal), useValue: goalRepo },
        { provide: GoalsService, useValue: goals },
      ],
    }).compile();
    service = module.get(AutoMovesService);
  });

  describe('upsert()', () => {
    it('creates a weekly rule whose first run is after today', async () => {
      ruleRepo.findOne.mockResolvedValue(null);
      const r = await service.upsert(goal(), { amount: 50, frequency: 'weekly', weekday: 1 }, NOW);
      // today is Monday, so the first run is next Monday
      expect(r).toMatchObject({ goalId: 10, amount: 50, weekday: 1, daysOfMonth: null, paused: false, nextRunDate: '2026-12-14' });
    });

    it('sorts paydays and keeps the pause state of an existing rule', async () => {
      ruleRepo.findOne.mockResolvedValue(rule({ paused: true }));
      const r = await service.upsert(goal(), { amount: 80, frequency: 'monthly', daysOfMonth: [30, 15] }, NOW);
      expect(r).toMatchObject({ daysOfMonth: [15, 30], weekday: null, paused: true, nextRunDate: '2026-12-15' });
    });

    it('requires the matching schedule field', async () => {
      ruleRepo.findOne.mockResolvedValue(null);
      await expect(service.upsert(goal(), { amount: 50, frequency: 'weekly' }, NOW)).rejects.toThrow(BadRequestException);
      await expect(service.upsert(goal(), { amount: 50, frequency: 'monthly' }, NOW)).rejects.toThrow(BadRequestException);
    });

    it('refuses goals that are not active', async () => {
      await expect(service.upsert(goal({ status: 'promoted' }), { amount: 5, frequency: 'weekly', weekday: 1 }, NOW)).rejects.toThrow(
        'already reached',
      );
    });
  });

  describe('setPaused()', () => {
    it('resumes from the next matching day without replaying missed ones', async () => {
      ruleRepo.findOne.mockResolvedValue(rule({ paused: true, pausedReason: 'goal_reached', nextRunDate: '2026-10-02' }));
      const r = await service.setPaused(goal(), false, NOW);
      expect(r).toMatchObject({ paused: false, pausedReason: null, nextRunDate: '2026-12-11' });
    });

    it('throws NotFound without a rule', async () => {
      ruleRepo.findOne.mockResolvedValue(null);
      await expect(service.setPaused(goal(), true, NOW)).rejects.toThrow(NotFoundException);
    });
  });

  describe('runDue()', () => {
    it('adds a move for each missed Friday and schedules the next one', async () => {
      const r = rule();
      ruleRepo.find.mockResolvedValue([r]);
      goalRepo.findOne.mockResolvedValue(goal());

      const report = await service.runDue(NOW);

      expect(report).toEqual({ rulesChecked: 1, movesCreated: 2, rulesPaused: 0 });
      expect(goals.addMove.mock.calls.map((c) => [c[1], c[2]])).toEqual([
        [{ amount: 100, date: '2026-11-27', source: 'auto' }, 3],
        [{ amount: 100, date: '2026-12-04', source: 'auto' }, 3],
      ]);
      expect(r).toMatchObject({ nextRunDate: '2026-12-11', lastRunDate: '2026-12-04', paused: false });
    });

    it('tops up exactly to the target, then pauses the rule as goal reached', async () => {
      const r = rule({ amount: 600 });
      ruleRepo.find.mockResolvedValue([r]);
      goalRepo.findOne.mockResolvedValue(goal());

      const report = await service.runDue(NOW);

      expect(goals.addMove.mock.calls.map((c) => (c[1] as { amount: number }).amount)).toEqual([600, 400]);
      expect(report.rulesPaused).toBe(1);
      expect(r).toMatchObject({ paused: true, pausedReason: 'goal_reached' });
    });

    it('skips a run that was already recorded', async () => {
      const r = rule({ nextRunDate: '2026-12-04' });
      ruleRepo.find.mockResolvedValue([r]);
      goalRepo.findOne.mockResolvedValue(goal());
      goals.addMove.mockRejectedValueOnce(Object.assign(new Error('dup'), { driverError: { code: 'ER_DUP_ENTRY' } }));

      const report = await service.runDue(NOW);

      expect(report.movesCreated).toBe(0);
      expect(r.nextRunDate).toBe('2026-12-11');
    });

    it('pauses rules whose goal was archived, without moving money', async () => {
      const r = rule();
      ruleRepo.find.mockResolvedValue([r]);
      goalRepo.findOne.mockResolvedValue(goal({ status: 'archived' }));

      await service.runDue(NOW);

      expect(goals.addMove).not.toHaveBeenCalled();
      expect(r).toMatchObject({ paused: true, pausedReason: 'goal_inactive' });
    });

    it('keeps going when one rule fails', async () => {
      ruleRepo.find.mockResolvedValue([rule({ id: 1, goalId: 1 }), rule({ id: 2, goalId: 2, nextRunDate: '2026-12-04' })]);
      goalRepo.findOne.mockRejectedValueOnce(new Error('db down')).mockResolvedValue(goal({ id: 2 }));

      const report = await service.runDue(NOW);

      expect(report.movesCreated).toBe(1);
    });
  });
});
