import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageSkeleton } from './StateViews';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageSkeleton rows={2} />;
  }
  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <>{children}</>;
}

export function RequirePlatformAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageSkeleton rows={2} />;
  }
  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!user.is_platform_admin) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-[16px] border border-ssf-danger-border bg-ssf-card p-6">
          <h1 className="font-display text-lg font-bold text-ssf-danger">Access Restricted</h1>
          <p className="mt-2 text-sm text-ssf-muted">
            Only the Platform Admin can open this page. Return to your dashboard or browse public units.
          </p>
        </div>
      </main>
    );
  }
  return <>{children}</>;
}
