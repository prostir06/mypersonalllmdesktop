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
});
