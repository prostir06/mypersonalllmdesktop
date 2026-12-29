import React, { useState, useMemo } from 'react';
import {
  Modal,
  Button,
  Tabs,
  Tab,
  Badge,
  Card,
  Form,
  Row,
  Col,
  Spinner,
} from 'react-bootstrap';
import type {
  SystemKnowledgeResponse,
  AdvisoryTip,
  KnowledgeCategory,
} from '../../types/api';
import SystemGuideErrorState from './SystemGuideErrorState';
import SystemStatusSummary from './SystemStatusSummary';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey } from '../../i18n/messages';

export interface SystemGuideModalProps {
  show: boolean;
  onHide: () => void;
  knowledge?: SystemKnowledgeResponse;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onAction?: (tip: AdvisoryTip) => void;
  onAskPrompt?: (prompt: string) => void;
  onAfterAskPrompt?: () => void;
}

const CATEGORIES: Array<{
  key: 'all' | KnowledgeCategory;
  labelKey?: MessageKey;
  staticLabel?: string;
}> = [
  { key: 'all', labelKey: 'guideUi.guide.catAll' },
  { key: 'providers', labelKey: 'guideUi.guide.catProviders' },
  { key: 'settings', labelKey: 'guideUi.guide.catSettings' },
  { key: 'rag', labelKey: 'guideUi.guide.catRag' },
  { key: 'memory', labelKey: 'guideUi.guide.catMemory' },
  { key: 'artifacts', labelKey: 'guideUi.guide.catArtifacts' },
  { key: 'chat_tools', labelKey: 'guideUi.guide.catChatTools' },
  { key: 'desktop', staticLabel: 'Desktop' },
];

const CATEGORY_NAME_KEYS: Partial<Record<KnowledgeCategory, MessageKey>> = {
  providers: 'guideUi.guide.catProviders',
  settings: 'guideUi.guide.catSettings',
  rag: 'guideUi.guide.catRag',
  memory: 'guideUi.guide.catMemory',
  artifacts: 'guideUi.guide.catArtifacts',
  chat_tools: 'guideUi.guide.catChatTools',
};

