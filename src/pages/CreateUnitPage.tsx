import { CheckCircle2, RefreshCw, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { slugify } from '../lib/levels';
import { KERALA_DISTRICTS, THEME_COLOURS, type Unit } from '../types';

export function CreateUnitPage() {
  const { createdUnits, refreshAuth } = useAuth();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [district, setDistrict] = useState<string>('Kannur');
  const [division, setDivision] = useState('');
  const [description, setDescription] = useState('');
  const [themeColour, setThemeColour] = useState<string>(THEME_COLOURS[0].value);
  const [whatsapp, setWhatsapp] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedUnit, setSubmittedUnit] = useState<Unit | null>(null);
  const [editingRejected, setEditingRejected] = useState<Unit | null>(null);

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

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
    setLogoUrl(unit.logo_url || null);
    setSubmittedUnit(null);
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await api.uploadAsset(file, 'logos');
      setLogoUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!slug) {
      setError('Please enter a valid URL slug.');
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
          logo_url: logoUrl,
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
          logo_url: logoUrl,
        });
      }
      await refreshAuth();
      setSubmittedUnit(unit);
      setEditingRejected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit unit');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20';

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] sm:p-9">
        <h1 className="font-display text-[28px] font-extrabold text-[#14261B]">
          {editingRejected ? `Edit and Resubmit: ${editingRejected.name}` : 'Create a Unit'}
        </h1>
        <p className="mt-1.5 text-[15px] text-[#465F4C]">
          Launch an independent hub for your unit. District and Division act as search tags only while your unit
          committee stays autonomous.
        </p>

        {rejectedUnits.length > 0 && !editingRejected && (
          <div className="mt-6 space-y-2 rounded-[12px] border border-[#D8C284] bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7A5C12]">
              Rejected Unit Requests
            </p>
            {rejectedUnits.map((ru) => (
              <div key={ru.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAE6] pt-3">
                <div>
                  <p className="text-sm font-bold text-[#14261B]">{ru.name}</p>
                  <p className="text-xs text-[#9B3B2B]">Reason: {ru.rejection_reason || 'Needs more info'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startResubmit(ru)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Edit and Resubmit
                </button>
              </div>
            ))}
          </div>
        )}

        {submittedUnit ? (
          <div className="mt-6 rounded-[12px] border border-[#D6DFC8] bg-white p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#245330]" />
            <h2 className="font-display mt-3 text-xl font-bold text-[#14261B]">Unit Submitted for Approval</h2>
            <p className="mt-1.5 text-sm text-[#465F4C]">
              <strong className="text-[#14261B]">{submittedUnit.name}</strong> has status{' '}
              <strong className="text-[#14261B]">Pending Approval</strong>. Once the Platform Admin approves it, it will
              go live at <code>/u/{submittedUnit.slug}</code> and you will become its first Unit Admin.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
              >
                Go to My Dashboard
              </Link>
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[#D6DFC8] bg-white px-5 py-2.5 text-sm font-semibold text-[#14261B]"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error && (
              <div className="rounded-[12px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#9B3B2B]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="unit-name" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                Unit Name *
              </label>
              <input
                id="unit-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pattuvam Unit"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="unit-slug" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                Public URL Slug *
              </label>
              <div className="flex items-center rounded-[12px] border border-[#D6DFC8] bg-white focus-within:border-[#245330] focus-within:ring-2 focus-within:ring-[#245330]/20">
                <span className="pl-3.5 text-xs font-medium text-[#465F4C]">/u/</span>
                <input
                  id="unit-slug"
                  type="text"
                  required
                  disabled={Boolean(editingRejected)}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="pattuvam-unit"
                  className="min-h-[44px] w-full rounded-r-[12px] bg-white px-2.5 py-2.5 text-sm text-[#14261B] outline-none disabled:bg-[#F5F8F4]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-district" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                  District (Tag) *
                </label>
                <select
                  id="unit-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={fieldClass}
                >
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="unit-division" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                  Division / Sector
                </label>
                <input
                  id="unit-division"
                  type="text"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  placeholder="e.g. Taliparamba"
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="unit-desc" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                Description *
              </label>
              <textarea
                id="unit-desc"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your unit's weekly study circles, library, or community programs"
                className="w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">Theme Colour</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {THEME_COLOURS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setThemeColour(c.value)}
                      aria-label={c.name}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        themeColour === c.value ? 'scale-110 border-[#14261B]' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="unit-wa" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                  Contact WhatsApp <span className="text-xs font-normal text-[#465F4C]">(optional)</span>
                </label>
                <input
                  id="unit-wa"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="919876543210"
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">Unit Logo (optional)</span>
              <div className="flex items-center gap-3">
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt="Unit logo preview"
                    className="h-12 w-12 rounded-[12px] border border-[#D6DFC8] object-cover"
                  />
                )}
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]">
                  <Upload className="h-4 w-4 text-[#245330]" />
                  {uploading ? 'Uploading...' : 'Upload Logo'}
                  <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="min-h-[44px] w-full rounded-[12px] bg-[#245330] px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : editingRejected ? 'Resubmit Unit' : 'Submit Unit for Approval'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
