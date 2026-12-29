/**
 * @file pages/Login.tsx
 * Сторінка входу до системи. Використовує AuthContext для збереження токена.
 */

import React, { useState, type FormEvent } from 'react';
import { Form, Button, Container, Row, Col, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';

function returnPath(state: unknown): string {
  const from = (state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const path = from?.pathname ?? '';
  if (!path.startsWith('/') || path.startsWith('//') || path === '/login' || path === '/register') {
    return '/dashboard';
  }
  return `${path}${from?.search ?? ''}`;
}

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { t } = useI18n();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.login(email, password);
      login(response.data.token);
      toast.success(t('pages.authExtra.loginSuccess'));
      navigate(returnPath(location.state), { replace: true });
    } catch (err: unknown) {
      const ax = err as AxiosError<{ error?: string }>;
      const msg = ax.response?.data?.error || t('pages.authExtra.loginError');
      setError(msg);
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
              <span style={{ fontSize: '3rem' }}>🤖</span>
              <h3 className="fw-bold mt-2">{t('auth.loginTitle')}</h3>
              <p className="text-muted small">{t('pages.authExtra.loginSubtitle')}</p>
            </div>

            {error && (
              <Alert variant="danger" dismissible onClose={() => setError('')} className="py-2">
                {error}
              </Alert>
            )}

            <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
              <Form.Group controlId="login-email">
                <Form.Label className="small fw-semibold">{t('auth.email')}</Form.Label>
                <Form.Control
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                  data-testid="login-email"
                  className="bg-dark text-light border-secondary shadow-none py-2"
                />
              </Form.Group>

              <Form.Group controlId="login-password">
                <Form.Label className="small fw-semibold">{t('auth.password')}</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="current-password"
                  data-testid="login-password"
                  className="bg-dark text-light border-secondary shadow-none py-2"
                />
              </Form.Group>

              <Button
                type="submit"
                className="btn-accent py-2 mt-2 d-flex justify-content-center align-items-center gap-2"
                disabled={loading}
                data-testid="login-submit"
              >
                {loading ? <Spinner size="sm" animation="border" /> : <span>{t('auth.submitLogin')}</span>}
              </Button>
            </Form>

            <p className="mt-4 mb-0 text-center small text-muted">
              {t('auth.noAccount')}{' '}
              <Link to="/register" className="text-primary fw-semibold text-decoration-none">
                {t('auth.registerLink')}
              </Link>
            </p>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;
