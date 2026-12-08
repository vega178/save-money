import { describe, expect, it } from '@jest/globals';
import { billsDueSoon, BillLike } from '../../../src/bills/utils/bills-due-soon';

const NOW = new Date(2026, 11, 7, 15, 0); // Dec 7 2026, 3 pm local

const bill = (id: number, date: Date | null, isChecked = false, amount: number | null = 1000): BillLike => ({
  id,
  name: `Bill ${id}`,
  amount,
  billDate: date,
  isChecked,
});

// Bills are stored as UTC midnight of the chosen day.
const day = (offset: number) => new Date(Date.UTC(2026, 11, 7 + offset));

describe('billsDueSoon()', () => {
  it('keeps unpaid bills from 30 days overdue to 14 days ahead, soonest first', () => {
    const result = billsDueSoon(
      [bill(1, day(10)), bill(2, day(-3)), bill(3, day(0)), bill(4, day(15)), bill(5, day(-31)), bill(6, day(14))],
      NOW,
    );
    expect(result.map((b) => [b.id, b.daysUntil])).toEqual([
      [2, -3],
      [3, 0],
      [1, 10],
      [6, 14],
    ]);
  });

  it('reads the stored UTC day, not the shifted local time', () => {
    // 7:30 pm in Bogotá on Dec 7 is already Dec 8 in UTC; a bill for Dec 8 is due tomorrow.
    const evening = new Date('2026-12-08T00:30:00Z');
    const local = new Date(evening.getFullYear(), evening.getMonth(), evening.getDate());
    const [b] = billsDueSoon([bill(1, new Date('2026-12-08T00:00:00Z'))], evening);
    const expected = Math.round((Date.UTC(2026, 11, 8) - Date.UTC(local.getFullYear(), local.getMonth(), local.getDate())) / 86400000);
    expect(b.daysUntil).toBe(expected);
  });

  it('skips paid bills and bills without a date', () => {
    expect(billsDueSoon([bill(1, day(2), true), bill(2, null)], NOW)).toEqual([]);
  });

  it('treats a missing amount as 0 and respects the limit', () => {
    const bills = Array.from({ length: 8 }, (_, i) => bill(i + 1, day(i), false, i === 0 ? null : 500));
    const result = billsDueSoon(bills, NOW, 3);
    expect(result).toHaveLength(3);
    expect(result[0].amount).toBe(0);
  });
});
