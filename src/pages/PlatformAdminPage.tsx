import { Orb, SectionMarker } from '../components/Motifs';
import { PageHeader } from '../components/PageHeader';
import { Ban, CheckCircle2, RefreshCw, Shield, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorNotice, PageSkeleton } from '../components/StateViews';
import { api } from '../lib/api';
import { formatDate } from '../lib/levels';
import { ui } from '../lib/ui';
import type { Unit, UnitStatus } from '../types';

export function PlatformAdminPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  const loadUnits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAllUnitsPlatformAdmin();
      setUnits(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load units.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  const handleStatusChange = async (unitId: string, status: UnitStatus) => {
    const reason = status === 'rejected' ? rejectReasons[unitId] || 'Please provide valid unit details.' : null;
    await api.updateUnitStatusPlatformAdmin(unitId, status, reason);
    setMessage(`Unit status updated to ${status}.`);
    await loadUnits();
  };

  if (loading) {
    return <PageSkeleton rows={3} />;
  }

  const pendingUnits = units.filter((u) => u.status === 'pending');

  return (
    <main>
      <PageHeader
        variant="orbs"
        eyebrow="Platform"
        title={<span className="inline-flex items-center gap-3"><Shield className="h-8 w-8 text-ssf-green" aria-hidden="true" />Platform Admin</span>}
        subtitle="Approve new unit creations or suspend spam units. Units remain autonomous for their own programs and circulars."
      />
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">

      {error && <ErrorNotice message={error} onRetry={() => void loadUnits()} />}

      {message && (
        <div role="status" className="rounded-[18px] bg-[#E3EDDD] px-4 py-3 text-sm font-medium text-ssf-green">
          {message}
        </div>
      )}

      {/* Pending Approvals */}
      <section className={`relative overflow-hidden ${ui.panelAmber}`}>
        <Orb tone="amber" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48" />
        <h2 className="font-display relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink">
          <SectionMarker variant={0} />
          Pending Unit Approvals ({pendingUnits.length})
        </h2>
        {pendingUnits.length === 0 ? (
          <p className="mt-2 text-sm text-ssf-muted">No pending unit requests right now.</p>
        ) : (
          <div className={`mt-4 ${ui.dividerList}`}>
            {pendingUnits.map((u) => (
              <div key={u.id} className={`${ui.row} flex flex-col justify-between gap-4 sm:flex-row sm:items-start`}>
                <div>
                  <h3 className="text-base font-bold text-ssf-ink">{u.name}</h3>
                  <p className="text-xs text-ssf-muted">
                    Slug: <code>/u/{u.slug}</code>, {u.district}
                    {u.division ? `, ${u.division}` : ''}, Requested {formatDate(u.created_at)}
                  </p>
                  <p className="mt-2 text-sm text-ssf-muted">{u.description}</p>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:w-72">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(u.id, 'approved')}
                    className={ui.btnPrimary}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Approve Unit
                  </button>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label={`Rejection reason for ${u.name}`}
                      placeholder="Rejection reason..."
                      value={rejectReasons[u.id] || ''}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      className={ui.input}
                    />
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'rejected')}
                      className={ui.btnDanger}
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Units Directory */}
      <section>
        <h2 className="font-display flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><SectionMarker variant={1} />All Units ({units.length})</h2>
        <div className={`mt-4 overflow-x-auto ${ui.panelSage}`}>
          <div className={ui.dividerList}>
            {units.map((u) => (
              <div
                key={u.id}
                className={`${ui.row} flex flex-wrap items-center justify-between gap-3 transition hover:bg-white`}
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-ssf-ink">{u.name}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        u.status === 'approved'
                          ? 'border-ssf-line-strong bg-ssf-subtle text-ssf-green'
                          : 'border-ssf-amber-border bg-ssf-amber-bg text-ssf-amber-text'
                      }`}
                    >
                      {u.status}
                    </span>
                  </div>
                  <p className="text-xs text-ssf-muted">
                    /u/{u.slug}, {u.district}
                    {u.division ? `, ${u.division}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {u.status === 'approved' && (
                    <>
                      <Link to={`/u/${u.slug}`} className={ui.btnSecondary}>
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(u.id, 'suspended')}
                        className={ui.btnDanger}
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Suspend
                      </button>
                    </>
                  )}
                  {u.status === 'suspended' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'approved')}
                      className={ui.btnPrimary}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reactivate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      </div>
    </main>
  );
}