const SystemGuideModal: React.FC<SystemGuideModalProps> = ({
  show,
  onHide,
  knowledge,
  isLoading = false,
  isError = false,
  onRetry,
  onAction,
  onAskPrompt,
  onAfterAskPrompt,
}) => {
  const { t } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | KnowledgeCategory
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [suppressRestoreFocus, setSuppressRestoreFocus] = useState(false);

  const handleAskPrompt = (prompt: string) => {
    setSuppressRestoreFocus(true);
    onAskPrompt?.(prompt);
    onHide();
  };

  const snapshot = knowledge?.snapshot;
  const advisories = knowledge?.advisories ?? [];

  const filteredCards = useMemo(() => {
    const cards = knowledge?.cards ?? [];
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (selectedCategory !== 'all' && card.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;

      const titleMatch = card.title.toLowerCase().includes(q);
      const summaryMatch = card.summary.toLowerCase().includes(q);
      const whyMatch = card.whyUse.toLowerCase().includes(q);
      const howMatch = card.howToUse.toLowerCase().includes(q);
      const keywordsMatch = card.keywords?.some((k) =>
        k.toLowerCase().includes(q)
      );

      return (
        titleMatch ||
        summaryMatch ||
        whyMatch ||
        howMatch ||
        Boolean(keywordsMatch)
      );
    });
  }, [knowledge?.cards, selectedCategory, searchQuery]);

  return (
    <Modal
      show={show}
      onHide={onHide}
      size="xl"
      centered
      className="glass-modal"
      restoreFocus={!suppressRestoreFocus}
      onEnter={() => setSuppressRestoreFocus(false)}
      onExited={() => {
        if (suppressRestoreFocus) {
          setSuppressRestoreFocus(false);
          onAfterAskPrompt?.();
        }
      }}
    >
      <Modal.Header
        closeButton
        className="border-secondary bg-dark text-light"
      >
        <Modal.Title className="fw-bold fs-5 d-flex align-items-center gap-2">
          <span>🧭</span> {t('guideUi.guide.modalTitle')}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="bg-dark text-light p-4">
        {isLoading ? (
          <div
            className="d-flex flex-column align-items-center justify-content-center p-5 text-muted"
            role="status"
          >
            <Spinner animation="border" variant="primary" className="mb-3" />
            <span>{t('guideUi.guide.loading')}</span>
          </div>
        ) : isError && !knowledge ? (
          <SystemGuideErrorState onRetry={onRetry} />
        ) : (
          <Tabs
            defaultActiveKey="advisories"
            id="system-guide-tabs"
            className="mb-3 border-secondary"
          >
            <Tab
              eventKey="advisories"
              title={
                <span>
                  {t('guideUi.guide.tipsTab')}{' '}
                  {advisories.length > 0 && (
                    <Badge
                      bg={
                        advisories.some((a) => a.severity === 'warning')
                          ? 'warning'
                          : 'info'
                      }
                      text="dark"
                      className="ms-1"
                    >
                      {advisories.length}
                    </Badge>
                  )}
                </span>
              }
            >
              {snapshot && <SystemStatusSummary snapshot={snapshot} />}

              {advisories.length === 0 ? (
                <Card className="bg-success bg-opacity-10 border-success text-light text-center p-4">
                  <Card.Body>
                    <div className="fs-1 mb-2">🎉</div>
                    <h5 className="fw-bold">
                      {t('guideUi.guide.allOptimalTitle')}
                    </h5>
                    <p className="text-muted mb-0 small">
                      {t('guideUi.guide.allOptimalBody')}
                    </p>
                  </Card.Body>
                </Card>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {advisories.map((tip) => (
                    <Card
                      key={tip.id}
                      className={`border ${
                        tip.severity === 'warning'
                          ? 'border-warning bg-warning bg-opacity-10'
                          : 'border-info bg-info bg-opacity-10'
                      }`}
                    >
                      <Card.Body className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <Badge
                              bg={
                                tip.severity === 'warning' ? 'warning' : 'info'
                              }
                              text="dark"
                            >
                              {tip.severity === 'warning'
                                ? t('guideUi.guide.severityWarning')
                                : t('guideUi.guide.severityTip')}
                            </Badge>
                            <span className="fw-bold">{tip.title}</span>
                          </div>
                          <div className="small text-light text-opacity-75">
                            {tip.message}
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                          {tip.suggestedPrompt && (
                            <Button
                              size="sm"
                              variant="outline-light"
                              onClick={() => handleAskPrompt(tip.suggestedPrompt!)}
                            >
                              {t('guideUi.guide.askAi')}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant={
                              tip.severity === 'warning' ? 'warning' : 'info'
                            }
                            onClick={() => {
                              if (tip.actionType === 'ask_ai') {
                                setSuppressRestoreFocus(true);
                              }
                              onAction?.(tip);
                              onHide();
                            }}
                          >
                            {tip.actionLabel}
                          </Button>
                        </div>
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              )}
            </Tab>

            <Tab eventKey="catalog" title={t('guideUi.guide.catalogTab')}>
              <div className="mb-3">
                <Form.Control
                  type="search"
                  aria-label={t('guideUi.guide.searchAria')}
                  placeholder={t('guideUi.guide.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-dark text-light border-secondary mb-3"
                />

                <div className="d-flex flex-wrap gap-2 mb-4">
                  {CATEGORIES.map((cat) => (
                    <Button
                      key={cat.key}
                      size="sm"
                      variant={
                        selectedCategory === cat.key
                          ? 'primary'
                          : 'outline-secondary'
                      }
                      onClick={() => setSelectedCategory(cat.key)}
                    >
                      {cat.labelKey ? t(cat.labelKey) : cat.staticLabel}
                    </Button>
                  ))}
                </div>

                {filteredCards.length === 0 ? (
                  <div className="text-center text-muted p-5 border border-secondary border-opacity-25 rounded">
                    {t('guideUi.guide.noResults')}
                  </div>
                ) : (
                  <Row className="g-3">
                    {filteredCards.map((card) => {
                      const catKey = CATEGORY_NAME_KEYS[card.category];
                      return (
                      <Col key={card.id} lg={6} xs={12}>
                        <Card className="h-100 bg-dark border-secondary shadow-sm">
                          <Card.Header className="bg-transparent border-secondary d-flex align-items-center justify-content-between py-2">
                            <span className="fw-bold fs-6">{card.title}</span>
                            <Badge bg="secondary" className="small">
                              {catKey ? t(catKey) : card.category}
                            </Badge>
                          </Card.Header>
                          <Card.Body className="d-flex flex-column gap-2 small">
                            <div className="text-muted">
                              <span className="fw-semibold">{t('guideUi.guide.whereToFind')}</span>{' '}
                              <span className="text-info">{card.uiPath}</span>
                            </div>
                            <div>{card.summary}</div>
                            <div>
                              <strong className="text-light">
                                {t('guideUi.guide.whyUse')}
                              </strong>{' '}
                              <span className="text-light text-opacity-75">
                                {card.whyUse}
                              </span>
                            </div>
                            <div>
                              <strong className="text-light">
                                {t('guideUi.guide.howToUse')}
                              </strong>{' '}
                              <span className="text-light text-opacity-75">
                                {card.howToUse}
                              </span>
                            </div>

                            {card.liveFacts &&
                              Object.keys(card.liveFacts).length > 0 && (
                                <div className="mt-2 pt-2 border-top border-secondary border-opacity-25">
                                  <strong>{t('guideUi.guide.currentParams')}</strong>
                                  <ul className="mb-0 mt-1 ps-3 text-light text-opacity-75">
                                    {Object.entries(card.liveFacts).map(
                                      ([k, v]) => (
                                        <li key={k}>
                                          <span className="text-muted">
                                            {k}:
                                          </span>{' '}
                                          <span>
                                            {Array.isArray(v)
                                              ? v.join(', ')
                                              : typeof v === 'boolean'
                                              ? v
                                                ? t('guideUi.guide.yes')
                                                : t('guideUi.guide.no')
                                              : String(v)}
                                          </span>
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                            <div className="mt-auto pt-3 d-flex justify-content-end">
                              <Button
                                size="sm"
                                variant="outline-info"
                                onClick={() =>
                                  handleAskPrompt(
                                    t('guideUi.guide.askCardPrompt', { title: card.title })
                                  )
                                }
                              >
                                {t('guideUi.guide.askAboutFeature')}
                              </Button>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    );
                    })}
                  </Row>
                )}
              </div>
            </Tab>
          </Tabs>
        )}
      </Modal.Body>

      <Modal.Footer className="border-secondary bg-dark text-light d-flex justify-content-between">
        <small className="text-muted">
          {t('guideUi.guide.versionLabel', { hash: knowledge?.versionHash || '—' })}
        </small>
        <Button variant="secondary" size="sm" onClick={onHide}>
          {t('guideUi.guide.close')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default React.memo(SystemGuideModal);
