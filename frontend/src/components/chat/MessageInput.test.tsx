import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MessageInput from './MessageInput';
import { I18nProvider } from '../../i18n/I18nContext';
import { LOCALE_STORAGE_KEY } from '../../i18n/locales';

const baseProps = {
  inputMessage: 'hi',
  onInputChange: vi.fn(),
  onSubmit: vi.fn((e) => e?.preventDefault?.()),
  isListening: false,
  onToggleListening: vi.fn(),
  streaming: false,
  onStop: vi.fn(),
  attachedImage: null,
  onClearImage: vi.fn(),
  onAttachImage: vi.fn(),
  chatAttachments: [],
  onRemoveAttachment: vi.fn(),
  onAttachFile: vi.fn(),
  supportsVision: false,
};

describe('MessageInput', () => {
  afterEach(() => cleanup());

  it('calls onStop when localized stop is clicked while streaming', async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();

    render(<MessageInput {...baseProps} streaming onStop={onStop} />);

    await user.click(screen.getByRole('button', { name: /зупинити генерацію/i }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('enables submit for image-only message', () => {
    render(
      <MessageInput
        {...baseProps}
        inputMessage="   "
        supportsVision
        attachedImage={{ url: 'blob:test', base64: 'abc' }}
      />
    );

    expect(screen.getByRole('button', { name: /надіслати/i })).toBeEnabled();
  });

  it('adds aria-labels for icon-only actions', () => {
    render(
      <MessageInput
        {...baseProps}
        supportsVision
        attachedImage={{ url: 'blob:test', base64: 'abc' }}
        chatAttachments={[{ filename: 'plan.pdf', content: 'plan' }]}
      />
    );

    expect(screen.getByRole('button', { name: 'Додати зображення' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Додати файл' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Увімкнути голосове введення' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Видалити зображення' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Видалити вкладення plan.pdf' })).toBeInTheDocument();
  });

  it('renders web search toggle button when provider is gemini', async () => {
    const user = userEvent.setup();
    const onToggleWebSearch = vi.fn();

    render(
      <MessageInput
        {...baseProps}
        isGeminiProvider
        webSearchEnabled={false}
        onToggleWebSearch={onToggleWebSearch}
      />
    );

    const webSearchBtn = screen.getByRole('button', { name: /Перемикач пошуку в інтернеті/i });
    expect(webSearchBtn).toBeEnabled();
    expect(webSearchBtn).toHaveAttribute('title', 'Увімкнути веб-пошук (Google Search Grounding)');

    await user.click(webSearchBtn);
    expect(onToggleWebSearch).toHaveBeenCalledTimes(1);
  });

  it('keeps web search toggle button enabled across non-gemini providers', () => {
    render(
      <MessageInput
        {...baseProps}
        isGeminiProvider={false}
        webSearchEnabled={false}
      />
    );

    const webSearchBtn = screen.getByRole('button', { name: /Перемикач пошуку в інтернеті/i });
    expect(webSearchBtn).toBeEnabled();
    expect(webSearchBtn).toHaveAttribute('title', 'Увімкнути веб-пошук (Google Search Grounding)');
  });

  it('keeps the field editable while streaming and skips IME Enter', () => {
    const onSubmit = vi.fn((e) => e?.preventDefault?.());
    render(<MessageInput {...baseProps} streaming onSubmit={onSubmit} />);
    const field = screen.getByLabelText('Введення повідомлення');
    expect(field).toBeEnabled();
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('shows active title on web search toggle button when enabled', () => {
    render(
      <MessageInput
        {...baseProps}
        isGeminiProvider
        webSearchEnabled={true}
      />
    );

    const webSearchBtn = screen.getByRole('button', { name: /Перемикач пошуку в інтернеті/i });
    expect(webSearchBtn).toHaveAttribute('title', 'Вимкнути веб-пошук');
  });

  it('switches composer labels to English', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    render(
      <I18nProvider>
        <MessageInput
          {...baseProps}
          streaming
          supportsVision
          isGeminiProvider
          webSearchEnabled={false}
          chatAttachments={[{ filename: 'plan.pdf', content: 'plan' }]}
        />
      </I18nProvider>
    );

    expect(screen.getByRole('button', { name: 'Stop generation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add file' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Web search toggle' })).toHaveAttribute(
      'title',
      'Turn on web search (Google Search Grounding)'
    );
    expect(screen.getByLabelText('Message input')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove attachment plan.pdf' })).toBeInTheDocument();
    localStorage.removeItem(LOCALE_STORAGE_KEY);
  });
});
