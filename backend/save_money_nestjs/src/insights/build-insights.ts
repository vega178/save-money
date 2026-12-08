/**
 * Plain-language tips built from a user's bills and goals. Pure, so it is easy to test.
 *
 * Bills carry no currency and are treated as COP. Months are calendar months: bills use the
 * day they are stored for (UTC parts), "today" uses the server's local calendar.
 */
import { billMonth, CARD_KEYWORDS, matchKeywords, SUB_KEYWORDS } from '../bills/utils/bill-groups';
import { BillLike, billsDueSoon } from '../bills/utils/bills-due-soon';
import { rankFor } from '../goals/utils/goal-progress';

export type InsightTone = 'good' | 'warning' | 'info';

export interface Insight {
  id: string;
  tone: InsightTone;
  title: string;
  body: string;
  /** Optional call to action the UI can render as a link. */
  action?: { label: string; to: string };
}

export interface InsightGoal {
  id: number;
  name: string;
  kind: string;
  status: string;
  currency: string;
  targetAmount: number;
  progress: { saved: number; rank: number; percent: number };
}

/** Months of bills a Castle should cover before it counts as safe. */
export const CASTLE_SAFE_MONTHS = 3;
export const MAX_INSIGHTS = 4;
/** Month-over-month changes smaller than this are not worth a tip. */
export const STEADY_PCT = 5;

const BILLS_CURRENCY = 'COP';
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const formatCop = (n: number) => money.format(Math.round(n));

