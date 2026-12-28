import type { ReactNode } from 'react';
import { ui } from '../lib/ui';

/**
 * Content-shaped loading skeletons. Each one mirrors the final layout of the
 * section it stands in for, so nothing shifts when real data arrives.
 * The shimmer lives in index.css (.ssf-skeleton) and is off under
 * prefers-reduced-motion.
 */

const WIDTHS = ['w-3/4', 'w-2/3', 'w-5/6', 'w-1/2', 'w-4/5'];
const pick = (i: number) => WIDTHS[i % WIDTHS.length];

/** A single grey block. Size and shape come from className. */
function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`ssf-skeleton rounded-lg ${className}`} />;
}

/** Wraps a skeleton group with the busy state and a screen reader label. */
function SkeletonRegion({
  label = 'Loading',
  className = '',
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Paragraph-like stack of text lines; the last line is shorter. */
function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Section title row used inside panels. */
function PanelTitle({ withLink = true }: { withLink?: boolean }) {
  return (
    <div className="flex items-center justify-between pb-3">
      <div className="flex items-center gap-2.5">
        <Skeleton className="h-9 w-9 rounded-xl bg-ssf-blue-tint" />
        <Skeleton className="h-5 w-40" />
      </div>
      {withLink && <Skeleton className="h-3.5 w-14" />}
    </div>
  );
}

/** Heading block matching SectionHero (divider, title, subtitle). */
export function SectionHeroSkeleton() {
  return (
    <div className="mb-10 space-y-3" aria-hidden="true">
      <Skeleton className="h-1.5 w-40" />
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-3.5 w-full max-w-md" />
    </div>
  );
}

/** Full width page header matching PageHeader. */
export function PageHeaderSkeleton() {
  return (
    <section className="border-b border-ssf-border" aria-hidden="true">
      <div className="mx-auto max-w-6xl space-y-4 px-4 pb-10 pt-12 sm:pb-12 sm:pt-16">
        <Skeleton className="h-1.5 w-48" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-72 max-w-full sm:h-12" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
    </section>
  );
}

/** Unit directory card on the home page. */
function UnitCardSkeleton() {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-ssf-border bg-white p-5">
      <div className="space-y-2">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <SkeletonText lines={2} />
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3.5 w-16" />
      </div>
    </div>
  );
}

export function UnitCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading units" className="mt-6 grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <UnitCardSkeleton key={i} />
      ))}
    </SkeletonRegion>
  );
}

/** Stat tiles. Use variant="plain" for the hero numbers, "panel" for admin tiles. */
export function StatTilesSkeleton({
  count = 4,
  variant = 'panel',
  className = '',
}: {
  count?: number;
  variant?: 'panel' | 'plain';
  className?: string;
}) {
  const cols = count === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4';
  return (
    <SkeletonRegion label="Loading statistics" className={`grid gap-4 ${cols} ${className}`}>
      {Array.from({ length: count }).map((_, i) =>
        variant === 'panel' ? (
          <div key={i} className={ui.panel}>
            <Skeleton className="h-10 w-16" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ) : (
          <div key={i}>
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2 h-8 w-14" />
          </div>
        )
      )}
    </SkeletonRegion>
  );
}

/** Program card on the programs page. */
function ProgramCardSkeleton() {
  return (
    <div className={`${ui.panel} flex flex-col justify-between gap-4 border-l-2 border-l-ssf-border sm:flex-row sm:items-center`}>
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
      <Skeleton className="h-12 w-11 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1 space-y-2.5">
        <Skeleton className="h-3 w-24 bg-ssf-green-tint" />
        <Skeleton className="h-6 w-2/3" />
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-20" />
        </div>
      </div>
      </div>
      <Skeleton className="h-11 w-28 rounded-full" />
    </div>
  );
}

export function ProgramCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading programs" className="grid gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <ProgramCardSkeleton key={i} />
      ))}
    </SkeletonRegion>
  );
}

