/**
 * Calendar maths on 'YYYY-MM-DD' strings. Dates are calendar days with no time zone;
 * arithmetic is done on UTC timestamps so daylight-saving shifts can never skip a day.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface ScheduleLike {
  frequency: 'weekly' | 'monthly';
  weekday?: number | null;
  daysOfMonth?: number[] | null;
}

const parts = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { y, m, d };
};

const toIso = (t: number) => new Date(t).toISOString().slice(0, 10);

const utc = (iso: string) => {
  const { y, m, d } = parts(iso);
  return Date.UTC(y, m - 1, d);
};

export const addDays = (iso: string, n: number) => toIso(utc(iso) + n * MS_PER_DAY);

export const weekdayOf = (iso: string) => new Date(utc(iso)).getUTCDay();

/** Today's calendar day in the server's local time. */
export const localToday = (now: Date = new Date()) =>
  toIso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

const lastDayOfMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** First date strictly after `afterIso` that matches the schedule. */
export function nextOccurrence(rule: ScheduleLike, afterIso: string): string {
  if (rule.frequency === 'weekly') {
    for (let i = 1; i <= 7; i++) {
      const candidate = addDays(afterIso, i);
      if (weekdayOf(candidate) === rule.weekday) return candidate;
    }
    throw new Error(`Invalid weekday: ${rule.weekday}`);
  }

  const days = rule.daysOfMonth ?? [];
  if (days.length === 0) throw new Error('Monthly schedule needs at least one day');
  const { y, m } = parts(afterIso);
  // The next match is always within the current or the following month.
  const candidates: string[] = [];
  for (let offset = 0; offset <= 1; offset++) {
    const date = new Date(Date.UTC(y, m - 1 + offset, 1));
    const cy = date.getUTCFullYear();
    const cm = date.getUTCMonth() + 1;
    const last = lastDayOfMonth(cy, cm);
    for (const d of days) candidates.push(toIso(Date.UTC(cy, cm - 1, Math.min(d, last))));
  }
  const next = candidates.filter((c) => c > afterIso).sort()[0];
  if (!next) throw new Error('No next occurrence found');
  return next;
}

/**
 * Dates that are due on or before `todayIso`, starting at `nextRunDate`, capped at `cap`,
 * plus the next run date after today. Runs past the cap are skipped, not queued.
 */
export function dueDates(
  rule: ScheduleLike,
  nextRunDate: string,
  todayIso: string,
  cap = 8,
): { dates: string[]; next: string } {
  const dates: string[] = [];
  let d = nextRunDate;
  while (d <= todayIso) {
    if (dates.length < cap) dates.push(d);
    d = nextOccurrence(rule, d);
  }
  return { dates, next: d };
}

/** Monday of the ISO week containing `iso`. */
export const weekStart = (iso: string) => addDays(iso, -((weekdayOf(iso) + 6) % 7));

/**
 * Weekly tempo: consecutive Monday-to-Sunday weeks with at least one move, ending this week.
 * If this week has no move yet, the streak still counts up to last week (thisWeekDone = false),
 * so it only breaks once a whole week passes without a move.
 */
export function weeklyTempo(moveDates: string[], todayIso: string): { weeks: number; thisWeekDone: boolean } {
  const weeks = new Set(moveDates.filter((d) => d.slice(0, 10) <= todayIso).map((d) => weekStart(d.slice(0, 10))));
  const current = weekStart(todayIso);
  const thisWeekDone = weeks.has(current);
  let cursor = thisWeekDone ? current : addDays(current, -7);
  let count = 0;
  while (weeks.has(cursor)) {
    count++;
    cursor = addDays(cursor, -7);
  }
  return { weeks: count, thisWeekDone };
}
