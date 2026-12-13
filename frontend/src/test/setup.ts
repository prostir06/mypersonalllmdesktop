import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { config as esmTransitionConfig } from 'react-transition-group';
import cjsTransitionConfig from 'react-transition-group/cjs/config.js';
import { afterEach } from 'vitest';

// Disable CSS transition timers in unit tests so dom-helpers transitionEnd
// fallback timeouts do not fire after jsdom environment teardown.
esmTransitionConfig.disabled = true;
cjsTransitionConfig.disabled = true;

afterEach(() => {
  cleanup();
});

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
  const msg = typeof args[0] === 'string' ? args[0] : '';
  if (msg.includes('React Router Future Flag Warning')) {
    return;
  }
  originalWarn(...args);
};
