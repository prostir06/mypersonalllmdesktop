import type { KnowledgeCard, LiveSystemMetadata } from './types';

export function getSettingsCards(metadata: LiveSystemMetadata): KnowledgeCard[] {
  return [
    {
      id: 'setting-temperature-tokens',
      category: 'settings',
      title: 'Параметри генерації: Температура та Ліміт токенів',
      summary:
        'Керування творчістю моделі (temperature) та максимальною довжиною відповіді (max_tokens).',
      whyUse:
        'Дозволяє налаштувати баланс між точністю фактів і креативністю, а також контролювати обсяг вихідних повідомлень.',
      howToUse:
        'Встановіть повзунок температури та вкажіть ліміт токенів у розділі Налаштування.',
      uiPath: '/settings',
      relatedSettings: ['temperature', 'max_tokens', 'maxTokens'],
      relatedRoutes: ['settings'],
      keywords: ['температура', 'токени', 'параметри', 'генерація', 'налаштування'],
      liveFacts: {
        minTemp: metadata.temperatureRange.min,
        maxTemp: metadata.temperatureRange.max,
        minTokens: metadata.maxTokensRange.min,
        maxTokens: metadata.maxTokensRange.max,
      },
    },
    {
      id: 'setting-default-model',
      category: 'settings',
      title: 'Модель за замовчуванням',
      summary:
        'Вибір основної LLM-моделі, яка автоматично використовується для створення нових діалогів.',
      whyUse:
        'Економить час під час початку нового чату, підставляючи вашу улюблену та найбільш придатну модель.',
      howToUse:
        'Оберіть модель у випадаючому списку параметрів за замовчуванням у вкладці Налаштування.',
      uiPath: '/settings',
      relatedSettings: ['default_model', 'defaultModel'],
      relatedRoutes: ['settings', 'models'],
      keywords: ['модель за замовчуванням', 'вибір моделі', 'default model'],
      liveFacts: {
        allowedProviders: metadata.allowedProviders,
      },
    },
    {
      id: 'setting-system-prompt',
      category: 'settings',
      title: 'Глобальний системний промпт',
      summary:
        'Базова інструкція для ШІ, яка визначає поведінку, роль, тон спілкування та правила для всіх розмов.',
      whyUse:
        'Забезпечує послідовну поведінку асистента без необхідності повторювати інструкції в кожному новому чаті.',
      howToUse:
        'Введіть інструкції українською або іншою мовою у поле системного промпту в налаштуваннях.',
      uiPath: '/settings',
      relatedSettings: ['system_prompt', 'systemPrompt'],
      relatedRoutes: ['settings'],
      keywords: ['системний промпт', 'інструкція', 'роль', 'поведінка'],
      liveFacts: {},
    },
    {
      id: 'setting.tools_enabled',
      category: 'settings',
      title: 'Налаштування: Автономні інструменти (tools_enabled)',
      summary:
        'Глобальне керування можливістю моделі викликати автономні інструменти під час формулювання відповіді.',
      whyUse:
        'Дозволяє вимкнути виклики інструментів для зниження витрат токенів або ввімкнути їх для розширеного аналізу та обчислень.',
      howToUse:
        'Перемкніть тумблер у Налаштуваннях (Загальні) або безпосередньо у чаті кнопкою 🛠 Інструменти.',
      uiPath: '/settings',
      relatedSettings: ['tools_enabled', 'toolsEnabled'],
      relatedRoutes: ['settings', 'chat'],
      keywords: [
        'tools_enabled',
        'toolsEnabled',
        'налаштування інструментів',
        'вимикач інструментів',
      ],
      liveFacts: {},
    },
  ];
}
