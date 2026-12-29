/**
 * Protected route — redirects to /login when unauthenticated.
 */
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';

type ProtectedRouteProps = {
  component: React.ComponentType;
};

export default function ProtectedRoute({
  component: Component,
}: ProtectedRouteProps) {
  const { isAuthenticated, authReady } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="text-center py-5 text-muted">{t('pages.commonUi.checkingSession')}</div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Component />;
}
