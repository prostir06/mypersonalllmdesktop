import type { Locale } from './locales';

export interface ToolbarMessages {
  provider: string;
  model: string;
  providerOpenai: string;
  providerAnthropic: string;
  providerGemini: string;
  providerOllama: string;
  actions: string;
  rolesTitle: string;
  roles: string;
  docsTitle: string;
  docs: string;
  docsCount: string;
  webSearchOn: string;
  webSearchOff: string;
  webSearch: string;
  toolsUnsupported: string;
  toolsDisable: string;
  toolsEnable: string;
  toolsLabel: string;
  tools: string;
  badgeOn: string;
  badgeUnavailable: string;
  memory: string;
  export: string;
  exportMd: string;
  exportMdTitle: string;
  exportPdf: string;
  exportPdfTitle: string;
}

export const toolbarMessages: Record<Locale, ToolbarMessages> = {
  uk: {
    provider: 'Провайдер AI',
    model: 'Модель AI',
    providerOpenai: '⚡ OpenAI',
    providerAnthropic: '🧠 Anthropic Claude',
    providerGemini: '✨ Google Gemini',
    providerOllama: '🦙 Ollama (Local)',
    actions: 'Дії',
    rolesTitle: 'Бібліотека готових системних ролей',
    roles: 'Ролі AI',
    docsTitle: 'Прикріпити RAG документи',
    docs: 'Документи',
    docsCount: 'RAG ({count})',
    webSearchOn: 'Вимкнути веб-пошук',
    webSearchOff: 'Увімкнути веб-пошук (Google Search / SearXNG / Tavily)',
    webSearch: 'Веб-пошук',
    toolsUnsupported: 'Обрана модель не підтримує автономні інструменти',
    toolsDisable: 'Вимкнути автономні інструменти',
    toolsEnable: 'Увімкнути автономні інструменти (Tools)',
    toolsLabel: 'Автономні інструменти',
    tools: 'Інструменти',
    badgeOn: 'Увімк',
    badgeUnavailable: 'Н/Д',
    memory: "Пам'ять",
    export: 'Експорт',
    exportMd: 'Експорт MD',
    exportMdTitle: 'Експорт чату у Markdown',
    exportPdf: 'Експорт PDF',
    exportPdfTitle: 'Експорт чату у PDF',
  },
  en: {
    provider: 'AI provider',
    model: 'AI model',
    providerOpenai: '⚡ OpenAI',
    providerAnthropic: '🧠 Anthropic Claude',
    providerGemini: '✨ Google Gemini',
    providerOllama: '🦙 Ollama (local)',
    actions: 'Actions',
    rolesTitle: 'Library of system roles',
    roles: 'AI roles',
    docsTitle: 'Attach RAG documents',
    docs: 'Documents',
    docsCount: 'RAG ({count})',
    webSearchOn: 'Turn off web search',
    webSearchOff: 'Turn on web search (Google Search / SearXNG / Tavily)',
    webSearch: 'Web search',
    toolsUnsupported: 'The selected model does not support autonomous tools',
    toolsDisable: 'Turn off autonomous tools',
    toolsEnable: 'Turn on autonomous tools',
    toolsLabel: 'Autonomous tools',
    tools: 'Tools',
    badgeOn: 'On',
    badgeUnavailable: 'N/A',
    memory: 'Memory',
    export: 'Export',
    exportMd: 'Export MD',
    exportMdTitle: 'Export chat as Markdown',
    exportPdf: 'Export PDF',
    exportPdfTitle: 'Export chat as PDF',
  },
};
