import React from 'react';
import { Alert, Form } from 'react-bootstrap';
import { useI18n } from '../../i18n/I18nContext';

export type EmbeddingProviderPref = 'auto' | 'openai' | 'ollama' | 'fallback';

export type RagStatusCardProps = {
  ragEmbeddingMode?: 'openai' | 'ollama' | 'fallback';
  hasOpenaiKey?: boolean;
  embeddingProvider?: EmbeddingProviderPref;
  onEmbeddingProviderChange?: (provider: EmbeddingProviderPref) => void;
};

export default function RagStatusCard({
  ragEmbeddingMode,
  hasOpenaiKey = false,
  embeddingProvider = 'auto',
  onEmbeddingProviderChange,
}: RagStatusCardProps = {}) {
  const { t } = useI18n();
  return (
    <div className="glass-panel p-4 mb-3">
      <h6
        className="fw-semibold mb-3 text-muted text-uppercase"
        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
      >
        {t('settingsUi.general.ragStatusTitle')}
      </h6>
      {onEmbeddingProviderChange && (
        <Form.Group controlId="settings-embedding-provider" className="mb-3">
          <Form.Label className="small fw-semibold">
            {t('settingsUi.general.embeddingProviderLabel')}
          </Form.Label>
          <Form.Select
            value={embeddingProvider}
            onChange={(e) =>
              onEmbeddingProviderChange(e.target.value as EmbeddingProviderPref)
            }
          >
            <option value="auto">{t('settingsUi.general.embAuto')}</option>
            <option value="openai">{t('settingsUi.general.embOpenai')}</option>
            <option value="ollama">{t('settingsUi.general.embOllama')}</option>
            <option value="fallback">{t('settingsUi.general.embFallback')}</option>
          </Form.Select>
          <Form.Text className="text-muted">
            {t('settingsUi.general.embHint')}
          </Form.Text>
        </Form.Group>
      )}
      {!hasOpenaiKey && ragEmbeddingMode === 'fallback' && (
        <Alert variant="warning" className="small py-2">
          {t('settingsUi.general.ragFallbackWarn')}
        </Alert>
      )}
      {ragEmbeddingMode === 'ollama' && (
        <Alert variant="success" className="small py-2">
          {t('settingsUi.general.ragOllamaOk')}
        </Alert>
      )}
      {ragEmbeddingMode === 'openai' && hasOpenaiKey && (
        <Alert variant="success" className="small py-2">
          {t('settingsUi.general.ragOpenaiOk')}
        </Alert>
      )}
    </div>
  );
}
