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
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#245330] text-[#ECF1E2]">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-[#245330]">Platform Admin</h1>
          <p className="text-sm text-[#465F4C]">
            Approve new unit creations or suspend spam units. Units remain autonomous for their own programs &amp;
            circulars.
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-2xl border border-[#B6C89F] bg-[#DCE5CD] px-4 py-3 text-sm font-medium text-[#245330]">
          {message}
        </div>
      )}

      {/* Pending Approvals */}
      <section className="rounded-[20px] border border-[#DFC896] bg-[#F5ECD7]/60 p-6">
        <h2 className="font-display text-lg font-bold text-[#7C5D1A]">
          Pending Unit Approvals ({pendingUnits.length})
        </h2>
        {loading ? (
          <p className="mt-3 text-sm text-[#465F4C]">Loading...</p>
        ) : pendingUnits.length === 0 ? (
          <p className="mt-2 text-sm text-[#465F4C]">No pending unit requests right now.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {pendingUnits.map((u) => (
              <div key={u.id} className="rounded-2xl border border-[#D6DFC8] bg-white p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <h3 className="text-base font-bold text-[#1B3B24]">{u.name}</h3>
                    <p className="text-xs text-[#465F4C]">
                      Slug: <code>/u/{u.slug}</code> · {u.district}
                      {u.division ? ` · ${u.division}` : ''} · Requested {formatDate(u.created_at)}
                    </p>
                    <p className="mt-2 text-sm text-[#465F4C]">{u.description}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 sm:w-64">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'approved')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#245330] px-4 py-2 text-xs font-bold text-white hover:bg-[#356E3E]"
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
                        className="flex-1 rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] px-2.5 py-1.5 text-xs text-[#1B3B24]"
                      />
                      <button
                        type="button"
                        onClick={() => handleStatusChange(u.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-full bg-[#9B3B2B] px-3 py-1.5 text-xs font-semibold text-white"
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
      <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#245330]">All Units ({units.length})</h2>
        <div className="mt-4 space-y-2.5">
          {units.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6DFC8] bg-[#ECF1E2] p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#1B3B24]">{u.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      u.status === 'approved'
                        ? 'bg-[#DCE5CD] text-[#245330]'
                        : 'bg-[#F5ECD7] text-[#7C5D1A]'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
                <p className="text-xs text-[#465F4C]">
                  /u/{u.slug} · {u.district}
                  {u.division ? ` · ${u.division}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {u.status === 'approved' && (
                  <>
                    <Link
                      to={`/u/${u.slug}`}
                      className="rounded-full bg-[#DCE5CD] px-3.5 py-1.5 text-xs font-semibold text-[#245330]"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'suspended')}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F5ECD7] px-3.5 py-1.5 text-xs font-semibold text-[#9B3B2B]"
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
                    className="inline-flex items-center gap-1 rounded-full bg-[#245330] px-3.5 py-1.5 text-xs font-semibold text-white"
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
