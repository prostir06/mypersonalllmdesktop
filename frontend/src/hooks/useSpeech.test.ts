import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { useSpeech } from './useSpeech';
import { I18nProvider } from '../i18n/I18nContext';
import { LOCALE_STORAGE_KEY } from '../i18n/locales';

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

  it('shows toast on recognition not-allowed error and skips toast on aborted', async () => {
    const { toast } = await import('react-toastify');
    const instances: Array<{
      onerror?: (event: { error?: string }) => void;
      abort: () => void;
      stop: () => void;
      start: () => void;
    }> = [];
    function MockRecognition(this: Record<string, unknown>) {
      this.abort = vi.fn();
      this.stop = vi.fn();
      this.start = vi.fn();
      instances.push(this as (typeof instances)[number]);
    }
    vi.stubGlobal('SpeechRecognition', MockRecognition);
    vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), speak: vi.fn() });

    renderHook(() => useSpeech(vi.fn()));
    const rec = instances[0];

    act(() => {
      rec.onerror?.({ error: 'aborted' });
    });
    expect(toast.error).not.toHaveBeenCalled();

    act(() => {
      rec.onerror?.({ error: 'not-allowed' });
    });
    expect(toast.error).toHaveBeenCalledWith('Доступ до мікрофона заборонено');
  });

  it('resets speakingIdx and shows toast if speechSynthesis.speak throws', async () => {
    const { toast } = await import('react-toastify');
    function MockUtterance(this: Record<string, unknown>, text: string) {
      this.text = text;
    }
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    vi.stubGlobal('speechSynthesis', {
      cancel: vi.fn(),
      speak: vi.fn(() => {
        throw new Error('TTS unavailable');
      }),
    });

    const { result } = renderHook(() => useSpeech(vi.fn()));
    act(() => {
      result.current.speakText('Привіт', 2);
    });

    expect(result.current.speakingIdx).toBeNull();
    expect(toast.error).toHaveBeenCalledWith('Не вдалося озвучити повідомлення');
  });

  it('uses en-US for recognition and utterance when locale is en', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    const instances: Array<{ lang?: string; abort: () => void }> = [];
    function MockRecognition(this: Record<string, unknown>) {
      this.abort = vi.fn();
      this.stop = vi.fn();
      this.start = vi.fn();
      instances.push(this as (typeof instances)[number]);
    }
    const utterances: Array<{ lang?: string }> = [];
    function MockUtterance(this: Record<string, unknown>, text: string) {
      this.text = text;
      utterances.push(this as (typeof utterances)[number]);
    }
    vi.stubGlobal('SpeechRecognition', MockRecognition);
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), speak: vi.fn() });

    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(I18nProvider, null, children);

    const { result } = renderHook(() => useSpeech(vi.fn()), { wrapper });
    expect(instances[0].lang).toBe('en-US');

    act(() => {
      result.current.speakText('Hello world', 0);
    });
    expect(utterances[0].lang).toBe('en-US');
    localStorage.removeItem(LOCALE_STORAGE_KEY);
  });
});