/** Compact hairline-divided rows inside a panel (unit home, dashboard). */
export function ProgramRowsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-ssf-border" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={`h-4 ${pick(i)}`} />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-7 w-14 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Flat timeline rows (date tile, label, title) in one panel: circulars and programs lists. */
export function TimelineRowsSkeleton({ count = 5, label = 'Loading' }: { count?: number; label?: string }) {
  return (
    <SkeletonRegion label={label} className={`${ui.panel} !py-2`}>
      <div className="divide-y divide-ssf-border" aria-hidden="true">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-start gap-3 py-3">
            <Skeleton className="h-12 w-11 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className={`h-4 ${pick(i + 1)}`} />
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** Generic titled panel with list rows (committee panel, dashboard, sidebars). */
function ListPanelSkeleton({
  rows = 3,
  withLink = true,
  label = 'Loading',
  className = '',
}: {
  rows?: number;
  withLink?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <SkeletonRegion label={label} className={`${ui.panel} ${className}`}>
      <PanelTitle withLink={withLink} />
      <ProgramRowsSkeleton count={rows} />
    </SkeletonRegion>
  );
}

/** Leaderboard: podium plus ranked rows. */
export function LeaderboardSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <SkeletonRegion label="Loading leaderboard" className="space-y-4">
      <div className="hidden gap-3 sm:grid sm:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`rounded-2xl border p-4 ${
              i === 0 ? 'border-ssf-green-border bg-ssf-green-tint sm:order-2' : 'border-ssf-border bg-white'
            }`}
          >
            <Skeleton className="h-3 w-10" />
            <Skeleton className="mt-3 h-6 w-2/3" />
            <Skeleton className="mt-3 h-8 w-20" />
          </div>
        ))}
      </div>
      <TableRowsSkeleton rows={rows} bare />
    </SkeletonRegion>
  );
}

/** Ranked rows: rank, name, level, points. */
function TableRowsSkeleton({ rows = 5, bare = false }: { rows?: number; bare?: boolean }) {
  const list = (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 rounded-2xl border border-ssf-border bg-white px-3 py-2.5"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Skeleton className="h-5 w-7" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className={`h-4 ${pick(i)} max-w-xs`} />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <Skeleton className="h-5 w-16" />
        </div>
      ))}
    </div>
  );
  if (bare) return list;
  return <SkeletonRegion label="Loading list">{list}</SkeletonRegion>;
}

/** Member cards in the two column grid. */
export function MemberCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading members" className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col justify-between gap-2 rounded-2xl border border-ssf-border bg-white p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3">
            <Skeleton className={`h-5 ${i % 2 ? 'w-20' : 'w-28'}`} />
            <Skeleton className="h-5 w-16 rounded-full bg-ssf-blue-tint" />
          </div>
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-16 rounded-full" />
            {i % 3 === 0 && <Skeleton className="h-5 w-14 rounded-full" />}
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Circular notice items. */
export function CircularItemsSkeleton({ count = 5 }: { count?: number }) {
  return <TimelineRowsSkeleton count={count} label="Loading circulars" />;
}

/** Compact feed rows (unit home timeline). */
export function FeedSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading feed" className="mt-4 rounded-2xl border border-ssf-border bg-white p-4 sm:p-5">
      <div className="relative pl-5">
        <span aria-hidden="true" className="absolute bottom-3 left-[4.5px] top-3 w-px bg-ssf-border" />
        <Skeleton className="mb-2 h-3 w-20" />
        <div className="divide-y divide-ssf-border">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="relative flex items-start gap-3 py-3">
              <span className="absolute -left-5 top-[22px] h-2.5 w-2.5 rounded-full bg-ssf-border" />
              <Skeleton className="h-12 w-11 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className={`h-4 ${pick(i + 1)}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** Dashboard points card. */
function PointsCardSkeleton() {
  return (
    <SkeletonRegion
      label="Loading your points"
      className="rounded-2xl border border-ssf-green-border bg-ssf-green-tint p-6 sm:p-7 lg:col-span-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44 bg-white/80" />
          <Skeleton className="h-3 w-28 bg-white/80" />
        </div>
        <Skeleton className="h-6 w-16 rounded-full bg-white/80" />
      </div>
      <div className="mt-6 rounded-2xl bg-white/70 px-5 py-4">
        <Skeleton className="h-14 w-24" />
        <Skeleton className="mt-2 h-3 w-28" />
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3 w-20 bg-white/80" />
        <div className="flex gap-1.5">
          <Skeleton className="h-6 w-20 rounded-full bg-white/80" />
          <Skeleton className="h-6 w-16 rounded-full bg-white/80" />
        </div>
      </div>
      <div className="mt-6 flex gap-2.5">
        <Skeleton className="h-11 w-24 rounded-full bg-white/80" />
        <Skeleton className="h-11 w-24 rounded-full bg-white/80" />
      </div>
    </SkeletonRegion>
  );
}

/** Calendar grid plus selected day list. */
export function CalendarSkeleton() {
  return (
    <SkeletonRegion label="Loading calendar" className="grid gap-8 lg:grid-cols-12">
      <div className="rounded-2xl bg-ssf-subtle p-5 sm:p-6 lg:col-span-7">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-11 rounded-xl bg-white" />
            <Skeleton className="h-11 w-11 rounded-xl bg-white" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-1.5" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={`h${i}`} className="mx-auto h-3 w-6" />
          ))}
          {Array.from({ length: 35 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl bg-white" />
          ))}
        </div>
      </div>
      <div className="space-y-3 lg:col-span-5">
        <Skeleton className="h-6 w-40" />
        <ProgramRowsSkeleton count={2} />
      </div>
    </SkeletonRegion>
  );
}

