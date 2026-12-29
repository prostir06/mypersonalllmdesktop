/**
 * RAG documents list / upload / selection — paginated list in React Query.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import type { AxiosError } from 'axios';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { documentsAPI } from '../services/api';
import { queryKeys } from './queryKeys';
import { nextListOffset } from '../utils/listPagination';
import { translateCurrent } from '../i18n/messages';
import {
  applyDocumentStatuses,
  pendingDocumentIds,
} from '../utils/documentStatus';
import type { DocumentRecord, PaginatedList } from '../types/api';

const PAGE_SIZE = 50;

/** Auto-select after upload only when already ready (pending waits for poll). */
export function shouldSelectDocumentOnUpload(
  status?: string | null
): boolean {
  return status === 'ready';
}

export function useChatDocuments(conversationId?: string | number | null) {
  const queryClient = useQueryClient();
  const convKey = conversationId != null ? String(conversationId) : '__draft__';
  const [selectedByConv, setSelectedByConv] = useState<
    Record<string, Array<string | number>>
  >({});
  const selectedDocIds = useMemo(
    () => selectedByConv[convKey] ?? [],
    [selectedByConv, convKey]
  );
  const convKeyRef = useRef(convKey);
  const prevConvKeyRef = useRef(convKey);
  useEffect(() => {
    const prevKey = prevConvKeyRef.current;
    prevConvKeyRef.current = convKey;
    convKeyRef.current = convKey;
    if (prevKey === '__draft__' && convKey !== '__draft__') {
      setSelectedByConv((all) => {
        const draftIds = all.__draft__;
        if (!draftIds?.length) return all;
        const existing = all[convKey] ?? [];
        const merged = [
          ...existing,
          ...draftIds.filter((id) => !existing.includes(id)),
        ];
        const next = { ...all, [convKey]: merged };
        delete next.__draft__;
        return next;
      });
      for (const [docId, targetKey] of originConvByDocIdRef.current.entries()) {
        if (targetKey === '__draft__') {
          originConvByDocIdRef.current.set(docId, convKey);
        }
      }
    }
  }, [convKey]);

  const addDocToConv = useCallback(
    (targetConvKey: string, docId: string | number) => {
      setSelectedByConv((all) => {
        const current = all[targetConvKey] ?? [];
        if (current.includes(docId)) return all;
        return { ...all, [targetConvKey]: [...current, docId] };
      });
    },
    []
  );

  const setSelectedDocIds = useCallback(
    (updater: (prev: Array<string | number>) => Array<string | number>) => {
      setSelectedByConv((all) => {
        const current = all[convKey] ?? [];
        return { ...all, [convKey]: updater(current) };
      });
    },
    [convKey]
  );

  const [showDocModal, setShowDocModal] = useState(false);
  const [retryingDocId, setRetryingDocId] = useState<string | number | null>(
    null
  );
  const [reindexingDocId, setReindexingDocId] = useState<string | number | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusByIdRef = useRef<Map<string | number, string>>(new Map());
  const originConvByDocIdRef = useRef<Map<string | number, string>>(new Map());

  const documentsQuery = useInfiniteQuery({
    queryKey: queryKeys.documents,
    queryFn: async ({ pageParam }) => {
      const res = await documentsAPI.getAll({
        limit: PAGE_SIZE,
        offset: pageParam,
      });
      return res.data;
    },
    initialPageParam: 0,
    getNextPageParam: (last) => nextListOffset(last),
    staleTime: 1000 * 60,
  });

  const userDocuments = useMemo(
    () => documentsQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [documentsQuery.data]
  );
  const pendingIds = useMemo(
    () => pendingDocumentIds(userDocuments),
    [userDocuments]
  );

  const statusQuery = useQuery({
    queryKey: [...queryKeys.documentStatuses, pendingIds.join(',')],
    enabled: pendingIds.length > 0,
    refetchInterval: pendingIds.length > 0 ? 1500 : false,
    queryFn: async () => {
      const res = await documentsAPI.getStatuses(pendingIds);
      return res.data.items;
    },
  });

  useEffect(() => {
    const updates = statusQuery.data;
    if (!updates?.length) return;
    queryClient.setQueryData<InfiniteData<PaginatedList<DocumentRecord>>>(
      queryKeys.documents,
      (current) => {
        if (!current) return current;
        let changed = false;
        const pages = current.pages.map((page) => {
          const merged = applyDocumentStatuses(page.items, updates);
          if (!merged.changed) return page;
          changed = true;
          return { ...page, items: merged.items };
        });
        return changed ? { ...current, pages } : current;
      }
    );
  }, [queryClient, statusQuery.data, statusQuery.dataUpdatedAt]);

  useEffect(() => {
    for (const doc of userDocuments) {
      const status = String(doc.status || 'ready');
      const prev = statusByIdRef.current.get(doc.id);
      if (prev === 'pending' && status === 'ready') {
        toast.success(
          translateCurrent('hooksUi.documents.readyForRag', {
            name: doc.filename || String(doc.id),
          })
        );
        if (doc.has_embeddings === false) {
          toast.warn(translateCurrent('hooksUi.documents.indexedWithoutEmbeddings'));
        }
        const targetKey =
          originConvByDocIdRef.current.get(doc.id) ?? convKeyRef.current;
        originConvByDocIdRef.current.delete(doc.id);
        addDocToConv(targetKey, doc.id);
      } else if (prev === 'pending' && status === 'failed') {
        originConvByDocIdRef.current.delete(doc.id);
        toast.error(
          doc.failure_reason ||
            translateCurrent('hooksUi.documents.indexingFailed', {
              name: doc.filename || String(doc.id),
            })
        );
      }
      statusByIdRef.current.set(doc.id, status);
    }
  }, [userDocuments, addDocToConv]);

  const invalidateDocs = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.documents });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.systemKnowledgeAll,
    });
  }, [queryClient]);

  const uploadMutation = useMutation({
    mutationFn: async ({
      file,
      originConvKey,
    }: {
      file: File;
      originConvKey: string;
    }) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await documentsAPI.upload(formData);
      return { fileName: file.name, originConvKey, ...res.data };
    },
    onSuccess: (data) => {
      toast.info(
        translateCurrent('hooksUi.documents.acceptedBackground', {
          name: data.fileName,
        })
      );
      if (data.document?.id) {
        const status = String(data.document.status || 'pending');
        statusByIdRef.current.set(data.document.id, status);
        // Select only when already ready; pending waits for poll toast above.
        if (shouldSelectDocumentOnUpload(data.document.status)) {
          addDocToConv(data.originConvKey, data.document.id);
        } else {
          originConvByDocIdRef.current.set(
            data.document.id,
            data.originConvKey
          );
        }
      }
      invalidateDocs();
    },
    onError: (err: unknown) => {
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || translateCurrent('hooksUi.documents.uploadError'));
    },
    onSettled: () => {
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (docId: string | number) => {
      await documentsAPI.delete(docId);
      return docId;
    },
    onSuccess: (docId) => {
      setSelectedByConv((all) => {
        const next: Record<string, Array<string | number>> = {};
        for (const [key, ids] of Object.entries(all)) {
          next[key] = ids.filter((id) => id !== docId);
        }
        return next;
      });
      statusByIdRef.current.delete(docId);
      originConvByDocIdRef.current.delete(docId);
      invalidateDocs();
      toast.info(translateCurrent('hooksUi.documents.deletedInfo'));
    },
    onError: (err: unknown) => {
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || translateCurrent('hooksUi.documents.deleteError'));
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (docId: string | number) => {
      setRetryingDocId(docId);
      const res = await documentsAPI.retry(docId);
      return { docId, ...res.data };
    },
    onSuccess: (data) => {
      toast.info(translateCurrent('hooksUi.documents.requeueInfo'));
      if (data.document?.id) {
        statusByIdRef.current.set(
          data.document.id,
          String(data.document.status || 'pending')
        );
      }
      invalidateDocs();
    },
    onError: (err: unknown) => {
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || translateCurrent('hooksUi.documents.retryError'));
    },
    onSettled: () => {
      setRetryingDocId(null);
    },
  });

  const reindexMutation = useMutation({
    mutationFn: async (docId: string | number) => {
      setReindexingDocId(docId);
      const res = await documentsAPI.reindex(docId);
      return { docId, ...res.data };
    },
    onSuccess: (data) => {
      toast.success(translateCurrent('hooksUi.documents.embeddingsUpdated'));
      invalidateDocs();
      if (data.document?.id) {
        statusByIdRef.current.set(
          data.document.id,
          String(data.document.status || 'ready')
        );
      }
    },
    onError: (err: unknown) => {
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || translateCurrent('hooksUi.documents.reindexError'));
    },
    onSettled: () => {
      setReindexingDocId(null);
    },
  });

  const handleFileUpload = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await uploadMutation.mutateAsync({ file, originConvKey: convKey });
      } catch {
        // Помилку вже показано в onError мутації
      }
    },
    [convKey, uploadMutation]
  );

  const handleToggleDoc = useCallback(
    (docId: string | number, checked: boolean) => {
      setSelectedDocIds((prev) =>
        checked
          ? prev.includes(docId)
            ? prev
            : [...prev, docId]
          : prev.filter((id) => id !== docId)
      );
    },
    [setSelectedDocIds]
  );

  const handleDeleteDoc = useCallback(
    async (docId: string | number) => {
      try {
        await deleteMutation.mutateAsync(docId);
      } catch {
        // Помилку вже показано в onError мутації
      }
    },
    [deleteMutation]
  );

  const handleRetryDoc = useCallback(
    async (docId: string | number) => {
      try {
        await retryMutation.mutateAsync(docId);
      } catch {
        // Помилку вже показано в onError мутації
      }
    },
    [retryMutation]
  );

  const handleReindexDoc = useCallback(
    async (docId: string | number) => {
      try {
        await reindexMutation.mutateAsync(docId);
      } catch {
        // Помилку вже показано в onError мутації
      }
    },
    [reindexMutation]
  );

  const { fetchNextPage } = documentsQuery;
  const loadMoreDocuments = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  return {
    userDocuments,
    selectedDocIds,
    showDocModal,
    setShowDocModal,
    uploadingDoc: uploadMutation.isPending,
    retryingDocId,
    reindexingDocId,
    fileInputRef,
    handleFileUpload,
    handleToggleDoc,
    handleDeleteDoc,
    handleRetryDoc,
    handleReindexDoc,
    hasMoreDocuments: Boolean(documentsQuery.hasNextPage),
    loadMoreDocuments,
    loadingMoreDocuments: documentsQuery.isFetchingNextPage,
  };
}
