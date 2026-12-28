import { Check } from 'lucide-react';

/** Round "pressed" stamp in the unit accent. Visual only; pair it with a live status message. */
export function Stamp({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`ssf-stamp pointer-events-none inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-ssf-green bg-white/80 text-ssf-green ${className}`}
    >
      <Check className="h-6 w-6" strokeWidth={3} />
    </span>
  );
}
