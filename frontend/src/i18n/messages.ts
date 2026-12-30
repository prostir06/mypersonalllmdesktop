import { DEFAULT_LOCALE, isLocale, LOCALE_STORAGE_KEY, type Locale } from './locales';
import { toolbarMessages, type ToolbarMessages } from './toolbarMessages';
import { pagesMessages, type PagesMessages } from './domains/pagesMessages';
import { chatMessages, type ChatMessages } from './domains/chatMessages';
import {
  docsPromptsMessages,
  type DocsPromptsMessages,
} from './domains/docsPromptsMessages';
import {
  settingsMessages,
  type SettingsMessages,
} from './domains/settingsMessages';
import {
  guideMessages,
  type GuideAdminMessages,
} from './domains/guideMessages';
import {
  hooksMessages,
  type HooksUtilsMessages,
} from './domains/hooksMessages';

export type TranslateParams = Record<string, string | number>;

export interface Messages {
  nav: {
    dashboard: string;
    settings: string;
    profile: string;
    logout: string;
    guide: string;
    language: string;
  };
  auth: {
    loginTitle: string;
    registerTitle: string;
    email: string;
    password: string;
    submitLogin: string;
    submitRegister: string;
    noAccount: string;
    haveAccount: string;
    loginLink: string;
    registerLink: string;
  };
  settings: {
    title: string;
    tabGeneral: string;
    tabApiKeys: string;
    tabModels: string;
    tabMemory: string;
    tabMcp: string;
    tabUpdates: string;
    tabTeam: string;
  };
  common: {
    loading: string;
    save: string;
    cancel: string;
    languageUk: string;
    languageEn: string;
    notFoundTitle: string;
    notFoundBody: string;
    notFoundHome: string;
  };
  composer: {
    attachedImageAlt: string;
    attachedImageHint: string;
    removeImage: string;
    removeAttachment: string;
    placeholder: string;
    messageLabel: string;
    attachImage: string;
    attachImageTitle: string;
    attachFile: string;
    attachFileTitle: string;
    webSearchOn: string;
    webSearchOff: string;
    webSearchGeminiOnly: string;
    webSearchToggle: string;
    stopRecording: string;
    startVoice: string;
    voiceTitle: string;
    stopGeneration: string;
    stop: string;
    send: string;
  };
  sidebar: {
    listLabel: string;
    pinned: string;
    recent: string;
    saveTitle: string;
    untitled: string;
    pin: string;
    unpin: string;
    rename: string;
    delete: string;
    newConversation: string;
    loading: string;
    empty: string;
    noResults: string;
    loadMore: string;
    searchPlaceholder: string;
    searchLabel: string;
    clearSearch: string;
    searchSubmit: string;
    searchMinLength: string;
    searchFailed: string;
    noMessages: string;
    chatFallback: string;
  };
  toolbar: ToolbarMessages;
  pages: PagesMessages;
  chat: ChatMessages;
  docsPrompts: DocsPromptsMessages;
  settingsUi: SettingsMessages;
  guideUi: GuideAdminMessages;
  hooksUi: HooksUtilsMessages;
  tour: {
    sidebarSearchTitle: string;
    sidebarSearchContent: string;
    modelSelectorTitle: string;
    modelSelectorContent: string;
    toolsToggleTitle: string;
    toolsToggleContent: string;
    webSearchToggleTitle: string;
    webSearchToggleContent: string;
    messageInputTitle: string;
    messageInputContent: string;
    headerActionsTitle: string;
    headerActionsContent: string;
  };
}

