import type { Locale } from '../locales';

export interface ChatMessages {
  box: {
    docLoadFailed: string;
    copied: string;
    regenerateWait: string;
    analyzeFilesPrompt: string;
    retry: string;
    checkSettings: string;
    roleSetSuccess: string;
    unknownError: string;
    roleSaveError: string;
  };
  message: {
    codeCopied: string;
    userLabel: string;
    assistantLabel: string;
    prevVersion: string;
    nextVersion: string;
    regenerate: string;
    stopTts: string;
    speakTtsTitle: string;
    speakTtsAria: string;
    speakingSuffix: string;
    copyMessage: string;
    viewArtifact: string;
    tokensTooltip: string;
    tokensCount: string;
    sourcesTitle: string;
    chunkSuffix: string;
    streamingEllipsis: string;
    loadingConversation: string;
    welcomeTitle: string;
    welcomeBody: string;
  };
  artifact: {
    navBlocked: string;
    codeCopied: string;
    downloadFailed: string;
    svgDownloadFailed: string;
    pngExportFailed: string;
    docxExportFailed: string;
    previewLabel: string;
    previewTab: string;
    editLabel: string;
    editTab: string;
    codeLabel: string;
    codeTab: string;
    loadingMermaid: string;
    dirtyChanges: string;
    editMode: string;
    resetChanges: string;
    editorLabel: string;
    editorPlaceholder: string;
    lineSingular: string;
    linePlural: string;
    copy: string;
    copyCode: string;
    downloadDocxLabel: string;
    exporting: string;
    exportSvgLabel: string;
    exportSvgTitle: string;
    exportPngLabel: string;
    exportPngTitle: string;
    download: string;
    downloadFile: string;
    exportDocx: string;
    collapse: string;
    fullscreen: string;
    close: string;
  };
  mermaid: {
    unknownSyntaxError: string;
    renderFailedPrefix: string;
    showDiagram: string;
    showCode: string;
    codeCopied: string;
    rendering: string;
  };
  memory: {
    title: string;
    summaryTitle: string;
    refreshNow: string;
    summaryEmptyPlaceholder: string;
    summaryAriaLabel: string;
    notesTitle: string;
    newNotePlaceholder: string;
    newNoteAriaLabel: string;
    addButton: string;
    loadingNotes: string;
    emptyNotes: string;
    editNoteAria: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
  };
  tools: {
    search_documents: string;
    web_search: string;
    calculate: string;
    get_current_time: string;
    read_memory: string;
    list_documents: string;
    get_system_help: string;
    statusError: string;
    statusDone: string;
    durationMs: string;
    collapse: string;
    details: string;
    arguments: string;
    errorPrefix: string;
    result: string;
    confirmDefaultTitle: string;
    confirmRequestPrefix: string;
    actionApproved: string;
    actionRejected: string;
    pendingConfirmation: string;
    changesTitle: string;
    colParam: string;
    colBefore: string;
    colAfter: string;
    actionError: string;
    approve: string;
    reject: string;
  };
  advisory: {
    ariaLabel: string;
    dismissLabel: string;
  };
}

