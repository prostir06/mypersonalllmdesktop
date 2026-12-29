import type { Locale } from '../locales';

export interface GuideAdminMessages {
  admin: {
    loadFailed: string;
    saveFailed: string;
    inviteFailed: string;
    inviteOnceHint: string;
    usersTitle: string;
    colRole: string;
    colBlocked: string;
    colDailyLimit: string;
    colActions: string;
    roleAria: string;
    roleAdmin: string;
    roleMember: string;
    blockAria: string;
    limitAria: string;
    limitDefaultPlaceholder: string;
    save: string;
    spendToday: string;
    spendMonth: string;
    invitesTitle: string;
    creatingInvite: string;
    createInvite: string;
    noInvites: string;
    expiresPrefix: string;
    inviteUsed: string;
    inviteActive: string;
    noRecords: string;
    colModel: string;
  };
  guide: {
    catAll: string;
    catProviders: string;
    catSettings: string;
    catRag: string;
    catMemory: string;
    catArtifacts: string;
    catChatTools: string;
    modalTitle: string;
    loading: string;
    tipsTab: string;
    allOptimalTitle: string;
    allOptimalBody: string;
    severityWarning: string;
    severityTip: string;
    askAi: string;
    catalogTab: string;
    searchAria: string;
    searchPlaceholder: string;
    noResults: string;
    whereToFind: string;
    whyUse: string;
    howToUse: string;
    currentParams: string;
    yes: string;
    no: string;
    askCardPrompt: string;
    askAboutFeature: string;
    versionLabel: string;
    close: string;
    statusTitle: string;
    statusProvider: string;
    statusRag: string;
    ragDetails: string;
    statusCapabilities: string;
    searchOn: string;
    searchNormal: string;
    capabilitiesLine: string;
    statusMemoryRoles: string;
    memoryRolesLine: string;
    errorTitle: string;
    errorBody: string;
    retry: string;
  };
}

