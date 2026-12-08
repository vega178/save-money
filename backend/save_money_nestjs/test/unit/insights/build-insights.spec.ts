import { describe, expect, it } from '@jest/globals';
import { buildInsights, formatCop, InsightGoal } from '../../../src/insights/build-insights';
import { BillLike } from '../../../src/bills/utils/bills-due-soon';

// Local noon on Mon Dec 7 2026: last month is November, the month before is October.
const now = new Date(2026, 11, 7, 12);
let nextId = 1;
// Bills are stored as UTC midnight of the chosen day.
const bill = (name: string, amount: number, day: string, isChecked = true): BillLike => ({
  id: nextId++,
  name,
  amount,
  billDate: new Date(`${day}T00:00:00Z`),
  isChecked,
});
const goal = (o: Partial<InsightGoal> & { saved?: number } = {}): InsightGoal => {
  const target = o.targetAmount ?? 1000000;
  const saved = o.saved ?? 0;
  return {
    id: o.id ?? 1,
    name: o.name ?? 'Laptop',
    kind: o.kind ?? 'standard',
    status: o.status ?? 'active',
    currency: o.currency ?? 'COP',
    targetAmount: target,
    progress: { saved, rank: Math.min(8, Math.floor((saved / target) * 8)), percent: (saved / target) * 100 },
  };
};
const ids = (list: { id: string }[]) => list.map((i) => i.id);

describe('buildInsights()', () => {
  it('returns nothing without bills or goals', () => {
    expect(buildInsights([], [], now)).toEqual([]);
  });

  it('flags overdue unpaid bills first', () => {
    const out = buildInsights(
      [bill('Water', 50000, '2026-12-01', false), bill('Gas', 30000, '2026-12-03', false), bill('Rent', 1, '2026-12-20', false)],
      [],
      now,
    );
    expect(out[0]).toMatchObject({ id: 'overdue-bills', tone: 'warning', title: '2 bills are past their date' });
    expect(out[0].body).toContain('Water and Gas');
    expect(out[0].body).toContain(formatCop(80000));
  });

  it('invites the user to build a Castle sized at three months of bills', () => {
    const bills = [bill('Rent', 1000000, '2026-11-05'), bill('Rent', 2000000, '2026-10-05')];
    const out = buildInsights(bills, [goal()], now);
    const castle = out.find((i) => i.id === 'castle-missing');
    expect(castle?.body).toContain(formatCop(4500000)); // average 1.5M × 3
    expect(castle?.action?.to).toBe('/goals?castle=new&target=4500000');
  });

  it('measures Castle coverage in months of bills', () => {
    const bills = [bill('Rent', 1000000, '2026-11-05')];
    const short = buildInsights(bills, [goal({ kind: 'castle', saved: 1500000, targetAmount: 6000000 })], now);
    expect(short.find((i) => i.id === 'castle-coverage')).toMatchObject({
      tone: 'info',
      title: 'Your Castle covers 1.5 months of bills',
    });
    expect(short[0].body).toContain(formatCop(1500000)); // another 1.5M to reach 3M

    const safe = buildInsights(bills, [goal({ kind: 'castle', saved: 3200000, targetAmount: 6000000 })], now);
    expect(safe[0]).toMatchObject({ id: 'castle-coverage', tone: 'good', title: 'Your Castle covers 3.2 months of bills' });
  });

  it('does not suggest a new Castle when the user archived theirs', () => {
    const out = buildInsights([bill('Rent', 1000000, '2026-11-05')], [goal({ kind: 'castle', status: 'archived' })], now);
    expect(ids(out)).not.toContain('castle-missing');
    expect(ids(out)).not.toContain('castle-coverage');
  });

  it('praises a cheaper month and suggests moving the difference into the closest goal', () => {
    const bills = [bill('Food', 800000, '2026-11-10'), bill('Food', 1000000, '2026-10-10')];
    const out = buildInsights(bills, [goal({ name: 'Trip', saved: 600000 }), goal({ id: 2, name: 'Car', saved: 10 })], now);
    const tip = out.find((i) => i.id === 'month-change');
    expect(tip).toMatchObject({ tone: 'good', title: 'You spent 20% less in November' });
    // 600k + 200k = 800k of 1M: rank 4 → 6
    expect(tip?.body).toContain('Moving it into Trip would take it from rank 4 to rank 6.');
  });

  it('warns about a pricier month and names the biggest bill', () => {
    const bills = [bill('Food', 800000, '2026-11-10'), bill('Repair', 700000, '2026-11-20'), bill('Food', 1000000, '2026-10-10')];
    const tip = buildInsights(bills, [], now).find((i) => i.id === 'month-change');
    expect(tip).toMatchObject({ tone: 'warning', title: 'You spent 50% more in November' });
    expect(tip?.body).toContain(`The biggest bill was Food at ${formatCop(800000)}.`);
  });

  it('stays quiet when spending is steady', () => {
    const bills = [bill('Food', 1020000, '2026-11-10'), bill('Food', 1000000, '2026-10-10')];
    expect(ids(buildInsights(bills, [], now))).not.toContain('month-change');
  });

  it('uses the stored day for bills on the 1st (no time-zone drift into the previous month)', () => {
    const bills = [bill('Food', 500000, '2026-11-01'), bill('Food', 1000000, '2026-10-01')];
    expect(buildInsights(bills, [], now).find((i) => i.id === 'month-change')?.title).toBe('You spent 50% less in November');
  });

  it('names the top card over the last three months', () => {
    const bills = [
      bill('Pago Falabella', 600000, '2026-11-02'),
      bill('Pago Rappi', 400000, '2026-09-02'),
      bill('Pago Rappi', 900000, '2026-08-02'), // too old
    ];
    const tip = buildInsights(bills, [], now).find((i) => i.id === 'top-card');
    expect(tip).toMatchObject({ title: 'Falabella was your top card' });
    expect(tip?.body).toBe(`${formatCop(600000)} over the last three months, 60% of your card payments.`);
  });

  it('totals last month\'s subscriptions with a yearly figure', () => {
    const bills = [bill('Chamo Spotify', 20000, '2026-11-02'), bill('Netflix', 30000, '2026-11-03'), bill('Netflix', 30000, '2026-12-03')];
    const tip = buildInsights(bills, [], now).find((i) => i.id === 'subscriptions');
    expect(tip?.title).toBe(`Subscriptions cost ${formatCop(50000)} in November`);
    expect(tip?.body).toBe(`Spotify and Netflix. That is about ${formatCop(600000)} a year.`);
  });

  it('returns at most four tips', () => {
    const bills = [
      bill('Water', 50000, '2026-12-01', false),
      bill('Pago Falabella', 900000, '2026-11-02'),
      bill('Netflix', 30000, '2026-11-03'),
      bill('Food', 100000, '2026-10-10'),
    ];
    const out = buildInsights(bills, [goal()], now);
    expect(ids(out)).toEqual(['overdue-bills', 'castle-missing', 'month-change', 'top-card']);
  });
});

