/** Keyword groups used to bucket bills by card and by subscription (matched against the bill name). */
export const CARD_KEYWORDS: Record<string, string[]> = {
  Rappi: ['rappi'],
  Falabella: ['falabella'],
  Davivienda: ['davivienda'],
};

export const SUB_KEYWORDS: Record<string, string[]> = {
  Spotify: ['spotify'],
  Amazon: ['amazon'],
  Disney: ['disney'],
  Netflix: ['netflix'],
  Tigo: ['tigo'],
};

export const matchKeywords = (name: string, keywords: string[]): boolean =>
  keywords.some((kw) => name.toLowerCase().includes(kw));

/**
 * A bill's calendar month as 'YYYY-MM'. Bill dates are stored as UTC midnight of the day the user
 * picked, so the UTC parts are that day (local parts would fall a day early in UTC−5).
 */
export const billMonth = (d: Date | string): string => {
  const date = new Date(d);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
};
