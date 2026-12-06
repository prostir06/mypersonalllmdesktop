import { PG_INT4_MAX, parsePositiveIntId } from '../utils/parseId';

describe('parsePositiveIntId', () => {
  it('accepts positive integers up to PG_INT4_MAX', () => {
    expect(PG_INT4_MAX).toBe(2147483647);
    expect(parsePositiveIntId(1)).toBe(1);
    expect(parsePositiveIntId('42')).toBe(42);
    expect(parsePositiveIntId(PG_INT4_MAX)).toBe(PG_INT4_MAX);
    expect(parsePositiveIntId(String(PG_INT4_MAX))).toBe(PG_INT4_MAX);
  });

  it('rejects zero, negative, non-integer, and overflow > PG_INT4_MAX', () => {
    expect(parsePositiveIntId(0)).toBeNull();
    expect(parsePositiveIntId('0')).toBeNull();
    expect(parsePositiveIntId(-5)).toBeNull();
    expect(parsePositiveIntId(3.5)).toBeNull();
    expect(parsePositiveIntId('abc')).toBeNull();
    expect(parsePositiveIntId('')).toBeNull();
    expect(parsePositiveIntId(null)).toBeNull();
    expect(parsePositiveIntId(undefined)).toBeNull();
    expect(parsePositiveIntId(PG_INT4_MAX + 1)).toBeNull();
    expect(parsePositiveIntId('2147483648')).toBeNull();
    expect(parsePositiveIntId('999999999999')).toBeNull();
  });
});
