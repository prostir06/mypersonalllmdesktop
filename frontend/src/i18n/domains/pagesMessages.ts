import type { Locale } from '../locales';

export interface PagesMessages {
  navigation: {
    guideTitle: string;
    tourTitle: string;
    tourAriaLabel: string;
    tourButton: string;
    updatesTitle: string;
    updatesButton: string;
    toggleTheme: string;
  };
  dashboard: {
    defaultNewTitle: string;
    createFailed: string;
    pinToggleFailed: string;
    deleteFailed: string;
    defaultChatTitle: string;
    renameSuccess: string;
    renameFailed: string;
    deleteModalTitle: string;
    deleteModalBody: string;
    deleteModalConfirm: string;
    renameInputLabel: string;
    cancelRename: string;
    newModalTitle: string;
    newModalLabel: string;
    newModalPlaceholder: string;
    newModalCancel: string;
    newModalCreating: string;
    newModalCreate: string;
  };
  profile: {
    loadError: string;
    updateSuccess: string;
    saveError: string;
    passwordChanged: string;
    passwordError: string;
    loading: string;
    title: string;
    avatarAlt: string;
    noName: string;
    editSection: string;
    nameLabel: string;
    emailLabel: string;
    currentPasswordLabel: string;
    saving: string;
    saveButton: string;
    changePasswordSection: string;
    currentPasswordAria: string;
    currentPasswordPlaceholder: string;
    newPasswordAria: string;
    newPasswordPlaceholder: string;
    changingPassword: string;
    changePasswordButton: string;
  };
  authExtra: {
    loginSuccess: string;
    loginError: string;
    loginSubtitle: string;
    registerSuccess: string;
    registerCheckEmail: string;
    validationError: string;
    errorPrefix: string;
    registerError: string;
    registerSubtitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    passwordPlaceholder: string;
    passwordHint: string;
  };
  commonUi: {
    checkingSession: string;
    errorTitle: string;
    errorBody: string;
    errorHome: string;
    confirmTitle: string;
    confirmYes: string;
    confirmCancel: string;
    tourNewBadge: string;
    tourClose: string;
    tourSkip: string;
    tourBack: string;
    tourFinish: string;
    tourNext: string;
  };
  speech: {
    recognized: string;
    micDenied: string;
    recognitionError: string;
    notSupported: string;
    speakNow: string;
    ttsNotSupported: string;
    ttsFailed: string;
  };
}

