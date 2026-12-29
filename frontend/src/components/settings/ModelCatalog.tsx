/**
 * Settings catalog table + create/edit form for user-owned LLM models.
 */
import React from 'react';
import { Button, Spinner } from 'react-bootstrap';
import ConfirmModal from '../ConfirmModal';
import { useModelCatalog } from '../../hooks/useModelCatalog';
import ModelCatalogTable from './ModelCatalogTable';
import ModelCatalogForm from './ModelCatalogForm';
import { useI18n } from '../../i18n/I18nContext';

export default function ModelCatalog() {
  const { t } = useI18n();
  const {
    models,
    isLoading,
    busy,
    form,
    setForm,
    showForm,
    editingId,
    startCreate,
    startEdit,
    resetForm,
    handleSubmit,
    deleteTarget,
    handleDelete,
    confirmDelete,
    setDeleteTarget,
  } = useModelCatalog();

  if (isLoading) {
    return (
      <div className="text-center py-3">
        <Spinner animation="border" size="sm" />
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <p className="small text-muted mb-0">
          {t('settingsUi.catalog.subtitle')}
        </p>
        <Button
          variant="outline-primary"
          size="sm"
          onClick={startCreate}
          disabled={busy}
        >
          {t('settingsUi.catalog.addModel')}
        </Button>
      </div>

      <ModelCatalogTable
        models={models}
        busy={busy}
        onEdit={startEdit}
        onDelete={handleDelete}
      />

      {showForm && (
        <ModelCatalogForm
          form={form}
          setForm={setForm}
          editingId={editingId}
          busy={busy}
          onSubmit={handleSubmit}
          onCancel={resetForm}
        />
      )}
      <ConfirmModal
        show={deleteTarget != null}
        title={t('settingsUi.catalog.deleteTitle')}
        message={t('settingsUi.catalog.deleteMessage', { name: deleteTarget?.name ?? '' })}
        confirmLabel={t('settingsUi.catalog.deleteConfirm')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
