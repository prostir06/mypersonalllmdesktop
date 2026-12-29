import React from 'react';
import { Alert, Form } from 'react-bootstrap';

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
  return (
    <div className="glass-panel p-4 mb-3">
      <h6
        className="fw-semibold mb-3 text-muted text-uppercase"
        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
      >
        Статус RAG
      </h6>
      {onEmbeddingProviderChange && (
        <Form.Group controlId="settings-embedding-provider" className="mb-3">
          <Form.Label className="small fw-semibold">
            Провайдер ембедінгів (RAG)
          </Form.Label>
          <Form.Select
            value={embeddingProvider}
            onChange={(e) =>
              onEmbeddingProviderChange(e.target.value as EmbeddingProviderPref)
            }
          >
            <option value="auto">Авто (OpenAI або Ollama за провайдером)</option>
            <option value="openai">OpenAI (text-embedding-3-small)</option>
            <option value="ollama">Ollama (локально nomic-embed-text)</option>
            <option value="fallback">Лише пошук по тексту (FTS)</option>
          </Form.Select>
          <Form.Text className="text-muted">
            Дозволяє індексувати документи локально через Ollama навіть під час роботи з Claude або Gemini.
          </Form.Text>
        </Form.Group>
      )}
      {!hasOpenaiKey && ragEmbeddingMode === 'fallback' && (
        <Alert variant="warning" className="small py-2">
          RAG: fallback — семантичний пошук недоступний. Увімкніть провайдер
          Ollama (без OpenAI key) або додайте OpenAI API key.
        </Alert>
      )}
      {ragEmbeddingMode === 'ollama' && (
        <Alert variant="success" className="small py-2">
          RAG: семантичний пошук через Ollama (nomic-embed-text).
        </Alert>
      )}
      {ragEmbeddingMode === 'openai' && hasOpenaiKey && (
        <Alert variant="success" className="small py-2">
          RAG: семантичний пошук через OpenAI embeddings.
        </Alert>
      )}
    </div>
  );
}
