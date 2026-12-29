import type { Locale } from '../locales';

export interface DocsPromptsMessages {
  docs: {
    modalTitle: string;
    introText: string;
    ragFallbackWarn: string;
    ragOllamaOk: string;
    uploading: string;
    uploadButton: string;
    uploadedFilesTitle: string;
    noFiles: string;
    showMore: string;
    done: string;
    statusIndexing: string;
    statusError: string;
    indexingHint: string;
    errorHint: string;
    chunksCount: string;
    noEmbeddingsSuffix: string;
    openInArtifactsAria: string;
    openInArtifacts: string;
    reindex: string;
    retryIndex: string;
    deleteFileAria: string;
    loadChunksError: string;
    loadingChunks: string;
    hideChunks: string;
    viewChunks: string;
    sheetLine: string;
    ragFallbackBadge: string;
  };
  prompts: {
    modalTitle: string;
    presetsTab: string;
    mineTab: string;
    close: string;
    presetsHint: string;
    loadError: string;
    missingFieldsWarn: string;
    savedSuccess: string;
    saveError: string;
    updateError: string;
    deletedInfo: string;
    deleteError: string;
    mineHint: string;
    nameLabel: string;
    textLabel: string;
    pinAllChats: string;
    saving: string;
    save: string;
    emptyMine: string;
    setRoleTitle: string;
    setRoleAria: string;
    unpin: string;
    pin: string;
    unpinAria: string;
    pinAria: string;
    deleteTitle: string;
    deleteAria: string;
  };
}

export const docsPromptsMessages: Record<Locale, DocsPromptsMessages> = {
  uk: {
    docs: {
      modalTitle: '📎 Менеджер RAG документів',
      introText:
        'Завантажте PDF, DOCX, XLSX або TXT файли. Обрані документи додаватимуть свій вміст до контексту AI.',
      ragFallbackWarn:
        'Семантичний пошук недоступний — увімкніть Ollama (провайдер) або додайте OpenAI key.',
      ragOllamaOk: 'Embeddings через Ollama (nomic-embed-text).',
      uploading: 'Завантаження…',
      uploadButton: '➕ Завантажити новий файл (PDF/DOCX/XLSX/TXT)',
      uploadedFilesTitle: 'Ваші завантажені файли:',
      noFiles: 'Файлів ще не завантажено.',
      showMore: 'Показати ще',
      done: 'Готово',
      statusIndexing: 'індексація…',
      statusError: 'помилка індексації',
      indexingHint: 'Документ індексується — вибір недоступний до готовності.',
      errorHint: 'Індексація не вдалася — вибір недоступний. Можна повторити.',
      chunksCount: '{count} фрагментів | ',
      noEmbeddingsSuffix: ' | без embeddings',
      openInArtifactsAria: 'Відкрити документ {filename} в панелі артефактів',
      openInArtifacts: '📄 Відкрити в Артефактах',
      reindex: 'Переіндексувати',
      retryIndex: 'Повторити індексацію',
      deleteFileAria: 'Видалити файл {filename}',
      loadChunksError: 'Не вдалося завантажити фрагменти',
      loadingChunks: 'Завантаження…',
      hideChunks: 'Сховати фрагменти',
      viewChunks: 'Переглянути фрагменти',
      sheetLine: 'Аркуш: {sheet}',
      ragFallbackBadge: 'RAG: fallback (без embeddings)',
    },
    prompts: {
      modalTitle: 'Бібліотека промптів',
      presetsTab: 'Готові ролі',
      mineTab: 'Мої промпти',
      close: 'Закрити',
      presetsHint: 'Оберіть роль — вона стане системною інструкцією для діалогу.',
      loadError: 'Не вдалося завантажити промпти',
      missingFieldsWarn: 'Вкажіть назву та текст промпту',
      savedSuccess: 'Промпт збережено',
      saveError: 'Помилка збереження',
      updateError: 'Помилка оновлення',
      deletedInfo: 'Промпт видалено',
      deleteError: 'Помилка видалення',
      mineHint:
        'Збережені промпти. Закріплені (📌) додаються до кожного запиту як контекст.',
      nameLabel: 'Назва',
      textLabel: 'Текст промпту',
      pinAllChats: 'Закріпити для всіх чатів',
      saving: 'Збереження...',
      save: 'Зберегти',
      emptyMine: 'Ще немає збережених промптів',
      setRoleTitle: 'Встановити як системну роль',
      setRoleAria: 'Встановити промпт "{title}" як системну роль',
      unpin: 'Відкріпити',
      pin: 'Закріпити',
      unpinAria: 'Відкріпити промпт "{title}"',
      pinAria: 'Закріпити промпт "{title}"',
      deleteTitle: 'Видалити',
      deleteAria: 'Видалити промпт "{title}"',
    },
  },
  en: {
    docs: {
      modalTitle: '📎 RAG Document Manager',
      introText:
        'Upload PDF, DOCX, XLSX, or TXT files. Selected documents will be added to the AI context.',
      ragFallbackWarn:
        'Semantic search unavailable — enable Ollama or add an OpenAI API key.',
      ragOllamaOk: 'Embeddings via Ollama (nomic-embed-text).',
      uploading: 'Uploading…',
      uploadButton: '➕ Upload new file (PDF/DOCX/XLSX/TXT)',
      uploadedFilesTitle: 'Your uploaded files:',
      noFiles: 'No files uploaded yet.',
      showMore: 'Show more',
      done: 'Done',
      statusIndexing: 'indexing…',
      statusError: 'indexing error',
      indexingHint: 'Document is indexing — selection is unavailable until ready.',
      errorHint: 'Indexing failed — selection unavailable. You can retry.',
      chunksCount: '{count} chunks | ',
      noEmbeddingsSuffix: ' | no embeddings',
      openInArtifactsAria: 'Open document {filename} in Artifacts panel',
      openInArtifacts: '📄 Open in Artifacts',
      reindex: 'Re-index',
      retryIndex: 'Retry indexing',
      deleteFileAria: 'Delete file {filename}',
      loadChunksError: 'Failed to load chunks',
      loadingChunks: 'Loading…',
      hideChunks: 'Hide chunks',
      viewChunks: 'View chunks',
      sheetLine: 'Sheet: {sheet}',
      ragFallbackBadge: 'RAG: fallback (no embeddings)',
    },
    prompts: {
      modalTitle: 'Prompt Library',
      presetsTab: 'Built-in Roles',
      mineTab: 'My Prompts',
      close: 'Close',
      presetsHint: 'Select a role to set it as the conversation system instruction.',
      loadError: 'Failed to load prompts',
      missingFieldsWarn: 'Enter a prompt title and text',
      savedSuccess: 'Prompt saved',
      saveError: 'Save failed',
      updateError: 'Update failed',
      deletedInfo: 'Prompt deleted',
      deleteError: 'Delete failed',
      mineHint:
        'Saved prompts. Pinned (📌) prompts are added to every request as context.',
      nameLabel: 'Title',
      textLabel: 'Prompt text',
      pinAllChats: 'Pin for all chats',
      saving: 'Saving...',
      save: 'Save',
      emptyMine: 'No saved prompts yet',
      setRoleTitle: 'Set as system role',
      setRoleAria: 'Set prompt "{title}" as system role',
      unpin: 'Unpin',
      pin: 'Pin',
      unpinAria: 'Unpin prompt "{title}"',
      pinAria: 'Pin prompt "{title}"',
      deleteTitle: 'Delete',
      deleteAria: 'Delete prompt "{title}"',
    },
  },
};
