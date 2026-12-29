import React from 'react';
import { Form } from 'react-bootstrap';
import { useI18n } from '../../i18n/I18nContext';

export type SystemPromptCardProps = {
  systemPrompt: string;
  onSystemPromptChange: (value: string) => void;
};

export default function SystemPromptCard({
  systemPrompt,
  onSystemPromptChange,
}: SystemPromptCardProps) {
  const { t } = useI18n();
  return (
    <div className="glass-panel p-4 mb-4">
      <h6
        className="fw-semibold mb-3 text-muted text-uppercase"
        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
      >
        {t('settingsUi.general.systemPromptTitle')}
      </h6>
      <Form.Group>
        <Form.Label htmlFor="system-prompt" className="small fw-semibold">
          {t('settingsUi.general.systemPromptLabel')}
        </Form.Label>
        <Form.Control
          id="system-prompt"
          as="textarea"
          rows={4}
          value={systemPrompt}
          onChange={(e) => onSystemPromptChange(e.target.value)}
          placeholder={t('settingsUi.general.systemPromptPlaceholder')}
          className="bg-dark text-light border-secondary shadow-none"
          style={{ resize: 'vertical' }}
        />
        <Form.Text className="text-muted" style={{ fontSize: '0.75rem' }}>
          {t('settingsUi.general.systemPromptHint')}
        </Form.Text>
      </Form.Group>
    </div>
  );
}