/** Program detail body (below the unit header). */
export function ProgramDetailSkeleton() {
  return (
    <SkeletonRegion label="Loading program" className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className={`${ui.panel} space-y-4`}>
          <Skeleton className="h-3 w-24 bg-ssf-green-tint" />
          <Skeleton className="h-9 w-3/4" />
          <div className="flex flex-wrap gap-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-32" />
          </div>
          <SkeletonText lines={4} />
        </div>
        <ListPanelSkeleton rows={3} withLink={false} label="Loading attendees" />
      </div>
      <div className="space-y-6 lg:col-span-4">
        <div className={`${ui.panel} space-y-3`}>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** Unit page shell: header block and tab bar. Content goes in children. */
export function UnitShellSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div className="relative isolate -mt-[var(--nav-h,0px)] min-h-screen overflow-x-clip pb-16 pt-[var(--nav-h,0px)]">
      <div
        aria-hidden="true"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(75vh+var(--nav-h,0px))] overflow-hidden"
      >
        <div className="ssf-mood-wash absolute -inset-[10%]" />
      </div>
      <section className="border-b border-ssf-border">
        <div className="mx-auto max-w-6xl px-4 pt-10" aria-busy="true">
          <Skeleton className="mb-5 h-1.5 w-48" />
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between" aria-hidden="true">
            <div className="space-y-3">
              <Skeleton className="h-9 w-64 max-w-full sm:h-12 sm:w-96" />
              <div className="flex flex-wrap gap-4">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-3.5 w-28" />
              </div>
            </div>
            <Skeleton className="h-11 w-32 rounded-full" />
          </div>
          <div className="mt-8 grid grid-cols-3 gap-1 pb-4 sm:flex" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-11 rounded-full sm:w-28" />
            ))}
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-6xl px-4 pt-10">{children}</main>
    </div>
  );
}

/** Unit home layout: main column plus sidebar. */
export function UnitHomeSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-10 lg:col-span-8">
        <ListPanelSkeleton rows={3} label="Loading upcoming programs" />
        <FeedSkeleton count={2} />
      </div>
      <aside className="space-y-8 lg:col-span-4">
        <ListPanelSkeleton rows={5} label="Loading top members" />
        <div className={`${ui.panel} space-y-3`} aria-hidden="true">
          <Skeleton className="h-5 w-36" />
          <SkeletonText lines={3} />
        </div>
      </aside>
    </div>
  );
}

/** Dashboard body below the page header. */
export function DashboardSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <PointsCardSkeleton />
      <div className="space-y-8 lg:col-span-7">
        <ListPanelSkeleton rows={3} label="Loading upcoming programs" />
        <div className="grid gap-6 sm:grid-cols-2">
          <ListPanelSkeleton rows={2} withLink={false} label="Loading updates" />
          <ListPanelSkeleton rows={2} withLink={false} label="Loading circulars" />
        </div>
      </div>
    </div>
  );
}

/** Committee or platform admin tab content: stat tiles then a list. */
export function AdminPanelSkeleton() {
  return (
    <div className="space-y-8">
      <StatTilesSkeleton count={4} />
      <ListPanelSkeleton rows={4} withLink={false} label="Loading committee data" />
    </div>
  );
}

/** Platform admin: unit approval lists. */
export function PlatformAdminSkeleton() {
  return (
    <div className="space-y-10">
      <ListPanelSkeleton rows={3} withLink={false} label="Loading pending units" />
      <ListPanelSkeleton rows={5} withLink={false} label="Loading all units" />
    </div>
  );
}

/** Certificate preview card. */
export function CertificateSkeleton() {
  return (
    <SkeletonRegion label="Loading certificate" className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between" aria-hidden="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-11 w-52 rounded-full" />
      </div>
      <div className="space-y-5 rounded-xl border-2 border-ssf-border bg-white p-8 text-center sm:p-14" aria-hidden="true">
        <Skeleton className="mx-auto h-4 w-40" />
        <Skeleton className="mx-auto h-10 w-2/3" />
        <Skeleton className="mx-auto h-4 w-1/2" />
        <Skeleton className="mx-auto h-8 w-1/3" />
        <Skeleton className="mx-auto h-4 w-3/4" />
      </div>
    </SkeletonRegion>
  );
}

/** Generic page: header and two panels. For route gates where the page is unknown. */
export function PageSkeleton() {
  return (
    <SkeletonRegion label="Loading page">
      <PageHeaderSkeleton />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <ListPanelSkeleton rows={3} />
      </div>
    </SkeletonRegion>
  );
}

/** Auth-dependent navbar buttons: reserves the size of the real ones. */
export function NavAuthSkeleton({ stacked = false }: { stacked?: boolean }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={stacked ? 'mt-1 grid grid-cols-2 gap-2' : 'flex items-center gap-2.5'}
    >
      <span className="sr-only">Loading account</span>
      <Skeleton className="h-11 w-24 rounded-full" />
      <Skeleton className={`h-11 rounded-full ${stacked ? 'w-full' : 'w-36'}`} />
    </div>
  );
}
