import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Spinner, Table } from 'react-bootstrap';
import type { AxiosError } from 'axios';
import { adminAPI, type AdminUser, type InviteRow, type SpendRow } from '../../services/api/admin';
import { useI18n } from '../../i18n/I18nContext';

function errorText(err: unknown, fallback: string): string {
  const ax = err as AxiosError<{ error?: string }>;
  return ax.response?.data?.error || fallback;
}

const AdminTeamTab: React.FC = () => {
  const { locale, t } = useI18n();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [day, setDay] = useState<SpendRow[]>([]);
  const [month, setMonth] = useState<SpendRow[]>([]);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [creatingInvite, setCreatingInvite] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminAPI.listUsers(),
      adminAPI.spend('day'),
      adminAPI.spend('month'),
      adminAPI.listInvites(),
    ])
      .then(([userRes, dayRes, monthRes, inviteRes]) => {
        if (cancelled) return;
        setUsers(userRes.data.users);
        setDay(dayRes.data.rows);
        setMonth(monthRes.data.rows);
        setInvites(inviteRes.data.invites);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorText(err, t('guideUi.admin.loadFailed')));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const save = async (user: AdminUser) => {
    setSavingId(user.id);
    setError('');
    try {
      await adminAPI.updateUser(user.id, {
        role: user.role,
        blocked: user.blocked,
        sharedKeyDailyLimitUsd: user.sharedKeyDailyLimitUsd,
      });
    } catch (err: unknown) {
      setError(errorText(err, t('guideUi.admin.saveFailed')));
    } finally {
      setSavingId(null);
    }
  };

  const createInvite = async () => {
    setError('');
    setCreatingInvite(true);
    try {
      const { data } = await adminAPI.createInvite();
      setLink(`${window.location.origin}/register?invite=${data.token}`);
      const listed = await adminAPI.listInvites();
      setInvites(listed.data.invites);
    } catch (err: unknown) {
      setError(errorText(err, t('guideUi.admin.inviteFailed')));
    } finally {
      setCreatingInvite(false);
    }
  };

  if (loading) return <Spinner animation="border" size="sm" />;

  return (
    <div className="d-flex flex-column gap-3">
      {error && <Alert variant="danger">{error}</Alert>}
      {link && (
        <Alert variant="success">
          {t('guideUi.admin.inviteOnceHint')}<span className="user-select-all">{link}</span>
        </Alert>
      )}

      <div className="glass-panel p-4">
        <h6 className="fw-semibold mb-3">{t('guideUi.admin.usersTitle')}</h6>
        <Table responsive size="sm" className="mb-0 align-middle">
          <thead>
            <tr>
              <th>Email</th>
              <th>{t('guideUi.admin.colRole')}</th>
              <th>{t('guideUi.admin.colBlocked')}</th>
              <th>{t('guideUi.admin.colDailyLimit')}</th>
              <th scope="col"><span className="visually-hidden">{t('guideUi.admin.colActions')}</span></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.email}</td>
                <td>
                  <Form.Select
                    aria-label={t('guideUi.admin.roleAria', { email: user.email })}
                    value={user.role}
                    onChange={(event) =>
                      setUsers((prev) =>
                        prev.map((row) =>
                          row.id === user.id
                            ? { ...row, role: event.target.value as AdminUser['role'] }
                            : row
                        )
                      )
                    }
                  >
                    <option value="admin">{t('guideUi.admin.roleAdmin')}</option>
                    <option value="member">{t('guideUi.admin.roleMember')}</option>
                  </Form.Select>
                </td>
                <td>
                  <Form.Check
                    aria-label={t('guideUi.admin.blockAria', { email: user.email })}
                    checked={user.blocked}
                    onChange={(event) =>
                      setUsers((prev) =>
                        prev.map((row) =>
                          row.id === user.id ? { ...row, blocked: event.target.checked } : row
                        )
                      )
                    }
                  />
                </td>
                <td>
                  <Form.Control
                    type="number"
                    min={0}
                    step="0.01"
                    aria-label={t('guideUi.admin.limitAria', { email: user.email })}
                    value={user.sharedKeyDailyLimitUsd ?? ''}
                    placeholder={t('guideUi.admin.limitDefaultPlaceholder')}
                    onChange={(event) => {
                      const raw = event.target.value.trim();
                      const parsed = Number(raw);
                      const next =
                        raw === '' ? null : Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
                      setUsers((prev) =>
                        prev.map((row) =>
                          row.id === user.id ? { ...row, sharedKeyDailyLimitUsd: next } : row
                        )
                      );
                    }}
                  />
                </td>
                <td>
                  <Button
                    size="sm"
                    variant="outline-light"
                    disabled={savingId === user.id}
                    onClick={() => save(user)}
                  >
                    {t('guideUi.admin.save')}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <SpendTable title={t('guideUi.admin.spendToday')} rows={day} />
      <SpendTable title={t('guideUi.admin.spendMonth')} rows={month} />

      <div className="glass-panel p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-semibold mb-0">{t('guideUi.admin.invitesTitle')}</h6>
          <Button size="sm" onClick={createInvite} disabled={creatingInvite}>
            {creatingInvite ? t('guideUi.admin.creatingInvite') : t('guideUi.admin.createInvite')}
          </Button>
        </div>
        {invites.length === 0 ? (
          <p className="mb-0 small text-muted">{t('guideUi.admin.noInvites')}</p>
        ) : (
          <ul className="mb-0 small text-muted">
            {invites.map((invite) => (
              <li key={invite.id}>
                {t('guideUi.admin.expiresPrefix', {
                  date: new Date(invite.expiresAt).toLocaleString(
                    locale === 'en' ? 'en-US' : 'uk-UA'
                  ),
                })}
                {invite.usedAt ? t('guideUi.admin.inviteUsed') : t('guideUi.admin.inviteActive')}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

function SpendTable({ title, rows }: { title: string; rows: SpendRow[] }) {
  const { t } = useI18n();
  return (
    <div className="glass-panel p-4">
      <h6 className="fw-semibold mb-3">{title}</h6>
      {rows.length === 0 ? (
        <p className="small text-muted mb-0">{t('guideUi.admin.noRecords')}</p>
      ) : (
        <Table responsive size="sm" className="mb-0">
          <thead>
            <tr>
              <th>Email</th>
              <th>{t('guideUi.admin.colModel')}</th>
              <th>$</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.userId}-${row.provider}-${row.model}`}>
                <td>{row.email}</td>
                <td>
                  {row.provider}/{row.model}
                </td>
                <td>{row.costUsd.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

export default AdminTeamTab;
