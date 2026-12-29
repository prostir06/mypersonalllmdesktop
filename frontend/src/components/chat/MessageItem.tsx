/**
 * Single chat message row with lazy-loaded syntax highlighter.
 */
import React, { Suspense, lazy, useMemo, type ComponentPropsWithoutRef } from 'react';
import { Button } from 'react-bootstrap';
import type { Components } from 'react-markdown';
import type { Artifact, RagSource, TokenUsage, ToolTraceEntry } from '../../types/api';
import ToolCallCard from './ToolCallCard';
import ConfirmActionCard from './ConfirmActionCard';
import { parseArtifacts } from '../../utils/artifactParser';
import { copyTextWithToast } from '../../utils/clipboard';
import { MessageSources } from './MessageSources';
import { markdownComponents } from './markdownComponents';
import RichMarkdown from './RichMarkdown';
import { useI18n } from '../../i18n/I18nContext';
import { translateCurrent } from '../../i18n/messages';

const LazyHighlighter = lazy(() => import('./CodeHighlighter'));
const LazyMermaidDiagram = lazy(() => import('./MermaidDiagram'));

type CodeBlockProps = ComponentPropsWithoutRef<'code'> & {
  node?: unknown;
};

const CodeBlock = ({
  node: _node,
  className,
  children,
  ...props
}: CodeBlockProps) => {
  const match = /language-(\w+)/.exec(className || '');
  const lang = match?.[1]?.toLowerCase();
  const rawChildren = String(children ?? '');
  const isBlock = Boolean(match) || rawChildren.includes('\n');
  const codeString = rawChildren.replace(/\n$/, '');

  if (isBlock && lang === 'mermaid') {
    return (
      <Suspense fallback={<pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{codeString}</pre>}>
        <LazyMermaidDiagram code={codeString} showInlineControls />
      </Suspense>
    );
  }

  const handleCopy = () => {
    copyTextWithToast(codeString, translateCurrent('chat.message.codeCopied'));
  };

  if (isBlock) {
    return (
      <div style={{ position: 'relative' }}>
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={handleCopy}
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 1,
            fontSize: '0.7rem',
            padding: '2px 8px',
          }}
        >
          <span aria-hidden="true">📋</span> Copy
        </Button>
        <Suspense
          fallback={
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{codeString}</pre>
          }
        >
          <LazyHighlighter language={match ? match[1] : 'text'} {...props}>
            {codeString}
          </LazyHighlighter>
        </Suspense>
      </div>
    );
  }

  return (
    <code
      className={className}
      style={{
        background: 'rgba(99,102,241,0.15)',
        padding: '2px 6px',
        borderRadius: '4px',
        fontFamily: '"Fira Code", monospace',
        fontSize: '0.88em',
      }}
      {...props}
    >
      {children}
    </code>
  );
};

export const MARKDOWN_COMPONENTS: Components = {
  ...markdownComponents,
  code: CodeBlock,
};

export type ChatMessageView = {
  id?: string | number;
  role: string;
  content: string;
  sources?: RagSource[];
  tokenUsage?: TokenUsage;
  token_usage?: TokenUsage;
  tool_trace?: ToolTraceEntry[];
  toolTrace?: ToolTraceEntry[];
  parent_id?: number;
  branches?: Array<{ id: string | number; content: string; created_at?: string }>;
  branch_index?: number;
};

export type MessageItemProps = {
  msg: ChatMessageView;
  idx: number;
  isSpeaking?: boolean;
  onSpeak: (content: string, idx: number) => void;
  onCopy: (content: string) => void;
  onRegenerate?: (assistantIdx: number) => void;
  onSwitchBranch?: (assistantIdx: number, branchIdx: number) => void;
  onOpenArtifact?: (artifact: Artifact) => void;
  streaming?: boolean;
  announce?: boolean;
};

