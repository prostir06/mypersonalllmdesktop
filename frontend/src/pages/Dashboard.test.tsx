import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { toast } from 'react-toastify';
import Dashboard from './Dashboard';

vi.mock('react-toastify', () => ({
  toast: { info: vi.fn(), success: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const togglePinMutate = vi.fn();

vi.mock('../hooks/useConversations', () => ({
  useConversations: () => ({
    conversations: [{ id: 7, title: 'Перший чат' }],
    isLoading: false,
    hasMore: false,
    loadMore: vi.fn(),
    isFetchingNextPage: false,
  }),
  useCreateConversation: () => ({ mutateAsync: vi.fn() }),
  useDeleteConversation: () => ({ mutateAsync: vi.fn() }),
  useRenameConversation: () => ({ mutateAsync: vi.fn() }),
  useInvalidateConversations: () => vi.fn(),
  useAutoSelectConversation: vi.fn(),
  useTogglePinConversation: () => ({ mutate: togglePinMutate, mutateAsync: vi.fn() }),
}));

vi.mock('../components/ChatBoxOptimized', () => ({
  default: () => <div>Chat box</div>,
}));

vi.mock('../components/MessageSearch', () => ({
  default: () => <div>Search</div>,
}));

describe('Dashboard', () => {
  it('lists conversations and shows chat panel', () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText(/Перший чат/i)).toBeInTheDocument();
    expect(screen.getByText(/Нова розмова/i)).toBeInTheDocument();
    expect(screen.getByText(/Chat box/i)).toBeInTheDocument();
  });

  it('shows toast.error when togglePin fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    togglePinMutate.mockImplementationOnce(
      (_id: unknown, opts?: { onError?: (err: unknown) => void }) => {
        opts?.onError?.({ response: { data: { error: 'Ліміт закріплених розмов' } } });
      }
    );

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByTitle(/Закріпити/i));
    expect(toast.error).toHaveBeenCalledWith('Ліміт закріплених розмов');
    warn.mockRestore();
  });
});