export const pagesMessages: Record<Locale, PagesMessages> = {
  uk: {
    navigation: {
      guideTitle: 'Гід по системі та AI-асистент',
      tourTitle: 'Інтерактивний тур можливостями додатку',
      tourAriaLabel: 'Запустити інтерактивний тур',
      tourButton: '🎓 Тур',
      updatesTitle: 'Оновлення Desktop',
      updatesButton: '🔄 Оновлення',
      toggleTheme: 'Переключити тему',
    },
    dashboard: {
      defaultNewTitle: 'Нова розмова',
      createFailed: 'Не вдалося створити розмову',
      pinToggleFailed: 'Не вдалося змінити закріплення розмови',
      deleteFailed: 'Не вдалося видалити розмову',
      defaultChatTitle: 'Новий чат',
      renameSuccess: 'Назву оновлено',
      renameFailed: 'Не вдалося перейменувати',
      deleteModalTitle: 'Видалення розмови',
      deleteModalBody: 'Ви впевнені, що хочете видалити цю розмову?',
      deleteModalConfirm: 'Видалити',
      renameInputLabel: 'Нова назва розмови',
      cancelRename: 'Скасувати перейменування',
      newModalTitle: 'Створити нову розмову',
      newModalLabel: 'Тема або Назва розмови',
      newModalPlaceholder: 'Наприклад: Аналіз коду, Генерація ідей...',
      newModalCancel: 'Скасувати',
      newModalCreating: 'Створення...',
      newModalCreate: 'Створити',
    },
    profile: {
      loadError: 'Не вдалося завантажити профіль',
      updateSuccess: 'Профіль оновлено! 👤',
      saveError: 'Помилка при збереженні',
      passwordChanged: 'Пароль змінено. Увійдіть знову.',
      passwordError: 'Не вдалося змінити пароль',
      loading: 'Завантаження профілю...',
      title: '👤 Профіль користувача',
      avatarAlt: 'Аватар',
      noName: 'Без імені',
      editSection: '✏️ Редагування профілю',
      nameLabel: "Ім'я",
      emailLabel: 'Email',
      currentPasswordLabel: 'Поточний пароль',
      saving: 'Збереження...',
      saveButton: '💾 Зберегти профіль',
      changePasswordSection: 'Зміна пароля',
      currentPasswordAria: 'Поточний пароль для зміни',
      currentPasswordPlaceholder: 'Поточний пароль',
      newPasswordAria: 'Новий пароль',
      newPasswordPlaceholder: 'Новий пароль',
      changingPassword: 'Зміна пароля...',
      changePasswordButton: 'Змінити пароль',
    },
    authExtra: {
      loginSuccess: 'Успішний вхід! 🚀',
      loginError: 'Помилка при вході',
      loginSubtitle: 'Увійдіть для доступу до вашого персонального помічника',
      registerSuccess: 'Акаунт створено успішно! ✨',
      registerCheckEmail: 'Якщо адреса вільна, акаунт створено. Увійдіть.',
      validationError: 'Помилка валідації',
      errorPrefix: 'Помилка: {message}',
      registerError: 'Помилка при реєстрації',
      registerSubtitle: 'Приєднуйтесь до платформи LLM Personal Assistant',
      fullNameLabel: "Повне ім'я",
      fullNamePlaceholder: 'Олексій Коваленко',
      passwordPlaceholder: 'Мінімум 8 символів',
      passwordHint: 'Мінімум 8 символів, одна велика літера та одна цифра',
    },
    commonUi: {
      checkingSession: 'Перевірка сесії...',
      errorTitle: 'Щось пішло не так',
      errorBody: 'Сталася несподівана помилка. Спробуйте перезавантажити сторінку.',
      errorHome: '🔄 Повернутися на головну',
      confirmTitle: 'Підтвердження',
      confirmYes: 'Так',
      confirmCancel: 'Скасувати',
      tourNewBadge: '✨ Новинка',
      tourClose: 'Закрити тур',
      tourSkip: 'Пропустити',
      tourBack: 'Назад',
      tourFinish: 'Завершити',
      tourNext: 'Далі →',
    },
    speech: {
      recognized: '🎤 Голос розпізнано: "{transcript}"',
      micDenied: 'Доступ до мікрофона заборонено',
      recognitionError: 'Помилка розпізнавання голосу',
      notSupported: 'Ваш браузер не підтримує Web Speech API голосового вводу',
      speakNow: '🎤 Говоріть зараз...',
      ttsNotSupported: 'Синтез мовлення не підтримується',
      ttsFailed: 'Не вдалося озвучити повідомлення',
    },
  },
  en: {
    navigation: {
      guideTitle: 'System Guide & AI Assistant',
      tourTitle: 'Interactive app feature tour',
      tourAriaLabel: 'Start interactive tour',
      tourButton: '🎓 Tour',
      updatesTitle: 'Desktop Updates',
      updatesButton: '🔄 Updates',
      toggleTheme: 'Toggle theme',
    },
    dashboard: {
      defaultNewTitle: 'New conversation',
      createFailed: 'Failed to create conversation',
      pinToggleFailed: 'Failed to update conversation pin',
      deleteFailed: 'Failed to delete conversation',
      defaultChatTitle: 'New chat',
      renameSuccess: 'Title updated',
      renameFailed: 'Failed to rename conversation',
      deleteModalTitle: 'Delete conversation',
      deleteModalBody: 'Are you sure you want to delete this conversation?',
      deleteModalConfirm: 'Delete',
      renameInputLabel: 'New conversation title',
      cancelRename: 'Cancel rename',
      newModalTitle: 'Create new conversation',
      newModalLabel: 'Topic or Conversation Title',
      newModalPlaceholder: 'For example: Code review, Brainstorming...',
      newModalCancel: 'Cancel',
      newModalCreating: 'Creating...',
      newModalCreate: 'Create',
    },
    profile: {
      loadError: 'Failed to load profile',
      updateSuccess: 'Profile updated! 👤',
      saveError: 'Failed to save changes',
      passwordChanged: 'Password changed. Please sign in again.',
      passwordError: 'Failed to change password',
      loading: 'Loading profile...',
      title: '👤 User Profile',
      avatarAlt: 'Avatar',
      noName: 'Unnamed',
      editSection: '✏️ Edit Profile',
      nameLabel: 'Name',
      emailLabel: 'Email',
      currentPasswordLabel: 'Current password',
      saving: 'Saving...',
      saveButton: '💾 Save profile',
      changePasswordSection: 'Change password',
      currentPasswordAria: 'Current password for change',
      currentPasswordPlaceholder: 'Current password',
      newPasswordAria: 'New password',
      newPasswordPlaceholder: 'New password',
      changingPassword: 'Changing password...',
      changePasswordButton: 'Change password',
    },
    authExtra: {
      loginSuccess: 'Signed in successfully! 🚀',
      loginError: 'Sign-in failed',
      loginSubtitle: 'Sign in to access your personal AI assistant',
      registerSuccess: 'Account created successfully! ✨',
      registerCheckEmail: 'If the email is available, your account has been created. Please sign in.',
      validationError: 'Validation error',
      errorPrefix: 'Error: {message}',
      registerError: 'Registration failed',
      registerSubtitle: 'Join the LLM Personal Assistant platform',
      fullNameLabel: 'Full name',
      fullNamePlaceholder: 'Alex Smith',
      passwordPlaceholder: 'At least 8 characters',
      passwordHint: 'At least 8 characters, one uppercase letter, and one digit',
    },
    commonUi: {
      checkingSession: 'Checking session...',
      errorTitle: 'Something went wrong',
      errorBody: 'An unexpected error occurred. Try reloading the page.',
      errorHome: '🔄 Return home',
      confirmTitle: 'Confirmation',
      confirmYes: 'Yes',
      confirmCancel: 'Cancel',
      tourNewBadge: '✨ New',
      tourClose: 'Close tour',
      tourSkip: 'Skip',
      tourBack: 'Back',
      tourFinish: 'Finish',
      tourNext: 'Next →',
    },
    speech: {
      recognized: '🎤 Speech recognized: "{transcript}"',
      micDenied: 'Microphone access denied',
      recognitionError: 'Speech recognition error',
      notSupported: 'Your browser does not support Web Speech API voice input',
      speakNow: '🎤 Speak now...',
      ttsNotSupported: 'Speech synthesis is not supported',
      ttsFailed: 'Failed to speak message',
    },
  },
};