const MessageItem = React.memo(function MessageItem({
  msg,
  idx,
  isSpeaking = false,
  onSpeak,
  onCopy,
  onRegenerate,
  onSwitchBranch,
  onOpenArtifact,
  streaming = false,
  announce = false,
}: MessageItemProps) {
  const { t } = useI18n();
  const artifactScope = msg.id != null ? String(msg.id) : `m${idx}`;
  const artifacts = useMemo(
    () => (msg.role === 'assistant' ? parseArtifacts(msg.content, artifactScope) : []),
    [artifactScope, msg.role, msg.content]
  );
  const branchCount = msg.branches?.length ?? 0;
  const branchIndex = msg.branch_index ?? 0;
  const [showTokens, setShowTokens] = React.useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem('llm_assistant_show_tokens') !== 'false';
  });

  React.useEffect(() => {
    const handleStorage = () => {
      if (typeof window === 'undefined' || !window.localStorage) return;
      setShowTokens(window.localStorage.getItem('llm_assistant_show_tokens') !== 'false');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const usage = msg.tokenUsage || msg.token_usage;

  return (
    <div className={`message-bubble ${msg.role}`} aria-live={announce ? 'polite' : undefined}>
      <div className="message-header d-flex justify-content-between align-items-center">
        <span>{msg.role === 'user' ? t('chat.message.userLabel') : t('chat.message.assistantLabel')}</span>
        <div className="d-flex align-items-center gap-2">
          {msg.role === 'assistant' && branchCount > 1 && onSwitchBranch && (
            <span className="d-flex align-items-center gap-1 small text-muted">
              <Button
                variant="link"
                size="sm"
                className="p-0 text-muted text-decoration-none"
                disabled={branchIndex <= 0 || streaming}
                onClick={() => onSwitchBranch(idx, branchIndex - 1)}
                title={t('chat.message.prevVersion')}
                aria-label={t('chat.message.prevVersion')}
              >
                <span aria-hidden="true">◀</span>
              </Button>
              <span>
                {branchIndex + 1}/{branchCount}
              </span>
              <Button
                variant="link"
                size="sm"
                className="p-0 text-muted text-decoration-none"
                disabled={branchIndex >= branchCount - 1 || streaming}
                onClick={() => onSwitchBranch(idx, branchIndex + 1)}
                title={t('chat.message.nextVersion')}
                aria-label={t('chat.message.nextVersion')}
              >
                <span aria-hidden="true">▶</span>
              </Button>
            </span>
          )}
          {msg.role === 'assistant' && onRegenerate && (
            <Button
              variant="link"
              size="sm"
              className="p-0 text-muted text-decoration-none"
              onClick={() => onRegenerate(idx)}
              disabled={streaming}
              title={t('chat.message.regenerate')}
              aria-label={t('chat.message.regenerate')}
            >
              <span aria-hidden="true">🔄</span>
            </Button>
          )}
          {msg.role === 'assistant' && (
            <Button
              variant="link"
              size="sm"
              className="p-0 text-muted text-decoration-none"
              onClick={() => onSpeak(msg.content, idx)}
              title={
                isSpeaking
                  ? t('chat.message.stopTts')
                  : t('chat.message.speakTtsTitle')
              }
              aria-label={isSpeaking ? t('chat.message.stopTts') : t('chat.message.speakTtsAria')}
            >
              <span aria-hidden="true">🔊</span>
              {isSpeaking ? t('chat.message.speakingSuffix') : null}
            </Button>
          )}
          <Button
            variant="link"
            size="sm"
            className="p-0 text-muted text-decoration-none ms-1"
            onClick={() => onCopy(msg.content)}
            title={t('chat.message.copyMessage')}
            aria-label={t('chat.message.copyMessage')}
          >
            <span aria-hidden="true">📋</span>
          </Button>
        </div>
      </div>
      <div className="markdown-content">
        {msg.role === 'assistant' && (msg.tool_trace || msg.toolTrace)?.length ? (
          <div className="tool-trace-container mb-2">
            {(msg.tool_trace || msg.toolTrace)!.map((trace, traceIdx) => {
              const isConfirm =
                trace.requiresConfirmation ||
                trace.status === 'pending_confirmation' ||
                trace.category === 'write';

              if (isConfirm) {
                return (
                  <ConfirmActionCard
                    key={trace.pendingActionId || traceIdx}
                    toolTrace={trace}
                  />
                );
              }
              return (
                <ToolCallCard
                  key={traceIdx}
                  toolTrace={trace}
                />
              );
            })}
          </div>
        ) : null}
        <RichMarkdown components={MARKDOWN_COMPONENTS}>{msg.content}</RichMarkdown>
        {msg.role === 'assistant' && msg.sources?.length ? (
          <MessageSources sources={msg.sources} />
        ) : null}
        {msg.role === 'assistant' && artifacts.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mt-2">
            {artifacts.map((art) => (
              <Button
                key={art.id}
                variant="outline-info"
                size="sm"
                className="d-inline-flex align-items-center gap-1 py-1 px-2"
                onClick={() => onOpenArtifact?.(art)}
              >
                <span aria-hidden="true">🎨</span>
                <span>{t('chat.message.viewArtifact', { title: art.title })}</span>
              </Button>
            ))}
          </div>
        )}
        {msg.role === 'assistant' && showTokens && usage && (
          <div
            className="d-inline-flex align-items-center gap-1 text-muted small mt-1 px-2 py-0 border rounded border-secondary"
            style={{ fontSize: '0.75rem', opacity: 0.8 }}
            title={t('chat.message.tokensTooltip', {
              prompt: usage.promptTokens,
              completion: usage.completionTokens,
            })}
          >
            <span>{t('chat.message.tokensCount', { count: usage.totalTokens.toLocaleString() })}</span>
            {usage.estimatedCostUsd !== undefined && usage.estimatedCostUsd > 0 && (
              <>
                <span>•</span>
                <span>
                  ~${usage.estimatedCostUsd < 0.01
                    ? usage.estimatedCostUsd.toFixed(4)
                    : usage.estimatedCostUsd.toFixed(3)}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

MessageItem.displayName = 'MessageItem';

export { CodeBlock };
export default MessageItem;
