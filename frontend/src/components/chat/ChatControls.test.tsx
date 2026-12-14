import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChatControls from './ChatControls';
import { I18nProvider } from '../../i18n/I18nContext';
import { LOCALE_STORAGE_KEY } from '../../i18n/locales';

describe('ChatControls', () => {
  afterEach(() => cleanup());

  it('renders provider/model and notifies on provider change', async () => {
    const onProviderChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ChatControls
        selectedProvider="openai"
        onProviderChange={onProviderChange}
        selectedModel="gpt-4"
        onModelChange={vi.fn()}
        availableModels={[{ value: 'gpt-4', label: 'GPT-4' }]}
        selectedDocIds={[]}
        streaming={false}
        onShowPromptModal={vi.fn()}
        onShowDocModal={vi.fn()}
        onExportChat={vi.fn()}
        onExportPdf={vi.fn()}
        messagesCount={0}
      />
    );

    expect(screen.getByLabelText(/Провайдер AI/i)).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: /Температура/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Модель AI/i)).toHaveValue('gpt-4');
    await user.selectOptions(screen.getByLabelText(/Провайдер AI/i), 'ollama');
    expect(onProviderChange).toHaveBeenCalled();
  });

  it('includes Google Gemini in provider select options', async () => {
    const onProviderChange = vi.fn();
    render(
      <ChatControls
        selectedProvider="gemini"
        onProviderChange={onProviderChange}
        selectedModel="gemini-2.0-flash"
        onModelChange={vi.fn()}
        availableModels={[{ value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' }]}
        selectedDocIds={[]}
        streaming={false}
        onShowPromptModal={vi.fn()}
        onShowDocModal={vi.fn()}
        onExportChat={vi.fn()}
        onExportPdf={vi.fn()}
        messagesCount={0}
      />
    );

    const providerSelect = screen.getByLabelText(/Провайдер AI/i);
    expect(providerSelect).toHaveValue('gemini');
    expect(screen.getByRole('option', { name: /Google Gemini/i })).toBeInTheDocument();
  });

  it('includes Anthropic Claude in provider select options', async () => {
    const onProviderChange = vi.fn();
    render(
      <ChatControls
        selectedProvider="anthropic"
        onProviderChange={onProviderChange}
        selectedModel="claude-3-5-sonnet-20241022"
        onModelChange={vi.fn()}
        availableModels={[
          {
            value: 'claude-3-5-sonnet-20241022',
            label: 'Claude 3.5 Sonnet',
          },
        ]}
        selectedDocIds={[]}
        streaming={false}
        onShowPromptModal={vi.fn()}
        onShowDocModal={vi.fn()}
        onExportChat={vi.fn()}
        onExportPdf={vi.fn()}
        messagesCount={0}
      />
    );

    const providerSelect = screen.getByLabelText(/Провайдер AI/i);
    expect(providerSelect).toHaveValue('anthropic');
    expect(screen.getByRole('option', { name: /Anthropic Claude/i })).toBeInTheDocument();
  });

  it('hides markdown and pdf export behind an Export menu', async () => {
    const onExportChat = vi.fn();
    const onExportPdf = vi.fn();
    const user = userEvent.setup();
    render(
      <ChatControls
        selectedProvider="openai"
        onProviderChange={vi.fn()}
        selectedModel="gpt-4"
        onModelChange={vi.fn()}
        availableModels={[{ value: 'gpt-4', label: 'GPT-4' }]}
        selectedDocIds={[]}
        streaming={false}
        onShowPromptModal={vi.fn()}
        onShowDocModal={vi.fn()}
        onExportChat={onExportChat}
        onExportPdf={onExportPdf}
        messagesCount={2}
      />
    );

    expect(screen.queryByRole('button', { name: /Експорт MD/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Експорт PDF/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Експорт' }));
    await user.click(screen.getByRole('button', { name: /Експорт MD/i }));
    expect(onExportChat).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Експорт' }));
    await user.click(screen.getByRole('button', { name: /Експорт PDF/i }));
    expect(onExportPdf).toHaveBeenCalledTimes(1);
  });

  it('switches toolbar labels to English', async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <ChatControls
          selectedProvider="openai"
          onProviderChange={vi.fn()}
          selectedModel="gpt-4"
          onModelChange={vi.fn()}
          availableModels={[{ value: 'gpt-4', label: 'GPT-4' }]}
          selectedDocIds={[]}
          streaming={false}
          onShowPromptModal={vi.fn()}
          onShowDocModal={vi.fn()}
          onExportChat={vi.fn()}
          onExportPdf={vi.fn()}
          messagesCount={1}
          onToggleWebSearch={vi.fn()}
          onToggleTools={vi.fn()}
          webSearchEnabled={false}
          toolsEnabled={false}
          toolsSupported
        />
      </I18nProvider>
    );

    expect(screen.getByLabelText('AI provider')).toBeInTheDocument();
    expect(screen.getByLabelText('AI model')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /AI roles/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Documents/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Web search/i })).toHaveAttribute(
      'title',
      'Turn on web search (Google Search / SearXNG / Tavily)'
    );
    expect(screen.getByRole('button', { name: /Autonomous tools/i })).toHaveAttribute(
      'title',
      'Turn on autonomous tools'
    );
    await user.click(screen.getByRole('button', { name: 'Export' }));
    expect(screen.getByRole('button', { name: /Export MD/i })).toBeInTheDocument();
    localStorage.removeItem(LOCALE_STORAGE_KEY);
  });
});
