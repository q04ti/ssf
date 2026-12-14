const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

function graphemes(text: string): string[] {
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
}

/** First grapheme of each of the first two words; uppercased only when Latin. */
function getInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const parts = words.slice(0, 2).map((w) => graphemes(w)[0] ?? '');
  const joined = parts.join('');
  return /^[A-Za-z]+$/.test(joined) ? joined.toUpperCase() : joined;
}

/** Neutral initials circle for people. Decorative: the name is always shown beside it. */
export function Avatar({ name, className = '' }: { name: string | null | undefined; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-8 w-8 shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-ssf-subtle text-xs font-semibold leading-none text-ssf-ink ring-1 ring-ssf-border ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
