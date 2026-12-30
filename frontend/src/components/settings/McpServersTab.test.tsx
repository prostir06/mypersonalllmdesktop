import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../../i18n/I18nContext';
import McpServersTab from './McpServersTab';

const mockList = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockRemove = vi.fn();
const mockTest = vi.fn();

vi.mock('../../services/api/mcpServers', () => ({
  mcpServersAPI: {
    list: () => mockList(),
    create: (payload: unknown) => mockCreate(payload),
    update: (id: number, payload: unknown) => mockUpdate(id, payload),
    remove: (id: number) => mockRemove(id),
    test: (id: number) => mockTest(id),
  },
}));

function renderTab() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <McpServersTab />
      </I18nProvider>
    </QueryClientProvider>
  );
}

describe('McpServersTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders existing servers with cached tools and triggers Test & Sync', async () => {
    mockList.mockResolvedValue({
      data: {
        servers: [
          {
            id: 1,
            name: 'Local MCP',
            url: 'http://127.0.0.1:3100/mcp',
            enabled: true,
            requireApproval: true,
            hasHeaders: false,
            headerKeys: [],
            toolsCount: 1,
            cachedTools: [{ name: 'search_docs', description: 'Search docs' }],
            lastCheckedAt: null,
            lastError: null,
            createdAt: '2026-12-30T00:00:00Z',
            updatedAt: '2026-12-30T00:00:00Z',
          },
        ],
      },
    });
    mockTest.mockResolvedValue({
      data: {
        ok: true,
        server: { id: 1 },
        tools: [{ name: 'search_docs' }],
      },
    });

    const user = userEvent.setup();
    renderTab();

    expect(await screen.findByText('Local MCP')).toBeInTheDocument();
    expect(screen.getByText('search_docs')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Перевірити \/ Синхронізувати/i }));
    await waitFor(() => {
      expect(mockTest).toHaveBeenCalledWith(1);
    });
  });

  it('submits a new MCP server with parsed headers', async () => {
    mockList.mockResolvedValue({ data: { servers: [] } });
    mockCreate.mockResolvedValue({ data: { server: { id: 2 } } });

    const user = userEvent.setup();
    renderTab();

    expect(await screen.findByText(/Ще немає підключених MCP-серверів/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Назва сервера/i), 'GitHub MCP');
    await user.type(screen.getByLabelText(/URL ендпоінту/i), 'http://127.0.0.1:3100/mcp');
    await user.type(screen.getByLabelText(/Заголовки авторизації/i), 'Authorization: Bearer abc');
    await user.click(screen.getByRole('button', { name: /Додати MCP-сервер/i }));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        name: 'GitHub MCP',
        url: 'http://127.0.0.1:3100/mcp',
        headers: { Authorization: 'Bearer abc' },
        enabled: true,
        requireApproval: true,
      });
    });
  });

  it('shows error alert with retry when loading MCP servers fails and shows form error on create failure', async () => {
    mockList.mockRejectedValueOnce(new Error('Network error'));
    mockList.mockResolvedValueOnce({ data: { servers: [] } });
    mockCreate.mockRejectedValueOnce({
      response: { data: { error: 'MCP URL host is not allowed' } },
    });

    const user = userEvent.setup();
    renderTab();

    expect(
      await screen.findByText(/Не вдалося завантажити список MCP-серверів/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Повторити/i }));
    expect(await screen.findByText(/Ще немає підключених MCP-серверів/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Назва сервера/i), 'Bad MCP');
    await user.type(screen.getByLabelText(/URL ендпоінту/i), 'http://example.com/mcp');
    await user.click(screen.getByRole('button', { name: /Додати MCP-сервер/i }));

    expect(await screen.findByText('MCP URL host is not allowed')).toBeInTheDocument();
  });
});
