import type { KnowledgeCard, LiveSystemMetadata } from './types';

export function getProviderCards(metadata: LiveSystemMetadata): KnowledgeCard[] {
  return [
    {
      id: 'provider-openai',
      category: 'providers',
      title: 'Провайдер OpenAI',
      summary:
        'Хмарний провайдер моделей штучного інтелекту від OpenAI (серії GPT-4o, GPT-4o-mini тощо).',
      whyUse:
        'Забезпечує високу якість міркувань, мультимодальність та підтримку найновіших моделей.',
      howToUse:
        'Введіть власний OpenAI API ключ у налаштуваннях та виберіть потрібну модель зі списку.',
      uiPath: '/settings',
      relatedSettings: [
        'default_provider',
        'defaultProvider',
        'openai_api_key',
        'clear_openai_api_key',
        'openaiApiKeyEnc',
      ],
      relatedRoutes: ['models'],
      keywords: ['openai', 'gpt', 'gpt-4o', 'провайдер', 'хмара', 'api key'],
      liveFacts: {
        provider: 'openai',
        pricingModelsCount: metadata.supportedPricingModels.filter((m) =>
          m.includes('gpt')
        ).length,
      },
    },
    {
      id: 'provider-ollama',
      category: 'providers',
      title: 'Локальний провайдер Ollama',
      summary:
        'Локальний сервер для запуску моделей із відкритими вагами (Llama 3, Mistral, Qwen тощо) без передачі даних у хмару.',
      whyUse:
        'Повна приватність даних, офлайн-робота та нульова вартість використання токенів.',
      howToUse:
        'Запустіть Ollama локально або в мережі та налаштуйте адресу хоста у параметрах застосунку.',
      uiPath: '/settings',
      relatedSettings: ['default_ollama_host', 'defaultOllamaHost'],
      relatedRoutes: ['models'],
      keywords: ['ollama', 'локальний', 'llama', 'mistral', 'офлайн', 'приватність'],
      liveFacts: {
        provider: 'ollama',
        isLocal: true,
        defaultHost: 'http://127.0.0.1:11434/v1/chat/completions',
      },
    },
    {
      id: 'provider-gemini',
      category: 'providers',
      title: 'Провайдер Google Gemini',
      summary:
        'Моделі нового покоління від Google із розширеним контекстним вікном та швидкою генерацією (Gemini 2.0 Flash, 1.5 Pro).',
      whyUse:
        'Ідеально для аналізу великих документів, мультимодальних завдань та швидких відповідей.',
      howToUse:
        'Введіть Gemini API ключ у налаштуваннях провайдерів та виберіть модель Gemini.',
      uiPath: '/settings',
      relatedSettings: ['gemini_api_key', 'clear_gemini_api_key', 'geminiApiKeyEnc'],
      relatedRoutes: ['models'],
      keywords: ['gemini', 'google', 'flash', 'pro', 'мультимодальність', 'контекст'],
      liveFacts: {
        provider: 'gemini',
        pricingModelsCount: metadata.supportedPricingModels.filter((m) =>
          m.includes('gemini')
        ).length,
      },
    },
    {
      id: 'provider-anthropic',
      category: 'providers',
      title: 'Провайдер Anthropic Claude',
      summary:
        'Інтелектуальні моделі Claude 3.5 Sonnet та Claude 3.5 Haiku з передовими навичками програмування та аналізу.',
      whyUse:
        'Виняткова якість генерації коду, глибокий аналіз складних запитів та чітке дотримання інструкцій.',
      howToUse:
        'Додайте Anthropic API ключ у налаштуваннях та активуйте модель Claude.',
      uiPath: '/settings',
      relatedSettings: [
        'anthropic_api_key',
        'clear_anthropic_api_key',
        'anthropicApiKeyEnc',
      ],
      relatedRoutes: ['models'],
      keywords: ['anthropic', 'claude', 'sonnet', 'haiku', 'код', 'програмування'],
      liveFacts: {
        provider: 'anthropic',
        pricingModelsCount: metadata.supportedPricingModels.filter((m) =>
          m.includes('claude')
        ).length,
      },
    },
  ];
}
