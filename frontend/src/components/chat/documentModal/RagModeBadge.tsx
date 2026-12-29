import React from 'react';
import { Badge } from 'react-bootstrap';
import { useI18n } from '../../../i18n/I18nContext';

export default function RagModeBadge({
  ragEmbeddingMode = 'fallback',
}: {
  ragEmbeddingMode?: 'openai' | 'ollama' | 'fallback';
}) {
  const { t } = useI18n();
  if (ragEmbeddingMode === 'openai') {
    return (
      <Badge bg="success" className="ms-2">
        RAG: semantic (OpenAI)
      </Badge>
    );
  }
  if (ragEmbeddingMode === 'ollama') {
    return (
      <Badge bg="success" className="ms-2">
        RAG: semantic (Ollama)
      </Badge>
    );
  }
  return (
    <Badge bg="warning" text="dark" className="ms-2">
      {t('docsPrompts.docs.ragFallbackBadge')}
    </Badge>
  );
}
