import type { Locale } from '../locales';

export interface HooksUtilsMessages {
  documents: {
    readyForRag: string;
    indexedWithoutEmbeddings: string;
    indexingFailed: string;
    acceptedBackground: string;
    uploadError: string;
    deletedInfo: string;
    deleteError: string;
    requeueInfo: string;
    retryError: string;
    embeddingsUpdated: string;
    reindexError: string;
  };
  exportChat: {
    mdHeader: string;
    userHeading: string;
    assistantHeading: string;
    pdfUser: string;
    pdfAssistant: string;
    noMessages: string;
    mdSuccess: string;
    pdfSuccess: string;
    exportError: string;
  };
  attachments: {
    invalidImageType: string;
    imageAdded: string;
    imageProcessError: string;
    invalidDocType: string;
    maxAttachments: string;
    fileAddedTruncated: string;
    fileAdded: string;
    fileProcessError: string;
  };
  models: {
    selectedSuffix: string;
    localSuffix: string;
    nameRequired: string;
    updated: string;
    added: string;
    saveError: string;
    deleted: string;
    deleteError: string;
  };
  memory: {
    createError: string;
    updateError: string;
    deleteError: string;
    refreshSummaryError: string;
    loadError: string;
    userLoadError: string;
  };
  history: {
    loadError: string;
  };
  stream: {
    ragUnavailable: string;
    quotaExhausted: string;
    payloadTooLarge: string;
    invalidApiKey: string;
    networkTimeout: string;
    modelUnavailable: string;
    genericError: string;
    generationStopped: string;
  };
  desktop: {
    checkingUpdates: string;
  };
  auth: {
    sessionExpired: string;
  };
  utils: {
    copyFailed: string;
    imageLoadFailed: string;
    fileReadFailed: string;
    defaultDocxTitle: string;
    defaultMermaidTitle: string;
    defaultSvgTitle: string;
    defaultHtmlTitle: string;
  };
}

