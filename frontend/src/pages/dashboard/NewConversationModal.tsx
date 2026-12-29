import React from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { useI18n } from '../../i18n/I18nContext';

type Props = {
  show: boolean;
  title: string;
  isCreating?: boolean;
  onTitleChange: (v: string) => void;
  onHide: () => void;
  onCreate: () => void;
};

export default function NewConversationModal({
  show,
  title,
  isCreating = false,
  onTitleChange,
  onHide,
  onCreate,
}: Props) {
  const { t } = useI18n();
  const inputRef = React.useRef<HTMLInputElement>(null);

  return (
    <Modal
      show={show}
      onHide={onHide}
      onEntered={() => inputRef.current?.focus()}
      centered
    >
      <Modal.Header closeButton className="bg-dark text-light border-secondary">
        <Modal.Title className="h6">{t('pages.dashboard.newModalTitle')}</Modal.Title>
      </Modal.Header>
      <Form
        onSubmit={(e) => {
          e.preventDefault();
          onCreate();
        }}
      >
        <Modal.Body className="bg-dark text-light">
          <Form.Group controlId="new-conversation-title">
            <Form.Label className="small text-muted">
              {t('pages.dashboard.newModalLabel')}
            </Form.Label>
            <Form.Control
              type="text"
              placeholder={t('pages.dashboard.newModalPlaceholder')}
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              ref={inputRef}
              className="bg-secondary bg-opacity-25 text-light border-secondary shadow-none"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="bg-dark text-light border-secondary">
          <Button variant="outline-secondary" size="sm" onClick={onHide} disabled={isCreating}>
            {t('pages.dashboard.newModalCancel')}
          </Button>
          <Button type="submit" className="btn-accent" size="sm" disabled={isCreating}>
            {isCreating ? t('pages.dashboard.newModalCreating') : t('pages.dashboard.newModalCreate')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
