import { t } from '../lib/i18n';
import { PageHeader } from '../components/PageHeader';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { isReservedSlug, slugify } from '../lib/levels';
import { ui } from '../lib/ui';
import { KERALA_DISTRICTS, THEME_COLOURS, type Unit } from '../types';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function CreateUnitPage() {
  useDocumentTitle('Create a unit | SSF Unit Hub');
  const { createdUnits, activeUnit, hasUnit, refreshAuth } = useAuth();
  const [name, setName] = useState('');
  const [typedSlug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [district, setDistrict] = useState<string>('Kannur');
  const [division, setDivision] = useState('');
  const [description, setDescription] = useState('');
  const [themeColour, setThemeColour] = useState<string>(THEME_COLOURS[0].value);
  const [whatsapp, setWhatsapp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedUnit, setSubmittedUnit] = useState<Unit | null>(null);
  const [editingRejected, setEditingRejected] = useState<Unit | null>(null);

  // Until the user edits the slug it follows the unit name.
  const slug = slugTouched ? typedSlug : slugify(name);

  const rejectedUnits = createdUnits.filter((u) => u.status === 'rejected');

  const startResubmit = (unit: Unit) => {
    setEditingRejected(unit);
    setName(unit.name);
    setSlug(unit.slug);
    setSlugTouched(true);
    setDistrict(unit.district);
    setDivision(unit.division);
    setDescription(unit.description);
    setThemeColour(unit.theme_colour);
    setWhatsapp(unit.whatsapp_number || '');
    setSubmittedUnit(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!slug) {
      setError('Please enter a valid URL slug.');
      return;
    }
    if (isReservedSlug(slug)) {
      setError('This URL slug is reserved. Choose another slug.');
      return;
    }
    setSubmitting(true);
    try {
      let unit: Unit;
      if (editingRejected) {
        unit = await api.resubmitRejectedUnit(editingRejected.id, {
          name,
          description,
          district,
          division,
          theme_colour: themeColour,
          whatsapp_number: whatsapp,
        });
      } else {
        unit = await api.createUnit({
          name,
          slug,
          description,
          district,
          division,
          theme_colour: themeColour,
          whatsapp_number: whatsapp,
        });
      }
      await refreshAuth();
      setSubmittedUnit(unit);
      setEditingRejected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create unit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <PageHeader
        variant="mosaic"
        eyebrow="New unit hub"
        title={editingRejected ? `Edit and Resubmit: ${editingRejected.name}` : 'Create a Unit'}
        subtitle="Launch an independent hub for your unit. District and Division act as search tags only."
      />
      <div className="mx-auto -mt-8 max-w-2xl px-4 pb-12">
      <div className={`${ui.panel} relative sm:!p-9`}>
        {rejectedUnits.length > 0 && !editingRejected && (
          <div className="mt-6 space-y-2 rounded-2xl bg-ssf-subtle p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-ssf-blue-dark">Rejected Unit Requests</p>
            {rejectedUnits.map((ru) => (
              <div
                key={ru.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3"
              >
                <div>
                  <p className="text-sm font-bold text-ssf-ink">{ru.name}</p>
                  <p className="text-xs text-ssf-danger">Reason: {ru.rejection_reason || 'Needs more details'}</p>
                </div>
                <button type="button" onClick={() => startResubmit(ru)} className={ui.btnPrimary}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit and Resubmit
                </button>
              </div>
            ))}
          </div>
        )}

        {hasUnit && !submittedUnit && !editingRejected && activeUnit ? (
          <div className="mt-6 rounded-2xl border border-ssf-green-border bg-ssf-green-tint p-6">
            <h2 className="text-lg font-bold text-ssf-ink">
              You already belong to {activeUnit.name}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ssf-muted">
              One person can only be a member or admin of one SSF unit. You cannot create or join another unit while
              your membership in <strong className="text-ssf-ink">{activeUnit.name}</strong> is active or pending.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/dashboard" className={ui.btnPrimary}>
                {t('Go to My Dashboard')}
              </Link>
              {activeUnit.status === 'approved' && (
                <Link to={`/u/${activeUnit.slug}`} className={ui.btnSecondary}>
                  Open {activeUnit.name}
                </Link>
              )}
            </div>
          </div>
        ) : submittedUnit ? (
          <div className="mt-6 rounded-2xl border border-ssf-green-border bg-ssf-green-tint p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-ssf-green" aria-hidden="true" />
            {submittedUnit.status === 'approved' ? (
              <>
                <h2 className="mt-3 text-xl font-bold text-ssf-ink">Unit Hub Created</h2>
                <p className="mt-1.5 text-sm text-ssf-muted">
                  <strong className="text-ssf-ink">{submittedUnit.name}</strong> is live at{' '}
                  <code>/u/{submittedUnit.slug}</code>. You are its Unit Admin and can now publish programs, circulars,
                  and approve members.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link to={`/u/${submittedUnit.slug}/admin`} className={ui.btnPrimary}>
                    Open Committee Panel
                  </Link>
                  <Link to={`/u/${submittedUnit.slug}`} className={ui.btnSecondary}>
                    View Unit Hub
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-3 text-xl font-bold text-ssf-ink">Unit Submitted for Approval</h2>
                <p className="mt-1.5 text-sm text-ssf-muted">
                  <strong className="text-ssf-ink">{submittedUnit.name}</strong> has status{' '}
                  <strong className="text-ssf-ink">Pending Approval</strong>. Once approved, it will go live at{' '}
                  <code>/u/{submittedUnit.slug}</code> and you will become its first Unit Admin.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link to="/dashboard" className={ui.btnPrimary}>
                    {t('Go to My Dashboard')}
                  </Link>
                  <Link to="/" className={ui.btnSecondary}>
                    Back to Home
                  </Link>
                </div>
              </>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="unit-name" className={ui.label}>
                Unit Name *
              </label>
              <input
                id="unit-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Unit name"
                className={ui.input}
              />
            </div>

            <div>
              <label htmlFor="unit-slug" className={ui.label}>
                Public URL Slug *
              </label>
              <div className="flex items-center rounded-xl border border-ssf-border bg-ssf-card focus-within:border-ssf-green focus-within:ring-2 focus-within:ring-ssf-green/20">
                <span className="pl-3.5 text-xs font-medium text-ssf-muted">/u/</span>
                <input
                  id="unit-slug"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  type="text"
                  required
                  disabled={Boolean(editingRejected)}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="url-slug"
                  className="min-h-[44px] w-full rounded-r-[10px] bg-ssf-card px-2.5 py-2.5 text-sm text-ssf-ink outline-none disabled:bg-ssf-subtle"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-district" className={ui.label}>
                  District (Tag) *
                </label>
                <select
                  id="unit-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={ui.input}
                >
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="unit-division" className={ui.label}>
                  Division / Sector
                </label>
                <input
                  id="unit-division"
                  type="text"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  placeholder="Division or sector"
                  className={ui.input}
                />
              </div>
            </div>

            <div>
              <label htmlFor="unit-desc" className={ui.label}>
                Description *
              </label>
              <textarea
                id="unit-desc"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your unit and regular activities"
                className={ui.textarea}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className={ui.label}>Theme Colour</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {THEME_COLOURS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setThemeColour(c.value)}
                      aria-label={c.name}
                      className={`h-11 w-11 sm:h-8 sm:w-8 rounded-full border-2 ${
                        themeColour === c.value ? 'scale-110 border-ssf-ink' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="unit-wa" className={ui.label}>
                  Contact WhatsApp <span className="text-xs font-normal text-ssf-muted">(optional)</span>
                </label>
                <input
                  id="unit-wa"
                  type="tel"
                  inputMode="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="WhatsApp number with country code"
                  className={ui.input}
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
              {submitting ? 'Creating unit...' : editingRejected ? 'Resubmit Unit' : 'Create Unit'}
            </button>
          </form>
        )}
      </div>
      </div>
    </main>
  );
}
