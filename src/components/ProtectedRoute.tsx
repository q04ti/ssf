import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#465F4C]">
        Loading...
      </div>
    );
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
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#465F4C]">
        Loading...
      </div>
    );
  }
  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!user.is_platform_admin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-[20px] border border-[#DFC896] bg-[#F5ECD7] p-6">
          <h2 className="font-display text-lg font-bold text-[#1B3B24]">Access Restricted</h2>
          <p className="mt-2 text-sm text-[#465F4C]">
            Only the Platform Admin can access this panel.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
