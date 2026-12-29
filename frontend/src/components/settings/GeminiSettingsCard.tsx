import React, { useState } from 'react';
import { Card, Form, Button, Badge } from 'react-bootstrap';
import { useI18n } from '../../i18n/I18nContext';

export type GeminiSettingsCardProps = {
  hasKey: boolean;
  saving?: boolean;
  onSaveKey: (key: string) => Promise<void> | void;
  onClearKey: () => Promise<void> | void;
};

export default function GeminiSettingsCard({
  hasKey,
  saving = false,
  onSaveKey,
  onClearKey,
}: GeminiSettingsCardProps) {
  const { t } = useI18n();
  const [keyInput, setKeyInput] = useState('');

  const handleSubmit = async (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const trimmed = keyInput.trim();
    if (trimmed) {
      try {
        await onSaveKey(trimmed);
        setKeyInput('');
      } catch (err: unknown) {
        // Keep key in input on failure so user does not have to re-enter it
        console.warn('Failed to save Gemini API key:', err);
      }
    }
  };

  const handleClear = async () => {
    try {
      await onClearKey();
    } catch (err: unknown) {
      console.warn('Failed to clear Gemini API key:', err);
    }
  };

  return (
    <Card className="bg-dark text-light border-secondary mb-4 shadow-sm">
      <Card.Header className="d-flex justify-content-between align-items-center border-secondary">
        <h5 className="mb-0">✨ Google Gemini API Key</h5>
        <Badge bg={hasKey ? 'success' : 'warning'} className="text-dark">
          {hasKey ? t('settingsUi.keys.geminiConfigured') : t('settingsUi.keys.geminiNotSet')}
        </Badge>
      </Card.Header>
      <Card.Body>
        <p className="text-muted small">
          {t('settingsUi.keys.geminiHintPrefix')}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="text-info"
          >
            Google AI Studio
          </a>
          {t('settingsUi.keys.geminiHintSuffix')}
        </p>

        <div>
          <Form.Group className="mb-3">
            <Form.Control
              type="password"
              aria-label={t('settingsUi.keys.geminiInputAria')}
              placeholder={t('settingsUi.keys.geminiPlaceholder')}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              disabled={saving}
              className="bg-dark text-light border-secondary"
            />
          </Form.Group>
          <div className="d-flex gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={saving || !keyInput.trim()}
              onClick={handleSubmit}
            >
              {saving ? t('settingsUi.keys.saving') : t('settingsUi.keys.saveKey')}
            </Button>
            {hasKey && (
              <Button
                type="button"
                variant="outline-danger"
                disabled={saving}
                onClick={() => void handleClear()}
              >
                {t('settingsUi.keys.deleteKey')}
              </Button>
            )}
          </div>
        </div>
      </Card.Body>
    </Card>
  );
}
