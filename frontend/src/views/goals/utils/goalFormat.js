import { getLanguage, getLocale, t } from 'src/i18n';

export const BOARD_RANKS = 8;

export const CURRENCIES = ['COP', 'USD', 'EUR'];

const formatters = {};

/** Formats money in Colombian style (es-CO). COP has no decimals. */
export const formatMoney = (amount, currency = 'COP') => {
  const key = currency;
  if (!formatters[key]) {
    formatters[key] = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'COP' ? 0 : 2,
      minimumFractionDigits: 0,
    });
  }
  return formatters[key].format(Number(amount) || 0);
};

/** Amount still needed to move the pawn up one rank, or 0 when the goal is reached. */
export const amountToNextRank = (goal) => {
  const { saved, rank } = goal.progress;
  if (rank >= BOARD_RANKS) return 0;
  const nextThreshold = (goal.targetAmount * (rank + 1)) / BOARD_RANKS;
  return Math.max(0, Math.ceil(nextThreshold - saved));
};

/** Short plain-language estimate of when the goal will be reached. */
export const paceText = (goal) => {
  const { weeksToTarget } = goal.progress;
  if (goal.status === 'promoted' || weeksToTarget === 0) return t('goal.paceReached');
  if (weeksToTarget === null) return t('goal.paceNone');
  if (weeksToTarget < 9) return t('goal.paceWeeks', { count: weeksToTarget });
  const months = Math.round(weeksToTarget / 4.345);
  return t('goal.paceMonths', { count: months });
};

export const todayIso = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Formats 'YYYY-MM-DD' without timezone shifts. */
export const formatDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(getLocale(), { month: 'short', day: 'numeric', year: 'numeric' });
};

/** A user-facing message for an API error. Network failures get a plain explanation. */
export const errorMessage = (err, fallback) => {
  if (err && !err.response && err.request) return t('common.noServer');
  const msg = err?.message;
  return Array.isArray(msg) ? msg.join(' ') : msg || fallback;
};

/** Compact money for chart axes: $ 1,2 M, $ 350 k. */
export const formatMoneyCompact = (amount, currency = 'COP') => {
  const n = Number(amount) || 0;
  const symbol = currency === 'COP' || currency === 'USD' ? '$' : currency === 'EUR' ? '€' : `${currency} `;
  const abs = Math.abs(n);
  const fmt = (v) => v.toLocaleString('es-CO', { maximumFractionDigits: 1 });
  if (abs >= 1e6) return `${symbol} ${fmt(n / 1e6)} M`;
  if (abs >= 1e3) return `${symbol} ${fmt(n / 1e3)} k`;
  return `${symbol} ${fmt(n)}`;
};

/** Weekday name for 0 (Sunday) to 6, in the current language. */
export const weekdayName = (d) => t(`goal.weekday.${d}`);

const ordinal = (n) => {
  if (getLanguage() !== 'en') return String(n);
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

/** "every Friday" / "on the 15th and 30th" */
export const scheduleText = (rule) => {
  if (rule.frequency === 'weekly') return t('goal.scheduleWeekly', { day: weekdayName(rule.weekday) });
  const days = (rule.daysOfMonth || []).map(ordinal);
  return t('goal.scheduleMonthly', { days: days.join(` ${t('goal.and')} `) });
};

/** One line for a goal card, e.g. "Auto-move $ 100.000 every Friday · next Fri, Dec 11". */
export const autoMoveText = (rule, currency) => {
  const base = t('goal.autoMoveLine', { amount: formatMoney(rule.amount, currency), schedule: scheduleText(rule) });
  if (rule.paused) return `${base} · ${t(rule.pausedReason === 'goal_reached' ? 'goal.autoPausedReached' : 'goal.autoPaused')}`;
  const [y, m, d] = rule.nextRunDate.slice(0, 10).split('-').map(Number);
  const sameYear = y === new Date().getFullYear();
  const next = new Date(y, m - 1, d).toLocaleDateString(getLocale(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  return `${base} · ${t('goal.autoNext', { date: next })}`;
};
