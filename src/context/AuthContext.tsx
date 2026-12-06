import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile, Unit, UnitMember } from '../types';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  memberships: Array<UnitMember & { unit: Unit }>;
  createdUnits: Unit[];
  activeMembership: (UnitMember & { unit: Unit }) | null;
  activeUnit: Unit | null;
  hasUnit: boolean;
  refreshAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    phone?: string
  ) => Promise<{ profile: Profile; needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  isUnitAdmin: (unitId: string) => boolean;
  getMembershipForUnit: (unitId: string) => (UnitMember & { unit: Unit }) | undefined;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [memberships, setMemberships] = useState<Array<UnitMember & { unit: Unit }>>([]);
  const [createdUnits, setCreatedUnits] = useState<Unit[]>([]);

  const refreshAuth = useCallback(async () => {
    try {
      const profile = await api.getCurrentProfile();
      setUser(profile);
      if (profile) {
        const res = await api.getMyUnitsAndRequests();
        setMemberships(res.memberships);
        setCreatedUnits(res.createdUnits);
      } else {
        setMemberships([]);
        setCreatedUnits([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(() => {
        void refreshAuth();
      });
      return () => listener.subscription.unsubscribe();
    }
  }, [refreshAuth]);

  const signIn = async (email: string, password: string) => {
    const profile = await api.signIn(email, password);
    await refreshAuth();
    return profile;
  };

  const signUp = async (email: string, password: string, fullName: string, phone?: string) => {
    const result = await api.signUp(email, password, fullName, phone);
    if (!result.needsEmailConfirmation) {
      await refreshAuth();
    }
    return result;
  };

  const signOut = async () => {
    await api.signOut();
    setUser(null);
    setMemberships([]);
    setCreatedUnits([]);
  };

  const isUnitAdmin = useCallback(
    (unitId: string) =>
      memberships.some((m) => m.unit_id === unitId && m.role === 'admin' && m.status === 'approved'),
    [memberships]
  );

  const getMembershipForUnit = useCallback(
    (unitId: string) => memberships.find((m) => m.unit_id === unitId),
    [memberships]
  );

  const activeMembership = useMemo(
    () =>
      memberships.find((m) => m.status === 'approved') ||
      memberships.find((m) => m.status === 'pending') ||
      null,
    [memberships]
  );

  const activeUnit = useMemo(
    () => activeMembership?.unit || createdUnits.find((u) => u.status !== 'rejected') || null,
    [activeMembership, createdUnits]
  );

  const hasUnit = Boolean(activeUnit);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        memberships,
        createdUnits,
        activeMembership,
        activeUnit,
        hasUnit,
        refreshAuth,
        signIn,
        signUp,
        signOut,
        isUnitAdmin,
        getMembershipForUnit,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
