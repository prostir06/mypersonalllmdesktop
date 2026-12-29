/**
 * RAG documents manager modal.
 */
import React, { type ChangeEvent, type RefObject } from 'react';
import { Modal, Button, ListGroup, Spinner } from 'react-bootstrap';
import type { DocumentRecord } from '../../types/api';
import RagModeBadge from './documentModal/RagModeBadge';
import DocumentListItem from './documentModal/DocumentListItem';
import { useI18n } from '../../i18n/I18nContext';

export type DocumentModalProps = {
  show: boolean;
  onHide: () => void;
  userDocuments: DocumentRecord[];
  selectedDocIds: Array<string | number>;
  onToggleDoc: (docId: string | number, checked: boolean) => void;
  onDeleteDoc: (docId: string | number) => void;
  onRetryDoc: (docId: string | number) => void;
  onReindexDoc: (docId: string | number) => void;
  onUploadClick: () => void;
  uploadingDoc: boolean;
  retryingDocId?: string | number | null;
  reindexingDocId?: string | number | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  ragEmbeddingMode?: 'openai' | 'ollama' | 'fallback';
  onOpenInArtifact?: (doc: DocumentRecord) => void;
  onOpenDocInArtifact?: (doc: DocumentRecord) => void;
  openingDocId?: string | number | null;
};

const DocumentModal = React.memo(function DocumentModal({
  show,
  onHide,
  userDocuments,
  selectedDocIds,
  onToggleDoc,
  onDeleteDoc,
  onRetryDoc,
  onReindexDoc,
  onUploadClick,
  uploadingDoc,
  retryingDocId,
  reindexingDocId,
  fileInputRef,
  onFileChange,
  hasMore,
  onLoadMore,
  loadingMore,
  ragEmbeddingMode = 'fallback',
  onOpenInArtifact,
  onOpenDocInArtifact,
  openingDocId,
}: DocumentModalProps) {
  const { t } = useI18n();
  return (
    <Modal show={show} onHide={onHide} centered className="glass-modal">
      <Modal.Header closeButton className="border-secondary bg-dark text-light">
        <Modal.Title className="fs-5 fw-bold">
          {t('docsPrompts.docs.modalTitle')}
          <RagModeBadge ragEmbeddingMode={ragEmbeddingMode} />
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-dark text-light">
        <p className="text-muted small">
          {t('docsPrompts.docs.introText')}
          {ragEmbeddingMode === 'fallback' && (
            <> {t('docsPrompts.docs.ragFallbackWarn')}</>
          )}
          {ragEmbeddingMode === 'ollama' && (
            <> {t('docsPrompts.docs.ragOllamaOk')}</>
          )}
        </p>

        <div className="mb-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileChange}
            accept=".pdf,.docx,.xlsx,.txt,.md"
            style={{ display: 'none' }}
            disabled={uploadingDoc}
          />
          <Button
            variant="outline-primary"
            size="sm"
            onClick={onUploadClick}
            disabled={uploadingDoc}
            className="w-100 py-2"
          >
            {uploadingDoc ? (
              <span className="d-inline-flex align-items-center gap-2">
                <Spinner size="sm" animation="border" />
                {t('docsPrompts.docs.uploading')}
              </span>
            ) : (
              t('docsPrompts.docs.uploadButton')
            )}
          </Button>
        </div>

        <h6 className="fw-semibold small text-muted text-uppercase mb-2">
          {t('docsPrompts.docs.uploadedFilesTitle')}
        </h6>
        {userDocuments.length === 0 ? (
          <p className="text-muted small text-center my-3">
            {t('docsPrompts.docs.noFiles')}
          </p>
        ) : (
          <ListGroup variant="flush">
            {userDocuments.map((doc) => (
              <DocumentListItem
                key={doc.id}
                doc={doc}
                isSelected={selectedDocIds.includes(doc.id)}
                uploadingDoc={uploadingDoc}
                retryingDocId={retryingDocId}
                reindexingDocId={reindexingDocId}
                onToggleDoc={onToggleDoc}
                onDeleteDoc={onDeleteDoc}
                onRetryDoc={onRetryDoc}
                onReindexDoc={onReindexDoc}
                onOpenInArtifact={onOpenInArtifact || onOpenDocInArtifact}
                openingDocId={openingDocId}
              />
            ))}
          </ListGroup>
        )}
        {hasMore && (
          <div className="text-center mt-3">
            <Button
              variant="outline-secondary"
              size="sm"
              disabled={loadingMore || uploadingDoc}
              onClick={onLoadMore}
            >
              {loadingMore ? (
                <Spinner size="sm" animation="border" />
              ) : (
                t('docsPrompts.docs.showMore')
              )}
            </Button>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="border-secondary bg-dark text-light">
        <Button
          variant="secondary"
          size="sm"
          onClick={onHide}
          disabled={uploadingDoc}
        >
          {t('docsPrompts.docs.done')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
});

DocumentModal.displayName = 'DocumentModal';

export default DocumentModal;
