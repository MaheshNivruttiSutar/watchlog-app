import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import type { ReactNode } from 'react';

/**
 * If the user is not logged in, send them to /login.
 * Waits for the initial /me check so we do not flash a redirect.
 */
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return (
      <p className="p-page text-muted" aria-live="polite">
        {t('common.loading')}
      </p>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
