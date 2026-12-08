import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { GoalsService } from '../../../src/goals/goals.service';
import { Goal } from '../../../src/goals/entities/goal.entity';
import { Move } from '../../../src/goals/entities/move.entity';
import { User } from '../../../src/users/entities/user.entity';
import { AutoMoveRule } from '../../../src/goals/entities/auto-move-rule.entity';
import { localToday } from '../../../src/goals/utils/schedule';

const repo = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn((x: unknown) => x),
  save: jest.fn(async (x: unknown) => x),
  remove: jest.fn(),
  count: jest.fn(async () => 0),
});

const mockGoal = (overrides: Partial<Goal> = {}): Goal =>
  ({
    id: 10,
    userId: 1,
    name: 'Emergency fund',
    targetAmount: 1000,
    currency: 'COP',
    targetDate: null,
    status: 'active',
    createdAt: new Date('2026-11-01'),
    ...overrides,
  }) as Goal;

const mockMove = (amount: number, id = 1): Move =>
  ({ id, goalId: 10, amount, source: 'manual', date: '2026-12-01' }) as Move;

describe('GoalsService', () => {
  let service: GoalsService;
  let goalRepo: jest.Mocked<Repository<Goal>>;
  let moveRepo: jest.Mocked<Repository<Move>>;
  let userRepo: jest.Mocked<Repository<User>>;
  let ruleRepo: jest.Mocked<Repository<AutoMoveRule>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoalsService,
        { provide: getRepositoryToken(Goal), useFactory: repo },
        { provide: getRepositoryToken(Move), useFactory: repo },
        { provide: getRepositoryToken(User), useFactory: repo },
        { provide: getRepositoryToken(AutoMoveRule), useFactory: repo },
      ],
    }).compile();

    service = module.get(GoalsService);
    goalRepo = module.get(getRepositoryToken(Goal));
    moveRepo = module.get(getRepositoryToken(Move));
    userRepo = module.get(getRepositoryToken(User));
    ruleRepo = module.get(getRepositoryToken(AutoMoveRule));
  });

  describe('assertGoalOwnership()', () => {
    it('returns the goal for its owner', async () => {
      goalRepo.findOne.mockResolvedValue(mockGoal());
      await expect(service.assertGoalOwnership(10, 1, false)).resolves.toMatchObject({ id: 10 });
    });

    it('rejects another user', async () => {
      goalRepo.findOne.mockResolvedValue(mockGoal());
      await expect(service.assertGoalOwnership(10, 2, false)).rejects.toThrow(ForbiddenException);
    });

    it('lets an admin through', async () => {
      goalRepo.findOne.mockResolvedValue(mockGoal());
      await expect(service.assertGoalOwnership(10, 2, true)).resolves.toMatchObject({ id: 10 });
    });

    it('throws NotFound for a missing goal', async () => {
      goalRepo.findOne.mockResolvedValue(null);
      await expect(service.assertGoalOwnership(99, 1, false)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByUserId()', () => {
    it('returns goals with progress and without embedded moves', async () => {
      goalRepo.find.mockResolvedValue([{ ...mockGoal(), moves: [mockMove(250), mockMove(250, 2)] } as Goal]);
      ruleRepo.find.mockResolvedValue([]);
      const [goal] = await service.findByUserId(1);
      expect(goal.progress.saved).toBe(500);
      expect(goal.progress.rank).toBe(4);
      expect(goal).not.toHaveProperty('moves');
      expect(goal.autoMove).toBeNull();
    });
  });

  describe('createForUser()', () => {
    it('creates an active goal with COP as the default currency', async () => {
      userRepo.findOne.mockResolvedValue({ id: 1 } as User);
      const goal = await service.createForUser(1, { name: 'Laptop', targetAmount: 4500000 });
      expect(goal).toMatchObject({ userId: 1, name: 'Laptop', currency: 'COP', status: 'active', targetDate: null });
      expect(goal.progress.saved).toBe(0);
    });

    it('upper-cases the currency and trims the date', async () => {
      userRepo.findOne.mockResolvedValue({ id: 1 } as User);
      const goal = await service.createForUser(1, {
        name: 'Trip',
        targetAmount: 100,
        currency: 'usd',
        targetDate: '2027-06-30T00:00:00Z',
      });
      expect(goal.currency).toBe('USD');
      expect(goal.targetDate).toBe('2027-06-30');
    });

    it('creates a Castle when the user has none', async () => {
      userRepo.findOne.mockResolvedValue({ id: 1 } as User);
      const goal = await service.createForUser(1, { name: 'Castle', targetAmount: 100, kind: 'castle' });
      expect(goal.kind).toBe('castle');
      expect(goalRepo.count).toHaveBeenCalledWith({ where: { userId: 1, kind: 'castle' } });
    });

    it('refuses a second Castle', async () => {
      userRepo.findOne.mockResolvedValue({ id: 1 } as User);
      goalRepo.count.mockResolvedValue(1);
      await expect(service.createForUser(1, { name: 'Castle 2', targetAmount: 100, kind: 'castle' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('defaults to a standard goal', async () => {
      userRepo.findOne.mockResolvedValue({ id: 1 } as User);
      const goal = await service.createForUser(1, { name: 'Laptop', targetAmount: 1 });
      expect(goal.kind).toBe('standard');
    });

    it('throws NotFound when the user does not exist', async () => {
      userRepo.findOne.mockResolvedValue(null);
      await expect(service.createForUser(5, { name: 'x', targetAmount: 1 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('addMove()', () => {
    it('defaults source to manual and date to today', async () => {
      moveRepo.find.mockResolvedValue([mockMove(100)]);
      const { move } = await service.addMove(mockGoal(), { amount: 100 });
      expect(move.source).toBe('manual');
      expect(move.date).toBe(localToday());
    });

    it('promotes an active goal that reaches its target', async () => {
      const goal = mockGoal();
      moveRepo.find.mockResolvedValue([mockMove(600), mockMove(400, 2)]);
      const result = await service.addMove(goal, { amount: 400 });
      expect(result.goal.status).toBe('promoted');
      expect(goalRepo.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'promoted' }));
    });

    it('does not save the goal when status is unchanged', async () => {
      moveRepo.find.mockResolvedValue([mockMove(100)]);
      await service.addMove(mockGoal(), { amount: 100 });
      expect(goalRepo.save).not.toHaveBeenCalled();
    });

    it('leaves archived goals archived', async () => {
      moveRepo.find.mockResolvedValue([mockMove(5000)]);
      const result = await service.addMove(mockGoal({ status: 'archived' }), { amount: 5000 });
      expect(result.goal.status).toBe('archived');
    });
  });

  describe('removeMove()', () => {
    it('throws NotFound when the move is not on this goal', async () => {
      moveRepo.find.mockResolvedValue([mockMove(500, 1)]);
      await expect(service.removeMove(mockGoal(), 77)).rejects.toThrow(NotFoundException);
      expect(moveRepo.find).toHaveBeenCalledWith({ where: { goalId: 10 } });
    });

    it('returns a promoted goal to active when it falls below target', async () => {
      const goal = mockGoal({ status: 'promoted' });
      moveRepo.find.mockResolvedValue([mockMove(500, 1), mockMove(500, 2)]);
      await service.removeMove(goal, 2);
      expect(goal.status).toBe('active');
      expect(goalRepo.save).toHaveBeenCalled();
    });

    it('refuses to remove a deposit that money was already withdrawn from', async () => {
      moveRepo.find.mockResolvedValue([mockMove(500, 1), mockMove(-400, 2)]);
      await expect(service.removeMove(mockGoal(), 1)).rejects.toThrow(BadRequestException);
      expect(moveRepo.remove).not.toHaveBeenCalled();
    });

    it('lets a withdrawal be removed (undo)', async () => {
      moveRepo.find.mockResolvedValue([mockMove(500, 1), mockMove(-400, 2)]);
      await service.removeMove(mockGoal(), 2);
      expect(moveRepo.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
    });
  });

  describe('update()', () => {
    it('re-syncs promotion when the target changes', async () => {
      const goal = mockGoal({ status: 'promoted' });
      moveRepo.find.mockResolvedValue([mockMove(1000)]);
      const updated = await service.update(goal, { targetAmount: 2000 });
      expect(updated.status).toBe('active');
      expect(updated.progress.rank).toBe(4);
    });

    it('respects an explicit status', async () => {
      moveRepo.find.mockResolvedValue([mockMove(1000)]);
      const updated = await service.update(mockGoal(), { status: 'archived' });
      expect(updated.status).toBe('archived');
    });

    it('clears the target date with null', async () => {
      moveRepo.find.mockResolvedValue([]);
      const updated = await service.update(mockGoal({ targetDate: '2027-01-01' }), { targetDate: null });
      expect(updated.targetDate).toBeNull();
    });
  });

  describe('getSummary()', () => {
    const NOW = new Date(2026, 11, 7, 12, 0); // Dec 7 2026 local
    const move = (id: number, amount: number, date: string) => ({ id, amount, date, source: 'manual' }) as Move;
    const goalWith = (overrides: Partial<Goal>, moves: Move[]) => ({ ...mockGoal(overrides), moves }) as Goal;

    it('returns an empty summary in COP when there are no goals', async () => {
      goalRepo.find.mockResolvedValue([]);
      const s = await service.getSummary(1, NOW);
      expect(s).toMatchObject({ currency: 'COP', mixedCurrencies: false, totals: [], activeCount: 0, promotedCount: 0 });
      expect(s.monthlyMoves).toHaveLength(6);
      expect(s.monthlyMoves.map((m) => m.label)).toEqual(['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
      expect(s.monthlyMoves.every((m) => m.total === 0)).toBe(true);
    });

    it('builds totals, rankings, next moves and the monthly series', async () => {
      goalRepo.find.mockResolvedValue([
        goalWith({ id: 1, name: 'Fund', targetAmount: 1000 }, [move(1, 300, '2026-11-20'), move(2, 200, '2026-12-02')]),
        goalWith({ id: 2, name: 'Laptop', targetAmount: 800 }, [move(3, 650, '2026-12-05')]),
        goalWith({ id: 3, name: 'Trip', targetAmount: 100, status: 'promoted' }, [move(4, 100, '2026-10-01')]),
        goalWith({ id: 4, name: 'Old', targetAmount: 100, status: 'archived' }, [move(5, 50, '2026-09-01')]),
      ]);

      const s = await service.getSummary(1, NOW);

      expect(s.activeCount).toBe(2);
      expect(s.promotedCount).toBe(1);
      expect(s.archivedCount).toBe(1);
      // archived goals are left out of totals
      expect(s.totals).toEqual([{ currency: 'COP', saved: 1250, target: 1900, savedThisMonth: 850 }]);
      // Laptop is at 81.3%, Fund at 50%; the promoted goal is not listed
      expect(s.closestToPromotion.map((g) => g.name)).toEqual(['Laptop', 'Fund']);
      // Laptop: rank 6, next at 700 → 50; Fund: rank 4, next at 625 → 125
      expect(s.nextMoves.map((m) => [m.goal.name, m.amount, m.toRank])).toEqual([
        ['Laptop', 50, 7],
        ['Fund', 125, 5],
      ]);
      // archived goals' moves still count as history in the chart
      expect(s.monthlyMoves.map((m) => m.total)).toEqual([0, 0, 50, 100, 300, 850]);
      expect(s.recentMoves.map((m) => m.id)).toEqual([3, 2, 1, 4, 5]);
      expect(s.recentMoves[0]).toMatchObject({ goalName: 'Laptop', currency: 'COP', date: '2026-12-05' });
      // moves in the weeks of Dec 7 (none), Nov 30 (Dec 2, Dec 5), Nov 16 (Nov 20) → streak of 1, this week not done
      expect(s.tempo).toEqual({ weeks: 1, thisWeekDone: false });
    });

    it('picks the most common currency and flags mixed currencies', async () => {
      goalRepo.find.mockResolvedValue([
        goalWith({ id: 1, currency: 'USD' }, [move(1, 10, '2026-12-01')]),
        goalWith({ id: 2, currency: 'COP' }, [move(2, 500, '2026-12-01')]),
        goalWith({ id: 3, currency: 'COP' }, []),
      ]);
      const s = await service.getSummary(1, NOW);
      expect(s.currency).toBe('COP');
      expect(s.mixedCurrencies).toBe(true);
      expect(s.totals.map((t) => t.currency)).toEqual(['COP', 'USD']);
      // only COP moves are charted
      expect(s.monthlyMoves[5].total).toBe(500);
    });
  });

  describe('remove()', () => {
    it('refuses to delete a Castle that still holds money', async () => {
      moveRepo.find.mockResolvedValue([mockMove(300)]);
      await expect(service.remove(mockGoal({ kind: 'castle' }))).rejects.toThrow(BadRequestException);
      expect(goalRepo.remove).not.toHaveBeenCalled();
    });

    it('deletes an empty Castle and any standard goal', async () => {
      moveRepo.find.mockResolvedValue([mockMove(300), mockMove(-300, 2)]);
      await service.remove(mockGoal({ kind: 'castle' }));
      await service.remove(mockGoal({ kind: 'standard' }));
      expect(goalRepo.remove).toHaveBeenCalledTimes(2);
    });
  });

  describe('withdraw()', () => {
    const castle = (o: Partial<Goal> = {}) => mockGoal({ kind: 'castle', name: 'Emergency fund', ...o });
    const now = new Date(2026, 11, 7, 12);

    it('records a negative withdrawal move with the reason', async () => {
      moveRepo.find.mockResolvedValue([mockMove(600)]);
      const { move, goal } = await service.withdraw(
        castle(),
        { amount: 200, reason: ' Car repair ', confirmName: 'emergency FUND ' },
        now,
      );
      expect(move).toMatchObject({ amount: -200, source: 'withdrawal', note: 'Car repair', date: '2026-12-07', ruleId: null });
      expect(goal.progress.saved).toBe(400);
    });

    it('needs a reason and the typed name for the Castle', async () => {
      moveRepo.find.mockResolvedValue([mockMove(600)]);
      await expect(service.withdraw(castle(), { amount: 100, confirmName: 'Emergency fund' })).rejects.toThrow(
        'Say what the money',
      );
      await expect(service.withdraw(castle(), { amount: 100, reason: 'x', confirmName: 'Emergency' })).rejects.toThrow(
        'Type "Emergency fund"',
      );
      expect(moveRepo.save).not.toHaveBeenCalled();
    });

    it('needs no confirmation for a standard goal', async () => {
      moveRepo.find.mockResolvedValue([mockMove(600)]);
      const { move } = await service.withdraw(mockGoal({ kind: 'standard' }), { amount: 100 });
      expect(move).toMatchObject({ amount: -100, note: null });
    });

    it('refuses more than the goal holds but allows taking it all', async () => {
      moveRepo.find.mockResolvedValue([mockMove(0.1), mockMove(0.2, 2)]);
      await expect(service.withdraw(mockGoal(), { amount: 0.31 })).rejects.toThrow(BadRequestException);
      const { goal } = await service.withdraw(mockGoal(), { amount: 0.3 });
      expect(goal.progress.rank).toBe(0);
    });

    it('demotes a promoted goal and restarts an auto-move paused for reaching it', async () => {
      const goal = castle({ status: 'promoted' });
      moveRepo.find.mockResolvedValue([mockMove(1000)]);
      const rule = { goalId: 10, frequency: 'weekly', weekday: 1, daysOfMonth: null, paused: true, pausedReason: 'goal_reached', nextRunDate: '2026-11-30' } as unknown as AutoMoveRule;
      ruleRepo.findOne.mockResolvedValue(rule);
      await service.withdraw(goal, { amount: 300, reason: 'Dentist', confirmName: 'Emergency fund' }, now);
      expect(goal.status).toBe('active');
      expect(rule).toMatchObject({ paused: false, pausedReason: null, nextRunDate: '2026-12-14' });
      expect(ruleRepo.save).toHaveBeenCalledWith(rule);
    });

    it('leaves a rule the user paused alone', async () => {
      moveRepo.find.mockResolvedValue([mockMove(1000)]);
      const rule = { paused: true, pausedReason: null } as unknown as AutoMoveRule;
      ruleRepo.findOne.mockResolvedValue(rule);
      await service.withdraw(mockGoal({ status: 'promoted' }), { amount: 300 }, now);
      expect(rule.paused).toBe(true);
      expect(ruleRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('getSummary() with withdrawals', () => {
    it('nets withdrawals in totals but leaves them out of the chart and tempo', async () => {
      const now = new Date(2026, 11, 7, 12);
      const goal = mockGoal({
        moves: [
          { ...mockMove(500, 1), date: '2026-12-01' },
          { ...mockMove(-200, 2), date: '2026-12-07', source: 'withdrawal' },
        ] as Move[],
      });
      goalRepo.find.mockResolvedValue([goal]);
      const s = await service.getSummary(1, now);
      expect(s.totals[0]).toMatchObject({ saved: 300, savedThisMonth: 300 });
      expect(s.monthlyMoves[5].total).toBe(500);
      // Monday Dec 7 has only a withdrawal, so this week is not done yet.
      expect(s.tempo.thisWeekDone).toBe(false);
      expect(s.recentMoves[0]).toMatchObject({ amount: -200, source: 'withdrawal' });
    });
  });
});
