import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from '../../i18n/I18nContext';
import ProjectModal from './ProjectModal';

const mockGetAllDocs = vi.fn();

vi.mock('../../services/api', () => ({
  documentsAPI: {
    getAll: () => mockGetAllDocs(),
  },
}));

describe('ProjectModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAllDocs.mockResolvedValue({
      data: {
        items: [
          { id: 10, filename: 'contract.pdf', status: 'ready' },
          { id: 11, filename: 'pending.pdf', status: 'processing' },
        ],
      },
    });
  });

  it('loads ready documents and submits new project payload', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <I18nProvider>
        <ProjectModal
          show={true}
          project={null}
          isSaving={false}
          onHide={vi.fn()}
          onSave={onSave}
        />
      </I18nProvider>
    );

    expect(await screen.findByLabelText('contract.pdf')).toBeInTheDocument();
    expect(screen.queryByLabelText('pending.pdf')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Назва проєкту/i), 'Legal Docs');
    await user.type(screen.getByLabelText(/Системна інструкція/i), 'Cite clauses');
    await user.click(screen.getByLabelText('contract.pdf'));
    await user.click(screen.getByRole('button', { name: /Зберегти проєкт/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        name: 'Legal Docs',
        description: null,
        systemPrompt: 'Cite clauses',
        documentIds: [10],
      });
    });
  });

  it('shows warning alert when loading documents fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockGetAllDocs.mockRejectedValueOnce(new Error('Docs unavailable'));

    render(
      <I18nProvider>
        <ProjectModal
          show={true}
          project={null}
          isSaving={false}
          onHide={vi.fn()}
          onSave={vi.fn()}
        />
      </I18nProvider>
    );

    expect(
      await screen.findByText(/Не вдалося завантажити список документів бази знань/i)
    ).toBeInTheDocument();
    warnSpy.mockRestore();
  });

  it('displays server error on save failure and catches delete rejection', async () => {
    const onSave = vi.fn().mockRejectedValueOnce({
      response: { data: { error: 'Project name already exists' } },
    });
    const onDelete = vi.fn().mockRejectedValueOnce(new Error('Delete failed on server'));
    const user = userEvent.setup();

    render(
      <I18nProvider>
        <ProjectModal
          show={true}
          project={{
            id: 5,
            name: 'Existing',
            description: null,
            systemPrompt: '',
            defaultProvider: null,
            defaultModel: null,
            color: null,
            documentIds: [],
            documentsCount: 0,
            conversationCount: 1,
            createdAt: '2026-12-30T00:00:00Z',
            updatedAt: '2026-12-30T00:00:00Z',
          }}
          isSaving={false}
          onHide={vi.fn()}
          onSave={onSave}
          onDelete={onDelete}
        />
      </I18nProvider>
    );

    await screen.findByLabelText('contract.pdf');
    await user.click(screen.getByRole('button', { name: /Зберегти проєкт/i }));
    expect(await screen.findByText('Project name already exists')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Видалити проєкт/i }));
    expect(await screen.findByText('Delete failed on server')).toBeInTheDocument();
  });
});
