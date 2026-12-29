import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider, useI18n } from './I18nContext';
import { LOCALE_STORAGE_KEY } from './locales';
import { messages } from './messages';

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = ''
): Array<[string, unknown]> {
  const entries: Array<[string, unknown]> = [];
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      entries.push(...collectLeafEntries(val as Record<string, unknown>, path));
    } else {
      entries.push([path, val]);
    }
  }
  return entries;
}

function Probe() {
  const { t, setLocale } = useI18n();
  return (
    <div>
      <span data-testid="nav-settings">{t('nav.settings')}</span>
      <span data-testid="interpolated">
        {t('pages.speech.recognized', { transcript: 'hello' })}
      </span>
      <button type="button" onClick={() => setLocale('en')}>
        EN
      </button>
      <button type="button" onClick={() => setLocale('uk')}>
        UK
      </button>
    </div>
  );
}

describe('I18nProvider', () => {
  beforeEach(() => {
    localStorage.removeItem(LOCALE_STORAGE_KEY);
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem(LOCALE_STORAGE_KEY);
  });

  it('switches locale and changes t(nav.settings)', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>
    );

    expect(screen.getByTestId('nav-settings')).toHaveTextContent('⚙️ Налаштування AI');
    expect(document.documentElement.lang).toBe('uk');
    expect(screen.getByTestId('interpolated')).toHaveTextContent(
      '🎤 Голос розпізнано: "hello"'
    );

    await user.click(screen.getByRole('button', { name: 'EN' }));

    expect(screen.getByTestId('nav-settings')).toHaveTextContent('⚙️ AI Settings');
    expect(screen.getByTestId('nav-settings')).not.toHaveTextContent('Налаштування');
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('interpolated')).toHaveTextContent(
      '🎤 Speech recognized: "hello"'
    );
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');

    await user.click(screen.getByRole('button', { name: 'UK' }));

    expect(screen.getByTestId('nav-settings')).toHaveTextContent('⚙️ Налаштування AI');
    expect(document.documentElement.lang).toBe('uk');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('uk');
  });

  it('has 100% key parity between uk and en and zero Cyrillic in messages.en', () => {
    const ukEntries = collectLeafEntries(
      messages.uk as unknown as Record<string, unknown>
    );
    const enMap = new Map(
      collectLeafEntries(messages.en as unknown as Record<string, unknown>)
    );

    expect(ukEntries.length).toBeGreaterThan(0);
    for (const [key, ukVal] of ukEntries) {
      expect(typeof ukVal).toBe('string');
      const enVal = enMap.get(key);
      expect(typeof enVal, `Missing en key: ${key}`).toBe('string');
      expect((enVal as string).trim().length, `Empty en key: ${key}`).toBeGreaterThan(0);
      expect(
        /[\u0400-\u04FF]/.test(enVal as string),
        `Cyrillic found in en key ${key}: ${String(enVal)}`
      ).toBe(false);
    }
  });
});
