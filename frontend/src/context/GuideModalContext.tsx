import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import SystemGuideModal from '../components/system/SystemGuideModal';
import { useAuth } from './AuthContext';
import { useSystemKnowledge } from '../hooks/useSystemKnowledge';
import type { AdvisoryTip, SystemKnowledgeQueryParams } from '../types/api';

type GuideRegistration = {
  params?: SystemKnowledgeQueryParams;
  onAskPrompt?: (prompt: string) => void;
  onFocusInput?: () => void;
  onOpenDocuments?: () => void;
  onOpenPrompts?: () => void;
};

type GuideModalValue = {
  open: () => void;
  close: () => void;
  warningCount: number;
  register: (next: GuideRegistration) => () => void;
};

const GuideModalContext = createContext<GuideModalValue>({
  open: () => {},
  close: () => {},
  warningCount: 0,
  register: () => () => {},
});

export function useGuideModal(): GuideModalValue {
  return useContext(GuideModalContext);
}

type PendingEntry<T> = { value: T; expiresAt: number };
const PENDING_TTL_MS = 5000;

/** One system guide for the shell. Chat registers live params and actions. */
export function GuideModalProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { isAuthenticated, authReady } = useAuth();
  const [show, setShow] = useState(false);
  const [live, setLive] = useState<GuideRegistration>({});
  const pendingPromptRef = useRef<PendingEntry<string> | null>(null);
  const pendingActionRef = useRef<PendingEntry<'open_documents' | 'open_prompts'> | null>(null);
  const { data, isLoading, isError, refetch } = useSystemKnowledge(
    live.params,
    isAuthenticated && authReady
  );

  const register = useCallback((next: GuideRegistration) => {
    setLive(next);
    const now = Date.now();

    const pendingPrompt = pendingPromptRef.current;
    pendingPromptRef.current = null;
    if (pendingPrompt && now <= pendingPrompt.expiresAt && next.onAskPrompt) {
      const askFn = next.onAskPrompt;
      queueMicrotask(() => askFn(pendingPrompt.value));
    }

    const pendingAction = pendingActionRef.current;
    pendingActionRef.current = null;
    if (pendingAction && now <= pendingAction.expiresAt) {
      if (pendingAction.value === 'open_documents' && next.onOpenDocuments) {
        const openDocsFn = next.onOpenDocuments;
        queueMicrotask(() => openDocsFn());
      } else if (pendingAction.value === 'open_prompts' && next.onOpenPrompts) {
        const openPromptsFn = next.onOpenPrompts;
        queueMicrotask(() => openPromptsFn());
      }
    }

    return () => setLive({});
  }, []);

  const onAction = useCallback(
    (tip: AdvisoryTip) => {
      if (tip.actionType === 'navigate_settings') {
        navigate(tip.actionTarget || '/settings');
        return;
      }
      if (tip.actionType === 'open_documents') {
        if (live.onOpenDocuments) {
          live.onOpenDocuments();
        } else {
          pendingActionRef.current = {
            value: 'open_documents',
            expiresAt: Date.now() + PENDING_TTL_MS,
          };
          navigate('/dashboard');
        }
        return;
      }
      if (tip.actionType === 'open_prompts') {
        if (live.onOpenPrompts) {
          live.onOpenPrompts();
        } else {
          pendingActionRef.current = {
            value: 'open_prompts',
            expiresAt: Date.now() + PENDING_TTL_MS,
          };
          navigate('/dashboard');
        }
        return;
      }
      if (tip.actionType === 'ask_ai' && tip.suggestedPrompt) {
        if (live.onAskPrompt) {
          live.onAskPrompt(tip.suggestedPrompt);
        } else {
          pendingPromptRef.current = {
            value: tip.suggestedPrompt,
            expiresAt: Date.now() + PENDING_TTL_MS,
          };
          navigate('/dashboard');
        }
      }
    },
    [live, navigate]
  );

  const warningCount =
    data?.advisories.filter((item) => item.severity === 'warning').length ?? 0;

  const value = useMemo(
    () => ({
      open: () => setShow(true),
      close: () => setShow(false),
      warningCount,
      register,
    }),
    [register, warningCount]
  );

  return (
    <GuideModalContext.Provider value={value}>
      {children}
      <SystemGuideModal
        show={show}
        onHide={() => setShow(false)}
        knowledge={data}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        onAction={onAction}
        onAfterAskPrompt={() => live.onFocusInput?.()}
        onAskPrompt={(prompt) => {
          if (live.onAskPrompt) {
            live.onAskPrompt(prompt);
          } else {
            pendingPromptRef.current = {
              value: prompt,
              expiresAt: Date.now() + PENDING_TTL_MS,
            };
            navigate('/dashboard');
          }
        }}
      />
    </GuideModalContext.Provider>
  );
}
