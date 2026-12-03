import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSpeech } from './useSpeech';

vi.mock('react-toastify', () => ({
  toast: { info: vi.fn(), warn: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

describe('useSpeech', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('aborts recognition and cancels speechSynthesis on unmount', () => {
    const abort = vi.fn();
    const cancel = vi.fn();
    function MockRecognition(this: Record<string, unknown>) {
      this.abort = abort;
      this.stop = vi.fn();
      this.start = vi.fn();
    }
    vi.stubGlobal('SpeechRecognition', MockRecognition);
    vi.stubGlobal('speechSynthesis', { cancel, speak: vi.fn() });

    const { unmount } = renderHook(() => useSpeech(vi.fn()));
    unmount();

    expect(abort).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
