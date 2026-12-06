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

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-[20px] border border-[#E3E7DF] bg-white p-6 sm:p-9">
        <h1 className="font-display text-2xl font-bold text-[#0F3D2E] sm:text-3xl">
          {editingRejected ? `Edit & Resubmit: ${editingRejected.name}` : 'Create a Unit'}
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D52]">
          Launch an independent mini-website for your unit. District &amp; Division are search tags only—your committee
          stays autonomous.
        </p>

        {rejectedUnits.length > 0 && !editingRejected && (
          <div className="mt-5 space-y-2 rounded-2xl border border-[#DFC896] bg-[#F5ECD7] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7C5D1A]">
              Rejected Unit Requests (Can be edited &amp; resubmitted)
            </p>
            {rejectedUnits.map((ru) => (
              <div key={ru.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3">
                <div>
                  <p className="text-sm font-bold text-[#14261C]">{ru.name}</p>
                  <p className="text-xs text-[#9B3B2B]">Reason: {ru.rejection_reason || 'Needs more info'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startResubmit(ru)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0F3D2E] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Edit &amp; Resubmit
                </button>
              </div>
            ))}
          </div>
        )}

        {submittedUnit ? (
          <div className="mt-6 rounded-2xl border border-[#C8D8BF] bg-[#DCE8D5]/60 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#1B6B4A]" />
            <h2 className="font-display mt-3 text-xl font-bold text-[#0F3D2E]">Unit Submitted for Approval!</h2>
            <p className="mt-1.5 text-sm text-[#14261C]">
              <strong>{submittedUnit.name}</strong> has status <strong>Pending Approval</strong>. Once the Platform
              Admin approves it, it will go live at <code>/u/{submittedUnit.slug}</code> and you will automatically
              become its first Unit Admin.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/dashboard"
                className="rounded-full bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Go to My Dashboard
              </Link>
              <Link
                to="/"
                className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0F3D2E]"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-[#DFC896] bg-[#F5ECD7] px-3.5 py-2.5 text-sm text-[#9B3B2B]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="unit-name" className="block text-sm font-medium text-[#14261C]">
                Unit Name *
              </label>
              <input
                id="unit-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pattuvam Unit"
                className="mt-1 w-full rounded-xl border border-[#E3E7DF] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#14261C] outline-none focus:border-[#1B6B4A] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="unit-slug" className="block text-sm font-medium text-[#14261C]">
                Public URL Slug *
              </label>
              <div className="mt-1 flex items-center rounded-xl border border-[#E3E7DF] bg-[#DCE8D5]/40">
                <span className="pl-3 text-xs font-medium text-[#4A5D52]">/u/</span>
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
                  className="w-full rounded-r-xl bg-white px-2.5 py-2.5 text-sm text-[#14261C] outline-none disabled:bg-[#F7F5EF]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-district" className="block text-sm font-medium text-[#14261C]">
                  District (Tag) *
                </label>
                <select
                  id="unit-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E3E7DF] bg-[#F7F5EF] px-3 py-2.5 text-sm text-[#14261C] outline-none focus:border-[#1B6B4A] focus:bg-white"
                >
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="unit-division" className="block text-sm font-medium text-[#14261C]">
                  Division / Sector
                </label>
                <input
                  id="unit-division"
                  type="text"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  placeholder="e.g. Taliparamba"
                  className="mt-1 w-full rounded-xl border border-[#E3E7DF] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#14261C] outline-none focus:border-[#1B6B4A] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="unit-desc" className="block text-sm font-medium text-[#14261C]">
                Description *
              </label>
              <textarea
                id="unit-desc"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell students what your unit does — study circles, library, service drives..."
                className="mt-1 w-full rounded-xl border border-[#E3E7DF] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#14261C] outline-none focus:border-[#1B6B4A] focus:bg-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-sm font-medium text-[#14261C]">Theme Colour</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {THEME_COLOURS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setThemeColour(c.value)}
                      aria-label={c.name}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        themeColour === c.value ? 'scale-110 border-[#0F3D2E]' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="unit-wa" className="block text-sm font-medium text-[#14261C]">
                  Contact WhatsApp <span className="text-xs text-[#4A5D52]">(optional)</span>
                </label>
                <input
                  id="unit-wa"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="919876543210"
                  className="mt-1 w-full rounded-xl border border-[#E3E7DF] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#14261C] outline-none focus:border-[#1B6B4A] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14261C]">Unit Logo (optional)</label>
              <div className="mt-1.5 flex items-center gap-3">
                {logoUrl && (
                  <img src={logoUrl} alt="Unit logo preview" className="h-12 w-12 rounded-xl border border-[#E3E7DF] object-cover" />
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#DCE8D5] px-4 py-2 text-xs font-semibold text-[#0F3D2E] hover:bg-[#A8C3A0]/70">
                  <Upload className="h-4 w-4" />
                  {uploading ? 'Uploading...' : 'Upload Logo'}
                  <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full rounded-full bg-[#0F3D2E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1B6B4A] disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : editingRejected ? 'Resubmit Unit' : 'Submit Unit for Approval'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
