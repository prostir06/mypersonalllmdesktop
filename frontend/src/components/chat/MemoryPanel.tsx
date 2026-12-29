import React, { useMemo, useState } from 'react';
import { Alert, Button, Form, ListGroup, Offcanvas, Spinner } from 'react-bootstrap';
import { useConversationMemory } from '../../hooks/useConversationMemory';
import { useI18n } from '../../i18n/I18nContext';

type MemoryPanelProps = {
  show: boolean;
  onHide: () => void;
  conversationId: string | number;
};

const MemoryPanel = React.memo(function MemoryPanel({
  show,
  onHide,
  conversationId,
}: MemoryPanelProps) {
  const { t } = useI18n();
  const {
    summary,
    notes,
    loading,
    mutating,
    error,
    createNote,
    updateNote,
    deleteNote,
    refreshSummary,
  } = useConversationMemory(conversationId, { enabled: show });
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingText, setEditingText] = useState('');

  const sortedNotes = useMemo(
    () =>
      [...notes].sort((a, b) => {
        const left = new Date(a.updated_at || a.created_at || 0).getTime();
        const right = new Date(b.updated_at || b.created_at || 0).getTime();
        return right - left;
      }),
    [notes]
  );

  const handleCreate = async () => {
    const content = newNote.trim();
    if (!content) return;
    const created = await createNote(content);
    if (created) setNewNote('');
  };

  const startEdit = (id: string | number, content: string) => {
    setEditingId(id);
    setEditingText(content);
  };

  const saveEdit = async () => {
    if (editingId == null) return;
    const content = editingText.trim();
    if (!content) return;
    const updated = await updateNote(editingId, content);
    if (updated) {
      setEditingId(null);
      setEditingText('');
    }
  };

  return (
    <Offcanvas
      show={show}
      onHide={onHide}
      placement="end"
      className="bg-dark text-light"
      data-testid="memory-panel"
    >
      <Offcanvas.Header closeButton className="border-bottom border-secondary">
        <Offcanvas.Title>{t('chat.memory.title')}</Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>
        {error && (
          <Alert variant="danger" className="py-2" role="alert">
            {error}
          </Alert>
        )}

        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="mb-0 text-uppercase text-muted small">{t('chat.memory.summaryTitle')}</h6>
          <Button
            variant="outline-info"
            size="sm"
            onClick={() => void refreshSummary()}
            disabled={loading || mutating}
          >
            {t('chat.memory.refreshNow')}
          </Button>
        </div>
        <Form.Control
          as="textarea"
          rows={5}
          readOnly
          value={summary || ''}
          placeholder={t('chat.memory.summaryEmptyPlaceholder')}
          aria-label={t('chat.memory.summaryAriaLabel')}
          className="bg-black text-light border-secondary mb-3"
          data-testid="memory-summary"
        />

        <h6 className="mb-2 text-uppercase text-muted small">{t('chat.memory.notesTitle')}</h6>
        <Form
          className="d-flex gap-2 mb-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (newNote.trim() && !loading && !mutating) {
              void handleCreate();
            }
          }}
        >
          <Form.Control
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder={t('chat.memory.newNotePlaceholder')}
            aria-label={t('chat.memory.newNoteAriaLabel')}
            className="bg-black text-light border-secondary"
            disabled={loading || mutating}
          />
          <Button
            type="submit"
            variant="primary"
            disabled={!newNote.trim() || loading || mutating}
          >
            {t('chat.memory.addButton')}
          </Button>
        </Form>

        {loading ? (
          <div className="text-center py-4" role="status" aria-label={t('chat.memory.loadingNotes')}>
            <Spinner animation="border" size="sm" />
          </div>
        ) : sortedNotes.length === 0 ? (
          <p className="text-muted small mb-0">{t('chat.memory.emptyNotes')}</p>
        ) : (
          <ListGroup variant="flush">
            {sortedNotes.map((note) => (
              <ListGroup.Item
                key={note.id}
                className="bg-transparent text-light border-secondary px-0"
                data-testid="memory-note"
              >
                {editingId === note.id ? (
                  <>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      aria-label={t('chat.memory.editNoteAria')}
                      className="bg-black text-light border-secondary mb-2"
                    />
                    <div className="d-flex gap-2">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => void saveEdit()}
                        disabled={!editingText.trim() || mutating}
                      >
                        {t('chat.memory.save')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => setEditingId(null)}
                        disabled={mutating}
                      >
                        {t('chat.memory.cancel')}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="d-flex justify-content-between gap-2">
                    <div className="small">{note.content}</div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="outline-warning"
                        onClick={() => startEdit(note.id, note.content)}
                        disabled={mutating}
                      >
                        {t('chat.memory.edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => void deleteNote(note.id)}
                        disabled={mutating}
                      >
                        {t('chat.memory.delete')}
                      </Button>
                    </div>
                  </div>
                )}
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Offcanvas.Body>
    </Offcanvas>
  );
});

MemoryPanel.displayName = 'MemoryPanel';

export default MemoryPanel;
