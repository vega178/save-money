/**
 * Pure progress maths for a goal, kept free of Nest/TypeORM so it is easy to test.
 *
 * Board model: a goal has 8 ranks. Rank = floor(saved / target × 8), clamped to 0..8.
 * Rank 8 means the pawn reached the last rank and is promoted (goal reached).
 */

export const BOARD_RANKS = 8;
/** Pace is measured over at most this many recent weeks. */
export const PACE_WINDOW_WEEKS = 12;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_WEEK = 7 * MS_PER_DAY;

export interface MoveLike {
  amount: number;
  date: string | Date;
}

export interface GoalProgress {
  saved: number;
  remaining: number;
  percent: number;          // 0..100, one decimal
  rank: number;             // 0..8
  pacePerWeek: number;      // average saved per week over the pace window
  weeksToTarget: number | null; // null when there is no pace yet; 0 when reached
  moveCount: number;
  lastMoveDate: string | null;
}

/** Parses 'YYYY-MM-DD' as a UTC date; Date values are used as-is. */
function toTime(d: string | Date): number {
  if (d instanceof Date) return d.getTime();
  return new Date(`${d.slice(0, 10)}T00:00:00Z`).getTime();
}

function toIsoDate(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

export function rankFor(saved: number, target: number): number {
  if (target <= 0) return 0;
  const rank = Math.floor((saved / target) * BOARD_RANKS);
  return Math.max(0, Math.min(BOARD_RANKS, rank));
}

export function computeGoalProgress(
  targetAmount: number,
  moves: MoveLike[],
  now: Date = new Date(),
): GoalProgress {
  const saved = moves.reduce((sum, m) => sum + Number(m.amount || 0), 0);
  const remaining = Math.max(0, targetAmount - saved);
  const percent = targetAmount > 0 ? Math.min(100, Math.round((saved / targetAmount) * 1000) / 10) : 0;

  const nowT = now.getTime();
  const times = moves.map((m) => toTime(m.date));
  const firstT = times.length ? Math.min(...times) : null;
  const lastT = times.length ? Math.max(...times) : null;

  // Pace: money put in during the window (withdrawals excluded), divided by the window length in weeks.
  // The window starts at the later of (first move) and (now − 12 weeks), and is at least one week.
  let pacePerWeek = 0;
  if (firstT !== null) {
    // Moves are dated by day, so the window starts at the beginning of its first day.
    const cutoff = nowT - PACE_WINDOW_WEEKS * MS_PER_WEEK;
    const windowStart = Math.max(firstT, cutoff - (cutoff % MS_PER_DAY));
    const inWindow = moves.reduce(
      (sum, m, i) =>
        times[i] >= windowStart && times[i] <= nowT && Number(m.amount) > 0 ? sum + Number(m.amount) : sum,
      0,
    );
    const weeks = Math.max(1, (nowT - windowStart) / MS_PER_WEEK);
    pacePerWeek = Math.round((inWindow / weeks) * 100) / 100;
  }

  let weeksToTarget: number | null;
  if (remaining === 0) weeksToTarget = 0;
  else if (pacePerWeek > 0) weeksToTarget = Math.ceil(remaining / pacePerWeek);
  else weeksToTarget = null;

  return {
    saved,
    remaining,
    percent,
    rank: rankFor(saved, targetAmount),
    pacePerWeek,
    weeksToTarget,
    moveCount: moves.length,
    lastMoveDate: lastT !== null ? toIsoDate(lastT) : null,
  };
}

/** Amount still needed to move up one rank; 0 once the goal is reached. */
export function amountToNextRank(targetAmount: number, saved: number): number {
  const rank = rankFor(saved, targetAmount);
  if (rank >= BOARD_RANKS) return 0;
  return Math.max(0, Math.ceil((targetAmount * (rank + 1)) / BOARD_RANKS - saved));
}

/** Normalises a move date (string or Date) to 'YYYY-MM-DD'. */
export function isoDay(d: string | Date): string {
  return d instanceof Date ? toIsoDate(d.getTime()) : d.slice(0, 10);
}
