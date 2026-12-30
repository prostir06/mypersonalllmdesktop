import React, { useCallback, useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import ChatBoxOptimized from '../components/ChatBoxOptimized';
import ConfirmModal from '../components/ConfirmModal';
import {
  useAutoSelectConversation,
  useConversations,
  useCreateConversation,
  useDeleteConversation,
  useInvalidateConversations,
  useRenameConversation,
  useTogglePinConversation,
} from '../hooks/useConversations';
import { isSameConversation } from './dashboard/isSameConversation';
import DashboardSidebar from './dashboard/DashboardSidebar';
import NewConversationModal from './dashboard/NewConversationModal';
import ProjectModal from './dashboard/ProjectModal';
import {
  useCreateProject,
  useDeleteProject,
  useProjects,
  useUpdateProject,
} from '../hooks/useProjects';
import type { ProjectItem } from '../services/api/projects';
import { useI18n } from '../i18n/I18nContext';

function conversationIdFromSearch(
  searchParams: URLSearchParams
): number | null {
  const cid = searchParams.get('conversation');
  if (cid && /^\d+$/.test(cid)) return Number(cid);
  return null;
}

const Dashboard: React.FC = () => {
  const { t } = useI18n();
  const [showNewConvModal, setShowNewConvModal] = useState(false);
  const [newConvTitle, setNewConvTitle] = useState('');
  const [renamingId, setRenamingId] = useState<string | number | null>(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | number | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // URL is the source of truth — avoids syncing searchParams into state via effect.
  const activeConversation = useMemo(
    () => conversationIdFromSearch(searchParams),
    [searchParams]
  );

  const selectConversation = useCallback(
    (id: string | number | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (id == null) next.delete('conversation');
          else next.set('conversation', String(id));
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const {
    conversations,
    isLoading,
    hasMore,
    loadMore,
    isFetchingNextPage,
  } = useConversations(activeProjectId);
  const { data: projects = [] } = useProjects();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();
  const createConversation = useCreateConversation();
  const deleteConversation = useDeleteConversation();
  const renameConversation = useRenameConversation();
  const invalidateConversations = useInvalidateConversations();
  const togglePinMutation = useTogglePinConversation();

  useAutoSelectConversation(
    conversations,
    activeConversation,
    selectConversation
  );

  const handleNewConversation = useCallback(async () => {
    try {
      const created = await createConversation.mutateAsync({
        title: newConvTitle || t('pages.dashboard.defaultNewTitle'),
        projectId: activeProjectId,
      });
      selectConversation(created.id);
      setNewConvTitle('');
      setShowNewConvModal(false);
    } catch (error) {
      console.error('Failed to create conversation:', error);
      const ax = error as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || t('pages.dashboard.createFailed'));
    }
  }, [createConversation, newConvTitle, activeProjectId, selectConversation, t]);

  const handleDeleteConversation = useCallback(
    (convId: string | number, e?: MouseEvent) => {
      if (e) e.stopPropagation();
      setDeleteTarget(convId);
    },
    []
  );

  const openNewConversation = useCallback(() => setShowNewConvModal(true), []);

  const onTogglePin = useCallback(
    (id: string | number, e: MouseEvent) => {
      e.stopPropagation();
      togglePinMutation.mutate(id, {
        onError: (err: unknown) => {
          const ax = err as AxiosError<{ error?: string }>;
          console.warn('Failed to toggle pin:', err);
          toast.error(
            ax.response?.data?.error || t('pages.dashboard.pinToggleFailed')
          );
        },
      });
    },
    [togglePinMutation, t]
  );

  const confirmDelete = async () => {
    if (deleteTarget == null) return;
    try {
      await deleteConversation.mutateAsync(deleteTarget);
      if (isSameConversation(activeConversation, deleteTarget)) {
        const remaining = conversations.filter((c) => c.id !== deleteTarget);
        selectConversation(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
      const ax = error as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || t('pages.dashboard.deleteFailed'));
    } finally {
      setDeleteTarget(null);
    }
  };

  const startRename = useCallback(
    (conv: { id: string | number; title?: string }, e: MouseEvent) => {
      e.stopPropagation();
      setRenamingId(conv.id);
      setRenameTitle(conv.title || '');
    },
    []
  );

  const saveRename = useCallback(
    async (convId: string | number, e?: FormEvent | MouseEvent) => {
    e?.stopPropagation();
    const title = renameTitle.trim() || t('pages.dashboard.defaultChatTitle');
    try {
      await renameConversation.mutateAsync({ id: convId, title });
      setRenamingId(null);
      toast.success(t('pages.dashboard.renameSuccess'));
    } catch (err: unknown) {
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || t('pages.dashboard.renameFailed'));
    }
  },
    [renameConversation, renameTitle, t]
  );

  const onNewMessage = useCallback(
    (newId?: string | number) => {
      invalidateConversations();
      if (newId) selectConversation(newId);
    },
    [invalidateConversations, selectConversation]
  );

  return (
    <Row className="g-3 dashboard-shell">
      <Col md={4} lg={3}>
        <DashboardSidebar
          conversations={conversations}
          isLoading={isLoading}
          hasMore={hasMore}
          loadMore={loadMore}
          isFetchingNextPage={isFetchingNextPage}
          activeConversation={activeConversation}
          selectConversation={selectConversation}
          invalidateConversations={invalidateConversations}
          renamingId={renamingId}
          renameTitle={renameTitle}
          setRenameTitle={setRenameTitle}
          startRename={startRename}
          saveRename={saveRename}
          onCancelRename={() => setRenamingId(null)}
          handleDeleteConversation={handleDeleteConversation}
          onTogglePin={onTogglePin}
          onNewConversation={openNewConversation}
          projects={projects}
          activeProjectId={activeProjectId}
          onSelectProject={setActiveProjectId}
          onNewProject={() => {
            setEditingProject(null);
            setShowProjectModal(true);
          }}
          onEditProject={(proj) => {
            setEditingProject(proj);
            setShowProjectModal(true);
          }}
        />
      </Col>

      <Col md={8} lg={9}>
        <ChatBoxOptimized
          conversationId={activeConversation}
          onNewMessage={onNewMessage}
        />
      </Col>

      <NewConversationModal
        show={showNewConvModal}
        title={newConvTitle}
        isCreating={createConversation.isPending}
        onTitleChange={setNewConvTitle}
        onHide={() => setShowNewConvModal(false)}
        onCreate={handleNewConversation}
      />

      <ProjectModal
        show={showProjectModal}
        project={editingProject}
        isSaving={createProject.isPending || updateProject.isPending}
        isDeleting={deleteProject.isPending}
        onHide={() => setShowProjectModal(false)}
        onSave={async (payload) => {
          if (editingProject) {
            await updateProject.mutateAsync({ id: editingProject.id, payload });
          } else {
            const res = await createProject.mutateAsync(payload);
            setActiveProjectId(res.data.project.id);
          }
          setShowProjectModal(false);
        }}
        onDelete={async (id) => {
          await deleteProject.mutateAsync(id);
          if (activeProjectId === id) setActiveProjectId(null);
          setShowProjectModal(false);
        }}
      />

      <ConfirmModal
        show={deleteTarget != null}
        title={t('pages.dashboard.deleteModalTitle')}
        message={t('pages.dashboard.deleteModalBody')}
        confirmLabel={t('pages.dashboard.deleteModalConfirm')}
        loading={deleteConversation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Row>
  );
};

export default Dashboard;
