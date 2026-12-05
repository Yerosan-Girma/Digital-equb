import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { useI18n } from '../providers/I18nProvider';

const AdminRouteProtection = ({ children }) => {
  const { user, loading, refreshing } = useAuth();
  const { t } = useI18n();

  // Wait for initial load AND any background refresh before making access decision.
  // This prevents redirecting to /login when the stored user is stale (missing isAdmin)
  // but a background /api/auth/me refresh is still in-flight with the correct roles.
  if (loading || refreshing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t("common.checkingPermissions")}</p>
        </div>
      </div>
    );
  }

  // Check if user is authenticated and has admin role
  if (!user || !user.isAdmin) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default AdminRouteProtection;
