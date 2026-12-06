import { Ban, CheckCircle2, RefreshCw, Shield, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatDate } from '../lib/levels';
import type { Unit, UnitStatus } from '../types';

export function PlatformAdminPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  const loadUnits = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAllUnitsPlatformAdmin();
      setUnits(data);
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

  const pendingUnits = units.filter((u) => u.status === 'pending');

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Platform Admin</h1>
          <p className="text-sm text-slate-600">
            Approve new unit creations or suspend spam units. Units remain autonomous for their own programs &amp;
            circulars.
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {/* Pending Approvals */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
        <h2 className="text-lg font-extrabold text-amber-950">
          Pending Unit Approvals ({pendingUnits.length})
        </h2>
        {loading ? (
          <p className="mt-3 text-sm text-slate-500">Loading...</p>
        ) : pendingUnits.length === 0 ? (
          <p className="mt-2 text-sm text-amber-900/75">No pending unit requests right now.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {pendingUnits.map((u) => (
              <div key={u.id} className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{u.name}</h3>
                    <p className="text-xs text-slate-500">
                      Slug: <code>/u/{u.slug}</code> · {u.district}
                      {u.division ? ` · ${u.division}` : ''} · Requested {formatDate(u.created_at)}
                    </p>
                    <p className="mt-2 text-sm text-slate-700">{u.description}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 sm:w-64">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'approved')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve Unit
                    </button>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Rejection reason..."
                        value={rejectReasons[u.id] || ''}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({ ...prev, [u.id]: e.target.value }))
                        }
                        className="flex-1 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleStatusChange(u.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Units Directory */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-extrabold text-slate-900">All Units ({units.length})</h2>
        <div className="mt-4 space-y-2.5">
          {units.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{u.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                      u.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : u.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  /u/{u.slug} · {u.district}
                  {u.division ? ` · ${u.division}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {u.status === 'approved' && (
                  <>
                    <Link
                      to={`/u/${u.slug}`}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'suspended')}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Suspend
                    </button>
                  </>
                )}
                {u.status === 'suspended' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(u.id, 'approved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reactivate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
