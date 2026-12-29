import { Printer } from 'lucide-react';
import { ShareButton } from '../components/ShareButton';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SiteLogo } from '../components/SiteLogo';
import { CertificateSkeleton } from '../components/Skeletons';
import { ErrorNotice } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { ui } from '../lib/ui';
import type { MemberLevel, Unit } from '../types';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function CertificatePage() {
  useDocumentTitle('Certificate | SSF Unit Hub');
  const { unitSlug } = useParams();
  const { user } = useAuth();
  const [unit, setUnit] = useState<Unit | null>(null);
  const [issuedOn] = useState(() => formatDate(new Date().toISOString()));
  const [points, setPoints] = useState(0);
  const [level, setLevel] = useState<MemberLevel>('New Member');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const dash = await api.getMyDashboardData();
        if (cancelled) return;
        const match = dash.memberships.find((m) => (m.unit as Unit).slug === unitSlug);
        if (match) {
          setUnit(match.unit as Unit);
          setPoints((match as { total_points?: number }).total_points ?? 0);
          setLevel(((match as { level?: MemberLevel }).level as MemberLevel) || 'New Member');
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load your certificate.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [unitSlug, attempt]);

  if (loading) {
    return <CertificateSkeleton />;
  }

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <ErrorNotice message={error} onRetry={() => setAttempt((n) => n + 1)} />
        <Link to="/dashboard" className="mt-4 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green hover:underline">
          Back to Dashboard
        </Link>
      </main>
    );
  }

  if (!unit || (level !== 'Silver' && level !== 'Gold')) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className={`${ui.panel} p-6`}>
          <h1 className="text-xl font-bold text-ssf-ink">Certificate Not Yet Unlocked</h1>
          <p className="mt-2 text-sm text-ssf-muted">
            Reach Silver (150 or more points) or Gold (300 or more points) in this unit to unlock your official
            downloadable certificate.
          </p>
          <Link to="/dashboard" className="mt-4 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="certificate-page mx-auto max-w-4xl px-4 py-10">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to="/dashboard" className="inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green hover:underline">
          Back to Dashboard
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ShareButton title="My SSF certificate" text="I earned my certificate on SSF Unit Hub." url={window.location.origin} />
          <button type="button" onClick={() => window.print()} className={ui.btnPrimary}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Download / Print as PDF
          </button>
        </div>
      </div>

      <div className="certificate-sheet rounded-xl border-2 border-ssf-green bg-white p-8 text-center sm:p-14 print:break-inside-avoid">
        <div className="relative">
        <SiteLogo size="md" />
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-ssf-green">
          SSF Unit Hub, Certificate of Achievement
        </p>
        <h1 className="mt-3 text-3xl font-bold text-ssf-ink sm:text-4xl">
          {level} Member Award
        </h1>
        <p className="mt-6 text-sm text-ssf-muted">This certificate is proudly presented to</p>
        <p className="mt-2 break-words text-2xl font-bold text-ssf-green sm:text-3xl">
          {user?.full_name}
        </p>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ssf-muted sm:text-base">
          for active participation, community spirit, and earning{' '}
          <strong className="text-ssf-ink">{points} verified points</strong> in{' '}
          <strong className="text-ssf-ink">{unit.name}</strong> ({unit.district}
          {unit.division ? `, ${unit.division}` : ''}).
        </p>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-ssf-divider pt-6 text-xs text-ssf-muted sm:flex-row">
          <div>
            <p className="font-bold text-ssf-ink">{unit.name} Committee</p>
            <p>Verified Unit Record</p>
          </div>
          <div>
            <p className="font-bold text-ssf-ink">{issuedOn}</p>
            <p>Date Issued</p>
          </div>
        </div>
        </div>
      </div>
    </main>
  );
}
