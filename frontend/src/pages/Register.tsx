/**
 * @file pages/Register.tsx
 * Сторінка реєстрації нового користувача. Використовує AuthContext.
 */

import React, { useState, type FormEvent } from 'react';
import { Form, Button, Container, Row, Col, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const invite = searchParams.get('invite') || '';
  const { login } = useAuth();
  const { t } = useI18n();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authAPI.register(email, password, name, invite || undefined);
      try {
        const session = await authAPI.refresh();
        login(session.data.token);
        toast.success(t('pages.authExtra.registerSuccess'));
        navigate('/dashboard');
      } catch (err: unknown) {
        console.warn('Register: session refresh after signup failed:', err);
        toast.success(t('pages.authExtra.registerCheckEmail'));
        navigate('/login');
      }
    } catch (err: unknown) {
      const ax = err as AxiosError<{
        error?: string;
        errors?: Array<{ msg?: string }>;
      }>;
      if (ax.response?.data?.errors) {
        const firstErr = ax.response.data.errors[0]?.msg || t('pages.authExtra.validationError');
        setError(t('pages.authExtra.errorPrefix', { message: firstErr }));
      } else {
        setError(ax.response?.data?.error || t('pages.authExtra.registerError'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={6} lg={5}>
          <div className="glass-panel p-4 p-md-5">
            <div className="text-center mb-4">
              <span style={{ fontSize: '3rem' }}>🚀</span>
              <h3 className="fw-bold mt-2">{t('auth.registerTitle')}</h3>
              <p className="text-muted small">{t('pages.authExtra.registerSubtitle')}</p>
            </div>

            {error && (
              <Alert variant="danger" dismissible onClose={() => setError('')} className="py-2">
                {error}
              </Alert>
            )}

            <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
              <Form.Group controlId="register-name">
                <Form.Label className="small fw-semibold">{t('pages.authExtra.fullNameLabel')}</Form.Label>
                <Form.Control
                  type="text"
                  placeholder={t('pages.authExtra.fullNamePlaceholder')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="name"
                  className="bg-dark text-light border-secondary shadow-none py-2"
                />
              </Form.Group>

              <Form.Group controlId="register-email">
                <Form.Label className="small fw-semibold">{t('auth.email')}</Form.Label>
                <Form.Control
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                  className="bg-dark text-light border-secondary shadow-none py-2"
                />
              </Form.Group>

              <Form.Group controlId="register-password">
                <Form.Label className="small fw-semibold">{t('auth.password')}</Form.Label>
                <Form.Control
                  type="password"
                  placeholder={t('pages.authExtra.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  disabled={loading}
                  autoComplete="new-password"
                  className="bg-dark text-light border-secondary shadow-none py-2"
                />
                <Form.Text className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {t('pages.authExtra.passwordHint')}
                </Form.Text>
              </Form.Group>

              <Button
                type="submit"
                className="btn-accent py-2 mt-2 d-flex justify-content-center align-items-center gap-2"
                disabled={loading}
              >
                {loading ? <Spinner size="sm" animation="border" /> : <span>{t('auth.submitRegister')}</span>}
              </Button>
            </Form>

            <p className="mt-4 mb-0 text-center small text-muted">
              {t('auth.haveAccount')}{' '}
              <Link to="/login" className="text-primary fw-semibold text-decoration-none">
                {t('auth.loginLink')}
              </Link>
            </p>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default Register;