const monthKey = (y: number, m0: number) => {
  const d = new Date(Date.UTC(y, m0, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
export const INSIGHT_LANGUAGES = ['en', 'es'] as const;
export type InsightLanguage = (typeof INSIGHT_LANGUAGES)[number];

const LOCALES: Record<InsightLanguage, string> = { en: 'en-US', es: 'es-CO' };

/** Every sentence the tips use, per language. Amounts arrive already formatted. */
const TEXT = {
  en: {
    and: 'and',
    more: (n: number) => ` and ${n} more`,
    overdueTitle: (n: number) => (n === 1 ? '1 bill is past its date' : `${n} bills are past their date`),
    overdueBody: (names: string, total: string, n: number) =>
      `${names}: ${total} in total. Mark ${n === 1 ? 'it' : 'them'} paid once settled.`,
    openBills: 'Open bills',
    castleSafeTitle: (m: number) => `Your Castle covers ${m} months of bills`,
    castleSafeBody: (saved: string) => `Most guides suggest 3 to 6 months. You are in the safe zone with ${saved}.`,
    castleLowTitle: (m: number) => `Your Castle covers ${m} ${m === 1 ? 'month' : 'months'} of bills`,
    castleLowBody: (target: string, missing: string) => `Three months of bills is about ${target}. Another ${missing} gets you there.`,
    openGoals: 'Open goals',
    castleMissingTitle: 'Build a Castle',
    castleMissingBody: (target: string) =>
      `An emergency fund worth three months of bills (about ${target}) keeps a surprise from undoing your other goals.`,
    buildIt: 'Build it',
    lockWin: 'Moving the difference into a goal locks the win in.',
    finishGoal: (name: string) => `Moving it into ${name} would finish that goal.`,
    raiseRank: (name: string, from: number, to: number) => `Moving it into ${name} would take it from rank ${from} to rank ${to}.`,
    keepWin: (name: string) => `Moving it into ${name} keeps the win.`,
    lessTitle: (pct: number, month: string) => `You spent ${pct}% less in ${month}`,
    lessBody: (amount: string, month: string, suggestion: string) => `That is ${amount} less than ${month}. ${suggestion}`,
    moreTitle: (pct: number, month: string) => `You spent ${pct}% more in ${month}`,
    moreBody: (amount: string, month: string) => `That is ${amount} more than ${month}.`,
    biggest: (name: string, amount: string) => ` The biggest bill was ${name} at ${amount}.`,
    topCardTitle: (name: string) => `${name} was your top card`,
    topCardShare: (amount: string, share: number) => `${amount} over the last three months, ${share}% of your card payments.`,
    topCardOnly: (amount: string) => `${amount} over the last three months.`,
    subsTitle: (amount: string, month: string) => `Subscriptions cost ${amount} in ${month}`,
    subsBody: (names: string, yearly: string) => `${names}. That is about ${yearly} a year.`,
  },
  es: {
    and: 'y',
    more: (n: number) => ` y ${n} más`,
    overdueTitle: (n: number) => (n === 1 ? '1 cuenta está vencida' : `${n} cuentas están vencidas`),
    overdueBody: (names: string, total: string, n: number) =>
      n === 1
        ? `${names}: ${total} en total. Márcala como pagada cuando la saldes.`
        : `${names}: ${total} en total. Márcalas como pagadas cuando las saldes.`,
    openBills: 'Ver cuentas',
    castleSafeTitle: (m: number) => `Tu Castillo cubre ${m} meses de cuentas`,
    castleSafeBody: (saved: string) => `La mayoría de guías recomiendan de 3 a 6 meses. Estás en zona segura con ${saved}.`,
    castleLowTitle: (m: number) => `Tu Castillo cubre ${m} ${m === 1 ? 'mes' : 'meses'} de cuentas`,
    castleLowBody: (target: string, missing: string) => `Tres meses de cuentas son unos ${target}. Te faltan ${missing} para llegar.`,
    openGoals: 'Ver metas',
    castleMissingTitle: 'Construye un Castillo',
    castleMissingBody: (target: string) =>
      `Un fondo de emergencia de tres meses de cuentas (unos ${target}) evita que una sorpresa deshaga tus otras metas.`,
    buildIt: 'Construirlo',
    lockWin: 'Pasar la diferencia a una meta asegura lo ganado.',
    finishGoal: (name: string) => `Si lo pasas a ${name}, completarías esa meta.`,
    raiseRank: (name: string, from: number, to: number) => `Si lo pasas a ${name}, subiría de la fila ${from} a la fila ${to}.`,
    keepWin: (name: string) => `Pasarlo a ${name} asegura lo ganado.`,
    lessTitle: (pct: number, month: string) => `Gastaste un ${pct} % menos en ${month}`,
    lessBody: (amount: string, month: string, suggestion: string) => `Son ${amount} menos que en ${month}. ${suggestion}`,
    moreTitle: (pct: number, month: string) => `Gastaste un ${pct} % más en ${month}`,
    moreBody: (amount: string, month: string) => `Son ${amount} más que en ${month}.`,
    biggest: (name: string, amount: string) => ` La cuenta más grande fue ${name}, por ${amount}.`,
    topCardTitle: (name: string) => `${name} fue tu tarjeta principal`,
    topCardShare: (amount: string, share: number) => `${amount} en los últimos tres meses, el ${share} % de tus pagos de tarjeta.`,
    topCardOnly: (amount: string) => `${amount} en los últimos tres meses.`,
    subsTitle: (amount: string, month: string) => `Las suscripciones costaron ${amount} en ${month}`,
    subsBody: (names: string, yearly: string) => `${names}. Son unos ${yearly} al año.`,
  },
} satisfies Record<InsightLanguage, unknown>;

export function buildInsights(
  bills: BillLike[],
  goals: InsightGoal[],
  now: Date = new Date(),
  lang: InsightLanguage = 'en',
): Insight[] {
  const text = TEXT[lang] ?? TEXT.en;
  const monthName = (key: string) =>
    new Date(`${key}-01T00:00:00Z`).toLocaleString(LOCALES[lang] ?? 'en-US', { month: 'long', timeZone: 'UTC' });
  const listNames = (names: string[]) =>
    names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} ${text.and} ${names[names.length - 1]}`;

  const insights: Insight[] = [];
  const dated = bills.filter((b) => b.billDate);
  const totalFor = (key: string, list = dated) =>
    list.filter((b) => billMonth(b.billDate as Date | string) === key).reduce((s, b) => s + (b.amount ?? 0), 0);

  // The last three complete months, most recent first.
  const recent = [1, 2, 3].map((i) => monthKey(now.getFullYear(), now.getMonth() - i));
  const [lastMonth, monthBefore] = recent;

  // 1. Overdue bills.
  const overdue = billsDueSoon(bills, now, Number.MAX_SAFE_INTEGER).filter((b) => b.daysUntil < 0);
  if (overdue.length) {
    const total = overdue.reduce((s, b) => s + b.amount, 0);
    const names = overdue.slice(0, 3).map((b) => b.name);
    const more = overdue.length > 3 ? text.more(overdue.length - 3) : '';
    insights.push({
      id: 'overdue-bills',
      tone: 'warning',
      title: text.overdueTitle(overdue.length),
      body: text.overdueBody(overdue.length > 3 ? names.join(', ') + more : listNames(names), formatCop(total), overdue.length),
      action: { label: text.openBills, to: '/bills' },
    });
  }

  // 2. The Castle against an average month of bills.
  const monthsWithBills = recent.map((k) => totalFor(k)).filter((t) => t > 0);
  const avgMonthly = monthsWithBills.length ? monthsWithBills.reduce((s, t) => s + t, 0) / monthsWithBills.length : 0;
  const castle = goals.find((g) => g.kind === 'castle' && g.status !== 'archived');
  if (castle && avgMonthly > 0 && castle.currency === BILLS_CURRENCY) {
    const covered = castle.progress.saved / avgMonthly;
    const shown = Math.floor(covered * 10) / 10;
    const safeTarget = avgMonthly * CASTLE_SAFE_MONTHS;
    insights.push(
      covered >= CASTLE_SAFE_MONTHS
        ? {
            id: 'castle-coverage',
            tone: 'good',
            title: text.castleSafeTitle(shown),
            body: text.castleSafeBody(formatCop(castle.progress.saved)),
          }
        : {
            id: 'castle-coverage',
            tone: 'info',
            title: text.castleLowTitle(shown),
            body: text.castleLowBody(formatCop(safeTarget), formatCop(safeTarget - castle.progress.saved)),
            action: { label: text.openGoals, to: '/goals' },
          },
    );
  } else if (!castle && !goals.some((g) => g.kind === 'castle') && avgMonthly > 0) {
    insights.push({
      id: 'castle-missing',
      tone: 'info',
      title: text.castleMissingTitle,
      body: text.castleMissingBody(formatCop(avgMonthly * CASTLE_SAFE_MONTHS)),
      // Pre-fills the target, rounded up to the next 100.000.
      action: { label: text.buildIt, to: `/goals?castle=new&target=${Math.ceil((avgMonthly * CASTLE_SAFE_MONTHS) / 100000) * 100000}` },
    });
  }

  // 3. Last month against the month before.
  const lastTotal = totalFor(lastMonth);
  const beforeTotal = totalFor(monthBefore);
  if (lastTotal > 0 && beforeTotal > 0) {
    const diff = lastTotal - beforeTotal;
    const pct = Math.round((Math.abs(diff) / beforeTotal) * 100);
    if (pct >= STEADY_PCT && diff < 0) {
      const saved = -diff;
      // Suggest the active goal (not the Castle) closest to its target, in COP.
      const goal = goals
        .filter((g) => g.status === 'active' && g.kind !== 'castle' && g.currency === BILLS_CURRENCY)
        .sort((a, b) => b.progress.percent - a.progress.percent)[0];
      let suggestion = text.lockWin;
      if (goal) {
        const to = rankFor(goal.progress.saved + saved, goal.targetAmount);
        if (to >= 8) suggestion = text.finishGoal(goal.name);
        else if (to > goal.progress.rank) {
          suggestion = text.raiseRank(goal.name, goal.progress.rank, to);
        } else suggestion = text.keepWin(goal.name);
      }
      insights.push({
        id: 'month-change',
        tone: 'good',
        title: text.lessTitle(pct, monthName(lastMonth)),
        body: text.lessBody(formatCop(saved), monthName(monthBefore), suggestion),
      });
    } else if (pct >= STEADY_PCT) {
      const biggest = dated
        .filter((b) => billMonth(b.billDate as Date | string) === lastMonth)
        .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))[0];
      insights.push({
        id: 'month-change',
        tone: 'warning',
        title: text.moreTitle(pct, monthName(lastMonth)),
        body: text.moreBody(formatCop(diff), monthName(monthBefore)) + (biggest ? text.biggest(biggest.name, formatCop(biggest.amount ?? 0)) : ''),
      });
    }
  }

  // 4. Top card over the last three months.
  const inRecent = dated.filter((b) => recent.includes(billMonth(b.billDate as Date | string)));
  const cards = Object.entries(CARD_KEYWORDS)
    .map(([name, kws]) => ({ name, total: inRecent.filter((b) => matchKeywords(b.name, kws)).reduce((s, b) => s + (b.amount ?? 0), 0) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  if (cards.length) {
    const all = cards.reduce((s, c) => s + c.total, 0);
    const share = Math.round((cards[0].total / all) * 100);
    insights.push({
      id: 'top-card',
      tone: 'info',
      title: text.topCardTitle(cards[0].name),
      body: cards.length > 1 ? text.topCardShare(formatCop(cards[0].total), share) : text.topCardOnly(formatCop(cards[0].total)),
    });
  }

  // 5. Subscriptions last month.
  const subs = Object.entries(SUB_KEYWORDS)
    .map(([name, kws]) => ({
      name,
      total: dated
        .filter((b) => billMonth(b.billDate as Date | string) === lastMonth && matchKeywords(b.name, kws))
        .reduce((s, b) => s + (b.amount ?? 0), 0),
    }))
    .filter((s) => s.total > 0);
  if (subs.length) {
    const total = subs.reduce((s, x) => s + x.total, 0);
    insights.push({
      id: 'subscriptions',
      tone: 'info',
      title: text.subsTitle(formatCop(total), monthName(lastMonth)),
      body: text.subsBody(listNames(subs.map((s) => s.name)), formatCop(total * 12)),
    });
  }

  return insights.slice(0, MAX_INSIGHTS);
}
