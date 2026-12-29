import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..');

function walkTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'i18n' || entry.name === 'test' || entry.name === 'node_modules') {
        continue;
      }
      walkTsFiles(full, out);
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.(test|spec)\.(ts|tsx)$/.test(entry.name)
    ) {
      out.push(full);
    }
  }
  return out;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

describe('i18n production guard', () => {
  it('contains zero hardcoded Cyrillic UI strings outside src/i18n', () => {
    const files = walkTsFiles(SRC_ROOT);
    const violations: string[] = [];

    for (const file of files) {
      const content = stripComments(fs.readFileSync(file, 'utf8'));
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (/[\u0400-\u04FF]/.test(line)) {
          const rel = path.relative(SRC_ROOT, file).replace(/\\/g, '/');
          violations.push(`${rel}:${idx + 1}: ${line.trim()}`);
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
