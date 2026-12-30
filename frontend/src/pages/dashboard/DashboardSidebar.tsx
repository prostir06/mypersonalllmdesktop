import React, { useEffect, useMemo, useRef, useState, type FormEvent, type HTMLAttributes, type MouseEvent } from 'react';
import { Button, Form, Spinner } from 'react-bootstrap';
import MessageSearch from '../../components/MessageSearch';
import VirtualFrame from '../../components/VirtualFrame';
import { useI18n } from '../../i18n/I18nContext';
import { isSameConversation } from './isSameConversation';
import type { Conversation } from '../../types/api';
import type { ProjectItem } from '../../services/api/projects';

type SidebarRow =
  | { key: string; kind: 'header'; label: string }
  | { key: string; kind: 'conv'; conv: Conversation }
  | { key: string; kind: 'more' };

type Props = {
  conversations: Conversation[];
  isLoading: boolean;
  hasMore: boolean;
  loadMore: () => void;
  isFetchingNextPage: boolean;
  activeConversation: string | number | null;
  selectConversation: (id: string | number | null) => void;
  invalidateConversations: () => void;
  renamingId: string | number | null;
  renameTitle: string;
  setRenameTitle: (v: string) => void;
  startRename: (conv: Conversation, e: MouseEvent) => void;
  saveRename: (convId: string | number, e?: FormEvent | MouseEvent) => void;
  onCancelRename?: () => void;
  handleDeleteConversation: (convId: string | number, e?: MouseEvent) => void;
  onNewConversation: () => void;
  onTogglePin?: (convId: string | number, e: MouseEvent) => void;
  projects?: ProjectItem[];
  activeProjectId?: number | null;
  onSelectProject?: (projectId: number | null) => void;
  onNewProject?: () => void;
  onEditProject?: (project: ProjectItem) => void;
};

const SidebarList = React.forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function SidebarList(props, ref) {
    const { t } = useI18n();
    return <div {...props} ref={ref} role="list" aria-label={t('sidebar.listLabel')} />;
  }
);

const SidebarRow = React.forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function SidebarRow(props, ref) {
    return <div {...props} ref={ref} role="listitem" />;
  }
);

