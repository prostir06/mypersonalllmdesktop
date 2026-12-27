/**
 * Message composer with STT, vision attach, web search toggle, and stop-while-streaming.
 */
import React, { type FormEvent, type KeyboardEvent } from 'react';
import { Form, Button } from 'react-bootstrap';
import { useChatSession } from '../../context/ChatSessionContext';
import { useI18n } from '../../i18n/I18nContext';
import { modelSupportsVision } from '../../utils/modelSupportsVision';
import type { AttachedImage } from '../../hooks/useChatStream';
import type { ChatAttachmentPayload } from '../../types/api';

export type MessageInputProps = {
  inputMessage: string;
  onInputChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  isListening: boolean;
  onToggleListening: () => void;
  streaming: boolean;
  onStop: () => void;
  attachedImage?: AttachedImage | null;
  onClearImage?: () => void;
  onAttachImage?: () => void;
  chatAttachments?: ChatAttachmentPayload[];
  onRemoveAttachment?: (index: number) => void;
  onAttachFile?: () => void;
  supportsVision: boolean;
  webSearchEnabled?: boolean;
  onToggleWebSearch?: () => void;
  isGeminiProvider?: boolean;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
};

const MessageInput = React.memo(function MessageInput(props: MessageInputProps) {
  const { t } = useI18n();
  const session = useChatSession();
  const inputMessage = props.inputMessage;
  const onInputChange = props.onInputChange;
  const onSubmit = props.onSubmit;
  const isListening = props.isListening;
  const onToggleListening = props.onToggleListening;
  const streaming = props.streaming;
  const onStop = props.onStop;
  const webSearchEnabled = props.webSearchEnabled ?? false;
  const onToggleWebSearch = props.onToggleWebSearch;
  const attachedImage = session?.attachments.attachedImage ?? props.attachedImage;
  const onClearImage = session?.attachments.clearAttachedImage ?? props.onClearImage;
  const onAttachImage = session
    ? () => session.attachments.imageInputRef.current?.click()
    : props.onAttachImage;
  const chatAttachments = session?.attachments.chatAttachments ?? props.chatAttachments ?? [];
  const onRemoveAttachment = session?.attachments.removeAttachment ?? props.onRemoveAttachment ?? (() => {});
  const onAttachFile = session
    ? () => session.attachments.chatFileInputRef.current?.click()
    : props.onAttachFile ?? (() => {});
  const supportsVision = session
    ? modelSupportsVision(session.model.activeModel, session.model.catalogModels)
    : props.supportsVision;
  const isGeminiProvider = session
    ? session.model.selectedProvider === 'gemini'
    : props.isGeminiProvider ?? false;
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.key === 'Process') return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit(e);
    }
  };

  return (
    <div data-tour="message-input">
      {attachedImage && (
        <div
          className="mb-2 d-flex align-items-center gap-2 p-2"
          style={{
            background: 'rgba(99,102,241,0.1)',
            border: '1px solid rgba(99,102,241,0.25)',
          }}
        >
          <img
            src={attachedImage.url}
            alt={t('composer.attachedImageAlt')}
            style={{
              height: 56,
              width: 56,
              objectFit: 'cover',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.15)',
            }}
          />
          <small className="text-muted flex-grow-1">
            {t('composer.attachedImageHint')}
          </small>
          <Button
            variant="link"
            size="sm"
            onClick={onClearImage}
            className="p-0 text-danger text-decoration-none"
            title={t('composer.removeImage')}
            aria-label={t('composer.removeImage')}
          >
            <span aria-hidden="true">✕</span>
          </Button>
        </div>
      )}

      {chatAttachments.length > 0 && (
        <div className="mb-2 d-flex flex-wrap gap-2">
          {chatAttachments.map((a, i) => (
            <div
              key={`${a.filename}-${i}`}
              className="d-flex align-items-center gap-2 px-2 py-1 small"
              style={{
                background: 'rgba(34,197,94,0.1)',
                border: '1px solid rgba(34,197,94,0.25)',
                borderRadius: 8,
              }}
            >
              <span>📄 {a.filename}</span>
              <Button
                variant="link"
                size="sm"
                onClick={() => onRemoveAttachment(i)}
                className="p-0 text-danger text-decoration-none"
                title={t('composer.removeAttachment')}
                aria-label={`${t('composer.removeAttachment')} ${a.filename}`}
              >
                <span aria-hidden="true">✕</span>
              </Button>
            </div>
          ))}
        </div>
      )}

      <Form onSubmit={onSubmit} className="composer-form d-flex flex-wrap gap-2 align-items-end">
        <Form.Control
          ref={props.inputRef}
          as="textarea"
          rows={2}
          placeholder={t('composer.placeholder')}
          value={inputMessage}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label={t('composer.messageLabel')}
          className="composer-textarea bg-dark text-light border-secondary shadow-none"
          style={{ resize: 'none' }}
        />

        <div className="composer-actions d-flex gap-2 align-items-center flex-shrink-0 ms-auto">

        {supportsVision && (
          <Button
            type="button"
            variant={attachedImage ? 'info' : 'outline-info'}
            onClick={onAttachImage}
            disabled={streaming}
            title={t('composer.attachImageTitle')}
            aria-label={t('composer.attachImage')}
            className="py-3 px-3"
          >
            <span aria-hidden="true">🖼️</span>
          </Button>
        )}

        <Button
          type="button"
          variant={chatAttachments.length > 0 ? 'success' : 'outline-success'}
          onClick={onAttachFile}
          disabled={streaming}
          title={t('composer.attachFileTitle')}
          aria-label={t('composer.attachFile')}
            className="py-3 px-3"
        >
          <span aria-hidden="true">📎</span>
        </Button>

        <Button
          type="button"
          variant={webSearchEnabled ? 'primary' : 'outline-secondary'}
          onClick={onToggleWebSearch}
          disabled={streaming || !isGeminiProvider}
          title={
            isGeminiProvider
              ? (webSearchEnabled ? t('composer.webSearchOn') : t('composer.webSearchOff'))
              : t('composer.webSearchGeminiOnly')
          }
          aria-label={t('composer.webSearchToggle')}
          className="py-3 px-3"
        >
          <span aria-hidden="true">🌐</span>
        </Button>

        <Button
          type="button"
          variant={isListening ? 'danger' : 'outline-primary'}
          onClick={onToggleListening}
          disabled={streaming}
          title={isListening ? t('composer.stopRecording') : t('composer.voiceTitle')}
          aria-label={isListening ? t('composer.stopRecording') : t('composer.startVoice')}
          className="py-3 px-3"
        >
          <span aria-hidden="true">{isListening ? '⏹️' : '🎤'}</span>
        </Button>

        {streaming ? (
          <Button
            type="button"
            variant="danger"
            className="px-4 py-3"
            onClick={onStop}
            title={t('composer.stopGeneration')}
            aria-label={t('composer.stopGeneration')}
          >
            {t('composer.stop')}
          </Button>
        ) : (
          <Button
            type="submit"
            className="btn-accent px-4 py-3 d-flex align-items-center gap-2"
            disabled={
              !inputMessage.trim() &&
              chatAttachments.length === 0 &&
              !attachedImage
            }
          >
            <span>{t('composer.send')} <span aria-hidden="true">🚀</span></span>
          </Button>
        )}
        </div>
      </Form>
    </div>
  );
});

MessageInput.displayName = 'MessageInput';

export default MessageInput;
