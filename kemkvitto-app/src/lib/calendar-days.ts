/** Calendar days between two `YYYY-MM-DD` dates. The date arrows step the same way. */
export function countCalendarDays(from: string, to: string): number {
  if (!from || !to) return 0;
  const start = utcDay(from);
  const end = utcDay(to);
  if (start == null || end == null) return 0;
  return Math.round((end - start) / 86400000);
}

function utcDay(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}