function DashboardSidebar({
  conversations,
  isLoading,
  hasMore,
  loadMore,
  isFetchingNextPage,
  activeConversation,
  selectConversation,
  invalidateConversations,
  renamingId,
  renameTitle,
  setRenameTitle,
  startRename,
  saveRename,
  onCancelRename,
  handleDeleteConversation,
  onNewConversation,
  onTogglePin,
  projects = [],
  activeProjectId = null,
  onSelectProject,
  onNewProject,
  onEditProject,
}: Props) {
  const { t } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId !== null) {
      renameInputRef.current?.focus();
    }
  }, [renamingId]);

  const filteredConversations = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((c) =>
      Boolean(c.title && c.title.toLowerCase().includes(term))
    );
  }, [conversations, searchTerm]);

  const rows = useMemo(() => {
    const pinned = filteredConversations.filter((c) => Boolean(c.is_pinned));
    const others = filteredConversations.filter((c) => !c.is_pinned);
    const next: SidebarRow[] = [];
    const pushConv = (conv: Conversation) =>
      next.push({ key: `c-${conv.id}`, kind: 'conv', conv });
    if (pinned.length > 0) {
      next.push({ key: 'h-pinned', kind: 'header', label: t('sidebar.pinned') });
      pinned.forEach(pushConv);
      if (others.length > 0) {
        next.push({ key: 'h-recent', kind: 'header', label: t('sidebar.recent') });
        others.forEach(pushConv);
      }
    } else {
      filteredConversations.forEach(pushConv);
    }
    if (hasMore && !searchTerm.trim()) next.push({ key: 'more', kind: 'more' });
    return next;
  }, [filteredConversations, hasMore, searchTerm, t]);

  const renderCard = (conv: Conversation) => {
    const isActive = isSameConversation(activeConversation, conv.id);
    const isPinned = Boolean(conv.is_pinned);
    return (
      <div
        key={conv.id}
        className={`conversation-card ${isActive ? 'active' : ''}`}
      >
        {renamingId === conv.id ? (
          <Form
            className="d-flex gap-1 flex-grow-1 me-1"
            onSubmit={(e) => {
              e.preventDefault();
              saveRename(conv.id, e);
            }}
          >
            <Form.Control
              ref={renameInputRef}
              size="sm"
              aria-label={t('pages.dashboard.renameInputLabel')}
              value={renameTitle}
              onChange={(e) => setRenameTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  onCancelRename?.();
                }
              }}
              className="bg-dark text-light border-secondary shadow-none"
            />
            <Button type="submit" size="sm" variant="success" aria-label={t('sidebar.saveTitle')}>
              <span aria-hidden="true">✓</span>
            </Button>
            {onCancelRename && (
              <Button
                type="button"
                size="sm"
                variant="outline-secondary"
                aria-label={t('pages.dashboard.cancelRename')}
                onClick={onCancelRename}
              >
                <span aria-hidden="true">✕</span>
              </Button>
            )}
          </Form>
        ) : (
          <button
            type="button"
            aria-current={isActive ? 'true' : undefined}
            className="bg-transparent border-0 p-0 text-start text-reset text-truncate me-2 fw-medium flex-grow-1"
            onClick={() => selectConversation(conv.id)}
          >
            💬 {conv.title || t('sidebar.untitled')}
          </button>
        )}
        <div className="d-flex gap-1">
          <Button
            variant="link"
            size="sm"
            className="p-0 text-muted text-decoration-none"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin?.(conv.id, e);
            }}
            title={isPinned ? t('sidebar.unpin') : t('sidebar.pin')}
            aria-label={isPinned ? t('sidebar.unpin') : t('sidebar.pin')}
          >
            <span aria-hidden="true" className={isPinned ? 'opacity-100' : 'opacity-50'}>
              📌
            </span>
          </Button>
          {renamingId !== conv.id && (
            <Button
              variant="link"
              size="sm"
              className="p-0 text-muted text-decoration-none"
              onClick={(e) => startRename(conv, e)}
              title={t('sidebar.rename')}
              aria-label={t('sidebar.rename')}
            >
              <span aria-hidden="true">✏️</span>
            </Button>
          )}
          <Button
            variant="link"
            size="sm"
            className="p-0 text-muted text-decoration-none"
            onClick={(e) => handleDeleteConversation(conv.id, e)}
            title={t('sidebar.delete')}
            aria-label={t('sidebar.delete')}
          >
            <span aria-hidden="true">🗑️</span>
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="sidebar-wrapper glass-panel">
      <div data-tour="sidebar-search">
        <Button
          className="btn-accent w-100 mb-3 py-2 d-flex align-items-center justify-content-center gap-2"
          onClick={onNewConversation}
        >
          <span aria-hidden="true">➕</span> {t('sidebar.newConversation')}
        </Button>

        {onSelectProject && (
          <div className="mb-3">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small text-muted fw-semibold">
                {t('sidebar.projectsTitle')}
              </span>
              {onNewProject && (
                <Button
                  type="button"
                  size="sm"
                  variant="link"
                  className="p-0 text-decoration-none small"
                  onClick={onNewProject}
                  title={t('sidebar.newProject')}
                  aria-label={t('sidebar.newProject')}
                >
                  + {t('sidebar.newProject')}
                </Button>
              )}
            </div>
            <div
              className="d-flex flex-wrap gap-1"
              role="group"
              aria-label={t('sidebar.projectsTitle')}
            >
              <Button
                type="button"
                size="sm"
                variant={activeProjectId == null ? 'primary' : 'outline-secondary'}
                className="py-0 px-2"
                aria-pressed={activeProjectId == null}
                onClick={() => onSelectProject(null)}
              >
                {t('sidebar.allProjects')}
              </Button>
              {projects.map((proj) => {
                const selected = activeProjectId === proj.id;
                return (
                  <div key={proj.id} className="d-inline-flex align-items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={selected ? 'primary' : 'outline-secondary'}
                      className="py-0 px-2 text-truncate"
                      style={{ maxWidth: 140 }}
                      aria-pressed={selected}
                      onClick={() => onSelectProject(proj.id)}
                      title={proj.description || proj.name}
                    >
                      📁 {proj.name}
                    </Button>
                    {selected && onEditProject && (
                      <Button
                        type="button"
                        size="sm"
                        variant="link"
                        className="p-0 text-muted text-decoration-none"
                        onClick={() => onEditProject(proj)}
                        title={t('sidebar.editProject')}
                        aria-label={t('sidebar.editProject')}
                      >
                        <span aria-hidden="true">⚙️</span>
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <MessageSearch
          onSearchChange={setSearchTerm}
          onSelectConversation={(id: string | number) => {
            selectConversation(id);
            invalidateConversations();
          }}
        />
      </div>

      <div
        className="conversation-scroll flex-grow-1 pe-1"
      >
        {isLoading && conversations.length === 0 ? (
          <div className="text-center p-4" aria-live="polite" aria-busy="true">
            <Spinner animation="border" size="sm" variant="primary" />
            <div className="small text-muted mt-2">{t('sidebar.loading')}</div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="text-center text-muted p-4">
            <small>{t('sidebar.empty')}</small>
          </div>
        ) : filteredConversations.length === 0 && searchTerm.trim() ? (
          <div className="text-center text-muted p-4">
            <small>{t('sidebar.noResults').replace('{query}', searchTerm)}</small>
          </div>
        ) : (
          <VirtualFrame
            data={rows}
            computeItemKey={(_index, row) => row.key}
            components={{ List: SidebarList, Item: SidebarRow }}
            itemContent={(_index, row) => {
              if (row.kind === 'header') {
                return (
                  <div className="small text-uppercase text-muted fw-bold px-2 py-1">
                    {row.label}
                  </div>
                );
              }
              if (row.kind === 'more') {
                return (
                  <div className="text-center py-2">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      disabled={isFetchingNextPage}
                      onClick={() => loadMore()}
                    >
                      {isFetchingNextPage ? (
                        <Spinner animation="border" size="sm" />
                      ) : (
                        t('sidebar.loadMore')
                      )}
                    </Button>
                  </div>
                );
              }
              return renderCard(row.conv);
            }}
          />
        )}
      </div>
    </div>
  );
}

export default React.memo(DashboardSidebar);
