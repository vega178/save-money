import { describe, expect, it } from '@jest/globals';
import { addDays, dueDates, nextOccurrence, weekdayOf, weekStart, weeklyTempo } from '../../../src/goals/utils/schedule';

// 2026-12-07 is a Monday.
describe('calendar helpers', () => {
  it('knows weekdays and week starts', () => {
    expect(weekdayOf('2026-12-07')).toBe(1);
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // Sunday belongs to the week that started Monday
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('nextOccurrence()', () => {
  const friday = { frequency: 'weekly' as const, weekday: 5 };
  const quincena = { frequency: 'monthly' as const, daysOfMonth: [15, 30] };

  it('finds the next weekday strictly after the date', () => {
    expect(nextOccurrence(friday, '2026-12-07')).toBe('2026-12-11');
    expect(nextOccurrence(friday, '2026-12-11')).toBe('2026-12-18');
  });

  it('walks through paydays in order', () => {
    expect(nextOccurrence(quincena, '2026-12-07')).toBe('2026-12-15');
    expect(nextOccurrence(quincena, '2026-12-15')).toBe('2026-12-30');
    expect(nextOccurrence(quincena, '2026-12-30')).toBe('2027-01-15');
  });

  it('moves days past the month end to its last day', () => {
    expect(nextOccurrence(quincena, '2027-02-15')).toBe('2027-02-28');
    expect(nextOccurrence({ frequency: 'monthly', daysOfMonth: [31] }, '2027-04-01')).toBe('2027-04-30');
    expect(nextOccurrence({ frequency: 'monthly', daysOfMonth: [31] }, '2028-02-01')).toBe('2028-02-29'); // leap year
  });

  it('collapses two days that clamp to the same date', () => {
    const rule = { frequency: 'monthly' as const, daysOfMonth: [29, 31] };
    expect(nextOccurrence(rule, '2027-02-01')).toBe('2027-02-28');
    expect(nextOccurrence(rule, '2027-02-28')).toBe('2027-03-29');
  });
});

describe('dueDates()', () => {
  const friday = { frequency: 'weekly' as const, weekday: 5 };

  it('returns nothing when the next run is in the future', () => {
    expect(dueDates(friday, '2026-12-11', '2026-12-07')).toEqual({ dates: [], next: '2026-12-11' });
  });

  it('includes today and catches up missed runs', () => {
    expect(dueDates(friday, '2026-11-27', '2026-12-11')).toEqual({
      dates: ['2026-11-27', '2026-12-04', '2026-12-11'],
      next: '2026-12-18',
    });
  });

  it('caps catch-up and skips the rest', () => {
    const { dates, next } = dueDates(friday, '2026-01-02', '2026-12-07', 3);
    expect(dates).toEqual(['2026-01-02', '2026-01-09', '2026-01-16']);
    expect(next).toBe('2026-12-11');
  });
});

describe('weeklyTempo()', () => {
  const today = '2026-12-09'; // Wednesday

  it('is zero without moves', () => {
    expect(weeklyTempo([], today)).toEqual({ weeks: 0, thisWeekDone: false });
  });

  it('counts consecutive weeks including this one', () => {
    expect(weeklyTempo(['2026-12-08', '2026-12-01', '2026-11-24', '2026-11-10'], today)).toEqual({
      weeks: 3,
      thisWeekDone: true,
    });
  });

  it('keeps the streak alive until this week ends', () => {
    expect(weeklyTempo(['2026-12-06', '2026-11-30'], today)).toEqual({ weeks: 1, thisWeekDone: false });
  });

  it('breaks after a full week without moves', () => {
    expect(weeklyTempo(['2026-11-25'], today)).toEqual({ weeks: 0, thisWeekDone: false });
  });

  it('ignores future-dated moves', () => {
    expect(weeklyTempo(['2026-12-20'], today)).toEqual({ weeks: 0, thisWeekDone: false });
  });
});
