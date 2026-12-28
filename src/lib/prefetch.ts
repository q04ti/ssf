import { prefetchUnit } from '../hooks/useUnit';

/** Dynamic imports for every route chunk. App.tsx lazy-loads through these, so a prefetch and a render share one request. */
export const routeChunks = {
  unitHome: () => import('../pages/unit/UnitHomePage'),
  unitPrograms: () => import('../pages/unit/UnitProgramsPage'),
  unitProgramDetail: () => import('../pages/unit/UnitProgramDetailPage'),
  unitCirculars: () => import('../pages/unit/UnitCircularsPage'),
  unitCalendar: () => import('../pages/unit/UnitCalendarPage'),
  unitLeaderboard: () => import('../pages/unit/UnitLeaderboardPage'),
  unitMembers: () => import('../pages/unit/UnitMembersPage'),
  unitAdmin: () => import('../pages/unit/UnitAdminPage'),
  login: () => import('../pages/auth/LoginPage'),
  signup: () => import('../pages/auth/SignupPage'),
  forgot: () => import('../pages/auth/ForgotPasswordPage'),
  reset: () => import('../pages/auth/ResetPasswordPage'),
  createUnit: () => import('../pages/CreateUnitPage'),
  dashboard: () => import('../pages/DashboardPage'),
  certificate: () => import('../pages/CertificatePage'),
  platformAdmin: () => import('../pages/PlatformAdminPage'),
};

let warmed = false;

/**
 * Warm the unit page chunks (the home tab first, then its siblings) and, when a slug is known,
 * the unit data. Cheap to call repeatedly from pointer or focus handlers.
 */
export function prefetchUnitRoutes(slug?: string) {
  if (slug) prefetchUnit(slug);
  if (warmed) return;
  warmed = true;
  void routeChunks.unitHome().catch(() => {
    warmed = false;
  });
  void routeChunks.unitPrograms().catch(() => undefined);
}

/** Props that warm a unit on pointer, touch or keyboard intent. */
export function unitIntentProps(slug: string) {
  const warm = () => prefetchUnitRoutes(slug);
  return { onPointerEnter: warm, onTouchStart: warm, onFocus: warm };
}
