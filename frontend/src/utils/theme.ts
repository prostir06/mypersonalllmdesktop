export const THEME_STORAGE_KEY = 'app-theme';
export type AppTheme = 'dark' | 'light';

export function readStoredTheme(): AppTheme {
  try {
    const saved =
      localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem('theme');
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme: AppTheme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}
