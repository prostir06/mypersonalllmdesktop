import { describe, expect, it } from 'vitest';
import { parseFiniteInt, parseFiniteNumber } from './parseFiniteNumber';

describe('parseFiniteNumber', () => {
  it('preserves 0 and valid numeric strings without falling back', () => {
    expect(parseFiniteNumber(0, 0.7)).toBe(0);
    expect(parseFiniteNumber('0', 0.7)).toBe(0);
    expect(parseFiniteNumber('0.0', 0.7)).toBe(0);
    expect(parseFiniteNumber('1.25', 0.7)).toBe(1.25);
  });

  it('returns fallback for empty, non-finite, or invalid inputs', () => {
    expect(parseFiniteNumber('', 0.7)).toBe(0.7);
    expect(parseFiniteNumber('   ', 0.7)).toBe(0.7);
    expect(parseFiniteNumber('abc', 0.7)).toBe(0.7);
    expect(parseFiniteNumber(NaN, 0.7)).toBe(0.7);
    expect(parseFiniteNumber(Infinity, 0.7)).toBe(0.7);
    expect(parseFiniteNumber(undefined, 0.7)).toBe(0.7);
    expect(parseFiniteNumber(null, 0.7)).toBe(0.7);
  });
});

describe('parseFiniteInt', () => {
  it('truncates finite numbers and enforces optional minimum', () => {
    expect(parseFiniteInt(0, 4096)).toBe(0);
    expect(parseFiniteInt(0, 4096, 1)).toBe(4096);
    expect(parseFiniteInt('2048.9', 4096, 1)).toBe(2048);
    expect(parseFiniteInt('', 4096, 1)).toBe(4096);
    expect(parseFiniteInt(undefined, 4096, 1)).toBe(4096);
  });
});
