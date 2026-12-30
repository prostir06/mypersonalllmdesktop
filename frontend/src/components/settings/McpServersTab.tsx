import React, { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Form, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import {
  useCreateMcpServer,
  useDeleteMcpServer,
  useMcpServers,
  useTestMcpServer,
  useUpdateMcpServer,
} from '../../hooks/useMcpServers';
import { useI18n } from '../../i18n/I18nContext';

function parseHeadersText(raw: string): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    const value = trimmed.slice(colonIdx + 1).trim();
    if (key && value) out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function getErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as AxiosError<{ error?: string }>;
  return axiosErr?.response?.data?.error || (err instanceof Error ? err.message : fallback);
}

const McpServersTab: React.FC = () => {
  const { t } = useI18n();
  const { data: servers = [], isLoading, isError, refetch } = useMcpServers();
  const createMutation = useCreateMcpServer();
  const updateMutation = useUpdateMcpServer();
  const deleteMutation = useDeleteMcpServer();
  const testMutation = useTestMcpServer();

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [headersText, setHeadersText] = useState('');
  const [requireApproval, setRequireApproval] = useState(true);
  const [formError, setFormError] = useState('');
  const [testingId, setTestingId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await createMutation.mutateAsync({
        name: name.trim(),
        url: url.trim(),
        headers: parseHeadersText(headersText),
        enabled: true,
        requireApproval,
      });
      setName('');
      setUrl('');
      setHeadersText('');
      toast.success(t('settingsUi.mcp.createdToast'));
    } catch (err: unknown) {
      setFormError(getErrorMessage(err, t('settingsUi.mcp.errorFallback')));
    }
  };

  const handleTest = async (id: number) => {
    setTestingId(id);
    try {
      const res = await testMutation.mutateAsync(id);
      if (res.data.ok) {
        toast.success(`${t('settingsUi.mcp.syncOkToast')} (${res.data.tools.length})`);
      } else {
        toast.error(res.data.error || t('settingsUi.mcp.syncFailToast'));
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, t('settingsUi.mcp.syncFailToast')));
    } finally {
      setTestingId(null);
    }
  };

  const handleToggleEnabled = async (id: number, enabled: boolean) => {
    setBusyId(id);
    try {
      await updateMutation.mutateAsync({ id, payload: { enabled: !enabled } });
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, t('settingsUi.mcp.errorFallback')));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    try {
      await deleteMutation.mutateAsync(id);
      toast.info(t('settingsUi.mcp.deletedToast'));
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, t('settingsUi.mcp.errorFallback')));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="glass-panel p-4">
        <h6 className="fw-semibold mb-1">{t('settingsUi.mcp.title')}</h6>
        <p className="text-muted small mb-3">{t('settingsUi.mcp.subtitle')}</p>

        {formError && (
          <Alert variant="danger" dismissible onClose={() => setFormError('')}>
            {formError}
          </Alert>
        )}

        <Form onSubmit={handleAdd} className="d-flex flex-column gap-3">
          <div className="row g-3">
            <div className="col-md-4">
              <Form.Group controlId="mcp-server-name">
                <Form.Label className="small fw-semibold">
                  {t('settingsUi.mcp.nameLabel')}
                </Form.Label>
                <Form.Control
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('settingsUi.mcp.namePlaceholder')}
                />
              </Form.Group>
            </div>
            <div className="col-md-8">
              <Form.Group controlId="mcp-server-url">
                <Form.Label className="small fw-semibold">
                  {t('settingsUi.mcp.urlLabel')}
                </Form.Label>
                <Form.Control
                  type="url"
                  required
                  maxLength={500}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={t('settingsUi.mcp.urlPlaceholder')}
                />
              </Form.Group>
            </div>
          </div>

          <Form.Group controlId="mcp-server-headers">
            <Form.Label className="small fw-semibold">
              {t('settingsUi.mcp.headersLabel')}
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={headersText}
              onChange={(e) => setHeadersText(e.target.value)}
              placeholder={t('settingsUi.mcp.headersPlaceholder')}
            />
            <Form.Text className="text-muted">{t('settingsUi.mcp.headersHint')}</Form.Text>
          </Form.Group>

          <Form.Check
            type="switch"
            id="mcp-require-approval"
            label={t('settingsUi.mcp.requireApprovalLabel')}
            checked={requireApproval}
            onChange={(e) => setRequireApproval(e.target.checked)}
          />

          <div>
            <Button
              type="submit"
              variant="primary"
              className="btn-accent"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending
                ? t('settingsUi.mcp.addingButton')
                : t('settingsUi.mcp.addButton')}
            </Button>
          </div>
        </Form>
      </div>

      <div className="glass-panel p-4">
        {isLoading ? (
          <div className="text-center py-3">
            <Spinner animation="border" size="sm" />
          </div>
        ) : isError ? (
          <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
            <span>{t('settingsUi.mcp.loadError')}</span>
            <Button size="sm" variant="outline-danger" onClick={() => void refetch()}>
              {t('settingsUi.mcp.retry')}
            </Button>
          </Alert>
        ) : servers.length === 0 ? (
          <p className="text-muted small mb-0">{t('settingsUi.mcp.empty')}</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {servers.map((srv) => (
              <div
                key={srv.id}
                className="border border-secondary border-opacity-25 rounded p-3 d-flex flex-column gap-2"
              >
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fw-semibold">{srv.name}</span>
                    <Badge bg={srv.enabled ? 'success' : 'secondary'}>
                      {srv.enabled
                        ? t('settingsUi.mcp.enabledBadge')
                        : t('settingsUi.mcp.disabledBadge')}
                    </Badge>
                    {srv.requireApproval && (
                      <Badge bg="info" text="dark">
                        {t('settingsUi.mcp.hitlBadge')}
                      </Badge>
                    )}
                    <Badge bg="secondary">
                      {t('settingsUi.mcp.toolsCount')}: {srv.toolsCount}
                    </Badge>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline-primary"
                      disabled={testingId === srv.id || busyId === srv.id}
                      onClick={() => handleTest(srv.id)}
                    >
                      {testingId === srv.id
                        ? t('settingsUi.mcp.testing')
                        : t('settingsUi.mcp.testSync')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      disabled={testingId === srv.id || busyId === srv.id}
                      onClick={() => handleToggleEnabled(srv.id, srv.enabled)}
                    >
                      {srv.enabled ? t('settingsUi.mcp.disable') : t('settingsUi.mcp.enable')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      disabled={testingId === srv.id || busyId === srv.id}
                      onClick={() => handleDelete(srv.id)}
                    >
                      {t('settingsUi.mcp.delete')}
                    </Button>
                  </div>
                </div>

                <div className="small text-muted text-break">{srv.url}</div>

                {srv.lastError && (
                  <Alert variant="warning" className="py-2 px-3 mb-0 small">
                    {srv.lastError}
                  </Alert>
                )}

                {srv.cachedTools.length > 0 ? (
                  <div className="d-flex flex-wrap gap-1 mt-1">
                    {srv.cachedTools.map((tool) => (
                      <Badge
                        key={tool.name}
                        bg="dark"
                        className="border border-secondary border-opacity-50 fw-normal"
                        title={tool.description || tool.name}
                      >
                        {tool.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <div className="small text-muted">{t('settingsUi.mcp.noTools')}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default McpServersTab;
