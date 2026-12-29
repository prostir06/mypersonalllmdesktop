import React, { useState } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { getPromptPresets } from './promptPresets';
import { useI18n } from '../../i18n/I18nContext';

type Props = {
  onSelectPrompt: (promptText: string) => Promise<void>;
  onHide: () => void;
};

export default function PromptPresetsTab({ onSelectPrompt, onHide }: Props) {
  const { locale, t } = useI18n();
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const presets = getPromptPresets(locale);

  return (
    <>
      <p className="text-muted small mb-3">
        {t('docsPrompts.prompts.presetsHint')}
      </p>
      <Row className="g-3">
        {presets.map((item) => (
          <Col md={6} key={item.id}>
            <button
              type="button"
              className="card bg-dark text-light border-secondary h-100 w-100 p-3 text-start hover-shadow"
              style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
              disabled={applyingId !== null}
              onClick={async () => {
                setApplyingId(item.id);
                try {
                  await onSelectPrompt(item.prompt);
                  onHide();
                } catch (err) {
                  // Caller (ChatBoxModals) already toasted; swallow to keep modal open.
                  console.warn('Preset prompt apply failed:', err);
                } finally {
                  setApplyingId(null);
                }
              }}
            >
              <div className="d-flex justify-content-between align-items-center mb-2 w-100">
                <div className="d-flex align-items-center gap-2">
                  <span style={{ fontSize: '1.5rem' }} aria-hidden="true">{item.icon}</span>
                  <strong className="small">{item.title}</strong>
                </div>
                <Badge bg="primary" className="bg-opacity-25 text-primary small">
                  {item.category}
                </Badge>
              </div>
              <p
                className="text-muted small mb-0"
                style={{ fontSize: '0.8rem', lineHeight: '1.4' }}
              >
                {item.prompt.length > 110
                  ? `${item.prompt.substring(0, 110)}...`
                  : item.prompt}
              </p>
            </button>
          </Col>
        ))}
      </Row>
    </>
  );
}
