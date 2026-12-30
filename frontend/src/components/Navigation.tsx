/**
 * @file components/Navigation.tsx
 * Навігаційна панель. Використовує useAuth() контекст для logout.
 */

import React, { useState, useEffect } from 'react';
import { Navbar, Nav, Container, Button, Badge } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProductTour } from '../context/ProductTourContext';
import { useGuideModal } from '../context/GuideModalContext';
import { isElectronApp } from '../types/electron';
import { applyTheme, readStoredTheme, type AppTheme } from '../utils/theme';
import { useI18n } from '../i18n/I18nContext';

const Navigation: React.FC = () => {
  const location = useLocation();
  const { logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { startTour, hasNewVersion } = useProductTour();
  const [theme, setTheme] = useState<AppTheme>(() => readStoredTheme());
  const [loggingOut, setLoggingOut] = useState(false);
  const guide = useGuideModal();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <Navbar className="navbar-custom mb-3" expand="lg" sticky="top">
        <Container fluid>
          <Navbar.Brand as={Link} to="/dashboard" className="navbar-brand-title d-flex align-items-center gap-2">
            <span>🤖</span> LLM Assistant Studio
          </Navbar.Brand>

          <Navbar.Toggle aria-controls="main-navbar" />
          <Navbar.Collapse id="main-navbar">
            <Nav className="ms-auto align-items-center gap-2" data-tour="header-actions">
              <Nav.Link
                as={Link}
                to="/dashboard"
                aria-current={isActive('/dashboard') ? 'page' : undefined}
                className={`px-3 py-2 ${isActive('/dashboard') ? 'fw-bold text-primary' : ''}`}
              >
                {t('nav.dashboard')}
              </Nav.Link>
              <Nav.Link
                as={Link}
                to="/settings"
                aria-current={isActive('/settings') ? 'page' : undefined}
                className={`px-3 py-2 ${isActive('/settings') ? 'fw-bold text-primary' : ''}`}
              >
                {t('nav.settings')}
              </Nav.Link>
              <Nav.Link
                as="button"
                onClick={() => guide.open()}
                className="btn btn-link nav-link px-3 py-2 d-flex align-items-center"
                title={t('pages.navigation.guideTitle')}
              >
                <span>{t('nav.guide')}</span>
                {guide.warningCount > 0 && (
                  <Badge bg="warning" text="dark" className="ms-1">
                    {guide.warningCount}
                  </Badge>
                )}
              </Nav.Link>
              <Nav.Link
                as="button"
                onClick={() => startTour()}
                className="btn btn-link nav-link px-3 py-2 d-flex align-items-center position-relative"
                title={t('pages.navigation.tourTitle')}
                aria-label={t('pages.navigation.tourAriaLabel')}
              >
                <span>{t('pages.navigation.tourButton')}</span>
                {hasNewVersion && (
                  <Badge
                    bg="primary"
                    className="ms-1"
                    style={{ fontSize: '0.65rem' }}
                  >
                    NEW
                  </Badge>
                )}
              </Nav.Link>
              {isElectronApp() && (
                <Nav.Link
                  as={Link}
                  to="/settings#desktop-updates"
                  className={`px-3 py-2 ${location.hash === '#desktop-updates' ? 'fw-bold text-primary' : ''}`}
                  title={t('pages.navigation.updatesTitle')}
                >
                  {t('pages.navigation.updatesButton')}
                </Nav.Link>
              )}
              <Nav.Link
                as={Link}
                to="/profile"
                aria-current={isActive('/profile') ? 'page' : undefined}
                className={`px-3 py-2 ${isActive('/profile') ? 'fw-bold text-primary' : ''}`}
              >
                {t('nav.profile')}
              </Nav.Link>
              <div className="d-flex align-items-center gap-1 ms-2" role="group" aria-label={t('nav.language')}>
                <Button
                  variant={locale === 'uk' ? 'secondary' : 'outline-secondary'}
                  size="sm"
                  className="px-2"
                  onClick={() => setLocale('uk')}
                  aria-pressed={locale === 'uk'}
                  aria-label={`UK — ${t('common.languageUk')}`}
                >
                  UK
                </Button>
                <Button
                  variant={locale === 'en' ? 'secondary' : 'outline-secondary'}
                  size="sm"
                  className="px-2"
                  onClick={() => setLocale('en')}
                  aria-pressed={locale === 'en'}
                  aria-label={`EN — ${t('common.languageEn')}`}
                >
                  EN
                </Button>
              </div>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={toggleTheme}
                className="p-2 ms-2 border-0"
                title={t('pages.navigation.toggleTheme')}
                aria-label={t('pages.navigation.toggleTheme')}
              >
                <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={handleLogout}
                disabled={loggingOut}
                className="ms-2 px-3"
              >
                {t('nav.logout')}
              </Button>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </>
  );
};

export default Navigation;
