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
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <div className="flex items-center gap-3 border-b border-[#E5EAE6] pb-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#245330] text-white">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-[28px] font-extrabold text-[#14261B]">Platform Admin</h1>
          <p className="text-sm text-[#465F4C]">
            Approve new unit creations or suspend spam units. Units remain autonomous for their own programs and
            circulars.
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-3 text-sm font-medium text-[#245330] shadow-[0_1px_2px_rgba(20,40,25,0.06)]">
          {message}
        </div>
      )}

      {/* Pending Approvals */}
      <section className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
        <h2 className="font-display text-xl font-extrabold text-[#14261B]">
          Pending Unit Approvals ({pendingUnits.length})
        </h2>
        {loading ? (
          <div className="mt-4 h-24 rounded-[12px] bg-[#F5F8F4]" />
        ) : pendingUnits.length === 0 ? (
          <p className="mt-2 text-sm text-[#465F4C]">No pending unit requests right now.</p>
        ) : (
          <div className="mt-4 divide-y divide-[#E5EAE6]">
            {pendingUnits.map((u) => (
              <div key={u.id} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-start">
                <div>
                  <h3 className="text-base font-bold text-[#14261B]">{u.name}</h3>
                  <p className="text-xs text-[#465F4C]">
                    Slug: <code>/u/{u.slug}</code>, {u.district}
                    {u.division ? `, ${u.division}` : ''}, Requested {formatDate(u.created_at)}
                  </p>
                  <p className="mt-2 text-sm text-[#465F4C]">{u.description}</p>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:w-72">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(u.id, 'approved')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-bold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition hover:bg-[#1C4125]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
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
                      className="min-h-[44px] flex-1 rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-1.5 text-xs text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                    />
                    <button
                      type="button"
                      onClick={() => handleStatusChange(u.id, 'rejected')}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] border border-[#E5C9C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#9B3B2B] hover:border-[#9B3B2B]"
                    >
                      <XCircle className="h-3.5 w-3.5" />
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
        <h2 className="font-display text-xl font-extrabold text-[#14261B]">All Units ({units.length})</h2>
        <div className="mt-4 overflow-x-auto rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
          <div className="divide-y divide-[#E5EAE6]">
            {units.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition hover:bg-[#F5F8F4]"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-[#14261B]">{u.name}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        u.status === 'approved'
                          ? 'border-[#B6C89F] bg-white text-[#245330]'
                          : 'border-[#D8C284] bg-white text-[#7A5C12]'
                      }`}
                    >
                      {u.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#465F4C]">
                    /u/{u.slug}, {u.district}
                    {u.division ? `, ${u.division}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {u.status === 'approved' && (
                    <>
                      <Link
                        to={`/u/${u.slug}`}
                        className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(u.id, 'suspended')}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] border border-[#E5C9C5] bg-white px-4 py-2 text-xs font-semibold text-[#9B3B2B] hover:border-[#9B3B2B]"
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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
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
  );
}
