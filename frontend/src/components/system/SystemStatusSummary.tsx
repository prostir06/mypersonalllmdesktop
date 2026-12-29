import React from 'react';
import { Card, Row, Col } from 'react-bootstrap';
import type { UserSystemSnapshot } from '../../types/api';
import { useI18n } from '../../i18n/I18nContext';

interface SystemStatusSummaryProps {
  snapshot: UserSystemSnapshot;
}

export const SystemStatusSummary: React.FC<SystemStatusSummaryProps> = ({ snapshot }) => {
  const { t } = useI18n();
  const ragText = t('guideUi.guide.ragDetails', {
    mode: snapshot.ragEmbeddingMode,
    ready: snapshot.documents.ready,
    selected: snapshot.documents.selectedInChat,
  });
  const searchLabel = snapshot.modelSupportsWebSearch
    ? snapshot.webSearchEnabled
      ? t('guideUi.guide.searchOn')
      : t('guideUi.guide.searchNormal')
    : '—';
  const capabilitiesText = t('guideUi.guide.capabilitiesLine', {
    vision: snapshot.modelSupportsVision ? '✅' : '❌',
    search: searchLabel,
  });
  const memoryRolesText = t('guideUi.guide.memoryRolesLine', {
    notes: snapshot.userMemoryNotesCount,
    prompts: snapshot.pinnedPromptsCount,
  });

  return (
    <Card className="bg-dark border-secondary mb-4 shadow-sm">
      <Card.Body className="p-3">
        <div className="fw-semibold text-muted small mb-2 text-uppercase">
          {t('guideUi.guide.statusTitle')}
        </div>
        <Row className="g-2">
          <Col md={3} sm={6}>
            <div className="p-2 rounded bg-body-tertiary border border-secondary border-opacity-25 h-100 system-status-tile">
              <div className="status-label">{t('guideUi.guide.statusProvider')}</div>
              <div
                className="status-value text-truncate"
                title={`${snapshot.activeProvider} (${snapshot.activeModel})`}
              >
                {snapshot.activeProvider} ({snapshot.activeModel})
              </div>
            </div>
          </Col>
          <Col md={3} sm={6}>
            <div className="p-2 rounded bg-body-tertiary border border-secondary border-opacity-25 h-100 system-status-tile">
              <div className="status-label">{t('guideUi.guide.statusRag')}</div>
              <div className="status-value text-truncate" title={ragText}>
                {ragText}
              </div>
            </div>
          </Col>
          <Col md={3} sm={6}>
            <div className="p-2 rounded bg-body-tertiary border border-secondary border-opacity-25 h-100 system-status-tile">
              <div className="status-label">{t('guideUi.guide.statusCapabilities')}</div>
              <div className="status-value text-truncate" title={capabilitiesText}>
                {capabilitiesText}
              </div>
            </div>
          </Col>
          <Col md={3} sm={6}>
            <div className="p-2 rounded bg-body-tertiary border border-secondary border-opacity-25 h-100 system-status-tile">
              <div className="status-label">{t('guideUi.guide.statusMemoryRoles')}</div>
              <div className="status-value text-truncate" title={memoryRolesText}>
                {memoryRolesText}
              </div>
            </div>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

export default React.memo(SystemStatusSummary);
