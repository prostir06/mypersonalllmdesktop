import type { Locale } from '../locales';

export interface ProjectsMessages {
  createTitle: string;
  editTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  systemPromptLabel: string;
  systemPromptPlaceholder: string;
  documentsLabel: string;
  noReadyDocs: string;
  save: string;
  saving: string;
  delete: string;
  cancel: string;
  loadingDocs: string;
  docsLoadFailed: string;
  saveFailed: string;
  deleteFailed: string;
}

export const projectsMessages: Record<Locale, ProjectsMessages> = {
  uk: {
    createTitle: 'Новий проєкт',
    editTitle: 'Налаштування проєкту',
    nameLabel: 'Назва проєкту',
    namePlaceholder: 'Наприклад, Договори 2026',
    descriptionLabel: 'Опис (необов’язково)',
    descriptionPlaceholder: 'Коротко про призначення проєкту',
    systemPromptLabel: 'Системна інструкція проєкту',
    systemPromptPlaceholder: 'Автоматично додається до всіх чатів у цьому проєкті…',
    documentsLabel: 'Документи бази знань (RAG) проєкту',
    noReadyDocs: 'Немає готових документів. Завантажте їх через кнопку «Документи».',
    save: 'Зберегти проєкт',
    saving: 'Збереження...',
    delete: 'Видалити проєкт',
    cancel: 'Скасувати',
    loadingDocs: 'Завантаження документів…',
    docsLoadFailed: 'Не вдалося завантажити список документів бази знань.',
    saveFailed: 'Не вдалося зберегти проєкт',
    deleteFailed: 'Не вдалося видалити проєкт',
  },
  en: {
    createTitle: 'New project',
    editTitle: 'Project settings',
    nameLabel: 'Project name',
    namePlaceholder: 'e.g. Contracts 2026',
    descriptionLabel: 'Description (optional)',
    descriptionPlaceholder: 'Short note about this workspace',
    systemPromptLabel: 'Project system instruction',
    systemPromptPlaceholder: 'Automatically prepended to all chats in this project…',
    documentsLabel: 'Project knowledge base (RAG) documents',
    noReadyDocs: 'No ready documents yet. Upload files via the Documents button.',
    save: 'Save project',
    saving: 'Saving...',
    delete: 'Delete project',
    cancel: 'Cancel',
    loadingDocs: 'Loading documents…',
    docsLoadFailed: 'Failed to load knowledge base documents.',
    saveFailed: 'Failed to save project',
    deleteFailed: 'Failed to delete project',
  },
};
