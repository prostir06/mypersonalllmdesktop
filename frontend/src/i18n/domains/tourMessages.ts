import type { Locale } from '../locales';

export interface TourMessages {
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
}

export const tourMessages: Record<Locale, TourMessages> = {
  uk: {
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
  en: {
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
};
