import { Suspense, createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, useParams } from 'react-router-dom';
import { useUnit } from '../hooks/useUnit';
import { SectionHeroSkeleton, UnitShellSkeleton } from './Skeletons';
import { UnitLoadError } from './StateViews';
import { UnitShell } from './UnitShell';

interface SlotContext {
  setHasAction: (v: boolean) => void;
  setStatus: (v: string | null) => void;
  target: HTMLElement | null;
}

const Slots = createContext<SlotContext | null>(null);

/**
 * Shared layout for every /u/:slug route. The unit header, chips, tabs and dock stay mounted while the
 * section content (the Outlet) swaps, so switching sections never rebuilds the shell.
 */
export function UnitLayout() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [hasAction, setHasAction] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const slots = useMemo(() => ({ setHasAction, setStatus, target }), [target]);

  if (error || (!loading && !unit)) {
    return <UnitLoadError message={error || 'Unit not found.'} onRetry={() => void reload()} />;
  }
  if (loading || !unit) return <UnitShellSkeleton />;

  return (
    <Slots.Provider value={slots}>
      <UnitShell
        unit={unit}
        dockAction={hasAction ? <div ref={setTarget} className="contents" /> : undefined}
        dockStatus={status}
      >
        <Suspense fallback={<SectionHeroSkeleton />}>
          <Outlet />
        </Suspense>
      </UnitShell>
    </Slots.Provider>
  );
}

export default UnitLayout;

/**
 * Wraps a section page's content. Optionally fills the dock's action slot (phones) and its status line;
 * the action is rendered through a portal so it keeps this page's state and handlers.
 */
export function UnitSection({
  dockAction,
  dockStatus,
  children,
}: {
  dockAction?: ReactNode;
  dockStatus?: string | null;
  children: ReactNode;
}) {
  const slots = useContext(Slots);
  const hasAction = Boolean(dockAction);
  const setHasAction = slots?.setHasAction;
  const setStatus = slots?.setStatus;
  useEffect(() => {
    setHasAction?.(hasAction);
    return () => setHasAction?.(false);
  }, [hasAction, setHasAction]);
  useEffect(() => {
    setStatus?.(dockStatus ?? null);
    return () => setStatus?.(null);
  }, [dockStatus, setStatus]);
  return (
    <>
      {children}
      {hasAction && slots?.target ? createPortal(dockAction, slots.target) : null}
    </>
  );
}
