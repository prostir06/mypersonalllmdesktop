import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import DesktopUpdatesCard from './DesktopUpdatesCard';
import type { ElectronBridge, UpdateStatus } from '../../types/electron';

describe('DesktopUpdatesCard', () => {
  const originalElectron = window.electron;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.electron = originalElectron;
  });

  function setupElectron(overrides: Partial<ElectronBridge>) {
    const bridge: ElectronBridge = {
      getBackendUrl: vi.fn().mockResolvedValue('http://127.0.0.1:5000'),
      openExternal: vi.fn().mockResolvedValue(undefined),
      isDesktopApp: vi.fn().mockResolvedValue(true),
      getPendingDeepLink: vi.fn().mockResolvedValue(null),
      checkForUpdates: vi.fn().mockResolvedValue({ state: 'not-available' } as UpdateStatus),
      getUpdateStatus: vi.fn().mockResolvedValue({ state: 'idle' } as UpdateStatus),
      quitAndInstall: vi.fn().mockResolvedValue(undefined),
      onDeepLink: () => () => {},
      onNavigate: () => () => {},
      onCheckForUpdates: () => () => {},
      onUpdateStatus: () => () => {},
      ...overrides,
    };
    window.electron = bridge;
    return bridge;
  }

  it('shows warning alert and resets checking state when checkForUpdates rejects', async () => {
    setupElectron({
      checkForUpdates: vi.fn().mockRejectedValue(new Error('Update server unreachable')),
    });

    render(<DesktopUpdatesCard />);
    const btn = screen.getByRole('button', { name: /Перевірити оновлення/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(screen.getByText('Update server unreachable')).toBeInTheDocument();
    });
    expect(btn).not.toBeDisabled();
  });

  it('shows warning alert when quitAndInstall rejects', async () => {
    setupElectron({
      getUpdateStatus: vi
        .fn()
        .mockResolvedValue({ state: 'downloaded', version: '22.0.0' } as UpdateStatus),
      quitAndInstall: vi.fn().mockRejectedValue(new Error('Installer lock active')),
    });

    render(<DesktopUpdatesCard />);
    const installBtn = await screen.findByRole('button', {
      name: /Перезапустити та встановити/i,
    });
    fireEvent.click(installBtn);

    await waitFor(() => {
      expect(screen.getByText('Installer lock active')).toBeInTheDocument();
    });
  });
});
