import React, { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { documentsAPI } from '../services/api';
import { queryKeys } from './queryKeys';
import {
  shouldSelectDocumentOnUpload,
  useChatDocuments,
} from './useChatDocuments';

vi.mock('../services/api', () => ({
  documentsAPI: {
    getAll: vi.fn(),
    getStatuses: vi.fn(),
    upload: vi.fn(),
    delete: vi.fn(),
    retry: vi.fn(),
    reindex: vi.fn(),
  },
}));

vi.mock('react-toastify', () => ({
  toast: { info: vi.fn(), success: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

function createTestContext() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = function Wrapper({ children }: { children: ReactNode }) {
    return React.createElement(
      QueryClientProvider,
      { client },
      children
    );
  };
  return { client, wrapper };
}

function createWrapper() {
  return createTestContext().wrapper;
}

describe('shouldSelectDocumentOnUpload', () => {
  it('selects only ready documents', () => {
    expect(shouldSelectDocumentOnUpload('ready')).toBe(true);
    expect(shouldSelectDocumentOnUpload('pending')).toBe(false);
    expect(shouldSelectDocumentOnUpload('failed')).toBe(false);
    expect(shouldSelectDocumentOnUpload(undefined)).toBe(false);
  });
});

describe('useChatDocuments per-conversation selection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(documentsAPI.getAll).mockResolvedValue({
      data: { items: [], total: 0, limit: 50, offset: 0 },
    } as never);
    vi.mocked(documentsAPI.getStatuses).mockResolvedValue({
      data: { items: [] },
    } as never);
    vi.mocked(documentsAPI.delete).mockResolvedValue({
      data: { success: true },
    } as never);
  });

  it('isolates selectedDocIds across conversation switches', () => {
    const wrapper = createWrapper();
    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId?: string | number | null }) =>
        useChatDocuments(conversationId),
      { initialProps: { conversationId: 1 }, wrapper }
    );

    act(() => {
      result.current.handleToggleDoc(10, true);
    });
    expect(result.current.selectedDocIds).toEqual([10]);

    rerender({ conversationId: 2 });
    expect(result.current.selectedDocIds).toEqual([]);

    act(() => {
      result.current.handleToggleDoc(20, true);
    });
    expect(result.current.selectedDocIds).toEqual([20]);

    rerender({ conversationId: 1 });
    expect(result.current.selectedDocIds).toEqual([10]);
  });

  it('removes deleted document from all conversation selections', async () => {
    const wrapper = createWrapper();
    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId?: string | number | null }) =>
        useChatDocuments(conversationId),
      { initialProps: { conversationId: 1 }, wrapper }
    );

    act(() => {
      result.current.handleToggleDoc(10, true);
      result.current.handleToggleDoc(11, true);
    });

    rerender({ conversationId: 2 });
    act(() => {
      result.current.handleToggleDoc(10, true);
      result.current.handleToggleDoc(20, true);
    });

    await act(async () => {
      await result.current.handleDeleteDoc(10);
    });

    expect(result.current.selectedDocIds).toEqual([20]);

    rerender({ conversationId: 1 });
    expect(result.current.selectedDocIds).toEqual([11]);
  });

  it('auto-selects pending upload into originating conversation even after switching conversations before poll completes', async () => {
    const { client, wrapper } = createTestContext();
    let serverDocs: Array<Record<string, unknown>> = [];
    vi.mocked(documentsAPI.getAll).mockImplementation(
      async () =>
        ({
          data: { items: serverDocs, total: serverDocs.length, limit: 50, offset: 0 },
        }) as never
    );
    vi.mocked(documentsAPI.upload).mockResolvedValue({
      data: {
        document: { id: 99, filename: 'spec.pdf', status: 'pending' },
      },
    } as never);

    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId?: string | number | null }) =>
        useChatDocuments(conversationId),
      { initialProps: { conversationId: 1 }, wrapper }
    );

    const file = new File(['hello'], 'spec.pdf', { type: 'application/pdf' });
    serverDocs = [{ id: 99, filename: 'spec.pdf', status: 'pending' }];

    await act(async () => {
      await result.current.handleFileUpload({
        target: { files: [file] },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    });

    await waitFor(() => {
      expect(result.current.userDocuments).toHaveLength(1);
    });
    expect(result.current.selectedDocIds).toEqual([]);

    rerender({ conversationId: 2 });
    expect(result.current.selectedDocIds).toEqual([]);

    serverDocs = [
      { id: 99, filename: 'spec.pdf', status: 'ready', has_embeddings: true },
    ];
    await act(async () => {
      await client.invalidateQueries({ queryKey: queryKeys.documents });
    });

    await waitFor(() => {
      expect(result.current.userDocuments[0]?.status).toBe('ready');
    });

    expect(result.current.selectedDocIds).toEqual([]);

    rerender({ conversationId: 1 });
    expect(result.current.selectedDocIds).toEqual([99]);
  });

  it('migrates draft selections and pending uploads when a new conversation id is assigned', async () => {
    const { client, wrapper } = createTestContext();
    let serverDocs: Array<Record<string, unknown>> = [];
    vi.mocked(documentsAPI.getAll).mockImplementation(
      async () =>
        ({
          data: { items: serverDocs, total: serverDocs.length, limit: 50, offset: 0 },
        }) as never
    );
    vi.mocked(documentsAPI.upload).mockResolvedValue({
      data: {
        document: { id: 77, filename: 'draft.txt', status: 'pending' },
      },
    } as never);

    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId?: string | number | null }) =>
        useChatDocuments(conversationId),
      { initialProps: { conversationId: null as string | number | null }, wrapper }
    );

    act(() => {
      result.current.handleToggleDoc(5, true);
    });
    expect(result.current.selectedDocIds).toEqual([5]);

    const file = new File(['draft'], 'draft.txt', { type: 'text/plain' });
    serverDocs = [{ id: 77, filename: 'draft.txt', status: 'pending' }];
    await act(async () => {
      await result.current.handleFileUpload({
        target: { files: [file] },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    });
    await waitFor(() => {
      expect(result.current.userDocuments).toHaveLength(1);
    });

    rerender({ conversationId: 42 });
    await waitFor(() => {
      expect(result.current.selectedDocIds).toEqual([5]);
    });

    serverDocs = [
      { id: 77, filename: 'draft.txt', status: 'ready', has_embeddings: true },
    ];
    await act(async () => {
      await client.invalidateQueries({ queryKey: queryKeys.documents });
    });
    await waitFor(() => {
      expect(result.current.selectedDocIds).toEqual([5, 77]);
    });

    rerender({ conversationId: null });
    expect(result.current.selectedDocIds).toEqual([]);
  });

  it('catches delete error cleanly and displays backend message via toast.error', async () => {
    const { toast } = await import('react-toastify');
    vi.mocked(documentsAPI.getAll).mockResolvedValue({
      data: { documents: [{ id: 10, filename: 'doc.txt', status: 'ready' }], total: 1 },
    } as never);
    vi.mocked(documentsAPI.delete).mockRejectedValueOnce({
      response: { data: { error: 'Немає прав на видалення' } },
    });

    const { wrapper } = createTestContext();
    const { result } = renderHook(() => useChatDocuments(1), { wrapper });

    await act(async () => {
      await expect(result.current.handleDeleteDoc(10)).resolves.toBeUndefined();
    });

    expect(toast.error).toHaveBeenCalledWith('Немає прав на видалення');
  });
});
