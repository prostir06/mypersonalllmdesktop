/**
 * Desktop app updates (Electron shell only).
 */
import React, { useCallback, useState } from 'react';
import { Alert, Button, Spinner } from 'react-bootstrap';
import { isElectronApp, type UpdateStatus } from '../../types/electron';
import { useElectronUpdateStatus } from '../../hooks/useElectronDesktop';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey } from '../../i18n/messages';

function statusLabel(
  status: UpdateStatus,
  t: (key: MessageKey, params?: Record<string, string | number>) => string
): string {
  switch (status.state) {
    case 'idle':
      return t('settingsUi.updates.idle');
    case 'checking':
      return t('settingsUi.updates.checking');
    case 'available':
      return t('settingsUi.updates.available', { version: status.version });
    case 'not-available':
      return t('settingsUi.updates.upToDate');
    case 'downloading':
      return t('settingsUi.updates.downloading', { percent: status.percent });
    case 'downloaded':
      return t('settingsUi.updates.ready', { version: status.version });
    case 'error':
      return t('settingsUi.updates.error', { message: status.message });
    default:
      return '';
  }
}

const DesktopUpdatesCard = () => {
  const { t } = useI18n();
  const [status, setStatus] = useState<UpdateStatus>({ state: 'idle' });
  const [checking, setChecking] = useState(false);

  useElectronUpdateStatus(setStatus);

  const handleCheck = useCallback(async () => {
    if (!window.electron) return;
    setChecking(true);
    try {
      const next = await window.electron.checkForUpdates();
      setStatus(next);
    } catch (err: unknown) {
      console.warn('Update check failed:', err);
      setStatus({
        state: 'error',
        message:
          err instanceof Error && err.message
            ? err.message
            : t('settingsUi.updates.checkFailed'),
      });
    } finally {
      setChecking(false);
    }
  }, [t]);

  const handleInstall = useCallback(async () => {
    try {
      await window.electron?.quitAndInstall();
    } catch (err: unknown) {
      console.warn('Quit and install failed:', err);
      setStatus({
        state: 'error',
        message:
          err instanceof Error && err.message
            ? err.message
            : t('settingsUi.updates.installFailed'),
      });
    }
  }, [t]);

  if (!isElectronApp()) return null;

  return (
    <div className="glass-panel p-4 mb-3">
      <h6
        className="fw-semibold mb-3 text-muted text-uppercase"
        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
      >
        {t('settingsUi.updates.title')}
      </h6>
      <p className="text-muted small mb-3">{statusLabel(status, t)}</p>

      {status.state === 'error' && (
        <Alert variant="warning" className="py-2 small">
          {status.message}
        </Alert>
      )}

      {status.state === 'downloaded' && (
        <Alert variant="success" className="py-2 small">
          {t('settingsUi.updates.readyHint')}
        </Alert>
      )}

      <div className="d-flex flex-wrap gap-2">
        <Button
          variant="outline-primary"
          size="sm"
          onClick={() => void handleCheck()}
          disabled={checking || status.state === 'checking'}
        >
          {checking || status.state === 'checking' ? (
            <>
              <Spinner size="sm" animation="border" className="me-2" />
              {t('settingsUi.updates.checkingBtn')}
            </>
          ) : (
            t('settingsUi.updates.checkBtn')
          )}
        </Button>
        {status.state === 'downloaded' && (
          <Button variant="primary" size="sm" onClick={() => void handleInstall()}>
            {t('settingsUi.updates.installBtn')}
          </Button>
        )}
      </div>
    </div>
  );
};

export default DesktopUpdatesCard;
