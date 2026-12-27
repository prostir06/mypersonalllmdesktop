/**
 * App shell: routing, auth, React Query. Heavy pages are code-split.
 */
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Container, Spinner } from 'react-bootstrap';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AuthProvider, useAuth } from './context/AuthContext';
import { GuideModalProvider } from './context/GuideModalContext';
import { ProductTourProvider } from './context/ProductTourContext';
import ProductTour from './components/tour/ProductTour';
import Navigation from './components/Navigation';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import {
  useElectronDeepLinks,
  useElectronShellListeners,
} from './hooks/useElectronDesktop';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { readStoredTheme, type AppTheme } from './utils/theme';

function useDocumentTheme(): AppTheme {
  const [theme, setTheme] = useState<AppTheme>(() => readStoredTheme());

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => {
      setTheme(el.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return theme;
}

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Settings = lazy(() => import('./pages/Settings'));
const Profile = lazy(() => import('./pages/Profile'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const AppRoutes = () => {
  const { isAuthenticated, authReady } = useAuth();
  useElectronShellListeners();
  useElectronDeepLinks(isAuthenticated);

  if (!authReady) {
    return <LoadingFallback />;
  }

  return (
    <>
      {isAuthenticated && (
        <>
          <Navigation />
          <ProductTour autoStart={true} />
        </>
      )}
      <Container as="main" fluid>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<ProtectedRoute component={Dashboard} />} />
          <Route path="/settings" element={<ProtectedRoute component={Settings} />} />
          <Route path="/profile" element={<ProtectedRoute component={Profile} />} />
          <Route
            path="/"
            element={isAuthenticated ? <Navigate to="/dashboard" /> : <Navigate to="/login" />}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Container>
    </>
  );
};

const LoadingFallback = () => (
  <div className="d-flex justify-content-center align-items-center app-loading">
    <Spinner animation="border" variant="primary" />
  </div>
);

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="text-center py-5">
      <h1 className="fw-bold">{t('common.notFoundTitle')}</h1>
      <p className="text-muted">{t('common.notFoundBody')}</p>
      <Link to="/">{t('common.notFoundHome')}</Link>
    </div>
  );
}

function App() {
  const theme = useDocumentTheme();

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <I18nProvider>
          <ProductTourProvider>
          <Router>
            <GuideModalProvider>
            <Suspense fallback={<LoadingFallback />}>
              <AppRoutes />
            </Suspense>
            </GuideModalProvider>
          </Router>
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            theme={theme}
          />
          </ProductTourProvider>
          </I18nProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
