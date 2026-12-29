/**
 * Сторінка профілю поточного користувача.
 */
import React, { useState, useEffect, type FormEvent } from 'react';
import { Container, Row, Col, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import { usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { gravatarUrl } from '../utils/gravatar';
import { useI18n } from '../i18n/I18nContext';

const Profile: React.FC = () => {
  const { setUser, logout } = useAuth();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [savedEmail, setSavedEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [passwordCurrent, setPasswordCurrent] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const response = await usersAPI.getMe();
        if (cancelled) return;
        const data = response.data;
        setName(data.name || '');
        setEmail(data.email || '');
        setSavedEmail(data.email || '');
        setUser(data);
      } catch (err) {
        if (cancelled) return;
        console.error('Profile load error:', err);
        setError(t('pages.profile.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setUser, t]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavingProfile(true);

    try {
      const emailChanged = email.trim().toLowerCase() !== savedEmail.trim().toLowerCase();
      const response = await usersAPI.updateMe({
        name,
        email,
        ...(emailChanged ? { currentPassword: emailPassword } : {}),
      });
      setUser(response.data);
      setSavedEmail(response.data.email || email);
      setEmailPassword('');
      toast.success(t('pages.profile.updateSuccess'));
    } catch (err: unknown) {
      const ax = err as AxiosError<{ error?: string }>;
      const msg = ax.response?.data?.error || t('pages.profile.saveError');
      setError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavingPassword(true);
    try {
      await usersAPI.changePassword({
        currentPassword: passwordCurrent,
        newPassword: nextPassword,
      });
      toast.success(t('pages.profile.passwordChanged'));
      await logout();
    } catch (err: unknown) {
      const ax = err as AxiosError<{ error?: string }>;
      const msg = ax.response?.data?.error || t('pages.profile.passwordError');
      setError(msg);
      toast.error(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  const avatarUrl = email
    ? gravatarUrl(email, 120)
    : 'https://www.gravatar.com/avatar/?d=identicon&s=120';

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">{t('pages.profile.loading')}</p>
      </Container>
    );
  }

  return (
    <Container className="py-4" style={{ maxWidth: 640 }}>
      <h4 className="fw-bold mb-4">{t('pages.profile.title')}</h4>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')} className="mb-3">
          {error}
        </Alert>
      )}

      <div className="glass-panel p-4 mb-3 text-center">
        <img
          src={avatarUrl}
          alt={t('pages.profile.avatarAlt')}
          className="mb-3"
          width={96}
          height={96}
          style={{ border: '3px solid rgba(99,102,241,0.4)' }}
        />
        <h5 className="fw-bold mb-0">{name || t('pages.profile.noName')}</h5>
        <small className="text-muted">{email}</small>
      </div>

      <div className="glass-panel p-4">
        <h6
          className="fw-semibold mb-3 text-muted text-uppercase"
          style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
        >
          {t('pages.profile.editSection')}
        </h6>

        <Form onSubmit={handleSave} className="d-flex flex-column gap-3">
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label htmlFor="profile-name" className="small fw-semibold">
                  {t('pages.profile.nameLabel')}
                </Form.Label>
                <Form.Control
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  className="bg-dark text-light border-secondary shadow-none"
                  autoComplete="name"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label htmlFor="profile-email" className="small fw-semibold">
                  {t('pages.profile.emailLabel')}
                </Form.Label>
                <Form.Control
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-dark text-light border-secondary shadow-none"
                  autoComplete="email"
                />
              </Form.Group>
            </Col>
          </Row>
          {email.trim().toLowerCase() !== savedEmail.trim().toLowerCase() && (
            <Form.Group>
              <Form.Label htmlFor="profile-current-password" className="small fw-semibold">
                {t('pages.profile.currentPasswordLabel')}
              </Form.Label>
              <Form.Control
                id="profile-current-password"
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="bg-dark text-light border-secondary shadow-none"
              />
            </Form.Group>
          )}

          <div className="d-flex gap-2">
            <Button
              type="submit"
              className="btn-accent px-4 py-2 d-flex align-items-center gap-2"
              disabled={savingProfile}
            >
              {savingProfile ? (
                <>
                  <Spinner size="sm" animation="border" /> {t('pages.profile.saving')}
                </>
              ) : (
                t('pages.profile.saveButton')
              )}
            </Button>
          </div>
        </Form>
      </div>

      <div className="glass-panel p-4 mt-3">
        <h6 className="fw-semibold mb-3">{t('pages.profile.changePasswordSection')}</h6>
        <Form onSubmit={handlePassword} className="d-flex flex-column gap-3">
          <Form.Control
            type="password"
            aria-label={t('pages.profile.currentPasswordAria')}
            value={passwordCurrent}
            onChange={(e) => setPasswordCurrent(e.target.value)}
            placeholder={t('pages.profile.currentPasswordPlaceholder')}
            autoComplete="current-password"
            className="bg-dark text-light border-secondary shadow-none"
            required
          />
          <Form.Control
            type="password"
            aria-label={t('pages.profile.newPasswordAria')}
            value={nextPassword}
            onChange={(e) => setNextPassword(e.target.value)}
            placeholder={t('pages.profile.newPasswordPlaceholder')}
            autoComplete="new-password"
            className="bg-dark text-light border-secondary shadow-none"
            required
          />
          <Button type="submit" variant="outline-light" disabled={savingPassword}>
            {savingPassword ? t('pages.profile.changingPassword') : t('pages.profile.changePasswordButton')}
          </Button>
        </Form>
      </div>
    </Container>
  );
};

export default Profile;
