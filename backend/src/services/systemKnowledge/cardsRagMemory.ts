import type { KnowledgeCard, LiveSystemMetadata } from './types';

export function getRagMemoryCards(metadata: LiveSystemMetadata): KnowledgeCard[] {
  return [
    {
      id: 'rag-hybrid',
      category: 'rag',
      title: 'База знань RAG (Пошук за документами)',
      summary:
        'Гібридний семантичний та повнотекстовий пошук за завантаженими документами (PDF, DOCX, XLSX, TXT) із векторними ембедінгами.',
      whyUse:
        'Дозволяє моделі надавати точні відповіді, спираючись на ваші власні файли, з цитуванням першоджерел.',
      howToUse:
        'Завантажте документи у розділі Документи, дочекайтеся індексації та підключіть їх до діалогу.',
      uiPath: '/documents',
      relatedRoutes: ['documents'],
      relatedSettings: ['embeddingProvider', 'embedding_provider'],
      keywords: [
        'rag',
        'документи',
        'ембедінги',
        'векторний пошук',
        'індексація',
        'pdf',
        'docx',
      ],
      liveFacts: {
        maxUploadMb: metadata.maxUploadMb,
      },
    },
    {
      id: 'memory-dual',
      category: 'memory',
      title: 'Дворівнева пам’ять: Діалог та Користувач',
      summary:
        'Довготривала пам’ять, що поєднує автоматичне резюмування діалогу та глобальні нотатки фактів про користувача.',
      whyUse:
        'Модель пам’ятає контекст тривалих розмов та ваші ключові вподобання без переповнення контекстного вікна.',
      howToUse:
        'Переглядайте та редагуйте нотатки пам’яті на бічній панелі чату або в профілі користувача.',
      uiPath: '/chat',
      relatedRoutes: ['conversations', 'users'],
      keywords: ['пам’ять', 'нотатки', 'резюме', 'контекст', 'спогади'],
      liveFacts: {
        convMaxNotes: metadata.conversationMemoryMaxNotes,
        convNoteMaxChars: metadata.conversationMemoryNoteMaxChars,
        summaryThreshold: metadata.conversationSummaryThreshold,
        userMaxNotes: metadata.userMemoryMaxNotes,
        userNoteMaxChars: metadata.userMemoryNoteMaxChars,
      },
    },
  ];
}
