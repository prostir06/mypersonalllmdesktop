import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider, useI18n } from './I18nContext';
import { LOCALE_STORAGE_KEY } from './locales';

function Probe() {
  const { t, setLocale } = useI18n();
  return (
    <div>
      <span data-testid="nav-settings">{t('nav.settings')}</span>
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

    await user.click(screen.getByRole('button', { name: 'EN' }));

    expect(screen.getByTestId('nav-settings')).toHaveTextContent('⚙️ AI Settings');
    expect(screen.getByTestId('nav-settings')).not.toHaveTextContent('Налаштування');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');

    await user.click(screen.getByRole('button', { name: 'UK' }));

    expect(screen.getByTestId('nav-settings')).toHaveTextContent('⚙️ Налаштування AI');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('uk');
  });
});