export const guideMessages: Record<Locale, GuideAdminMessages> = {
  uk: {
    admin: {
      loadFailed: 'Не вдалося завантажити команду',
      saveFailed: 'Не вдалося зберегти',
      inviteFailed: 'Не вдалося створити запрошення',
      inviteOnceHint: 'Посилання показується один раз: ',
      usersTitle: 'Користувачі',
      colRole: 'Роль',
      colBlocked: 'Блок',
      colDailyLimit: 'Ліміт $/день',
      colActions: 'Дії',
      roleAria: 'Роль {email}',
      roleAdmin: 'адмін',
      roleMember: 'учасник',
      blockAria: 'Блок {email}',
      limitAria: 'Ліміт {email}',
      limitDefaultPlaceholder: 'за замовч.',
      save: 'Зберегти',
      spendToday: 'Витрата сьогодні (оцінка)',
      spendMonth: 'Витрата цього місяця (оцінка)',
      invitesTitle: 'Запрошення',
      creatingInvite: 'Створення...',
      createInvite: 'Створити запрошення',
      noInvites: 'Активних запрошень немає.',
      expiresPrefix: 'до {date}',
      inviteUsed: ' — використано',
      inviteActive: ' — активне',
      noRecords: 'Немає записів.',
      colModel: 'Модель',
    },
    guide: {
      catAll: 'Усі',
      catProviders: 'Провайдери',
      catSettings: 'Налаштування',
      catRag: 'Документи (RAG)',
      catMemory: "Пам'ять",
      catArtifacts: 'Артефакти',
      catChatTools: 'Інструменти чату',
      modalTitle: 'Гід по системі та AI-асистент',
      loading: 'Завантаження знань про систему...',
      tipsTab: '💡 Персональні поради',
      allOptimalTitle: 'Усе оптимально налаштовано! Жодних проблем не виявлено.',
      allOptimalBody:
        'Система готова до продуктивної роботи. Всі модулі та налаштування відповідають поточному контексту.',
      severityWarning: 'Попередження',
      severityTip: 'Підказка',
      askAi: 'Запитати AI',
      catalogTab: '📚 Функції та Налаштування',
      searchAria: 'Пошук функцій',
      searchPlaceholder: 'Пошук функцій за назвою, описом або ключовим словом...',
      noResults: 'Нічого не знайдено за вашим запитом.',
      whereToFind: 'Де знайти:',
      whyUse: 'Для чого це потрібно:',
      howToUse: 'Як використовувати:',
      currentParams: 'Поточні параметри / ліміти:',
      yes: 'Так',
      no: 'Ні',
      askCardPrompt:
        'Розкажи детальніше про функцію "{title}" та як її найефективніше використовувати.',
      askAboutFeature: 'Запитати AI про цю функцію',
      versionLabel: 'Версія бази знань: #{hash}',
      close: 'Закрити',
      statusTitle: 'Поточний статус системи',
      statusProvider: 'Провайдер',
      statusRag: 'RAG База',
      ragDetails: '{mode} ({ready} готових, {selected} обрано)',
      statusCapabilities: 'Можливості',
      searchOn: '🌐 Увімкнено',
      searchNormal: 'Звичайний',
      capabilitiesLine: 'Vision ({vision}), Пошук ({search})',
      statusMemoryRoles: "Пам'ять та Ролі",
      memoryRolesLine: '{notes} глобальних фактів, {prompts} закріплених ролей',
      errorTitle: 'Не вдалося завантажити дані про систему',
      errorBody: "Перевірте з'єднання із сервером і спробуйте ще раз.",
      retry: 'Повторити',
    },
  },
  en: {
    admin: {
      loadFailed: 'Failed to load team',
      saveFailed: 'Failed to save',
      inviteFailed: 'Failed to create invite',
      inviteOnceHint: 'This link is shown only once: ',
      usersTitle: 'Users',
      colRole: 'Role',
      colBlocked: 'Blocked',
      colDailyLimit: 'Limit $/day',
      colActions: 'Actions',
      roleAria: 'Role {email}',
      roleAdmin: 'admin',
      roleMember: 'member',
      blockAria: 'Block {email}',
      limitAria: 'Limit {email}',
      limitDefaultPlaceholder: 'default',
      save: 'Save',
      spendToday: 'Spend Today (est.)',
      spendMonth: 'Spend This Month (est.)',
      invitesTitle: 'Invites',
      creatingInvite: 'Creating...',
      createInvite: 'Create Invite',
      noInvites: 'No active invites.',
      expiresPrefix: 'until {date}',
      inviteUsed: ' — used',
      inviteActive: ' — active',
      noRecords: 'No records.',
      colModel: 'Model',
    },
    guide: {
      catAll: 'All',
      catProviders: 'Providers',
      catSettings: 'Settings',
      catRag: 'Documents (RAG)',
      catMemory: 'Memory',
      catArtifacts: 'Artifacts',
      catChatTools: 'Chat Tools',
      modalTitle: 'System Guide & AI Assistant',
      loading: 'Loading system knowledge...',
      tipsTab: '💡 Personal Tips',
      allOptimalTitle: 'Everything is configured optimally! No issues detected.',
      allOptimalBody:
        'The system is ready for productive work. All modules and settings match your current context.',
      severityWarning: 'Warning',
      severityTip: 'Tip',
      askAi: 'Ask AI',
      catalogTab: '📚 Features & Settings',
      searchAria: 'Search features',
      searchPlaceholder: 'Search features by title, description, or keyword...',
      noResults: 'Nothing found for your query.',
      whereToFind: 'Where to find:',
      whyUse: 'Why use it:',
      howToUse: 'How to use:',
      currentParams: 'Current parameters / limits:',
      yes: 'Yes',
      no: 'No',
      askCardPrompt:
        'Tell me more about "{title}" and how to use it most effectively.',
      askAboutFeature: 'Ask AI about this feature',
      versionLabel: 'Knowledge base version: #{hash}',
      close: 'Close',
      statusTitle: 'Current System Status',
      statusProvider: 'Provider',
      statusRag: 'RAG Base',
      ragDetails: '{mode} ({ready} ready, {selected} selected)',
      statusCapabilities: 'Capabilities',
      searchOn: '🌐 Enabled',
      searchNormal: 'Standard',
      capabilitiesLine: 'Vision ({vision}), Search ({search})',
      statusMemoryRoles: 'Memory & Roles',
      memoryRolesLine: '{notes} global facts, {prompts} pinned roles',
      errorTitle: 'Failed to load system data',
      errorBody: 'Check your server connection and try again.',
      retry: 'Retry',
    },
  },
};