export const chatMessages: Record<Locale, ChatMessages> = {
  uk: {
    box: {
      docLoadFailed: 'Не вдалося завантажити вміст документа',
      copied: 'Скопійовано! 📋',
      regenerateWait: 'Неможливо перегенерувати — оновіть історію чату',
      analyzeFilesPrompt:
        'Проаналізуй вкладені файли та відповідай на основі їхнього вмісту.',
      retry: 'Повторити',
      checkSettings: 'Перевірити налаштування',
      roleSetSuccess: 'Нову роль AI успішно встановлено! 💡',
      unknownError: 'невідома помилка',
      roleSaveError: 'Помилка збереження ролі: {message}',
    },
    message: {
      codeCopied: 'Код скопійовано! 📋',
      userLabel: '👤 Ви',
      assistantLabel: '🤖 Assistant',
      prevVersion: 'Попередня версія',
      nextVersion: 'Наступна версія',
      regenerate: 'Перегенерувати відповідь',
      stopTts: 'Зупинити озвучку',
      speakTtsTitle: 'Озвучити голосом (TTS)',
      speakTtsAria: 'Озвучити голосом',
      speakingSuffix: ' (грає...)',
      copyMessage: 'Копіювати повідомлення',
      viewArtifact: 'Переглянути артефакт: {title}',
      tokensTooltip: 'Вхідні: {prompt} | Вихідні: {completion}',
      tokensCount: '{count} токенів',
      sourcesTitle: 'Джерела',
      chunkSuffix: ' · фрагмент #{index}',
      streamingEllipsis: 'генерація...',
      loadingConversation: 'Завантаження розмови...',
      welcomeTitle: '👋 Ласкаво просимо!',
      welcomeBody:
        'Введіть запитання нижче, оберіть модель або додайте документи, щоб розпочати діалог.',
    },
    artifact: {
      navBlocked: 'Перехід з артефакта заблоковано',
      codeCopied: 'Код скопійовано в буфер',
      downloadFailed: 'Не вдалося завантажити файл',
      svgDownloadFailed: 'Не вдалося завантажити SVG',
      pngExportFailed: 'Не вдалося експортувати діаграму у PNG',
      docxExportFailed: 'Не вдалося експортувати документ у .docx',
      previewLabel: 'Попередній перегляд',
      previewTab: '👁️ Перегляд',
      editLabel: 'Редагувати',
      editTab: '✏️ Редагувати',
      codeLabel: 'Код',
      codeTab: '💻 Код',
      loadingMermaid: 'Завантаження рендерера діаграм...',
      dirtyChanges: 'Є незбережені зміни',
      editMode: 'Режим редагування',
      resetChanges: 'Скинути зміни',
      editorLabel: 'Редактор артефакту',
      editorPlaceholder: 'Введіть вміст артефакта...',
      lineSingular: 'рядок',
      linePlural: 'рядків',
      copy: 'Копіювати',
      copyCode: 'Копіювати код',
      downloadDocxLabel: 'Завантажити документ у форматі Word (.docx)',
      exporting: 'Експорт...',
      exportSvgLabel: 'Експорт діаграми у SVG',
      exportSvgTitle: 'Завантажити діаграму (.svg)',
      exportPngLabel: 'Експорт діаграми у PNG',
      exportPngTitle: 'Завантажити діаграму (.png)',
      download: 'Завантажити',
      downloadFile: 'Завантажити файл',
      exportDocx: 'Експорт у Word (.docx)',
      collapse: 'Згорнути',
      fullscreen: 'На весь екран',
      close: 'Закрити',
    },
    mermaid: {
      unknownSyntaxError: 'Невідома помилка синтаксису Mermaid',
      renderFailedPrefix: 'Не вдалося побудувати діаграму Mermaid:',
      showDiagram: 'Діаграма',
      showCode: 'Код',
      codeCopied: 'Код Mermaid скопійовано!',
      rendering: 'Рендеринг діаграми Mermaid...',
    },
    memory: {
      title: "🧠 Пам'ять розмови",
      summaryTitle: 'Підсумок',
      refreshNow: 'Оновити зараз',
      summaryEmptyPlaceholder: 'Підсумок ще порожній',
      summaryAriaLabel: 'Підсумок розмови',
      notesTitle: 'Нотатки',
      newNotePlaceholder: 'Нова нотатка',
      newNoteAriaLabel: 'Нова нотатка',
      addButton: 'Додати',
      loadingNotes: 'Завантаження нотаток',
      emptyNotes: 'Нотаток ще немає.',
      editNoteAria: 'Редагувати нотатку',
      save: 'Зберегти',
      cancel: 'Скасувати',
      edit: 'Редагувати',
      delete: 'Видалити',
    },
    tools: {
      search_documents: 'Пошук у документах',
      web_search: 'Веб-пошук',
      calculate: 'Обчислення',
      get_current_time: 'Поточний час',
      read_memory: "Перегляд пам'яті",
      list_documents: 'Список документів',
      get_system_help: 'Довідка системи',
      statusError: 'Помилка',
      statusDone: 'Виконано',
      durationMs: '({ms} мс)',
      collapse: 'Згорнути ▲',
      details: 'Деталі ▼',
      arguments: 'Аргументи:',
      errorPrefix: 'Помилка:',
      result: 'Результат:',
      confirmDefaultTitle: 'Підтвердження дії',
      confirmRequestPrefix: 'Запит на виконання: {tool}',
      actionApproved: 'Дію підтверджено',
      actionRejected: 'Дію відхилено',
      pendingConfirmation: 'Очікує підтвердження',
      changesTitle: 'Зміни:',
      colParam: 'Параметр',
      colBefore: 'Було',
      colAfter: 'Стане',
      actionError: 'Помилка обробки дії',
      approve: 'Підтвердити',
      reject: 'Відхилити',
    },
    advisory: {
      ariaLabel: 'Порада системи',
      dismissLabel: 'Приховати пораду',
    },
  },
  en: {
    box: {
      docLoadFailed: 'Failed to load document content',
      copied: 'Copied! 📋',
      regenerateWait: 'Cannot regenerate — refresh conversation history first',
      analyzeFilesPrompt:
        'Analyze the attached files and answer based on their content.',
      retry: 'Retry',
      checkSettings: 'Check settings',
      roleSetSuccess: 'New AI role set successfully! 💡',
      unknownError: 'unknown error',
      roleSaveError: 'Failed to save role: {message}',
    },
    message: {
      codeCopied: 'Code copied! 📋',
      userLabel: '👤 You',
      assistantLabel: '🤖 Assistant',
      prevVersion: 'Previous version',
      nextVersion: 'Next version',
      regenerate: 'Regenerate response',
      stopTts: 'Stop speaking',
      speakTtsTitle: 'Read aloud (TTS)',
      speakTtsAria: 'Read aloud',
      speakingSuffix: ' (speaking...)',
      copyMessage: 'Copy message',
      viewArtifact: 'View artifact: {title}',
      tokensTooltip: 'Input: {prompt} | Output: {completion}',
      tokensCount: '{count} tokens',
      sourcesTitle: 'Sources',
      chunkSuffix: ' · chunk #{index}',
      streamingEllipsis: 'generating...',
      loadingConversation: 'Loading conversation...',
      welcomeTitle: '👋 Welcome!',
      welcomeBody:
        'Type a question below, choose a model, or attach documents to start a conversation.',
    },
    artifact: {
      navBlocked: 'Navigation from artifact blocked',
      codeCopied: 'Code copied to clipboard',
      downloadFailed: 'Failed to download file',
      svgDownloadFailed: 'Failed to download SVG',
      pngExportFailed: 'Failed to export diagram to PNG',
      docxExportFailed: 'Failed to export document to .docx',
      previewLabel: 'Preview',
      previewTab: '👁️ Preview',
      editLabel: 'Edit',
      editTab: '✏️ Edit',
      codeLabel: 'Code',
      codeTab: '💻 Code',
      loadingMermaid: 'Loading diagram renderer...',
      dirtyChanges: 'Unsaved changes',
      editMode: 'Edit mode',
      resetChanges: 'Reset changes',
      editorLabel: 'Artifact editor',
      editorPlaceholder: 'Enter artifact content...',
      lineSingular: 'line',
      linePlural: 'lines',
      copy: 'Copy',
      copyCode: 'Copy code',
      downloadDocxLabel: 'Download Word document (.docx)',
      exporting: 'Exporting...',
      exportSvgLabel: 'Export diagram as SVG',
      exportSvgTitle: 'Download diagram (.svg)',
      exportPngLabel: 'Export diagram as PNG',
      exportPngTitle: 'Download diagram (.png)',
      download: 'Download',
      downloadFile: 'Download file',
      exportDocx: 'Export to Word (.docx)',
      collapse: 'Collapse',
      fullscreen: 'Fullscreen',
      close: 'Close',
    },
    mermaid: {
      unknownSyntaxError: 'Unknown Mermaid syntax error',
      renderFailedPrefix: 'Failed to render Mermaid diagram:',
      showDiagram: 'Diagram',
      showCode: 'Code',
      codeCopied: 'Mermaid code copied!',
      rendering: 'Rendering Mermaid diagram...',
    },
    memory: {
      title: '🧠 Conversation Memory',
      summaryTitle: 'Summary',
      refreshNow: 'Refresh now',
      summaryEmptyPlaceholder: 'Summary is empty yet',
      summaryAriaLabel: 'Conversation summary',
      notesTitle: 'Notes',
      newNotePlaceholder: 'New note',
      newNoteAriaLabel: 'New note',
      addButton: 'Add',
      loadingNotes: 'Loading notes',
      emptyNotes: 'No notes yet.',
      editNoteAria: 'Edit note',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
    },
    tools: {
      search_documents: 'Document Search',
      web_search: 'Web Search',
      calculate: 'Calculate',
      get_current_time: 'Current Time',
      read_memory: 'Read Memory',
      list_documents: 'Document List',
      get_system_help: 'System Help',
      statusError: 'Error',
      statusDone: 'Completed',
      durationMs: '({ms} ms)',
      collapse: 'Collapse ▲',
      details: 'Details ▼',
      arguments: 'Arguments:',
      errorPrefix: 'Error:',
      result: 'Result:',
      confirmDefaultTitle: 'Confirm Action',
      confirmRequestPrefix: 'Execution request: {tool}',
      actionApproved: 'Action approved',
      actionRejected: 'Action rejected',
      pendingConfirmation: 'Awaiting confirmation',
      changesTitle: 'Changes:',
      colParam: 'Parameter',
      colBefore: 'Before',
      colAfter: 'After',
      actionError: 'Failed to process action',
      approve: 'Approve',
      reject: 'Reject',
    },
    advisory: {
      ariaLabel: 'System tip',
      dismissLabel: 'Dismiss tip',
    },
  },
};
