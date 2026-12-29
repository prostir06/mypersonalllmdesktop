import React from 'react';
import { Button } from 'react-bootstrap';
import { useI18n } from '../../i18n/I18nContext';

type Props = { onRetry?: () => void };

/** Shown instead of the guide tabs when knowledge failed to load. */
const SystemGuideErrorState: React.FC<Props> = ({ onRetry }) => {
  const { t } = useI18n();
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center p-5 text-center"
      role="alert"
    >
      <div className="fs-1 mb-2">⚠️</div>
      <h6 className="fw-bold">{t('guideUi.guide.errorTitle')}</h6>
      <p className="text-muted small">
        {t('guideUi.guide.errorBody')}
      </p>
      {onRetry && (
        <Button variant="outline-warning" size="sm" onClick={onRetry}>
          {t('guideUi.guide.retry')}
        </Button>
      )}
    </div>
  );
};

export default SystemGuideErrorState;
