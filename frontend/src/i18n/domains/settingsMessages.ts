import type { Locale } from '../locales';
import {
  settingsExtraMessages,
  type SettingsExtraMessages,
} from './settingsExtraMessages';

export interface SettingsMessages extends SettingsExtraMessages {
  view: {
    ollamaFound: string;
    ollamaEmpty: string;
    ollamaConnectError: string;
    savedSuccess: string;
    saveError: string;
    openaiCleared: string;
    openaiSaved: string;
    openaiError: string;
    geminiSaved: string;
    geminiSaveError: string;
    geminiCleared: string;
    geminiClearError: string;
    claudeSaved: string;
    claudeSaveError: string;
    claudeCleared: string;
    claudeClearError: string;
    loading: string;
    modelsHeading: string;
    updatesDesktopOnly: string;
  };
  general: {
    toolsHeading: string;
    toolsLabel: string;
    toolsHint: string;
    chatDisplayHeading: string;
    showTokensLabel: string;
    saveAria: string;
    saving: string;
    saveButton: string;
    providerCardTitle: string;
    providerLabel: string;
    defaultModelLabel: string;
    noModelsOption: string;
    addModelHint: string;
    checkOllama: string;
    paramsTitle: string;
    temperatureLabel: string;
    tempExact: string;
    tempCreative: string;
    maxTokensLabel: string;
    systemPromptTitle: string;
    systemPromptLabel: string;
    systemPromptPlaceholder: string;
    systemPromptHint: string;
    ragStatusTitle: string;
    embeddingProviderLabel: string;
    embAuto: string;
    embOpenai: string;
    embOllama: string;
    embFallback: string;
    embHint: string;
    ragFallbackWarn: string;
    ragOllamaOk: string;
    ragOpenaiOk: string;
  };
  keys: {
    openaiSaved: string;
    openaiSaveError: string;
    openaiCleared: string;
    openaiClearError: string;
    configured: string;
    apiKeyLabel: string;
    openaiHint: string;
    saveOpenai: string;
    deleteKey: string;
    geminiConfigured: string;
    geminiNotSet: string;
    geminiHintPrefix: string;
    geminiHintSuffix: string;
    geminiInputAria: string;
    geminiPlaceholder: string;
    saving: string;
    saveKey: string;
    claudeSaved: string;
    claudeNotSet: string;
    claudeHintPrefix: string;
    claudeHintSuffix: string;
    claudeInputAria: string;
    claudePlaceholder: string;
    hideKeyAria: string;
    showKeyAria: string;
    hide: string;
    show: string;
    claudePrefixWarn: string;
    saveClaude: string;
    deleteClaude: string;
  };
}

