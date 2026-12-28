import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useMotion';
import { observeOnce } from '../lib/sharedObserver';

interface RevealProps {
  children: ReactNode;
  /** Delay in ms, useful for staggering siblings. */
  delay?: number;
  /** Element to render. Default div. */
  as?: ElementType;
  className?: string;
}

/**
 * Fades and slides content up once when it first scrolls into view.
 * Animates transform and opacity only. Under reduced motion it renders statically.
 * Without JS-observable visibility support the content is simply shown.
 */
export function Reveal({ children, delay = 0, as: Tag = 'div', className = '' }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    return observeOnce(el, () => setSeen(true));
  }, [reduced]);
  const shown = reduced || seen;
  const style: CSSProperties | undefined = delay ? { transitionDelay: `${delay}ms` } : undefined;
  return (
    <Tag
      ref={ref}
      data-reveal={shown ? 'in' : 'out'}
      className={`ssf-reveal ${className}`.trim()}
      style={style}
    >
      {children}
    </Tag>
  );
}
