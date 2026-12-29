/**
 * Chat message list with streaming bubble and typing indicator.
 * Tokens stay in the streaming bubble until the turn commits them.
 */
import React, { useMemo } from 'react';
import { Spinner, Badge } from 'react-bootstrap';
import type { Artifact } from '../../types/api';
import VirtualFrame from '../VirtualFrame';
import MessageItem, { type ChatMessageView } from './MessageItem';
import StreamingMarkdown from './StreamingMarkdown';
import { useI18n } from '../../i18n/I18nContext';

export type MessageListProps = {
  messages: ChatMessageView[];
  loading: boolean;
  streaming: boolean;
  streamedText: string;
  speakingIdx: number | null;
  onSpeak: (content: string, idx: number) => void;
  onCopy: (content: string) => void;
  onRegenerate?: (assistantIdx: number) => void;
  onSwitchBranch?: (assistantIdx: number, branchIdx: number) => void;
  onOpenArtifact?: (artifact: Artifact) => void;
};

function StreamingBubble({ text }: { text: string }) {
  const { t } = useI18n();
  return (
    <div className="message-bubble assistant" role="status" aria-live="polite">
      <div className="message-header">
        <span>{t('chat.message.assistantLabel')}</span>
        <Badge bg="primary" className="ms-2">
          {t('chat.message.streamingEllipsis')}
        </Badge>
      </div>
      <div className="markdown-content">
        {text ? <StreamingMarkdown text={text} /> : <div className="typing-indicator" />}
      </div>
    </div>
  );
}

type MessageListContext = { streaming: boolean; streamedText: string };

function MessageListFooter({ context }: { context?: MessageListContext }) {
  return context?.streaming ? <StreamingBubble text={context.streamedText} /> : null;
}

const MESSAGE_LIST_COMPONENTS = { Footer: MessageListFooter };

const MessageList = React.memo(function MessageList({
  messages,
  loading,
  streaming,
  streamedText,
  speakingIdx,
  onSpeak,
  onCopy,
  onRegenerate,
  onSwitchBranch,
  onOpenArtifact,
}: MessageListProps) {
  const { t } = useI18n();
  const listContext = useMemo<MessageListContext>(
    () => ({ streaming, streamedText }),
    [streaming, streamedText]
  );

  if (loading && messages.length === 0) {
    return (
      <div
        className="messages-list flex-grow-1 mb-3 d-flex align-items-center justify-content-center"
        role="status"
        aria-busy="true"
      >
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="text-muted mt-2">{t('chat.message.loadingConversation')}</p>
        </div>
      </div>
    );
  }

  if (messages.length === 0 && !streaming) {
    return (
      <div className="messages-list flex-grow-1 mb-3 d-flex align-items-center justify-content-center">
        <div className="text-center py-5 text-muted">
          <h4>{t('chat.message.welcomeTitle')}</h4>
          <p>{t('chat.message.welcomeBody')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="messages-list flex-grow-1 mb-3">
      <VirtualFrame
        data={messages}
        alignToBottom
        initialTopMostItemIndex={Math.max(0, messages.length - 1)}
        followOutput={(atBottom) => (atBottom ? 'auto' : false)}
        itemContent={(idx, msg) => (
          <MessageItem
            msg={msg}
            idx={idx}
            isSpeaking={speakingIdx === idx}
            onSpeak={onSpeak}
            onCopy={onCopy}
            onRegenerate={onRegenerate}
            onSwitchBranch={onSwitchBranch}
            onOpenArtifact={onOpenArtifact}
            streaming={streaming}
            announce={!streaming && idx === messages.length - 1 && msg.role === 'assistant'}
          />
        )}
        context={listContext}
        components={MESSAGE_LIST_COMPONENTS}
      />
    </div>
  );
});

MessageList.displayName = 'MessageList';

export default MessageList;