export const settingsMessages: Record<Locale, SettingsMessages> = {
  uk: {
    ...settingsExtraMessages.uk,
    view: {
      ollamaFound: 'Знайдено {count} моделей Ollama',
      ollamaEmpty: 'Моделей не знайдено. Переконайтеся, що Ollama запущено.',
      ollamaConnectError:
        'Не вдалося підключитися до Ollama. Перевірте URL та доступність сервера.',
      savedSuccess: 'Налаштування збережено! ✅',
      saveError: 'Помилка збереження',
      openaiCleared: 'Ключ OpenAI видалено! ✅',
      openaiSaved: 'Ключ OpenAI збережено! ✅',
      openaiError: 'Не вдалося зберегти ключ OpenAI',
      geminiSaved: 'Gemini API ключ збережено! ✅',
      geminiSaveError: 'Не вдалося зберегти ключ Gemini',
      geminiCleared: 'Gemini API ключ видалено! ✅',
      geminiClearError: 'Не вдалося видалити ключ Gemini',
      claudeSaved: 'Claude API ключ збережено! ✅',
      claudeSaveError: 'Не вдалося зберегти ключ Claude',
      claudeCleared: 'Claude API ключ видалено! ✅',
      claudeClearError: 'Не вдалося видалити ключ Claude',
      loading: 'Завантаження налаштувань...',
      modelsHeading: 'Каталог моделей',
      updatesDesktopOnly: 'Автооновлення доступне лише в настільному додатку (Desktop).',
    },
    general: {
      toolsHeading: '🛠 Автономні інструменти',
      toolsLabel: 'Автономні інструменти (Tools & Function Calling)',
      toolsHint:
        "Дозволяє моделям автоматично виконувати безпечний пошук у документах, перегляд пам'яті, системний час та запитувати підтвердження для операцій запису.",
      chatDisplayHeading: '💬 Відображення чату',
      showTokensLabel: 'Показувати використання токенів під повідомленнями',
      saveAria: 'Зберегти налаштування',
      saving: 'Збереження...',
      saveButton: 'Зберегти загальні налаштування',
      providerCardTitle: '🔌 Провайдер та модель',
      providerLabel: 'Основний Провайдер AI',
      defaultModelLabel: 'Модель за замовчуванням',
      noModelsOption: 'Немає моделей',
      addModelHint: 'Додайте модель у каталозі нижче',
      checkOllama: '🔍 Перевірити',
      paramsTitle: '🎛️ Параметри генерації',
      temperatureLabel: 'Температура креативності',
      tempExact: '0 — Точно',
      tempCreative: '2 — Креативно',
      maxTokensLabel: 'Максимальна кількість токенів',
      systemPromptTitle: '💬 Системний промпт',
      systemPromptLabel: 'Початкові інструкції для AI (опціонально)',
      systemPromptPlaceholder:
        'Наприклад: Ти — досвідчений Python-розробник. Відповідай лаконічно та з прикладами коду.',
      systemPromptHint:
        'Цей текст буде передано AI як системне повідомлення на початку кожної розмови.',
      ragStatusTitle: 'Статус RAG',
      embeddingProviderLabel: 'Провайдер ембедінгів (RAG)',
      embAuto: 'Авто (OpenAI або Ollama за провайдером)',
      embOpenai: 'OpenAI (text-embedding-3-small)',
      embOllama: 'Ollama (локально nomic-embed-text)',
      embFallback: 'Лише пошук по тексту (FTS)',
      embHint:
        'Дозволяє індексувати документи локально через Ollama навіть під час роботи з Claude або Gemini.',
      ragFallbackWarn:
        'RAG: fallback — семантичний пошук недоступний. Увімкніть провайдер Ollama (без OpenAI key) або додайте OpenAI API key.',
      ragOllamaOk: 'RAG: семантичний пошук через Ollama (nomic-embed-text).',
      ragOpenaiOk: 'RAG: семантичний пошук через OpenAI embeddings.',
    },
    keys: {
      openaiSaved: 'Ключ OpenAI збережено',
      openaiSaveError: 'Помилка збереження ключа',
      openaiCleared: 'Ключ OpenAI видалено',
      openaiClearError: 'Помилка видалення ключа',
      configured: 'Налаштовано',
      apiKeyLabel: 'API Ключ',
      openaiHint:
        'Ключ шифрується алгоритмом AES-256-GCM перед збереженням у базі даних.',
      saveOpenai: 'Зберегти ключ OpenAI',
      deleteKey: 'Видалити ключ',
      geminiConfigured: 'Ключ налаштовано',
      geminiNotSet: 'Ключ не встановлено',
      geminiHintPrefix: 'Отримайте безкоштовний API-ключ у ',
      geminiHintSuffix: '. Ключ надійно шифрується на сервері.',
      geminiInputAria: 'Gemini API ключ',
      geminiPlaceholder: 'Введіть Gemini API ключ (AIzaSy...)',
      saving: 'Збереження...',
      saveKey: 'Зберегти ключ',
      claudeSaved: 'Збережено',
      claudeNotSet: 'Не налаштовано',
      claudeHintPrefix: 'Отримайте API-ключ у ',
      claudeHintSuffix: '. Ключ надійно шифрується на сервері.',
      claudeInputAria: 'Anthropic Claude API ключ',
      claudePlaceholder: 'Введіть Claude API ключ (sk-ant-api03-...)',
      hideKeyAria: 'Приховати ключ',
      showKeyAria: 'Показати ключ',
      hide: 'Приховати',
      show: 'Показати',
      claudePrefixWarn: 'Ключ Anthropic повинен починатися з sk-ant-',
      saveClaude: 'Зберегти ключ Claude',
      deleteClaude: 'Видалити ключ Claude',
    },
  },
  en: {
    ...settingsExtraMessages.en,
    view: {
      ollamaFound: 'Found {count} Ollama models',
      ollamaEmpty: 'No models found. Make sure Ollama is running.',
      ollamaConnectError:
        'Failed to connect to Ollama. Check the URL and server availability.',
      savedSuccess: 'Settings saved! ✅',
      saveError: 'Save failed',
      openaiCleared: 'OpenAI key removed! ✅',
      openaiSaved: 'OpenAI key saved! ✅',
      openaiError: 'Failed to save OpenAI key',
      geminiSaved: 'Gemini API key saved! ✅',
      geminiSaveError: 'Failed to save Gemini key',
      geminiCleared: 'Gemini API key removed! ✅',
      geminiClearError: 'Failed to remove Gemini key',
      claudeSaved: 'Claude API key saved! ✅',
      claudeSaveError: 'Failed to save Claude key',
      claudeCleared: 'Claude API key removed! ✅',
      claudeClearError: 'Failed to remove Claude key',
      loading: 'Loading settings...',
      modelsHeading: 'Model Catalog',
      updatesDesktopOnly: 'Auto-updates are available only in the Desktop app.',
    },
    general: {
      toolsHeading: '🛠 Autonomous Tools',
      toolsLabel: 'Autonomous Tools (Tools & Function Calling)',
      toolsHint:
        'Allows models to safely search documents, inspect memory, read current time, and request confirmation for write operations.',
      chatDisplayHeading: '💬 Chat Display',
      showTokensLabel: 'Show token usage below messages',
      saveAria: 'Save settings',
      saving: 'Saving...',
      saveButton: 'Save General Settings',
      providerCardTitle: '🔌 Provider & Model',
      providerLabel: 'Primary AI Provider',
      defaultModelLabel: 'Default Model',
      noModelsOption: 'No models',
      addModelHint: 'Add a model in the catalog below',
      checkOllama: '🔍 Check',
      paramsTitle: '🎛️ Generation Parameters',
      temperatureLabel: 'Creativity Temperature',
      tempExact: '0 — Precise',
      tempCreative: '2 — Creative',
      maxTokensLabel: 'Max Tokens',
      systemPromptTitle: '💬 System Prompt',
      systemPromptLabel: 'Initial instructions for AI (optional)',
      systemPromptPlaceholder:
        'For example: You are an experienced Python developer. Reply concisely with code examples.',
      systemPromptHint:
        'This text is sent to the AI as a system message at the start of every conversation.',
      ragStatusTitle: 'RAG Status',
      embeddingProviderLabel: 'Embedding Provider (RAG)',
      embAuto: 'Auto (OpenAI or Ollama by chat provider)',
      embOpenai: 'OpenAI (text-embedding-3-small)',
      embOllama: 'Ollama (local nomic-embed-text)',
      embFallback: 'Full-text search only (FTS)',
      embHint:
        'Lets you index documents locally via Ollama even when chatting with Claude or Gemini.',
      ragFallbackWarn:
        'RAG: fallback — semantic search unavailable. Enable Ollama or add an OpenAI API key.',
      ragOllamaOk: 'RAG: semantic search via Ollama (nomic-embed-text).',
      ragOpenaiOk: 'RAG: semantic search via OpenAI embeddings.',
    },
    keys: {
      openaiSaved: 'OpenAI key saved',
      openaiSaveError: 'Failed to save key',
      openaiCleared: 'OpenAI key removed',
      openaiClearError: 'Failed to remove key',
      configured: 'Configured',
      apiKeyLabel: 'API Key',
      openaiHint:
        'The key is encrypted with AES-256-GCM before being stored in the database.',
      saveOpenai: 'Save OpenAI Key',
      deleteKey: 'Delete Key',
      geminiConfigured: 'Key configured',
      geminiNotSet: 'Key not set',
      geminiHintPrefix: 'Get a free API key from ',
      geminiHintSuffix: '. Your key is securely encrypted on the server.',
      geminiInputAria: 'Gemini API key',
      geminiPlaceholder: 'Enter Gemini API key (AIzaSy...)',
      saving: 'Saving...',
      saveKey: 'Save Key',
      claudeSaved: 'Saved',
      claudeNotSet: 'Not configured',
      claudeHintPrefix: 'Get an API key from ',
      claudeHintSuffix: '. Your key is securely encrypted on the server.',
      claudeInputAria: 'Anthropic Claude API key',
      claudePlaceholder: 'Enter Claude API key (sk-ant-api03-...)',
      hideKeyAria: 'Hide key',
      showKeyAria: 'Show key',
      hide: 'Hide',
      show: 'Show',
      claudePrefixWarn: 'Anthropic key must start with sk-ant-',
      saveClaude: 'Save Claude Key',
      deleteClaude: 'Delete Claude Key',
    },
  },
};
