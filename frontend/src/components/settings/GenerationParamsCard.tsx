import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { parseFiniteInt, parseFiniteNumber } from '../../utils/parseFiniteNumber';
import { useI18n } from '../../i18n/I18nContext';

export type GenerationParamsCardProps = {
  temperature: number;
  maxTokens: number;
  onTemperatureChange: (value: number) => void;
  onMaxTokensChange: (value: number) => void;
};

export default function GenerationParamsCard({
  temperature,
  maxTokens,
  onTemperatureChange,
  onMaxTokensChange,
}: GenerationParamsCardProps) {
  const { t } = useI18n();
  return (
    <div className="glass-panel p-4 mb-3">
      <h6
        className="fw-semibold mb-3 text-muted text-uppercase"
        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
      >
        {t('settingsUi.general.paramsTitle')}
      </h6>
      <Row className="g-3">
        <Col md={6}>
          <Form.Group>
            <Form.Label htmlFor="temperature-input" className="small fw-semibold">
              {t('settingsUi.general.temperatureLabel')}
              <span className="text-muted ms-2">({temperature})</span>
            </Form.Label>
            <Form.Range
              id="temperature-input"
              min="0"
              max="2"
              step="0.05"
              value={temperature}
              onChange={(e) => {
                const v = parseFiniteNumber(e.target.value, NaN);
                if (Number.isFinite(v)) onTemperatureChange(v);
              }}
            />
            <div className="d-flex justify-content-between">
              <small className="text-muted">{t('settingsUi.general.tempExact')}</small>
              <small className="text-muted">{t('settingsUi.general.tempCreative')}</small>
            </div>
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label htmlFor="tokens-input" className="small fw-semibold">
              {t('settingsUi.general.maxTokensLabel')}
            </Form.Label>
            <Form.Control
              id="tokens-input"
              type="number"
              value={maxTokens}
              onChange={(e) => {
                const v = parseFiniteInt(e.target.value, NaN, 1);
                if (Number.isFinite(v)) onMaxTokensChange(v);
              }}
              min="100"
              max="32000"
              step="1"
              className="bg-dark text-light border-secondary shadow-none"
            />
          </Form.Group>
        </Col>
      </Row>
    </div>
  );
}
