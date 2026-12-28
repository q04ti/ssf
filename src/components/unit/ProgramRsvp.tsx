import type { ReactNode } from 'react';
import { useProgramRsvp } from '../../hooks/useProgramRsvp';
import type { ProgramRsvpInfo } from '../../hooks/useProgramRsvp';

/** Fixed-width placeholder for a count that has not loaded yet, so the row does not shift when it arrives. */
export function RsvpCountSkeleton({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-3 min-w-[3.75rem] animate-pulse rounded bg-ssf-border align-middle ${className}`}
    />
  );
}

/** Renders `children` with the program's RSVP info (undefined while loading). `ref` gates the fetch on visibility. */
export function ProgramRsvp({
  programId,
  gated = false,
  children,
}: {
  programId: string;
  gated?: boolean;
  children: (r: { info: ProgramRsvpInfo | undefined; ref: (node: Element | null) => void }) => ReactNode;
}) {
  const { info, ref } = useProgramRsvp(programId, { gated });
  return <>{children({ info, ref })}</>;
}

/** "N going" text with a stable-width placeholder until the count arrives. */
export function GoingCount({ programId }: { programId: string }) {
  const { info } = useProgramRsvp(programId);
  return info ? <span>{info.rsvp_count} going</span> : <RsvpCountSkeleton />;
}
