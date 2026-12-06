export const PG_INT4_MAX = 2147483647;

/** Parse a positive PostgreSQL INT4 identifier (1..2147483647), or return null. */
export function parsePositiveIntId(raw: unknown): number | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const n = Number(str);
  if (!Number.isSafeInteger(n) || n < 1 || n > PG_INT4_MAX) return null;
  return n;
}
