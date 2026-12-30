import React, { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap';
import type { AxiosError } from 'axios';
import { useI18n } from '../../i18n/I18nContext';
import type { ProjectItem } from '../../services/api/projects';
import { documentsAPI } from '../../services/api';
import type { DocumentRecord } from '../../types/api';

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as AxiosError<{ error?: string }>;
  return axiosErr?.response?.data?.error || (err instanceof Error ? err.message : fallback);
}

interface ProjectModalProps {
  show: boolean;
  project: ProjectItem | null;
  isSaving: boolean;
  isDeleting?: boolean;
  onHide: () => void;
  onSave: (payload: {
    name: string;
    description: string | null;
    systemPrompt: string;
    documentIds: number[];
  }) => Promise<void> | void;
  onDelete?: (id: number) => Promise<void> | void;
}

const ProjectModal: React.FC<ProjectModalProps> = ({
  show,
  project,
  isSaving,
  isDeleting = false,
  onHide,
  onSave,
  onDelete,
}) => {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState(false);
  const [error, setError] = useState('');
  const [hydratedKey, setHydratedKey] = useState('');

  const modalKey = show ? `${project?.id ?? 'new'}:${project?.updatedAt ?? ''}` : '';
  if (show && modalKey !== hydratedKey) {
    setHydratedKey(modalKey);
    setError('');
    setDocsError(false);
    setLoadingDocs(true);
    setName(project?.name ?? '');
    setDescription(project?.description ?? '');
    setSystemPrompt(project?.systemPrompt ?? '');
    setSelectedDocIds(project?.documentIds ?? []);
  }

  useEffect(() => {
    if (!show) return;
    let cancelled = false;
    documentsAPI
      .getAll({ limit: 100, offset: 0 })
      .then((res) => {
        if (!cancelled) {
          const items = (res.data.items ?? []).filter((d) => d.status === 'ready');
          setDocs(items);
          setDocsError(false);
        }
      })
      .catch((err: unknown) => {
        console.warn('ProjectModal: failed to load documents:', err);
        if (!cancelled) {
          setDocs([]);
          setDocsError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDocs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [show]);

  const toggleDoc = (docId: number) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await onSave({
        name: name.trim(),
        description: description.trim() || null,
        systemPrompt,
        documentIds: selectedDocIds,
      });
    } catch (err: unknown) {
      setError(extractErrorMessage(err, t('projects.saveFailed')));
    }
  };

  const handleDelete = async () => {
    if (!project || !onDelete) return;
    setError('');
    try {
      await onDelete(project.id);
    } catch (err: unknown) {
      setError(extractErrorMessage(err, t('projects.deleteFailed')));
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          {project ? t('projects.editTitle') : t('projects.createTitle')}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="d-flex flex-column gap-3">
          {error && <Alert variant="danger">{error}</Alert>}

          <Form.Group controlId="project-name-input">
            <Form.Label className="small fw-semibold">{t('projects.nameLabel')}</Form.Label>
            <Form.Control
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('projects.namePlaceholder')}
            />
          </Form.Group>

          <Form.Group controlId="project-desc-input">
            <Form.Label className="small fw-semibold">
              {t('projects.descriptionLabel')}
            </Form.Label>
            <Form.Control
              type="text"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('projects.descriptionPlaceholder')}
            />
          </Form.Group>

          <Form.Group controlId="project-prompt-input">
            <Form.Label className="small fw-semibold">
              {t('projects.systemPromptLabel')}
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              maxLength={8000}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder={t('projects.systemPromptPlaceholder')}
            />
          </Form.Group>

          <div>
            <div className="small fw-semibold mb-2">{t('projects.documentsLabel')}</div>
            {loadingDocs ? (
              <div className="d-flex align-items-center gap-2 small text-muted">
                <Spinner animation="border" size="sm" />
                <span>{t('projects.loadingDocs')}</span>
              </div>
            ) : docsError ? (
              <Alert variant="warning" className="py-2 px-3 mb-0 small">
                {t('projects.docsLoadFailed')}
              </Alert>
            ) : docs.length === 0 ? (
              <div className="small text-muted">{t('projects.noReadyDocs')}</div>
            ) : (
              <div
                className="border border-secondary border-opacity-25 rounded p-2 d-flex flex-column gap-1"
                style={{ maxHeight: 180, overflowY: 'auto' }}
              >
                {docs.map((doc) => {
                  const idNum = Number(doc.id);
                  return (
                    <Form.Check
                      key={doc.id}
                      type="checkbox"
                      id={`project-doc-${doc.id}`}
                      label={doc.filename}
                      checked={selectedDocIds.includes(idNum)}
                      onChange={() => toggleDoc(idNum)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer className="d-flex justify-content-between">
          <div>
            {project && onDelete && (
              <Button
                type="button"
                variant="outline-danger"
                disabled={isDeleting || isSaving}
                onClick={handleDelete}
              >
                {t('projects.delete')}
              </Button>
            )}
          </div>
          <div className="d-flex gap-2">
            <Button type="button" variant="outline-secondary" onClick={onHide}>
              {t('projects.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="btn-accent"
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? t('projects.saving') : t('projects.save')}
            </Button>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default ProjectModal;
