export type Locale = 'uk' | 'en';

export const DEFAULT_LOCALE: Locale = 'uk';

export const LOCALE_STORAGE_KEY = 'ui.locale';

export function isLocale(value: string | null): value is Locale {
  return value === 'uk' || value === 'en';
}
