import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { AxiosError } from 'axios';
import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { chatAPI } from '../services/api';
import { isSessionExpiredError } from '../services/api/authRefresh';
import { isAbortError, isSseStreamError } from '../services/sseParse';
import type { Message, ToolTraceEntry } from '../types/api';
import { queryKeys } from './queryKeys';
import { translateCurrent } from '../i18n/messages';
import {
  appendOrReplaceAssistant,
  buildFallbackAssistantMessage,
  invalidateChatQueries,
  mapChatError,
  type SendOptions,
} from './chatStreamHelpers';
import { upsertStreamingAssistantMessage } from './toolTraceReducer';

export type HandleChatStreamErrorParams = {
  err: unknown;
  rafRef: MutableRefObject<number | null>;
  mountedRef: MutableRefObject<boolean>;
  pendingTextRef: MutableRefObject<string>;
  toolTraceRef: MutableRefObject<ToolTraceEntry[]>;
  currentStreamText: string;
  receivedStreamByte: boolean;
  conversationId: string | number | null | undefined;
  activeConversationId: string | number | null | undefined;
  inFlightAssistantIndex: number | undefined;
  userContent: string;
  selectedModel: string;
  selectedProvider: string;
  requestOptions: Record<string, unknown>;
  opts: SendOptions;
  queryClient: QueryClient;
  setMessages: Dispatch<SetStateAction<Message[]>>;
  setStreamedText: Dispatch<SetStateAction<string>>;
  setError: Dispatch<SetStateAction<string | null>>;
  onNewMessage?: (conversationId?: string | number) => void;
};

/**
 * Handles errors thrown during SSE streaming (abort, auth expiry, SSE error,
 * mid-stream failure, or pre-byte fallback to POST /chat/send).
 * Returns true if the non-streaming fallback succeeded.
 */
export async function handleChatStreamError({
  err,
  rafRef,
  mountedRef,
  pendingTextRef,
  toolTraceRef,
  currentStreamText,
  receivedStreamByte,
  conversationId,
  activeConversationId,
  inFlightAssistantIndex,
  userContent,
  selectedModel,
  selectedProvider,
  requestOptions,
  opts,
  queryClient,
  setMessages,
  setStreamedText,
  setError,
  onNewMessage,
}: HandleChatStreamErrorParams): Promise<boolean> {
  if (isAbortError(err)) {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const partial = pendingTextRef.current || currentStreamText;
    const applyAbortMessages = (prev: Message[]): Message[] => {
      const withUser =
        !opts.skipOptimisticUser &&
        !prev.some((m) => m.role === 'user' && m.content === userContent)
          ? [
              ...prev,
              {
                role: 'user' as const,
                content: userContent,
                created_at: new Date().toISOString(),
              },
            ]
          : prev;
      return upsertStreamingAssistantMessage(
        withUser,
        inFlightAssistantIndex ?? null,
        partial,
        toolTraceRef.current
      ).messages;
    };
    if (!conversationId && activeConversationId != null) {
      void queryClient.cancelQueries({
        queryKey: queryKeys.history(activeConversationId),
      });
      queryClient.setQueryData<Message[]>(
        queryKeys.history(activeConversationId),
        (prev) => applyAbortMessages(prev ?? [])
      );
    }
    if (mountedRef.current) {
      setMessages((prev) => applyAbortMessages(prev));
      setStreamedText('');
      toast.info(translateCurrent('hooksUi.stream.generationStopped'));
    }
    return false;
  }

  if (isSessionExpiredError(err)) {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mountedRef.current) {
      setStreamedText('');
      setError(err.message);
    }
    return false;
  }

  if (isSseStreamError(err)) {
    if (mountedRef.current) {
      setError(mapChatError(err.message));
    }
    return false;
  }

  if (receivedStreamByte) {
    if (mountedRef.current) {
      setError(mapChatError(err instanceof Error ? err.message : String(err)));
    }
    return false;
  }

  console.warn('Stream failed before any byte, falling back to /send:', err);
  try {
    const response = await chatAPI.sendMessage(
      conversationId,
      userContent,
      selectedModel,
      selectedProvider,
      requestOptions
    );
    const assistantMsg = buildFallbackAssistantMessage(response.data);
    if (mountedRef.current) {
      setMessages((prev) =>
        appendOrReplaceAssistant(
          prev,
          assistantMsg,
          inFlightAssistantIndex ?? opts.replaceAssistantIndex
        )
      );
      if (onNewMessage) onNewMessage(response.data.conversationId);
    }
    invalidateChatQueries(
      queryClient,
      response.data.conversationId,
      conversationId
    );
    return true;
  } catch (fallbackErr: unknown) {
    const ax = fallbackErr as AxiosError<{ error?: string }>;
    const msg =
      ax.response?.data?.error ||
      (fallbackErr instanceof Error
        ? fallbackErr.message
        : String(fallbackErr));
    if (mountedRef.current) {
      setError(mapChatError(msg));
    }
    return false;
  }
}
