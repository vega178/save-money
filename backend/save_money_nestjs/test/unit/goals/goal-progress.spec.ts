import { describe, expect, it } from '@jest/globals';
import { computeGoalProgress, rankFor } from '../../../src/goals/utils/goal-progress';

const NOW = new Date('2026-12-07T12:00:00Z');

describe('rankFor()', () => {
  it.each([
    [0, 0],
    [124, 0],
    [125, 1],
    [500, 4],
    [999, 7],
    [1000, 8],
    [2500, 8],
  ])('saved %d of 1000 is rank %d', (saved, rank) => {
    expect(rankFor(saved, 1000)).toBe(rank);
  });

  it('returns 0 for a non-positive target', () => {
    expect(rankFor(100, 0)).toBe(0);
  });
});

describe('computeGoalProgress()', () => {
  it('handles a goal with no moves', () => {
    const p = computeGoalProgress(1000, [], NOW);
    expect(p).toEqual({
      saved: 0,
      remaining: 1000,
      percent: 0,
      rank: 0,
      pacePerWeek: 0,
      weeksToTarget: null,
      moveCount: 0,
      lastMoveDate: null,
    });
  });

  it('sums moves and computes percent, remaining and last move date', () => {
    const p = computeGoalProgress(
      1000,
      [
        { amount: 100, date: '2026-11-30' },
        { amount: 233, date: '2026-12-07' },
      ],
      NOW,
    );
    expect(p.saved).toBe(333);
    expect(p.remaining).toBe(667);
    expect(p.percent).toBe(33.3);
    expect(p.rank).toBe(2);
    expect(p.moveCount).toBe(2);
    expect(p.lastMoveDate).toBe('2026-12-07');
  });

  it('uses at least one week for pace when all moves are recent', () => {
    const p = computeGoalProgress(1000, [{ amount: 200, date: '2026-12-06' }], NOW);
    expect(p.pacePerWeek).toBe(200);
    expect(p.weeksToTarget).toBe(4); // 800 / 200
  });

  it('averages pace over the weeks since the first move', () => {
    // 4 weekly moves of 100, first one 4 weeks ago → 400 over ~4 weeks
    const moves = [28, 21, 14, 7].map((days) => ({
      amount: 100,
      date: new Date(NOW.getTime() - days * 86400000),
    }));
    const p = computeGoalProgress(1000, moves, NOW);
    expect(p.pacePerWeek).toBeCloseTo(100, 0);
    expect(p.weeksToTarget).toBe(6);
  });

  it('ignores moves older than the 12-week pace window for pace, but not for saved', () => {
    const p = computeGoalProgress(
      10000,
      [
        { amount: 5000, date: '2025-01-01' }, // long ago
        { amount: 1200, date: '2026-09-14' }, // exactly 12 weeks before NOW's date
      ],
      NOW,
    );
    expect(p.saved).toBe(6200);
    expect(p.pacePerWeek).toBeLessThan(110);
    expect(p.pacePerWeek).toBeGreaterThan(95);
  });

  it('caps percent at 100, remaining at 0 and reports 0 weeks when reached', () => {
    const p = computeGoalProgress(1000, [{ amount: 1500, date: '2026-12-01' }], NOW);
    expect(p.percent).toBe(100);
    expect(p.remaining).toBe(0);
    expect(p.rank).toBe(8);
    expect(p.weeksToTarget).toBe(0);
  });
});

describe('computeGoalProgress() with withdrawals', () => {
  it('nets withdrawals in saved but keeps them out of the pace', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    const p = computeGoalProgress(1000, [
      { amount: 400, date: '2026-12-03' },
      { amount: -300, date: '2026-12-06' },
    ], now);
    expect(p.saved).toBe(100);
    expect(p.rank).toBe(0);
    expect(p.pacePerWeek).toBe(400);
  });
});
