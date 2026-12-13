import type { KnowledgeCard, LiveSystemMetadata } from './types';

export function getChatDesktopCards(metadata: LiveSystemMetadata): KnowledgeCard[] {
  return [
    {
      id: 'prompt-library',
      category: 'chat_tools',
      title: 'Бібліотека та закріплення промптів',
      summary:
        'Збірка багаторазових шаблонів запитів із можливістю швидкої вставки у поле вводу та закріплення найважливіших.',
      whyUse:
        'Прискорює роботу з типовими завданнями: переклад, форматування, код-рев’ю чи аналіз даних.',
      howToUse:
        'Відкрийте панель промптів через кнопку в полі введення або через меню навігації.',
      uiPath: '/prompts',
      relatedRoutes: ['prompts'],
      keywords: ['промпти', 'шаблони', 'бібліотека', 'закріплені'],
      liveFacts: {},
    },
    {
      id: 'interactive-artifacts',
      category: 'artifacts',
      title: 'Інтерактивні артефакти',
      summary:
        'Відокремлений рендеринг коду, Markdown-документів, SVG-графіки, діаграм Mermaid, HTML-віджетів та документів Word (.docx).',
      whyUse:
        'Дозволяє зручно переглядати, копіювати, тестувати та експортувати створені моделлю матеріали поруч із чатом.',
      howToUse:
        'Попросіть модель згенерувати код, документ або діаграму — артефакт автоматично відкриється у бічній панелі.',
      uiPath: '/chat',
      keywords: [
        'артефакти',
        'mermaid',
        'код',
        'svg',
        'попередній перегляд',
        'html',
        'docx',
        'word',
        'документ',
      ],
      liveFacts: {
        supportedFormats: ['code', 'markdown', 'mermaid', 'svg', 'html', 'docx'],
      },
    },
    {
      id: 'chat-tools',
      category: 'chat_tools',
      title: 'Інструменти чату та веб-пошук',
      summary:
        'Розширені можливості діалогу: живий веб-пошук DuckDuckGo, розгалуження повідомлень, експорт історій та системні консультації.',
      whyUse:
        'Надає моделі доступ до актуальних світових новин та дозволяє експериментувати з різними гілками відповідей.',
      howToUse:
        'Увімкніть перемикач Веб-пошук під полем вводу для пошуку актуальної інформації або натисніть значок розгалуження біля повідомлення.',
      uiPath: '/chat',
      relatedSettings: ['tools_enabled', 'toolsEnabled'],
      relatedRoutes: ['chat', 'auth', 'system'],
      keywords: [
        'веб-пошук',
        'інструменти',
        'розгалуження',
        'експорт',
        'токен-калькулятор',
        'авторизація',
        'система',
      ],
      liveFacts: {
        hasWebSearch: true,
        hasBranching: true,
      },
    },
    {
      id: 'desktop-app',
      category: 'desktop',
      title: 'Десктопний клієнт Antigravity Desktop',
      summary:
        'Повнофункціональний локальний застосунок із підтримкою системних повідомлень, глобальних гарячих клавіш та автономної роботи.',
      whyUse:
        'Забезпечує максимальну швидкодію, автономність та тісну інтеграцію з робочим столом вашої операційної системи.',
      howToUse:
        'Керуйте вікном за допомогою гарячих клавіш, використовуйте контекстне меню та отримуйте сповіщення про завершення генерації.',
      uiPath: '/desktop',
      keywords: [
        'десктоп',
        'electron',
        'гарячі клавіші',
        'сповіщення',
        'локальний клієнт',
      ],
      liveFacts: {
        client: 'Electron Desktop',
      },
    },
    {
      id: 'feature.agent_tools',
      category: 'chat_tools',
      title: 'Автономні інструменти та виклик функцій (Function Calling)',
      summary:
        'Набір із 10 автономних інструментів: пошук у документах (search_documents), список документів (list_documents), веб-пошук (web_search), безпечний калькулятор (calculate), поточний час (get_current_time), перегляд пам’яті (read_memory), системна довідка (get_system_help), а також операції з підтвердженням: додавання фактів у пам’ять (add_user_memory_note), нотатки розмови (add_conversation_note) та зміна параметрів (update_settings).',
      whyUse:
        'Дозволяє моделі самостійно шукати факти, перевіряти розрахунки без помилок генерації та оновлювати контекст зі згодою користувача.',
      howToUse:
        'Увімкніть тумблер 🛠 Інструменти над полем введення в чаті. При спробі змінити налаштування чи пам’ять з’явиться картка з кнопками «Підтвердити» або «Відхилити».',
      uiPath: '/chat',
      relatedSettings: ['tools_enabled', 'toolsEnabled'],
      relatedRoutes: ['chat', 'system'],
      keywords: [
        'інструменти',
        'tools',
        'function calling',
        'search_documents',
        'list_documents',
        'read_memory',
        'get_system_help',
        'calculate',
        'get_current_time',
        'web_search',
        'add_user_memory_note',
        'add_conversation_note',
        'update_settings',
        'human-in-the-loop',
        'підтвердження',
      ],
      liveFacts: {
        totalTools: metadata.tools.length,
        readTools: [
          'search_documents',
          'list_documents',
          'read_memory',
          'get_system_help',
          'calculate',
          'get_current_time',
          'web_search',
        ],
        writeTools: [
          'add_user_memory_note',
          'add_conversation_note',
          'update_settings',
        ],
        tools: metadata.tools.map((t) => t.name),
        confirmationRequired: true,
      },
    },
    {
      id: 'feature.universal_web_search',
      category: 'chat_tools',
      title: 'Універсальний веб-пошук (SearXNG та Tavily)',
      summary:
        'Пошук свіжих фактів у відкритому інтернеті для всіх моделей (OpenAI, Claude, Ollama, Gemini) із безпечним обгортанням у теги <untrusted_web_result> для захисту від prompt-injection.',
      whyUse:
        'Надає актуальну інформацію та клікабельні цитування джерел, нейтралізуючи спроби зловмисних інструкцій із зовнішніх веб-сторінок.',
      howToUse:
        'Увімкніть перемикач «🌐 Веб-пошук» у панелі керування чатом. Асистент виконає пошук через SearXNG або Tavily та вкаже посилання на першоджерела.',
      uiPath: '/chat',
      relatedRoutes: ['chat'],
      keywords: [
        'веб-пошук',
        'web_search',
        'searxng',
        'tavily',
        'інтернет',
        'захист',
        'цитування',
        'prompt-injection',
        'untrusted_web_result',
      ],
      liveFacts: {
        supportedBackends: ['searxng', 'tavily', 'gemini_grounding'],
        promptInjectionDefense: true,
      },
    },
  ];
}
