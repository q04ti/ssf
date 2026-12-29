import type { ReactNode } from 'react';

/**
 * Hand-authored line-art illustrations for empty, error and not-found states.
 * Decorative only: aria-hidden, hidden in print, colors from SSF tokens via currentColor and Tailwind
 * stroke/fill utilities. The entrance fade respects prefers-reduced-motion (see .ssf-illustration).
 */
function Frame({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`ssf-illustration no-print text-ssf-green ${className}`}
    >
      <ellipse cx="80" cy="108" rx="52" ry="5" className="fill-ssf-green-tint" />
      {children}
    </svg>
  );
}

type P = { className?: string };

export function EmptyInbox({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M32 66 44 34h72l12 32v32a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6V66Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M32 66h34a14 14 0 0 0 28 0h34" className="stroke-ssf-green" />
      <path d="M62 18v8M80 12v10M98 18v8" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NoPrograms({ className }: P) {
  return (
    <Frame className={className}>
      <rect x="28" y="26" width="104" height="76" rx="10" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M28 48h104M54 18v14M106 18v14" className="stroke-ssf-green" />
      <path d="M50 64h12M74 64h12M98 64h12M50 82h12M74 82h12" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NoCirculars({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M44 16h48l24 24v60a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M92 16v24h24" className="stroke-ssf-green" />
      <path d="M52 58h48M52 72h48M52 86h28" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NoMembers({ className }: P) {
  return (
    <Frame className={className}>
      <circle cx="80" cy="42" r="14" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M52 100a28 28 0 0 1 56 0" className="fill-ssf-green-tint stroke-ssf-green" />
      <circle cx="34" cy="54" r="9" className="stroke-ssf-blue" />
      <path d="M18 98a16 16 0 0 1 24-14M126 54a9 9 0 1 1 0 .1M142 98a16 16 0 0 0-24-14" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NoResults({ className }: P) {
  return (
    <Frame className={className}>
      <circle cx="70" cy="54" r="30" className="fill-ssf-blue-tint stroke-ssf-blue" />
      <path d="m92 76 26 26" className="stroke-ssf-blue" strokeWidth="6" />
      <path d="M58 48h24M60 62h20" className="stroke-ssf-green" />
    </Frame>
  );
}

export function NoRewards({ className }: P) {
  return (
    <Frame className={className}>
      <rect x="32" y="48" width="96" height="20" rx="4" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M40 68v32a4 4 0 0 0 4 4h72a4 4 0 0 0 4-4V68M80 48v56" className="stroke-ssf-green" />
      <path d="M80 48c-8-24-34-24-30-10 3 8 22 10 30 10Zm0 0c8-24 34-24 30-10-3 8-22 10-30 10Z" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NoPoints({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M50 22h60v26a30 30 0 0 1-60 0V22Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M50 30H34a4 4 0 0 0-4 4c0 14 8 22 20 24M110 30h16a4 4 0 0 1 4 4c0 14-8 22-20 24" className="stroke-ssf-green" />
      <path d="M80 78v14M62 100h36" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NoUnits({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M30 100V54l50-30 50 30v46Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M68 100V74h24v26" className="stroke-ssf-blue" />
      <path d="M80 24V10M80 10h14" className="stroke-ssf-blue" />
    </Frame>
  );
}

export function NotFound({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M24 100c10-8 14-20 12-34s6-26 20-30l16 8 18-12 22 10-6 22 14 14-8 18-30-4-20 10Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M104 18a16 16 0 0 1 16 16c0 12-16 28-16 28S88 46 88 34a16 16 0 0 1 16-16Z" className="fill-white stroke-ssf-blue" />
      <path d="M99 30l10 10m0-10-10 10" className="stroke-ssf-blue" strokeWidth="2" />
    </Frame>
  );
}

export function ErrorIllustration({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M46 52h22v22H46a11 11 0 0 1 0-22Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M114 52H92v22h22a11 11 0 0 0 0-22Z" className="fill-ssf-green-tint stroke-ssf-green" />
      <path d="M46 63H26M114 63h20" className="stroke-ssf-green" />
      <path d="M78 36l-6 14 12 8-8 16 6 12" className="stroke-ssf-danger" />
      <path d="M62 30l-4-8M98 30l4-8" className="stroke-ssf-danger" />
    </Frame>
  );
}

export function OfflineIllustration({ className }: P) {
  return (
    <Frame className={className}>
      <path d="M26 54a76 76 0 0 1 108 0M42 70a52 52 0 0 1 76 0M58 86a28 28 0 0 1 44 0" className="stroke-ssf-blue" />
      <circle cx="80" cy="98" r="3" className="fill-ssf-blue stroke-ssf-blue" />
      <path d="M36 24l88 80" className="stroke-ssf-danger" />
    </Frame>
  );
}
