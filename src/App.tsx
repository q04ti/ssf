import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BandDivider } from './components/Assets';
import { Navbar } from './components/Navbar';
import { RequireAuth, RequirePlatformAdmin } from './components/ProtectedRoute';
import { PageSkeleton } from './components/Skeletons';
import { OfflineBanner } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfirmProvider } from './components/ConfirmDialog';
import { useUnit } from './hooks/useUnit';
import { getSubdomainUnitSlug } from './lib/subdomain';
import { CertificatePage } from './pages/CertificatePage';
import { CreateUnitPage } from './pages/CreateUnitPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { PlatformAdminPage } from './pages/PlatformAdminPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { SignupPage } from './pages/auth/SignupPage';
import { UnitAdminPage } from './pages/unit/UnitAdminPage';
import { UnitCalendarPage } from './pages/unit/UnitCalendarPage';
import { UnitCircularsPage } from './pages/unit/UnitCircularsPage';
import { UnitHomePage } from './pages/unit/UnitHomePage';
import { UnitLeaderboardPage } from './pages/unit/UnitLeaderboardPage';
import { UnitMembersPage } from './pages/unit/UnitMembersPage';
import { UnitProgramDetailPage } from './pages/unit/UnitProgramDetailPage';
import { SiteLogo } from './components/SiteLogo';
import { UnitProgramsPage } from './pages/unit/UnitProgramsPage';

function SubdomainVerifiedRedirect({ slug }: { slug: string }) {
  const { unit, loading } = useUnit(slug);

  if (loading) {
    return <PageSkeleton />;
  }

  if (unit && unit.status === 'approved') {
    return <Navigate to={`/u/${unit.slug}`} replace />;
  }

  return <HomePage />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RootRoute() {
  const subdomainSlug = getSubdomainUnitSlug();
  const { user, hasUnit, loading } = useAuth();
  if (subdomainSlug) {
    return <SubdomainVerifiedRedirect slug={subdomainSlug} />;
  }
  if (loading) {
    return <PageSkeleton />;
  }
  if (user && hasUnit) {
    return <Navigate to="/dashboard" replace />;
  }
  return <HomePage />;
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <ConfirmProvider>
        <div className="relative flex min-h-screen flex-col text-ssf-muted">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-ssf-green focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to main content
          </a>
          <OfflineBanner />
          <Navbar />
          <div id="main-content" tabIndex={-1} className="flex-1">
            <Routes>
              <Route path="/" element={<RootRoute />} />
              <Route path="/units" element={<HomePage />} />
              <Route path="/auth/login" element={<LoginPage />} />
              <Route path="/auth/signup" element={<SignupPage />} />
              <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

              <Route
                path="/create-unit"
                element={
                  <RequireAuth>
                    <CreateUnitPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <DashboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/certificate/:unitSlug"
                element={
                  <RequireAuth>
                    <CertificatePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequirePlatformAdmin>
                    <PlatformAdminPage />
                  </RequirePlatformAdmin>
                }
              />

              {/* Unit-scoped multi-tenant routes */}
              <Route path="/u/:slug" element={<UnitHomePage />} />
              <Route path="/u/:slug/programs" element={<UnitProgramsPage />} />
              <Route path="/u/:slug/programs/:id" element={<UnitProgramDetailPage />} />
              <Route path="/u/:slug/circulars" element={<UnitCircularsPage />} />
              <Route path="/u/:slug/calendar" element={<UnitCalendarPage />} />
              <Route path="/u/:slug/leaderboard" element={<UnitLeaderboardPage />} />
              <Route path="/u/:slug/members" element={<UnitMembersPage />} />
              <Route
                path="/u/:slug/admin"
                element={
                  <RequireAuth>
                    <UnitAdminPage />
                  </RequireAuth>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <footer className="no-print mt-16">
            <div className="mx-auto max-w-6xl px-4">
              <BandDivider />
            </div>
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
              <SiteLogo size="sm" className="self-start" />
              <p className="text-xs text-ssf-muted">Sunni Students Federation, Kerala</p>
            </div>
          </footer>
        </div>
      </ConfirmProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
