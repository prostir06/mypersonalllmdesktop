import React, { type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Button, Form, Spinner } from 'react-bootstrap';
import type { CatalogForm } from '../../hooks/useModelCatalog';
import { parseFiniteInt, parseFiniteNumber } from '../../utils/parseFiniteNumber';
import { useI18n } from '../../i18n/I18nContext';

type Props = {
  form: CatalogForm;
  setForm: Dispatch<SetStateAction<CatalogForm>>;
  editingId: string | number | null;
  busy: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
};

export default function ModelCatalogForm({
  form,
  setForm,
  editingId,
  busy,
  onSubmit,
  onCancel,
}: Props) {
  const { t } = useI18n();
  return (
    <Form onSubmit={onSubmit} className="border border-secondary rounded p-3">
      <h6 className="small fw-semibold mb-3">
        {editingId != null ? t('settingsUi.catalog.editModelTitle') : t('settingsUi.catalog.newModelTitle')}
      </h6>
      <div className="row g-2">
        <div className="col-md-6">
          <Form.Label htmlFor="catalog-name" className="small">{t('settingsUi.catalog.nameLabel')}</Form.Label>
          <Form.Control
            id="catalog-name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="bg-dark text-light border-secondary"
            required
          />
        </div>
        <div className="col-md-6">
          <Form.Label htmlFor="catalog-model-id" className="small">model_id</Form.Label>
          <Form.Control
            id="catalog-model-id"
            value={form.modelId}
            onChange={(e) =>
              setForm((f) => ({ ...f, modelId: e.target.value }))
            }
            className="bg-dark text-light border-secondary"
            required
            disabled={editingId != null}
          />
        </div>
        <div className="col-md-4">
          <Form.Label htmlFor="catalog-provider" className="small">{t('settingsUi.catalog.providerLabel')}</Form.Label>
          <Form.Select
            id="catalog-provider"
            value={form.provider}
            onChange={(e) =>
              setForm((f) => ({ ...f, provider: e.target.value }))
            }
            className="bg-dark text-light border-secondary"
          >
            <option value="openai">openai</option>
            <option value="anthropic">anthropic</option>
            <option value="gemini">gemini</option>
            <option value="ollama">ollama</option>
          </Form.Select>
        </div>
        <div className="col-md-4">
          <Form.Label htmlFor="catalog-temperature" className="small">{t('settingsUi.catalog.tempLabel')}</Form.Label>
          <Form.Control
            id="catalog-temperature"
            type="number"
            min={0}
            max={2}
            step={0.05}
            value={form.temperature}
            onChange={(e) => {
              const v = parseFiniteNumber(e.target.value, NaN);
              if (Number.isFinite(v)) {
                setForm((f) => ({ ...f, temperature: v }));
              }
            }}
            className="bg-dark text-light border-secondary"
          />
        </div>
        <div className="col-md-4">
          <Form.Label htmlFor="catalog-max-tokens" className="small">Max tokens</Form.Label>
          <Form.Control
            id="catalog-max-tokens"
            type="number"
            min={1}
            value={form.maxTokens}
            onChange={(e) => {
              const v = parseFiniteInt(e.target.value, NaN, 1);
              if (Number.isFinite(v)) {
                setForm((f) => ({ ...f, maxTokens: v }));
              }
            }}
            className="bg-dark text-light border-secondary"
          />
        </div>
        <div className="col-12">
          <Form.Label htmlFor="catalog-description" className="small">{t('settingsUi.catalog.descLabel')}</Form.Label>
          <Form.Control
            id="catalog-description"
            as="textarea"
            rows={2}
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            className="bg-dark text-light border-secondary"
          />
        </div>
      </div>
      <div className="d-flex gap-2 mt-3">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? <Spinner size="sm" animation="border" /> : t('settingsUi.catalog.save')}
        </Button>
        <Button
          type="button"
          variant="outline-secondary"
          size="sm"
          onClick={onCancel}
          disabled={busy}
        >
          {t('settingsUi.catalog.cancel')}
        </Button>
      </div>
    </Form>
  );
}
