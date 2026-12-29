import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import { useI18n } from '../i18n/I18nContext';

interface ConfirmModalProps {
  show: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  show,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { t } = useI18n();
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title ?? t('pages.commonUi.confirmTitle')}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{message}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          {cancelLabel ?? t('pages.commonUi.confirmCancel')}
        </Button>
        <Button variant={variant} onClick={onConfirm} disabled={loading}>
          {confirmLabel ?? t('pages.commonUi.confirmYes')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ConfirmModal;
