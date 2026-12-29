import type { Locale } from '../locales';

export interface SettingsExtraMessages {
  catalog: {
    subtitle: string;
    addModel: string;
    deleteTitle: string;
    deleteMessage: string;
    deleteConfirm: string;
    colName: string;
    colProvider: string;
    colActions: string;
    empty: string;
    systemBadge: string;
    editAria: string;
    edit: string;
    deleteAria: string;
    delete: string;
    editModelTitle: string;
    newModelTitle: string;
    nameLabel: string;
    providerLabel: string;
    tempLabel: string;
    descLabel: string;
    save: string;
    cancel: string;
  };
  memory: {
    title: string;
    subtitle: string;
    newNoteAria: string;
    newNotePlaceholder: string;
    add: string;
    empty: string;
    editNoteAria: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
  };
  updates: {
    idle: string;
    checking: string;
    available: string;
    upToDate: string;
    downloading: string;
    ready: string;
    error: string;
    checkFailed: string;
    installFailed: string;
    title: string;
    readyHint: string;
    checkingBtn: string;
    checkBtn: string;
    installBtn: string;
  };
}

export const settingsExtraMessages: Record<Locale, SettingsExtraMessages> = {
  uk: {
    catalog: {
      subtitle: 'Системні моделі лише для перегляду. Власні — можна редагувати.',
      addModel: 'Додати модель',
      deleteTitle: 'Видалення моделі',
      deleteMessage: 'Видалити модель «{name}»?',
      deleteConfirm: 'Видалити',
      colName: 'Назва',
      colProvider: 'Провайдер',
      colActions: 'Дії',
      empty: 'Каталог порожній — додайте першу модель.',
      systemBadge: 'системна',
      editAria: 'Редагувати {name}',
      edit: 'Змінити',
      deleteAria: 'Видалити {name}',
      delete: 'Видалити',
      editModelTitle: 'Редагувати модель',
      newModelTitle: 'Нова модель',
      nameLabel: 'Назва',
      providerLabel: 'Провайдер',
      tempLabel: 'Температура',
      descLabel: 'Опис',
      save: 'Зберегти',
      cancel: 'Скасувати',
    },
    memory: {
      title: 'Памʼять між розмовами',
      subtitle: 'Нотатки додаються в контекст кожної нової розмови ({count}/',
      newNoteAria: 'Нова нотатка користувача',
      newNotePlaceholder: 'Нова нотатка користувача',
      add: 'Додати',
      empty: 'Ще немає нотаток.',
      editNoteAria: 'Редагувати нотатку користувача',
      save: 'Зберегти',
      cancel: 'Скасувати',
      edit: 'Змінити',
      delete: 'Видалити',
    },
    updates: {
      idle: 'Оновлення не перевірялись',
      checking: 'Перевірка оновлень…',
      available: 'Доступна версія {version}',
      upToDate: 'У вас остання версія',
      downloading: 'Завантаження… {percent}%',
      ready: 'Версія {version} готова до встановлення',
      error: 'Помилка: {message}',
      checkFailed: 'Не вдалося перевірити оновлення',
      installFailed: 'Не вдалося встановити оновлення',
      title: 'Desktop — оновлення',
      readyHint: 'Оновлення завантажено. Перезапустіть застосунок, щоб встановити.',
      checkingBtn: 'Перевірка…',
      checkBtn: 'Перевірити оновлення',
      installBtn: 'Перезапустити та встановити',
    },
  },
  en: {
    catalog: {
      subtitle: 'System models are read-only. Custom models can be edited.',
      addModel: 'Add Model',
      deleteTitle: 'Delete Model',
      deleteMessage: 'Delete model "{name}"?',
      deleteConfirm: 'Delete',
      colName: 'Name',
      colProvider: 'Provider',
      colActions: 'Actions',
      empty: 'Catalog is empty — add your first model.',
      systemBadge: 'system',
      editAria: 'Edit {name}',
      edit: 'Edit',
      deleteAria: 'Delete {name}',
      delete: 'Delete',
      editModelTitle: 'Edit Model',
      newModelTitle: 'New Model',
      nameLabel: 'Name',
      providerLabel: 'Provider',
      tempLabel: 'Temperature',
      descLabel: 'Description',
      save: 'Save',
      cancel: 'Cancel',
    },
    memory: {
      title: 'Cross-Conversation Memory',
      subtitle: 'Notes are included in every new conversation ({count}/',
      newNoteAria: 'New user memory note',
      newNotePlaceholder: 'New user memory note',
      add: 'Add',
      empty: 'No notes yet.',
      editNoteAria: 'Edit user memory note',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
    },
    updates: {
      idle: 'Updates not checked yet',
      checking: 'Checking for updates…',
      available: 'Version {version} available',
      upToDate: 'You are on the latest version',
      downloading: 'Downloading… {percent}%',
      ready: 'Version {version} ready to install',
      error: 'Error: {message}',
      checkFailed: 'Failed to check for updates',
      installFailed: 'Failed to install update',
      title: 'Desktop — Updates',
      readyHint: 'Update downloaded. Restart the app to install.',
      checkingBtn: 'Checking…',
      checkBtn: 'Check for Updates',
      installBtn: 'Restart & Install',
    },
  },
};
