/**
 * Paper-cut layered geometric SVG artwork with clean flat shapes and soft layered depth.
 * Zero grain/noise filters, zero radial glows, zero gradients.
 */

export function LogoMotif({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect width="40" height="40" rx="12" fill="#245330" />
      {/* Paper-cut layered canopy & white curved foreground cut */}
      <path d="M6 25C11 16 20 12 34 19V40H6V25Z" fill="#356E3E" />
      <path d="M0 30C8 24 20 22 40 28V40H0V30Z" fill="#FFFFFF" opacity="0.95" />
      <circle cx="28" cy="12" r="4" fill="#7DA343" />
    </svg>
  );
}

export function CardCornerMotif({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path d="M6 26C6 14.9543 14.9543 6 26 6V26H6Z" fill="#245330" opacity="0.1" />
      <path d="M14 26C14 19.3726 19.3726 14 26 14V26H14Z" fill="#356E3E" opacity="0.2" />
    </svg>
  );
}

export function HeroAbstractArt({ className = 'w-full h-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 460 340" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="paper-cut-shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="-4" stdDeviation="6" floodColor="#142819" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Deep forest paper-cut backdrop */}
      <rect width="460" height="340" rx="20" fill="#245330" />

      {/* Sun/moon disc */}
      <circle cx="358" cy="74" r="32" fill="#7DA343" />

      {/* Layer 1: Back geometric mountain & skyline silhouettes */}
      <g filter="url(#paper-cut-shadow)">
        <polygon points="20,230 122,82 224,230" fill="#356E3E" />
        <path
          d="M170 230C170 156 230 110 304 110C378 110 438 156 438 230H170Z"
          fill="#356E3E"
        />
      </g>

      {/* Layer 2: Mid botanical paper-cut trees & geometric arches */}
      <g filter="url(#paper-cut-shadow)">
        {/* Pine silhouette left */}
        <polygon points="94,126 52,202 136,202" fill="#6B9436" />
        <polygon points="94,166 44,248 144,248" fill="#7DA343" />
        {/* Tall center rounded paper-cut canopy */}
        <circle cx="236" cy="166" r="46" fill="#245330" />
        <circle cx="236" cy="222" r="56" fill="#1C4125" />
        {/* Right arch leaves */}
        <path d="M324 236C324 188 354 156 382 156V236H324Z" fill="#6B9436" />
        <path d="M440 236C440 188 410 156 382 156V236H440Z" fill="#7DA343" />
      </g>

      {/* Layer 3: Crisp white curved paper-cut foreground wave */}
      <g filter="url(#paper-cut-shadow)">
        <path
          d="M0 248C68 214 148 272 232 246C312 222 384 268 460 232V340H0V248Z"
          fill="#FFFFFF"
        />
      </g>

      {/* Layer 4: Front deep-green paper-cut wave accent */}
      <g filter="url(#paper-cut-shadow)">
        <path
          d="M0 296C92 268 184 316 284 286C360 264 414 294 460 278V340H0V296Z"
          fill="#245330"
        />
      </g>
    </svg>
  );
}

export function UnitStripArt({ className = 'w-full h-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 56"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="1200" height="56" fill="#245330" />
      <path d="M0 34C220 12 440 48 680 24C880 6 1050 42 1200 18V56H0V34Z" fill="#356E3E" />
      <path d="M0 44C260 26 520 52 820 32C1000 20 1110 42 1200 28V56H0V44Z" fill="#FFFFFF" />
    </svg>
  );
}
