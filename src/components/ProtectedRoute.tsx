import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-8 w-48 rounded-lg bg-[#EEF2EC]" />
        <div className="mt-4 h-32 w-full rounded-[16px] bg-[#F5F8F4]" />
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
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-8 w-48 rounded-lg bg-[#EEF2EC]" />
        <div className="mt-4 h-32 w-full rounded-[16px] bg-[#F5F8F4]" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!user.is_platform_admin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-[16px] border border-[#E5C9C5] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
          <h2 className="font-display text-lg font-bold text-[#9B3B2B]">Access Restricted</h2>
          <p className="mt-2 text-sm text-[#465F4C]">
            Only the Platform Admin can open this page. Return to your dashboard or browse public units.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
