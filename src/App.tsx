import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BackToTop } from './components/BackToTop';
import { InstallCard } from './components/InstallCard';
import { IOSInstallSheet } from './components/IOSInstallSheet';
import { UpdateToast } from './components/UpdateToast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { RequireAuth, RequirePlatformAdmin } from './components/ProtectedRoute';
import { PageSkeleton, UnitShellSkeleton } from './components/Skeletons';
import { OfflineBanner } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfirmProvider } from './components/ConfirmDialog';
import { useUnit } from './hooks/useUnit';
import { isTypingTarget, onOpenCommandSearch } from './lib/commandSearch';
import { afterPaint } from './lib/idle';
import { prefetchUnitRoutes, routeChunks, type Chunk } from './lib/prefetch';
import { getSubdomainUnitSlug } from './lib/subdomain';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SiteLogo } from './components/SiteLogo';

const CommandSearch = lazy(() => import('./components/CommandSearch'));

/**
 * A lazy route that never suspends once its chunk has been loaded (a prefetch or an earlier visit). A suspended lazy
 * route shows its fallback and React then holds the real page back for up to 300ms before revealing it; a loaded one
 * renders in the same commit as the navigation. The choice is made once per mount so the page is never remounted.
 */
function lazyRoute<M>(chunk: Chunk<M>, pick: (m: M) => ComponentType): ComponentType {
  const Lazy = lazy(() => chunk().then((m) => ({ default: pick(m) })));
  return function RouteChunk() {
    const [Loaded] = useState<ComponentType | null>(() => {
      const m = chunk.peek();
      return m ? pick(m) : null;
    });
    return Loaded ? <Loaded /> : <Lazy />;
  };
}

const CertificatePage = lazyRoute(routeChunks.certificate, (m) => m.CertificatePage);
const CreateUnitPage = lazyRoute(routeChunks.createUnit, (m) => m.CreateUnitPage);
const DashboardPage = lazyRoute(routeChunks.dashboard, (m) => m.DashboardPage);
const PlatformAdminPage = lazyRoute(routeChunks.platformAdmin, (m) => m.PlatformAdminPage);
const ForgotPasswordPage = lazyRoute(routeChunks.forgot, (m) => m.ForgotPasswordPage);
const LoginPage = lazyRoute(routeChunks.login, (m) => m.LoginPage);
const ResetPasswordPage = lazyRoute(routeChunks.reset, (m) => m.ResetPasswordPage);
const SignupPage = lazyRoute(routeChunks.signup, (m) => m.SignupPage);
const UnitLayout = lazyRoute(routeChunks.unitLayout, (m) => m.UnitLayout);
const UnitAdminPage = lazyRoute(routeChunks.unitAdmin, (m) => m.UnitAdminPage);
const UnitCalendarPage = lazyRoute(routeChunks.unitCalendar, (m) => m.UnitCalendarPage);
const UnitCircularsPage = lazyRoute(routeChunks.unitCirculars, (m) => m.UnitCircularsPage);
const UnitHomePage = lazyRoute(routeChunks.unitHome, (m) => m.UnitHomePage);
const UnitLeaderboardPage = lazyRoute(routeChunks.unitLeaderboard, (m) => m.UnitLeaderboardPage);
const UnitMembersPage = lazyRoute(routeChunks.unitMembers, (m) => m.UnitMembersPage);
const UnitProgramDetailPage = lazyRoute(routeChunks.unitProgramDetail, (m) => m.UnitProgramDetailPage);
const UnitProgramsPage = lazyRoute(routeChunks.unitPrograms, (m) => m.UnitProgramsPage);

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
  // Pathname only: tab hashes and query changes keep their scroll position.
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Warm the unit chunks once the browser is idle after load, so the first unit click needs no download. */
function IdlePrefetch() {
  useEffect(() => afterPaint(() => prefetchUnitRoutes(), true), []);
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

const COPYRIGHT_YEAR = new Date().getFullYear();

function AppLayout() {
  const { pathname } = useLocation();
  // Unit pages already fade their own content inside UnitShell.
  const isUnitRoute = pathname.startsWith('/u/');
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  // "/" opens command search unless the user is typing somewhere; the navbar icon fires the same event.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (isTypingTarget(event.target) || document.documentElement.style.overflowY === 'hidden') return;
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener('keydown', onKey);
    const off = onOpenCommandSearch(() => setSearchOpen(true));
    return () => {
      document.removeEventListener('keydown', onKey);
      off();
    };
  }, []);

  return (
        <div className="relative flex min-h-screen flex-col text-ssf-muted">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-ssf-green focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to main content
          </a>
          <OfflineBanner />
          <Navbar />
          <div
            id="main-content"
            key={isUnitRoute ? 'unit' : pathname}
            tabIndex={-1}
            className={`flex-1 ${isUnitRoute ? '' : 'ssf-page-fade'}`}
          >
            <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={isUnitRoute ? <UnitShellSkeleton /> : <PageSkeleton />}>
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
              <Route path="/u/:slug" element={<UnitLayout />}>
                <Route index element={<UnitHomePage />} />
                <Route path="programs" element={<UnitProgramsPage />} />
                <Route path="programs/:id" element={<UnitProgramDetailPage />} />
                <Route path="circulars" element={<UnitCircularsPage />} />
                <Route path="calendar" element={<UnitCalendarPage />} />
                <Route path="leaderboard" element={<UnitLeaderboardPage />} />
                <Route path="members" element={<UnitMembersPage />} />
                <Route
                  path="admin"
                  element={
                    <RequireAuth>
                      <UnitAdminPage />
                    </RequireAuth>
                  }
                />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
            </ErrorBoundary>
          </div>
          <BackToTop />
          <UpdateToast />
          <InstallCard />
          <IOSInstallSheet />
          {searchOpen && (
            <Suspense fallback={null}>
              <CommandSearch onClose={closeSearch} />
            </Suspense>
          )}
          <footer className="no-print mt-16 border-t border-ssf-border">
            <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <SiteLogo size="sm" />
              <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-ssf-muted">
                <Link to="/units" className="inline-flex min-h-[44px] items-center hover:text-ssf-ink hover:underline sm:min-h-0">
                  Find a unit
                </Link>
                <Link to="/create-unit" className="inline-flex min-h-[44px] items-center hover:text-ssf-ink hover:underline sm:min-h-0">
                  Create a unit
                </Link>
                <Link to="/dashboard" className="inline-flex min-h-[44px] items-center hover:text-ssf-ink hover:underline sm:min-h-0">
                  Dashboard
                </Link>
              </nav>
              <p className="text-xs text-ssf-muted">
                &copy; {COPYRIGHT_YEAR} Sunni Students Federation, Kerala
              </p>
            </div>
          </footer>
        </div>
  );
}

export function App() {
  return (
    // Navigation is not a React transition: a lazy route that is still loading shows its skeleton at once
    // instead of keeping the old page on screen until the chunk arrives.
    <BrowserRouter useTransitions={false}>
      <ScrollToTop />
      <IdlePrefetch />
      <AuthProvider>
        <ConfirmProvider>
          <AppLayout />
        </ConfirmProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
