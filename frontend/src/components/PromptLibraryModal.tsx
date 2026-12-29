/**
 * Preset system-prompt roles + user saved/pinned prompts.
 */
import React, { useState } from 'react';
import { Modal, Button, Nav } from 'react-bootstrap';
import PromptPresetsTab from './promptLibrary/PromptPresetsTab';
import PromptMineTab from './promptLibrary/PromptMineTab';
import { useI18n } from '../i18n/I18nContext';

const PromptLibraryModal = ({
  show,
  onHide,
  onSelectPrompt,
  onPromptsChanged,
}: {
  show: boolean;
  onHide: () => void;
  onSelectPrompt: (promptText: string) => Promise<void>;
  onPromptsChanged?: () => void;
}) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<'presets' | 'mine'>('presets');

  return (
    <Modal show={show} onHide={onHide} size="lg" centered className="glass-modal">
      <Modal.Header closeButton className="border-secondary bg-dark text-light">
        <Modal.Title className="fw-bold fs-5 d-flex align-items-center gap-2">
          <span>💡</span> {t('docsPrompts.prompts.modalTitle')}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-dark text-light p-4">
        <Nav variant="tabs" className="mb-3 border-secondary">
          <Nav.Item>
            <Nav.Link
              active={tab === 'presets'}
              onClick={() => setTab('presets')}
              className="text-light"
            >
              {t('docsPrompts.prompts.presetsTab')}
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={tab === 'mine'}
              onClick={() => setTab('mine')}
              className="text-light"
            >
              {t('docsPrompts.prompts.mineTab')}
            </Nav.Link>
          </Nav.Item>
        </Nav>

        {tab === 'presets' && (
          <PromptPresetsTab onSelectPrompt={onSelectPrompt} onHide={onHide} />
        )}
        {tab === 'mine' && (
          <PromptMineTab
            show={show}
            onSelectPrompt={onSelectPrompt}
            onHide={onHide}
            onPromptsChanged={onPromptsChanged}
          />
        )}
      </Modal.Body>
      <Modal.Footer className="border-secondary bg-dark text-light">
        <Button variant="secondary" size="sm" onClick={onHide}>
          {t('docsPrompts.prompts.close')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default PromptLibraryModal;
