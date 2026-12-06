import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { RequireAuth, RequirePlatformAdmin } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { useUnit } from './hooks/useUnit';
import { getSubdomainUnitSlug } from './lib/subdomain';
import { CertificatePage } from './pages/CertificatePage';
import { CreateUnitPage } from './pages/CreateUnitPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { PlatformAdminPage } from './pages/PlatformAdminPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { UnitAdminPage } from './pages/unit/UnitAdminPage';
import { UnitCalendarPage } from './pages/unit/UnitCalendarPage';
import { UnitCircularsPage } from './pages/unit/UnitCircularsPage';
import { UnitHomePage } from './pages/unit/UnitHomePage';
import { UnitLeaderboardPage } from './pages/unit/UnitLeaderboardPage';
import { UnitMembersPage } from './pages/unit/UnitMembersPage';
import { UnitProgramDetailPage } from './pages/unit/UnitProgramDetailPage';
import { UnitProgramsPage } from './pages/unit/UnitProgramsPage';

function SubdomainVerifiedRedirect({ slug }: { slug: string }) {
  const { unit, loading } = useUnit(slug);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
        Loading unit...
      </div>
    );
  }

  if (unit && unit.status === 'approved') {
    return <Navigate to={`/u/${unit.slug}`} replace />;
  }

  return <HomePage />;
}

function RootRoute() {
  const subdomainSlug = getSubdomainUnitSlug();
  if (!subdomainSlug) {
    return <HomePage />;
  }
  return <SubdomainVerifiedRedirect slug={subdomainSlug} />;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-[#ECF1E2] text-[#465F4C]">
          <Navbar />
          <Routes>
            <Route path="/" element={<RootRoute />} />
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/signup" element={<SignupPage />} />
            <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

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
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
