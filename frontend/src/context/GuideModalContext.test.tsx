import React, { useEffect } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { GuideModalProvider, useGuideModal } from './GuideModalContext';
import type { SystemKnowledgeResponse } from '../types/api';

const mockKnowledge: SystemKnowledgeResponse = {
  versionHash: 'test-hash',
  generatedAt: '2026-12-20T12:00:00Z',
  snapshot: {
    activeProvider: 'ollama',
    activeModel: 'gemma4:latest',
    modelSupportsVision: true,
    modelSupportsWebSearch: false,
    webSearchEnabled: false,
    configuredProviders: {
      openai: false,
      gemini: false,
      anthropic: false,
      ollamaHost: 'http://localhost:11434',
    },
    ragEmbeddingMode: 'ollama',
    documents: {
      total: 0,
      ready: 0,
      pending: 0,
      failed: 0,
      needsReindex: 0,
      selectedInChat: 0,
    },
    hasCustomSystemPrompt: false,
    pinnedPromptsCount: 0,
    userMemoryNotesCount: 0,
    temperature: 0.7,
    maxTokens: 4096,
  },
  advisories: [],
  cards: [
    {
      id: 'memory-dual',
      category: 'memory',
      title: 'Дворівнева пам’ять: Діалог та Користувач',
      summary: 'Довготривала пам’ять.',
      whyUse: 'Пам’ятає контекст.',
      howToUse: 'Редагуйте на бічній панелі.',
      uiPath: '/chat',
      keywords: ['пам’ять'],
      liveFacts: {},
    },
    {
      id: 'desktop-app',
      category: 'desktop',
      title: 'Десктопний клієнт Antigravity Desktop',
      summary: 'Локальний застосунок.',
      whyUse: 'Швидкодія.',
      howToUse: 'Гарячі клавіші.',
      uiPath: '/desktop',
      keywords: ['десктоп'],
      liveFacts: {},
    },
  ],
};

vi.mock('./AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true, authReady: true }),
}));

vi.mock('../hooks/useSystemKnowledge', () => ({
  useSystemKnowledge: () => ({
    data: mockKnowledge,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

function OpenGuideButton() {
  const guide = useGuideModal();
  return (
    <button type="button" onClick={guide.open}>
      Відкрити гід
    </button>
  );
}

function MockChatRoute({ onAsk }: { onAsk: (prompt: string) => void }) {
  const guide = useGuideModal();
  useEffect(() => {
    return guide.register({
      onAskPrompt: onAsk,
    });
  }, [guide, onAsk]);
  return <div>Chat Route</div>;
}

describe('GuideModalContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('calls registered onAskPrompt immediately for Memory card when on chat route', async () => {
    const user = userEvent.setup();
    const onAsk = vi.fn();

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GuideModalProvider>
          <OpenGuideButton />
          <Routes>
            <Route path="/dashboard" element={<MockChatRoute onAsk={onAsk} />} />
          </Routes>
        </GuideModalProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Відкрити гід' }));
    await user.click(screen.getByRole('tab', { name: /Функції та Налаштування/i }));
    await user.click(screen.getByRole('button', { name: "Пам'ять" }));

    const askBtn = await screen.findByRole('button', {
      name: /Запитати AI про цю функцію/i,
    });
    await user.click(askBtn);

    expect(onAsk).toHaveBeenCalledWith(
      'Розкажи детальніше про функцію "Дворівнева пам’ять: Діалог та Користувач" та як її найефективніше використовувати.'
    );
  });

  it('queues prompt when clicked from /settings for Desktop card and flushes on /dashboard mount', async () => {
    const user = userEvent.setup();
    const onAsk = vi.fn();

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <GuideModalProvider>
          <OpenGuideButton />
          <Routes>
            <Route path="/settings" element={<div>Settings Route</div>} />
            <Route path="/dashboard" element={<MockChatRoute onAsk={onAsk} />} />
          </Routes>
        </GuideModalProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Відкрити гід' }));
    await user.click(screen.getByRole('tab', { name: /Функції та Налаштування/i }));
    await user.click(screen.getByRole('button', { name: 'Desktop' }));

    const askBtn = await screen.findByRole('button', {
      name: /Запитати AI про цю функцію/i,
    });
    await user.click(askBtn);

    await waitFor(() => {
      expect(screen.getByText('Chat Route')).toBeInTheDocument();
      expect(onAsk).toHaveBeenCalledWith(
        'Розкажи детальніше про функцію "Десктопний клієнт Antigravity Desktop" та як її найефективніше використовувати.'
      );
    });
  });
});
