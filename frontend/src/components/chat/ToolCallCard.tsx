import React, { useState } from 'react';
import { Badge, Button } from 'react-bootstrap';
import type { ToolTraceEntry } from '../../types/api';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey } from '../../i18n/messages';

export const TOOL_META: Record<string, { labelKey: MessageKey; icon: string }> = {
  search_documents: { labelKey: 'chat.tools.search_documents', icon: '🔍' },
  web_search: { labelKey: 'chat.tools.web_search', icon: '🌐' },
  calculate: { labelKey: 'chat.tools.calculate', icon: '🧮' },
  get_current_time: { labelKey: 'chat.tools.get_current_time', icon: '🕒' },
  read_memory: { labelKey: 'chat.tools.read_memory', icon: '🧠' },
  list_documents: { labelKey: 'chat.tools.list_documents', icon: '📁' },
  get_system_help: { labelKey: 'chat.tools.get_system_help', icon: '❓' },
};

export interface ToolCallCardProps {
  toolTrace?: ToolTraceEntry;
  entry?: ToolTraceEntry;
  defaultExpanded?: boolean;
}

export const ToolCallCard: React.FC<ToolCallCardProps> = ({
  toolTrace,
  entry,
  defaultExpanded = false,
}) => {
  const { t } = useI18n();
  const item = toolTrace || entry;
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);

  if (!item) return null;

  const toolName = item.tool || 'unknown_tool';
  const meta = TOOL_META[toolName];
  const toolLabel = meta ? t(meta.labelKey) : toolName;
  const toolIcon = meta ? meta.icon : '🔧';

  const isFailed = item.status === 'failed' || Boolean(item.error);
  const statusBadge = isFailed ? (
    <Badge bg="danger" className="py-1 px-2">
      {t('chat.tools.statusError')}
    </Badge>
  ) : (
    <Badge bg="success" className="py-1 px-2">
      {t('chat.tools.statusDone')}
    </Badge>
  );

  return (
    <div
      className="card mb-2 border-secondary bg-dark bg-opacity-25"
      style={{
        fontSize: '0.85rem',
        borderRadius: '6px',
      }}
    >
      <div className="card-body p-2 d-flex flex-column gap-1">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <span style={{ fontSize: '1.1rem' }}>{toolIcon}</span>
            <span className="fw-semibold text-light">{toolLabel}</span>
            {item.durationMs !== undefined && (
              <span className="text-muted small">
                {t('chat.tools.durationMs', { ms: item.durationMs })}
              </span>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {statusBadge}
            <Button
              variant="outline-secondary"
              size="sm"
              className="py-0 px-2"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
            >
              {isExpanded ? t('chat.tools.collapse') : t('chat.tools.details')}
            </Button>
          </div>
        </div>

        {item.summary && !isExpanded && (
          <div className="text-muted small mt-1 text-truncate">
            {item.summary}
          </div>
        )}

        {isExpanded && (
          <div className="mt-2 pt-2 border-top border-secondary border-opacity-50">
            {item.args && Object.keys(item.args).length > 0 && (
              <div className="mb-2">
                <span className="text-muted small d-block mb-1">{t('chat.tools.arguments')}</span>
                <pre
                  className="p-2 rounded bg-black bg-opacity-50 text-light mb-0"
                  style={{ maxHeight: '150px', overflowY: 'auto', fontSize: '0.78rem' }}
                >
                  {JSON.stringify(item.args, null, 2)}
                </pre>
              </div>
            )}

            {item.error ? (
              <div className="text-danger small">
                <strong>{t('chat.tools.errorPrefix')}</strong> {item.error}
              </div>
            ) : item.result !== undefined ? (
              <div>
                <span className="text-muted small d-block mb-1">{t('chat.tools.result')}</span>
                <pre
                  className="p-2 rounded bg-black bg-opacity-50 text-light mb-0"
                  style={{ maxHeight: '200px', overflowY: 'auto', fontSize: '0.78rem' }}
                >
                  {typeof item.result === 'string'
                    ? item.result
                    : JSON.stringify(item.result, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};

export default ToolCallCard;
