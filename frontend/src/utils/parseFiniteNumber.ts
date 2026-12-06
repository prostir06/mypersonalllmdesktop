/**
 * Finite numeric parsing helpers that preserve 0 and reject NaN/empty values.
 */
export function parseFiniteNumber(value: unknown, fallback: number): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string') {
    if (value.trim() === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function parseFiniteInt(
  value: unknown,
  fallback: number,
  min?: number
): number {
  const parsed = parseFiniteNumber(value, NaN);
  if (!Number.isFinite(parsed)) return fallback;
  const intVal = Math.trunc(parsed);
  return min !== undefined && intVal < min ? fallback : intVal;
}
