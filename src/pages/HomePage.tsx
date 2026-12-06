import { Calendar, Clock, FileText, MapPin, Search, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CardCornerMotif, UnitStripArt } from '../components/AbstractArt';
import { AchievementBadge, LevelBadge } from '../components/LevelBadge';
import { api } from '../lib/api';
import { formatDate, formatTime, isPastProgram } from '../lib/levels';
import {
  KERALA_DISTRICTS,
  type Circular,
  type LeaderboardEntry,
  type Program,
  type ProgramAttendeePublic,
  type UnitSummary,
  type UnitUpdate,
} from '../types';

export function HomePage() {
  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('All');
  const [divisionQuery, setDivisionQuery] = useState('');

  // Featured unit (Karimbam Unit or top approved unit) live content
  const [featuredPrograms, setFeaturedPrograms] = useState<Program[]>([]);
  const [featuredCirculars, setFeaturedCirculars] = useState<Circular[]>([]);
  const [featuredUpdates, setFeaturedUpdates] = useState<UnitUpdate[]>([]);
  const [featuredLeaderboard, setFeaturedLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [nextAttendees, setNextAttendees] = useState<ProgramAttendeePublic[]>([]);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const list = await api.getPublicUnits();
        if (!active) return;
        setUnits(list);

        const primary = list.find((u) => u.slug === 'karimbam-unit') || list[0];
        if (primary) {
          const [progs, circs, upds, lb] = await Promise.all([
            api.getProgramsForUnit(primary.id),
            api.getCircularsForUnit(primary.id),
            api.getUpdatesForUnit(primary.id),
            api.getLeaderboard(primary.id, 'month'),
          ]);
          if (!active) return;
          setFeaturedPrograms(progs);
          setFeaturedCirculars(circs);
          setFeaturedUpdates(upds);
          setFeaturedLeaderboard(lb);

          const nextProg = progs.find((p) => !isPastProgram(p)) || progs[0];
          if (nextProg) {
            const attendees = await api.getProgramAttendeesPublic(nextProg.id);
            if (active) setNextAttendees(attendees);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadHome();
    return () => {
      active = false;
    };
  }, []);

  const featuredUnit = useMemo(
    () => units.find((u) => u.slug === 'karimbam-unit') || units[0] || null,
    [units]
  );

  const upcomingPrograms = useMemo(
    () => featuredPrograms.filter((p) => !isPastProgram(p)),
    [featuredPrograms]
  );

  const nextProgram = upcomingPrograms[0] || featuredPrograms[0] || null;

  const pastProgramsWithPhotos = useMemo(
    () => featuredPrograms.filter((p) => isPastProgram(p) && (p.photos.length > 0 || p.image_url)).slice(0, 2),
    [featuredPrograms]
  );

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    const divQ = divisionQuery.trim().toLowerCase();
    return units.filter((u) => {
      if (district !== 'All' && u.district !== district) return false;
      if (divQ && !u.division.toLowerCase().includes(divQ)) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.district.toLowerCase().includes(q) &&
        !u.division.toLowerCase().includes(q) &&
        !u.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [units, query, district, divisionQuery]);

  return (
    <div className="bg-white pb-20">
      {/* Hero: SSF Identity + Karimbam Unit Live Spotlight */}
      <section className="border-b border-[#E5EAE6] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Warm, human SSF Kerala introduction + live unit pulse */}
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#356E3E]">
                Sunni Students Federation, Kerala
              </p>
              <h1 className="font-display mt-3 text-[32px] font-extrabold leading-[1.14] tracking-tight text-[#14261B] sm:text-[46px]">
                Where unit students gather, learn, and show up together.
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-[1.65] text-[#465F4C] sm:text-base">
                Started in a unit student council meeting so small study circles, campus drives, and notices never get
                missed. Join your unit, tap to RSVP, and build an active student community.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {featuredUnit && (
                  <Link
                    to={`/u/${featuredUnit.slug}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#245330] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
                  >
                    Open {featuredUnit.name}
                  </Link>
                )}
                <a
                  href="#units-directory"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] border border-[#D6DFC8] bg-white px-5 py-2.5 text-sm font-semibold text-[#14261B] transition duration-150 ease-out hover:-translate-y-px hover:border-[#245330]"
                >
                  Browse Units
                </a>
                <Link
                  to="/create-unit"
                  className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#356E3E] hover:underline"
                >
                  Register a Unit
                </Link>
              </div>

              {/* Live metrics from Karimbam Unit (actual data only) */}
              {featuredUnit && (
                <div className="mt-10 grid grid-cols-3 gap-6 border-t border-[#E5EAE6] pt-6">
                  <div>
                    <p className="font-display text-2xl font-extrabold tabular-nums text-[#245330] sm:text-3xl">
                      {featuredUnit.member_count}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#465F4C]">
                      Members in {featuredUnit.name}
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold tabular-nums text-[#245330] sm:text-3xl">
                      {upcomingPrograms.length}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#465F4C]">Upcoming programs</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold tabular-nums text-[#245330] sm:text-3xl">
                      {featuredUnit.total_points}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#465F4C]">Verified points</p>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Live "Up Next" card for Karimbam Unit */}
            <div className="lg:col-span-5">
              {loading ? (
                <div className="h-80 rounded-[18px] border border-[#E5EAE6] bg-[#F5F8F4]" />
              ) : featuredUnit && nextProgram ? (
                <div className="overflow-hidden rounded-[18px] border border-[#D6DFC8] bg-white shadow-[0_16px_40px_rgba(20,40,25,0.12)]">
                  <UnitStripArt className="h-8 w-full" />
                  {nextProgram.image_url && (
                    <img
                      src={nextProgram.image_url}
                      alt={nextProgram.title}
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#356E3E]">
                        Up Next at {featuredUnit.name}
                      </span>
                      <span className="rounded-full border border-[#D6DFC8] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#245330]">
                        {nextProgram.category}
                      </span>
                    </div>

                    <h2 className="font-display mt-2 text-xl font-extrabold text-[#14261B]">
                      {nextProgram.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[#465F4C]">{nextProgram.description}</p>

                    <div className="mt-4 space-y-1.5 border-t border-[#E5EAE6] pt-3.5 text-xs text-[#465F4C]">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                        <span className="font-medium text-[#14261B]">{formatDate(nextProgram.date)}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-[#356E3E]" />
                        <span>
                          {formatTime(nextProgram.start_time)} to {formatTime(nextProgram.end_time)}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-[#356E3E]" />
                        <span>{nextProgram.venue}</span>
                      </p>
                    </div>

                    {nextAttendees.length > 0 && (
                      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#E5EAE6] pt-3.5">
                        <span className="text-xs font-medium text-[#465F4C]">Going:</span>
                        {nextAttendees.slice(0, 5).map((a) => (
                          <span
                            key={a.user_id}
                            className="rounded-full border border-[#D6DFC8] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#14261B]"
                          >
                            {a.first_name}
                          </span>
                        ))}
                        {nextAttendees.length > 5 && (
                          <span className="text-xs font-medium text-[#465F4C]">
                            +{nextAttendees.length - 5} more
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-5">
                      <Link
                        to={`/u/${featuredUnit.slug}/programs/${nextProgram.id}`}
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
                      >
                        View Program and RSVP
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-4 pt-12">
        {/* Karimbam Unit Schedule + Circulars + Past Moments */}
        {featuredUnit && (
          <section className="grid gap-10 lg:grid-cols-12">
            {/* Left: Upcoming Schedule + Past Moments with Photos */}
            <div className="space-y-10 lg:col-span-7">
              <div>
                <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
                  <h2 className="font-display text-[24px] font-extrabold text-[#14261B] sm:text-[28px]">
                    Upcoming at {featuredUnit.name}
                  </h2>
                  <Link
                    to={`/u/${featuredUnit.slug}/programs`}
                    className="text-xs font-semibold text-[#356E3E] hover:underline"
                  >
                    Full calendar
                  </Link>
                </div>

                <div className="divide-y divide-[#E5EAE6]">
                  {upcomingPrograms.map((p) => (
                    <Link
                      key={p.id}
                      to={`/u/${featuredUnit.slug}/programs/${p.id}`}
                      className="flex flex-col justify-between gap-3 py-4 transition hover:bg-[#F5F8F4] sm:flex-row sm:items-center sm:px-2"
                    >
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#356E3E]">
                          {p.category}
                        </span>
                        <h3 className="mt-0.5 text-base font-bold text-[#14261B]">{p.title}</h3>
                        <p className="mt-1 text-xs text-[#465F4C]">
                          {formatDate(p.date)}, {formatTime(p.start_time)} at {p.venue}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-[#465F4C]">
                          <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                          {p.rsvp_count ?? 0} going
                        </span>
                        <span className="text-xs font-semibold text-[#245330]">RSVP</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recent Moments & Unit Shoutout */}
              {pastProgramsWithPhotos.length > 0 && (
                <div>
                  <h2 className="font-display border-b border-[#E5EAE6] pb-3 text-[24px] font-extrabold text-[#14261B]">
                    Recent Unit Moments
                  </h2>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2">
                    {pastProgramsWithPhotos.map((p) => (
                      <Link
                        key={p.id}
                        to={`/u/${featuredUnit.slug}/programs/${p.id}`}
                        className="group overflow-hidden rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(20,40,25,0.08),0_16px_32px_rgba(20,40,25,0.12)]"
                      >
                        {(p.photos[0] || p.image_url) && (
                          <img
                            src={p.photos[0] || p.image_url || ''}
                            alt={p.title}
                            className="h-40 w-full object-cover"
                            loading="lazy"
                          />
                        )}
                        <div className="p-5">
                          <span className="text-xs font-semibold text-[#356E3E]">{formatDate(p.date)}</span>
                          <h3 className="mt-1 text-base font-bold text-[#14261B] group-hover:text-[#245330]">
                            {p.title}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#465F4C]">
                            {p.description}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Latest Circulars + Active Members Leaderboard */}
            <div className="space-y-10 lg:col-span-5">
              {/* Latest Circulars */}
              <div>
                <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
                  <h2 className="font-display text-xl font-extrabold text-[#14261B]">Latest Circulars</h2>
                  <Link
                    to={`/u/${featuredUnit.slug}/circulars`}
                    className="text-xs font-semibold text-[#356E3E] hover:underline"
                  >
                    All notices
                  </Link>
                </div>
                <div className="divide-y divide-[#E5EAE6]">
                  {featuredCirculars.slice(0, 3).map((c) => (
                    <Link
                      key={c.id}
                      to={`/u/${featuredUnit.slug}/circulars`}
                      className="block py-4 transition hover:bg-[#F5F8F4]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[#356E3E]">
                          <FileText className="h-3.5 w-3.5" />
                          {c.category}
                        </span>
                        <span className="text-[#465F4C]">{formatDate(c.published_at)}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-[#14261B]">{c.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#465F4C]">{c.body}</p>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Unit Shoutout if present */}
              {featuredUpdates[0] && (
                <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-5 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#356E3E]">
                    Unit Recognition
                  </p>
                  <h3 className="mt-1.5 text-base font-bold text-[#14261B]">{featuredUpdates[0].title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#465F4C]">{featuredUpdates[0].body}</p>
                </div>
              )}

              {/* Active Students Leading This Month */}
              <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold text-[#14261B]">
                    Active Students This Month
                  </h2>
                  <Link
                    to={`/u/${featuredUnit.slug}/leaderboard`}
                    className="text-xs font-semibold text-[#356E3E] hover:underline"
                  >
                    Full board
                  </Link>
                </div>
                <div className="mt-4 divide-y divide-[#E5EAE6]">
                  {featuredLeaderboard.slice(0, 5).map((entry) => (
                    <div key={entry.user_id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`font-display w-6 shrink-0 tabular-nums ${
                              entry.rank === 1
                                ? 'text-lg font-extrabold text-[#245330]'
                                : 'text-sm font-bold text-[#465F4C]'
                            }`}
                          >
                            #{entry.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`truncate text-[#14261B] ${
                                  entry.rank === 1 ? 'text-base font-extrabold' : 'text-sm font-semibold'
                                }`}
                              >
                                {entry.display_name}
                              </span>
                              <LevelBadge level={entry.level} />
                            </div>
                          </div>
                        </div>
                        <span className="font-display shrink-0 text-sm font-extrabold tabular-nums text-[#245330]">
                          {entry.points} pts
                        </span>
                      </div>
                      {entry.badges.length > 0 && entry.rank <= 2 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 pl-9">
                          {entry.badges.slice(0, 3).map((b) => (
                            <AchievementBadge key={b} name={b} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Find Your Unit / Directory across Kerala */}
        <section id="units-directory" className="border-t border-[#E5EAE6] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Find Your SSF Unit</h2>
              <p className="mt-1 text-[15px] text-[#465F4C]">
                Every unit operates autonomously. Filter by district or division to open your unit&apos;s hub.
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#465F4C]">
              Showing {filteredUnits.length} {filteredUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {/* Search & District / Division filter */}
          <div className="mt-6 rounded-[16px] border border-[#D6DFC8] bg-white p-4 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="home-search" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                  Unit Name
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#465F4C]" />
                  <input
                    id="home-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search Karimbam..."
                    className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white py-2.5 pl-9 pr-3 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                  />
                </div>
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="home-district" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                  District
                </label>
                <select
                  id="home-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2.5 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                >
                  <option value="All">All Districts</option>
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="home-division" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                  Division
                </label>
                <input
                  id="home-division"
                  type="text"
                  value={divisionQuery}
                  onChange={(e) => setDivisionQuery(e.target.value)}
                  placeholder="Taliparamba"
                  className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2.5 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-48 rounded-[16px] border border-[#E5EAE6] bg-[#F5F8F4]"
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="mt-6 rounded-[16px] border border-[#D6DFC8] bg-white p-10 text-center">
              <p className="text-sm font-medium text-[#465F4C]">
                No live units match your current filter. Clear a filter or register your unit below.
              </p>
              <Link
                to="/create-unit"
                className="mt-4 inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
              >
                Create a Unit
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] transition duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(20,40,25,0.08),0_16px_32px_rgba(20,40,25,0.12)]"
                >
                  <CardCornerMotif className="pointer-events-none absolute right-4 top-4 h-7 w-7" />

                  <div className="pr-8">
                    <div className="flex items-center gap-3.5">
                      {unit.logo_url ? (
                        <img
                          src={unit.logo_url}
                          alt={unit.name}
                          className="h-12 w-12 rounded-[12px] border border-[#D6DFC8] object-cover"
                        />
                      ) : (
                        <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#245330] text-base font-extrabold text-white">
                          {unit.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold text-[#14261B] group-hover:text-[#245330]">
                          {unit.name}
                        </h3>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#465F4C]">
                          <MapPin className="h-3 w-3 text-[#356E3E]" />
                          {unit.district}
                          {unit.division ? `, ${unit.division}` : ''}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-[#465F4C]">{unit.description}</p>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-[#E5EAE6] pt-4 text-xs font-medium text-[#465F4C]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                        {unit.member_count} members
                      </span>
                      <span className="font-semibold tabular-nums text-[#245330]">
                        {unit.activity_score} pts this month
                      </span>
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] text-[#465F4C]">
                      <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                      {unit.next_program_date ? `Next program: ${formatDate(unit.next_program_date)}` : 'No upcoming date'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Deep Green Footer CTA */}
        <footer className="rounded-[20px] bg-[#245330] px-6 py-10 text-white shadow-[0_16px_40px_rgba(20,40,25,0.12)] sm:flex sm:items-center sm:justify-between sm:px-10">
          <div>
            <h2 className="font-display text-[28px] font-extrabold text-white">
              Want a hub for your own SSF unit?
            </h2>
            <p className="mt-1.5 text-[15px] text-white/85">
              Set up your unit page in two minutes. Every unit keeps complete control over its own programs, notices,
              and members.
            </p>
          </div>
          <Link
            to="/create-unit"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-white px-6 py-3 text-sm font-bold text-[#245330] transition duration-150 ease-out hover:-translate-y-px sm:mt-0"
          >
            Create a Unit →
          </Link>
        </footer>
      </div>
    </div>
  );
}
