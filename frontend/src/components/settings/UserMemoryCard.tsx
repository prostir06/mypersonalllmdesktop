import React, { useState } from 'react';
import { Alert, Button, Form, ListGroup, Spinner } from 'react-bootstrap';
import { useUserMemory } from '../../hooks/useUserMemory';
import { useI18n } from '../../i18n/I18nContext';

export default function UserMemoryCard() {
  const { t } = useI18n();
  const {
    notes,
    loading,
    mutating,
    error,
    maxNotes,
    createNote,
    updateNote,
    deleteNote,
  } = useUserMemory();
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  const handleCreate = async () => {
    const content = newNote.trim();
    if (!content) return;
    const created = await createNote(content);
    if (created) setNewNote('');
  };

  return (
    <div className="glass-panel p-4 mb-4" data-testid="user-memory-card">
      <h6
        className="fw-semibold mb-2 text-muted text-uppercase"
        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
      >
        {t('settingsUi.memory.title')}
      </h6>
      <p className="small text-muted mb-3">
        {t('settingsUi.memory.subtitle', { count: notes.length })}
        {maxNotes}).
      </p>

      {error && (
        <Alert variant="danger" className="py-2 small">
          {error}
        </Alert>
      )}

      <Form
        className="d-flex gap-2 mb-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!mutating && newNote.trim() && notes.length < maxNotes) {
            void handleCreate();
          }
        }}
      >
        <Form.Control
          data-testid="user-memory-input"
          aria-label={t('settingsUi.memory.newNoteAria')}
          placeholder={t('settingsUi.memory.newNotePlaceholder')}
          value={newNote}
          disabled={mutating || notes.length >= maxNotes}
          onChange={(e) => setNewNote(e.target.value)}
          className="bg-dark text-light border-secondary shadow-none"
        />
        <Button
          type="submit"
          variant="outline-primary"
          disabled={mutating || !newNote.trim() || notes.length >= maxNotes}
        >
          {t('settingsUi.memory.add')}
        </Button>
      </Form>

      {loading ? (
        <div className="text-center py-3">
          <Spinner size="sm" animation="border" />
        </div>
      ) : notes.length === 0 ? (
        <p className="small text-muted mb-0">{t('settingsUi.memory.empty')}</p>
      ) : (
        <ListGroup variant="flush">
          {notes.map((note) => (
            <ListGroup.Item
              key={note.id}
              data-testid="user-memory-note"
              className="bg-transparent text-light border-secondary px-0"
            >
              {editingId === note.id ? (
                <div className="d-flex gap-2">
                  <Form.Control
                    aria-label={t('settingsUi.memory.editNoteAria')}
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setEditingId(null);
                      }
                    }}
                    className="bg-dark text-light border-secondary shadow-none"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    disabled={mutating || !editingText.trim()}
                    onClick={async () => {
                      const updated = await updateNote(note.id, editingText);
                      if (updated) setEditingId(null);
                    }}
                  >
                    {t('settingsUi.memory.save')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    onClick={() => setEditingId(null)}
                  >
                    {t('settingsUi.memory.cancel')}
                  </Button>
                </div>
              ) : (
                <div className="d-flex justify-content-between gap-2 align-items-start">
                  <span className="small">{note.content}</span>
                  <div className="d-flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-secondary"
                      onClick={() => {
                        setEditingId(note.id);
                        setEditingText(note.content);
                      }}
                    >
                      {t('settingsUi.memory.edit')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-danger"
                      disabled={mutating}
                      onClick={() => void deleteNote(note.id)}
                    >
                      {t('settingsUi.memory.delete')}
                    </Button>
                  </div>
                </div>
              )}
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </div>
  );
}
