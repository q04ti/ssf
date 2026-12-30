import { t } from '../lib/i18n';
import { PageHeader } from '../components/PageHeader';
import { Ban, Building2, CheckCircle2, Clock, RefreshCw, Shield, XCircle } from 'lucide-react';
import { IconTile } from '../components/Assets';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlatformAdminSkeleton } from '../components/Skeletons';
import { ErrorNotice } from '../components/StateViews';
import { useConfirm } from '../components/ConfirmDialog';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { ui } from '../lib/ui';
import type { Unit, UnitStatus } from '../types';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function PlatformAdminPage() {
  useDocumentTitle('Platform admin | SSF Unit Hub');
  const confirm = useConfirm();
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);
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
    const target = units.find((u) => u.id === unitId);
    const unitLabel = target ? `"${target.name}"` : 'this unit';
    if (status === 'rejected') {
      const ok = await confirm({
        title: 'Reject this unit?',
        message: `${unitLabel} will be rejected and its creator will see the rejection reason. This cannot be undone.`,
        confirmLabel: 'Reject unit',
      });
      if (!ok) return;
    } else if (status === 'suspended') {
      const ok = await confirm({
        title: 'Suspend this unit?',
        message: `${unitLabel} will be suspended and hidden from members and visitors until you reactivate it.`,
        confirmLabel: 'Suspend unit',
      });
      if (!ok) return;
    }
    const reason = status === 'rejected' ? rejectReasons[unitId] || 'Please provide valid unit details.' : null;
    try {
      await api.updateUnitStatusPlatformAdmin(unitId, status, reason);
      setActionError(null);
      setMessage(`Unit status updated to ${status}.`);
      await loadUnits();
    } catch (err) {
      setMessage(null);
      setActionError(err instanceof Error ? err.message : 'Unable to update unit status.');
    }
  };

  const pendingUnits = units.filter((u) => u.status === 'pending');

  return (
    <main>
      <PageHeader
        variant="orbs"
        eyebrow="Platform"
        title={<span className="inline-flex items-center gap-3"><Shield className="h-8 w-8 text-ssf-green" aria-hidden="true" />{t('Platform Admin')}</span>}
        subtitle="Approve new unit creations or suspend spam units."
      />
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">

      {error && <ErrorNotice message={error} onRetry={() => void loadUnits()} />}

      {actionError && <ErrorNotice message={actionError} />}

      {message && (
        <div role="status" className="rounded-2xl bg-ssf-green-tint px-4 py-3 text-sm font-medium text-ssf-green">
          {message}
        </div>
      )}

      {loading ? (
        <PlatformAdminSkeleton />
      ) : (
      <>
      {/* Pending Approvals */}
      <section className={`relative overflow-hidden ${ui.panel}`}>
        <h2 className="relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink">
          <IconTile icon={Clock} />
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
        <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Building2} />All Units ({units.length})</h2>
        <div className={`mt-4 overflow-x-auto ${ui.panel}`}>
          <div className={ui.dividerList}>
            {units.map((u) => (
              <div
                key={u.id}
                className={`${ui.row} flex flex-wrap items-center justify-between gap-3 transition hover:bg-white`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="break-words font-bold text-ssf-ink">{u.name}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        u.status === 'approved'
                          ? 'border-ssf-line-strong bg-ssf-subtle text-ssf-green'
                          : 'border-ssf-blue-border bg-ssf-blue-tint text-ssf-blue-dark'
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
      </>
      )}
      </div>
    </main>
  );
}
