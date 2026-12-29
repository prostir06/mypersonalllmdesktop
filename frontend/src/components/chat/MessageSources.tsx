import type { RagSource } from '../../types/api';
import { formatSimilarityPercent } from '../../utils/normalizeSimilarity';
import { useI18n } from '../../i18n/I18nContext';

export type MessageSourcesProps = {
  sources: RagSource[];
};

export function MessageSources({ sources }: MessageSourcesProps) {
  const { t } = useI18n();
  if (!sources?.length) return null;

  return (
    <div className="message-sources small text-muted mt-2">
      <div className="fw-semibold">{t('chat.message.sourcesTitle')}</div>
      <ul className="mb-0 ps-3">
        {sources.map((s, i) => {
          if (s.url || s.source_type === 'web_search') {
            const isHttpUrl = Boolean(
              s.url && (s.url.startsWith('http://') || s.url.startsWith('https://'))
            );
            return (
              <li
                key={s.id != null ? String(s.id) : (s.url || `${s.filename}-${i}`)}
                className="my-1"
              >
                {isHttpUrl ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="badge bg-primary text-decoration-none d-inline-flex align-items-center gap-1"
                  >
                    🌐 {s.filename || s.url}
                  </a>
                ) : (
                  <span className="badge bg-secondary d-inline-flex align-items-center gap-1">
                    🌐 {s.filename || s.url}
                  </span>
                )}
              </li>
            );
          }

          const pct = formatSimilarityPercent(s.similarity);
          const chunkSuffix =
            typeof s.chunk_index === 'number'
              ? t('chat.message.chunkSuffix', { index: s.chunk_index + 1 })
              : '';
          const label = s.sheet
            ? `${s.filename} · ${s.sheet}${chunkSuffix}`
            : `${s.filename}${chunkSuffix}`;
          return (
            <li
              key={`${s.filename}-${s.document_id ?? ''}-${s.chunk_index ?? i}`}
              data-document-id={s.document_id}
            >
              {label}
              {pct ? ` (${pct})` : ''}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