export const messages: Record<Locale, Messages> = {
  uk: {
    nav: {
      dashboard: '💬 Чат',
      settings: '⚙️ Налаштування AI',
      profile: '👤 Профіль',
      logout: 'Вийти',
      guide: '🧭 Гід',
      language: 'Мова',
    },
    auth: {
      loginTitle: 'Вхід до LLM Assistant',
      registerTitle: 'Створити акаунт',
      email: 'Email адреса',
      password: 'Пароль',
      submitLogin: 'Увійти в кабінет 🚀',
      submitRegister: 'Зареєструватися ✨',
      noAccount: 'Немаєте облікового запису?',
      haveAccount: 'Вже маєте обліковий запис?',
      loginLink: 'Увійти',
      registerLink: 'Зареєструватись',
    },
    settings: {
      title: '⚙️ Налаштування AI',
      tabGeneral: 'Загальні',
      tabApiKeys: 'API Ключі',
      tabModels: 'Каталог моделей',
      tabMemory: "Пам'ять",
      tabMcp: 'MCP Сервери',
      tabUpdates: 'Оновлення',
      tabTeam: 'Команда',
    },
    common: {
      loading: 'Завантаження',
      save: 'Зберегти',
      cancel: 'Скасувати',
      languageUk: 'Українська',
      languageEn: 'English',
      notFoundTitle: '404',
      notFoundBody: 'Сторінку не знайдено',
      notFoundHome: 'На головну',
    },
    composer: {
      attachedImageAlt: 'Прикріплене зображення',
      attachedImageHint: '🖼️ Зображення буде передано моделі',
      removeImage: 'Видалити зображення',
      removeAttachment: 'Видалити вкладення',
      placeholder: 'Напишіть запитання... (Enter — надіслати, Shift+Enter — новий рядок)',
      messageLabel: 'Введення повідомлення',
      attachImage: 'Додати зображення',
      attachImageTitle: 'Додати зображення (Vision)',
      attachFile: 'Додати файл',
      attachFileTitle: 'Додати файл (PDF, XLSX, TXT, MD)',
      webSearchOn: 'Вимкнути веб-пошук',
      webSearchOff: 'Увімкнути веб-пошук (Google Search Grounding)',
      webSearchGeminiOnly: 'Веб-пошук доступний для Google Gemini',
      webSearchToggle: 'Перемикач пошуку в інтернеті',
      stopRecording: 'Зупинити запис',
      startVoice: 'Увімкнути голосове введення',
      voiceTitle: 'Голосове введення (STT)',
      stopGeneration: 'Зупинити генерацію',
      stop: 'Зупинити',
      send: 'Надіслати',
    },
    sidebar: {
      listLabel: 'Список розмов',
      pinned: '📌 Закріплені',
      recent: '💬 Нещодавні',
      saveTitle: 'Зберегти назву',
      untitled: 'Новий чат',
      pin: 'Закріпити',
      unpin: 'Відкріпити',
      rename: 'Перейменувати',
      delete: 'Видалити розмову',
      newConversation: 'Нова розмова',
      loading: 'Завантаження розмов…',
      empty: 'Немає збережених розмов',
      noResults: 'Розмов не знайдено за запитом "{query}"',
      loadMore: 'Показати ще',
      searchPlaceholder: 'Пошук розмов та повідомлень...',
      searchLabel: 'Пошук розмов та повідомлень',
      clearSearch: 'Очистити пошук',
      searchSubmit: 'Шукати',
      searchMinLength: 'Мінімум 2 символи',
      searchFailed: 'Помилка пошуку',
      noMessages: 'Повідомлень не знайдено',
      chatFallback: 'Чат #{id}',
    },
    toolbar: toolbarMessages.uk,
    pages: pagesMessages.uk,
    chat: chatMessages.uk,
    docsPrompts: docsPromptsMessages.uk,
    settingsUi: settingsMessages.uk,
    guideUi: guideMessages.uk,
    hooksUi: hooksMessages.uk,
    tour: {
      sidebarSearchTitle: 'Керування розмовами та пошук',
      sidebarSearchContent:
        'Створюйте нові діалоги, закріплюйте важливі та миттєво фільтруйте список розмов у реальному часі.',
      modelSelectorTitle: 'Мультипровайдерні моделі',
      modelSelectorContent:
        'Обирайте між передовими моделями OpenAI, Google Gemini, Anthropic Claude та локальними моделями Ollama.',
      toolsToggleTitle: 'Автономні інструменти',
      toolsToggleContent:
        'Дозволяйте моделі самостійно шукати інформацію, дізнаватися точний час та запитувати підтвердження на важливі дії.',
      webSearchToggleTitle: 'Універсальний вебпошук',
      webSearchToggleContent:
        'Отримуйте найактуальніші факти з інтернету через SearXNG або Tavily з перевіреними цитатами джерел.',
      messageInputTitle: 'Ввід, файли та промпти',
      messageInputContent:
        'Прикріплюйте документи (PDF, Word, Excel) для відповідей по ваших файлах або обирайте готові ролі з бібліотеки.',
      headerActionsTitle: 'Налаштування та системні знання',
      headerActionsContent:
        'Керуйте API-ключами, переглядайте нотатки пам’яті та знайомтеся з архітектурою через Системний гід.',
    },
  },
  en: {
    nav: {
      dashboard: '💬 Chat',
      settings: '⚙️ AI Settings',
      profile: '👤 Profile',
      logout: 'Log out',
      guide: '🧭 Guide',
      language: 'Language',
    },
    auth: {
      loginTitle: 'Sign in to LLM Assistant',
      registerTitle: 'Create an account',
      email: 'Email address',
      password: 'Password',
      submitLogin: 'Sign in 🚀',
      submitRegister: 'Sign up ✨',
      noAccount: "Don't have an account?",
      haveAccount: 'Already have an account?',
      loginLink: 'Sign in',
      registerLink: 'Sign up',
    },
    settings: {
      title: '⚙️ AI Settings',
      tabGeneral: 'General',
      tabApiKeys: 'API Keys',
      tabModels: 'Model catalog',
      tabMemory: 'Memory',
      tabMcp: 'MCP Servers',
      tabUpdates: 'Updates',
      tabTeam: 'Team',
    },
    common: {
      loading: 'Loading',
      save: 'Save',
      cancel: 'Cancel',
      languageUk: 'Ukrainian',
      languageEn: 'English',
      notFoundTitle: '404',
      notFoundBody: 'Page not found',
      notFoundHome: 'Go home',
    },
    composer: {
      attachedImageAlt: 'Attached image',
      attachedImageHint: '🖼️ The image will be sent to the model',
      removeImage: 'Remove image',
      removeAttachment: 'Remove attachment',
      placeholder: 'Write a question... (Enter to send, Shift+Enter for a new line)',
      messageLabel: 'Message input',
      attachImage: 'Add image',
      attachImageTitle: 'Add image (Vision)',
      attachFile: 'Add file',
      attachFileTitle: 'Add file (PDF, XLSX, TXT, MD)',
      webSearchOn: 'Turn off web search',
      webSearchOff: 'Turn on web search (Google Search Grounding)',
      webSearchGeminiOnly: 'Web search is available for Google Gemini',
      webSearchToggle: 'Web search toggle',
      stopRecording: 'Stop recording',
      startVoice: 'Start voice input',
      voiceTitle: 'Voice input (STT)',
      stopGeneration: 'Stop generation',
      stop: 'Stop',
      send: 'Send',
    },
    sidebar: {
      listLabel: 'Conversation list',
      pinned: '📌 Pinned',
      recent: '💬 Recent',
      saveTitle: 'Save title',
      untitled: 'New chat',
      pin: 'Pin',
      unpin: 'Unpin',
      rename: 'Rename',
      delete: 'Delete conversation',
      newConversation: 'New conversation',
      loading: 'Loading conversations…',
      empty: 'No saved conversations',
      noResults: 'No conversations match "{query}"',
      loadMore: 'Show more',
      searchPlaceholder: 'Search conversations and messages...',
      searchLabel: 'Search conversations and messages',
      clearSearch: 'Clear search',
      searchSubmit: 'Search',
      searchMinLength: 'At least 2 characters',
      searchFailed: 'Search failed',
      noMessages: 'No messages found',
      chatFallback: 'Chat #{id}',
    },
    toolbar: toolbarMessages.en,
    pages: pagesMessages.en,
    chat: chatMessages.en,
    docsPrompts: docsPromptsMessages.en,
    settingsUi: settingsMessages.en,
    guideUi: guideMessages.en,
    hooksUi: hooksMessages.en,
    tour: {
      sidebarSearchTitle: 'Conversations and search',
      sidebarSearchContent:
        'Start new chats, pin important ones, and filter the conversation list in real time.',
      modelSelectorTitle: 'Multi-provider models',
      modelSelectorContent:
        'Choose between OpenAI, Google Gemini, Anthropic Claude, and local Ollama models.',
      toolsToggleTitle: 'Autonomous tools',
      toolsToggleContent:
        'Let the model search information, read the current time, and ask for confirmation on important actions.',
      webSearchToggleTitle: 'Universal web search',
      webSearchToggleContent:
        'Get fresh facts from the web via SearXNG or Tavily with source citations.',
      messageInputTitle: 'Input, files, and prompts',
      messageInputContent:
        'Attach documents (PDF, Word, Excel) for grounded answers or pick roles from the prompt library.',
      headerActionsTitle: 'Settings and system knowledge',
      headerActionsContent:
        'Manage API keys, memory notes, and explore the architecture via the System Guide.',
    },
  },
};

type LeafPaths<T, P extends string = ''> = T extends string
  ? P
  : {
      [K in keyof T & string]: LeafPaths<T[K], P extends '' ? K : `${P}.${K}`>;
    }[keyof T & string];

export type MessageKey = LeafPaths<Messages>;

export function translate(
  locale: Locale,
  key: string,
  params?: TranslateParams
): string {
  const value = key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object' && part in node) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, messages[locale]);
  if (typeof value !== 'string') return key;
  if (!params) return value;
  return value.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : full
  );
}

export function getCurrentLocale(): Locale {
  if (typeof document !== 'undefined') {
    const docLang = document.documentElement?.lang;
    if (isLocale(docLang)) return docLang;
  }
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LOCALE;
}

export function translateCurrent(key: MessageKey, params?: TranslateParams): string {
  return translate(getCurrentLocale(), key, params);
}
