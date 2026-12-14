/**
 * Chat toolbar: provider, model, prompts, RAG, export.
 */
import React, { type ChangeEvent, useState } from 'react';
import { Form, Button, Dropdown } from 'react-bootstrap';
import { useChatSession } from '../../context/ChatSessionContext';
import { useI18n } from '../../i18n/I18nContext';
import MemoryPanel from './MemoryPanel';

export type ModelSelectOption = { value: string; label: string };

export type ChatControlsProps = {
  selectedProvider?: string;
  onProviderChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  selectedModel?: string;
  onModelChange?: (value: string) => void;
  availableModels?: ModelSelectOption[];
  selectedDocIds?: Array<string | number>;
  onShowDocModal?: () => void;
  streaming: boolean;
  onShowPromptModal: () => void;
  onExportChat: () => void;
  onExportPdf: () => void;
  messagesCount: number;
  conversationId?: string | number | null;
  webSearchEnabled?: boolean;
  onToggleWebSearch?: () => void;
  toolsEnabled?: boolean;
  onToggleTools?: () => void;
  toolsSupported?: boolean;
};

const ChatControls = React.memo(function ChatControls(props: ChatControlsProps) {
  const { t } = useI18n();
  const session = useChatSession();
  const selectedProvider = session?.model.selectedProvider ?? props.selectedProvider ?? 'openai';
  const onProviderChange = session?.model.handleProviderChange ?? props.onProviderChange ?? (() => {});
  const selectedModel = session?.model.activeModel ?? props.selectedModel ?? '';
  const onModelChange = session?.model.setSelectedModel ?? props.onModelChange ?? (() => {});
  const availableModels = session?.model.availableModels ?? props.availableModels ?? [];
  const selectedDocIds = session?.documents.selectedDocIds ?? props.selectedDocIds ?? [];
  const onShowDocModal = session
    ? () => session.documents.setShowDocModal(true)
    : props.onShowDocModal ?? (() => {});
  const {
    streaming,
    onShowPromptModal,
    onExportChat,
    onExportPdf,
    messagesCount,
    conversationId,
    webSearchEnabled,
    onToggleWebSearch,
    toolsEnabled,
    onToggleTools,
    toolsSupported,
  } = props;
  const [showMemoryPanel, setShowMemoryPanel] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom border-secondary border-opacity-25">
        <div className="d-flex align-items-center gap-2">
          <div className="d-flex align-items-center gap-2" data-tour="model-selector">
          <Form.Select
            size="sm"
            value={selectedProvider}
            onChange={onProviderChange}
            disabled={streaming}
            aria-label={t('toolbar.provider')}
            className="bg-dark text-light border-secondary shadow-none"
            style={{ width: 'auto' }}
          >
            <option value="openai">{t('toolbar.providerOpenai')}</option>
            <option value="anthropic">{t('toolbar.providerAnthropic')}</option>
            <option value="gemini">{t('toolbar.providerGemini')}</option>
            <option value="ollama">{t('toolbar.providerOllama')}</option>
          </Form.Select>

          <Form.Select
            size="sm"
            value={selectedModel}
            onChange={(e) => onModelChange(e.target.value)}
            disabled={streaming}
            aria-label={t('toolbar.model')}
            className="bg-dark text-light border-secondary shadow-none"
            style={{ width: 'auto' }}
          >
            {availableModels.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Form.Select>
          </div>

          <Button
            variant="outline-secondary"
            size="sm"
            className="d-md-none"
            aria-expanded={actionsOpen}
            aria-controls="chat-toolbar-actions"
            onClick={() => setActionsOpen((open) => !open)}
          >
            {t('toolbar.actions')}
          </Button>
          <div
            id="chat-toolbar-actions"
            className={`chat-toolbar-actions d-flex flex-wrap align-items-center gap-2${actionsOpen ? ' is-open' : ''}`}
          >
          <Button
            variant="outline-info"
            size="sm"
            onClick={onShowPromptModal}
            title={t('toolbar.rolesTitle')}
            className="d-flex align-items-center gap-1"
          >
            💡 {t('toolbar.roles')}
          </Button>

          <Button
            variant={selectedDocIds.length > 0 ? 'success' : 'outline-secondary'}
            size="sm"
            onClick={onShowDocModal}
            title={t('toolbar.docsTitle')}
            className="d-flex align-items-center gap-1"
          >
            📎{' '}
            {selectedDocIds.length > 0
              ? t('toolbar.docsCount').replace('{count}', String(selectedDocIds.length))
              : t('toolbar.docs')}
          </Button>

          {onToggleWebSearch && (
            <Button
              variant={webSearchEnabled ? 'primary' : 'outline-secondary'}
              size="sm"
              onClick={onToggleWebSearch}
              disabled={streaming}
              title={webSearchEnabled ? t('toolbar.webSearchOn') : t('toolbar.webSearchOff')}
              aria-label={t('toolbar.webSearch')}
              data-tour="web-search-toggle"
              className="d-flex align-items-center gap-1"
            >
              🌐 {t('toolbar.webSearch')}
              {webSearchEnabled ? (
                <span className="badge bg-light text-dark ms-1">{t('toolbar.badgeOn')}</span>
              ) : null}
            </Button>
          )}

          {onToggleTools && (
            <Button
              variant={toolsEnabled ? 'primary' : 'outline-secondary'}
              size="sm"
              onClick={onToggleTools}
              disabled={streaming || toolsSupported === false}
              title={
                toolsSupported === false
                  ? t('toolbar.toolsUnsupported')
                  : toolsEnabled
                    ? t('toolbar.toolsDisable')
                    : t('toolbar.toolsEnable')
              }
              aria-label={t('toolbar.toolsLabel')}
              data-tour="tools-toggle"
              className="d-flex align-items-center gap-1"
            >
              🛠 {t('toolbar.tools')}
              {toolsSupported === false ? (
                <span className="badge bg-secondary ms-1">{t('toolbar.badgeUnavailable')}</span>
              ) : toolsEnabled ? (
                <span className="badge bg-light text-dark ms-1">{t('toolbar.badgeOn')}</span>
              ) : null}
            </Button>
          )}

          {conversationId != null && (
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => setShowMemoryPanel(true)}
              className="d-flex align-items-center gap-1"
            >
              🧠 {t('toolbar.memory')}
            </Button>
          )}

          {messagesCount > 0 && (
            <Dropdown align="end">
              <Dropdown.Toggle
                variant="outline-secondary"
                size="sm"
                id="chat-export-menu"
              >
                {t('toolbar.export')}
              </Dropdown.Toggle>
              <Dropdown.Menu variant="dark">
                <Dropdown.Item onClick={onExportChat} title={t('toolbar.exportMdTitle')}>
                  💾 {t('toolbar.exportMd')}
                </Dropdown.Item>
                <Dropdown.Item onClick={onExportPdf} title={t('toolbar.exportPdfTitle')}>
                  📕 {t('toolbar.exportPdf')}
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          )}
          </div>
        </div>
      </div>

      {conversationId != null && (
        <MemoryPanel
          show={showMemoryPanel}
          onHide={() => setShowMemoryPanel(false)}
          conversationId={conversationId}
        />
      )}
    </>
  );
});

ChatControls.displayName = 'ChatControls';

export default ChatControls;
