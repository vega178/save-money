/** How far ahead an unpaid bill counts as "due soon". */
export const DUE_SOON_DAYS_AHEAD = 14;
/** Unpaid bills older than this are treated as stale data, not overdue reminders. */
export const OVERDUE_LOOKBACK_DAYS = 30;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface BillLike {
  id: number;
  name: string;
  amount: number | null;
  billDate: Date | string | null;
  isChecked: boolean;
}

export interface BillDueSoon {
  id: number;
  name: string;
  amount: number;
  billDate: Date | string;
  /** Days from today: negative = overdue, 0 = due today. */
  daysUntil: number;
}

/** Today's calendar day, in the server's local time, as a UTC timestamp. */
const localDay = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
/**
 * A bill's calendar day. Bill dates arrive as 'YYYY-MM-DD' and are stored as UTC midnight,
 * so the UTC date parts are the day the user picked (local parts would be a day early in UTC−5).
 */
const billDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/**
 * Unpaid bills dated between 30 days ago and 14 days from now, soonest first
 * (overdue bills come first because their dates are earliest).
 */
export function billsDueSoon(bills: BillLike[], now: Date = new Date(), limit = 6): BillDueSoon[] {
  const today = localDay(now);
  return bills
    .filter((b) => !b.isChecked && b.billDate)
    .map((b) => ({
      id: b.id,
      name: b.name,
      amount: b.amount ?? 0,
      billDate: b.billDate as Date | string,
      daysUntil: Math.round((billDay(new Date(b.billDate as Date | string)) - today) / MS_PER_DAY),
    }))
    .filter((b) => b.daysUntil >= -OVERDUE_LOOKBACK_DAYS && b.daysUntil <= DUE_SOON_DAYS_AHEAD)
    .sort((a, b) => a.daysUntil - b.daysUntil || a.id - b.id)
    .slice(0, limit);
}