describe('buildInsights() wording', () => {
  it('uses the singular for one overdue bill and says when a move would finish a goal', () => {
    const out = buildInsights(
      [bill('Water', 50000, '2026-12-01', false), bill('Food', 500000, '2026-11-10'), bill('Food', 1000000, '2026-10-10')],
      [goal({ name: 'Trip', saved: 600000 })],
      now,
    );
    expect(out[0].body).toContain('Mark it paid');
    expect(out.find((i) => i.id === 'month-change')?.body).toContain('Moving it into Trip would finish that goal.');
  });
});

describe('buildInsights() in Spanish', () => {
  it('writes every tip in Spanish, with Spanish month names', () => {
    const out = buildInsights(
      [bill('Water', 50000, '2026-12-01', false), bill('Food', 800000, '2026-11-10'), bill('Food', 1000000, '2026-10-10')],
      [goal({ name: 'Viaje', saved: 600000 })],
      now,
      'es',
    );
    expect(out[0]).toMatchObject({ title: '1 cuenta está vencida', action: { label: 'Ver cuentas', to: '/bills' } });
    expect(out[0].body).toContain('Márcala como pagada');
    const month = out.find((i) => i.id === 'month-change');
    expect(month?.title).toBe('Gastaste un 20 % menos en noviembre');
    expect(month?.body).toContain('Si lo pasas a Viaje, subiría de la fila 4 a la fila 6.');
    expect(out.find((i) => i.id === 'castle-missing')?.title).toBe('Construye un Castillo');
  });

  it('falls back to English for an unknown language', () => {
    const bills = [bill('Water', 50000, '2026-12-01', false)];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(buildInsights(bills, [], now, 'fr' as any)[0].title).toBe('1 bill is past its date');
  });
});