export const hooksMessages: Record<Locale, HooksUtilsMessages> = {
  uk: {
    documents: {
      readyForRag: 'Файл "{name}" готовий до RAG',
      indexedWithoutEmbeddings:
        'Документ проіндексовано без embeddings — натисніть «Переіндексувати» або перезавантажте файл',
      indexingFailed:
        'Індексація "{name}" не вдалася. Спробуйте повторити або завантажте знову.',
      acceptedBackground:
        '📄 Файл "{name}" прийнято. Індексація виконується у фоні…',
      uploadError: 'Помилка завантаження файлу',
      deletedInfo: 'Файл видалено.',
      deleteError: 'Не вдалося видалити файл',
      requeueInfo: 'Повторну індексацію поставлено в чергу…',
      retryError: 'Не вдалося повторити індексацію',
      embeddingsUpdated: 'Embeddings оновлено',
      reindexError: 'Не вдалося переіндексувати документ',
    },
    exportChat: {
      mdHeader: '# Експорт чату — {date}\n\n',
      userHeading: '👤 Ви',
      assistantHeading: '🤖 Assistant',
      pdfUser: 'Ви',
      pdfAssistant: 'Assistant',
      noMessages: 'Немає повідомлень для експорту.',
      mdSuccess: 'Чат експортовано у Markdown! 📄',
      pdfSuccess: 'Чат експортовано у PDF! 📕',
      exportError: 'Помилка експорту',
    },
    attachments: {
      invalidImageType: 'Будь ласка, оберіть зображення (JPG, PNG, WebP)',
      imageAdded: '🖼️ Зображення додано до повідомлення!',
      imageProcessError: 'Не вдалося обробити зображення',
      invalidDocType: 'Дозволено лише PDF, XLSX, TXT, MD',
      maxAttachments: 'Максимум 5 вкладень на повідомлення',
      fileAddedTruncated: 'Файл додано (обрізано до {chars} символів)',
      fileAdded: 'Файл додано до повідомлення',
      fileProcessError: 'Помилка обробки файлу',
    },
    models: {
      selectedSuffix: '{name} (Обрана)',
      localSuffix: '{name} (Локальна)',
      nameRequired: 'Назва та model_id обовʼязкові',
      updated: 'Модель оновлено',
      added: 'Модель додано',
      saveError: 'Не вдалося зберегти модель',
      deleted: 'Модель видалено',
      deleteError: 'Не вдалося видалити модель',
    },
    memory: {
      createError: 'Не вдалося створити нотатку',
      updateError: 'Не вдалося оновити нотатку',
      deleteError: 'Не вдалося видалити нотатку',
      refreshSummaryError: 'Не вдалося оновити підсумок',
      loadError: 'Не вдалося завантажити памʼять розмови',
      userLoadError: 'Помилка завантаження',
    },
    history: {
      loadError: 'Не вдалося завантажити історію повідомлень',
    },
    stream: {
      ragUnavailable: 'Контекст RAG тимчасово недоступний',
      quotaExhausted: 'Ліміт на сьогодні вичерпано — додайте власний ключ',
      payloadTooLarge:
        'Розмір файлу або зображення занадто великий. Будь ласка, оберіть менший файл.',
      invalidApiKey:
        'Невірний або відсутній API ключ. Перевірте Налаштування AI.',
      networkTimeout: 'Проблема з мережею або таймаутом. Спробуйте ще раз.',
      modelUnavailable:
        'Обрана модель недоступна. Змініть модель у Налаштуваннях AI.',
      genericError: 'Не вдалося отримати відповідь від AI. Спробуйте ще раз.',
      generationStopped: 'Генерацію зупинено',
    },
    desktop: {
      checkingUpdates: 'Перевіряємо оновлення…',
    },
    auth: {
      sessionExpired: 'Сесія закінчилася. Будь ласка, увійдіть знову.',
    },
    utils: {
      copyFailed: 'Не вдалося скопіювати',
      imageLoadFailed: 'Не вдалося завантажити зображення',
      fileReadFailed: 'Помилка читання файлу',
      defaultDocxTitle: 'Документ Word (DOCX)',
      defaultMermaidTitle: 'Діаграма Mermaid',
      defaultSvgTitle: 'Векторне зображення SVG',
      defaultHtmlTitle: 'Інтерактивний HTML',
    },
  },
  en: {
    documents: {
      readyForRag: 'File "{name}" is ready for RAG',
      indexedWithoutEmbeddings:
        'Document indexed without embeddings — click "Re-index" or re-upload the file',
      indexingFailed:
        'Indexing "{name}" failed. Try retrying or upload again.',
      acceptedBackground:
        '📄 File "{name}" accepted. Indexing in the background…',
      uploadError: 'Failed to upload file',
      deletedInfo: 'File deleted.',
      deleteError: 'Failed to delete file',
      requeueInfo: 'Re-indexing queued…',
      retryError: 'Failed to retry indexing',
      embeddingsUpdated: 'Embeddings updated',
      reindexError: 'Failed to re-index document',
    },
    exportChat: {
      mdHeader: '# Chat Export — {date}\n\n',
      userHeading: '👤 You',
      assistantHeading: '🤖 Assistant',
      pdfUser: 'You',
      pdfAssistant: 'Assistant',
      noMessages: 'No messages to export.',
      mdSuccess: 'Chat exported to Markdown! 📄',
      pdfSuccess: 'Chat exported to PDF! 📕',
      exportError: 'Export failed',
    },
    attachments: {
      invalidImageType: 'Please select an image (JPG, PNG, WebP)',
      imageAdded: '🖼️ Image attached to message!',
      imageProcessError: 'Failed to process image',
      invalidDocType: 'Only PDF, XLSX, TXT, MD are allowed',
      maxAttachments: 'Maximum 5 attachments per message',
      fileAddedTruncated: 'File attached (truncated to {chars} chars)',
      fileAdded: 'File attached to message',
      fileProcessError: 'Failed to process file',
    },
    models: {
      selectedSuffix: '{name} (Selected)',
      localSuffix: '{name} (Local)',
      nameRequired: 'Name and model_id are required',
      updated: 'Model updated',
      added: 'Model added',
      saveError: 'Failed to save model',
      deleted: 'Model deleted',
      deleteError: 'Failed to delete model',
    },
    memory: {
      createError: 'Failed to create note',
      updateError: 'Failed to update note',
      deleteError: 'Failed to delete note',
      refreshSummaryError: 'Failed to refresh summary',
      loadError: 'Failed to load conversation memory',
      userLoadError: 'Loading error',
    },
    history: {
      loadError: 'Failed to load message history',
    },
    stream: {
      ragUnavailable: 'RAG context is temporarily unavailable',
      quotaExhausted: 'Daily limit reached — add your own API key',
      payloadTooLarge:
        'File or image is too large. Please choose a smaller file.',
      invalidApiKey:
        'Invalid or missing API key. Check AI Settings.',
      networkTimeout: 'Network or timeout issue. Please try again.',
      modelUnavailable:
        'Selected model is unavailable. Change the model in AI Settings.',
      genericError: 'Failed to get a response from AI. Please try again.',
      generationStopped: 'Generation stopped',
    },
    desktop: {
      checkingUpdates: 'Checking for updates…',
    },
    auth: {
      sessionExpired: 'Session expired. Please sign in again.',
    },
    utils: {
      copyFailed: 'Failed to copy',
      imageLoadFailed: 'Failed to load image',
      fileReadFailed: 'Failed to read file',
      defaultDocxTitle: 'Word Document (DOCX)',
      defaultMermaidTitle: 'Mermaid Diagram',
      defaultSvgTitle: 'SVG Vector Image',
      defaultHtmlTitle: 'Interactive HTML',
    },
  },
};
