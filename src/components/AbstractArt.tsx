/**
 * Botanical Geometric Poster Motifs inspired directly by the user's Earth Day geometric poster:
 * - Pale sage-cream backdrop (#ECF1E2)
 * - Deep forest green (#245330), botanical mid green (#356E3E), olive moss (#6B9436 / #7DA343)
 * - Repeating columns of geometric leaves, drooping arch canopies, 3 dots, inverted triangle bowls,
 *   double-circle trees, and two-tier pine triangles, with subtle SVG stippled grain texture.
 */

export function LogoMotif({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect width="40" height="40" rx="12" fill="#245330" />
      {/* Drooping twin arch leaves */}
      <path d="M8 23C8 15.268 13.3726 9 20 9V23H8Z" fill="#ECF1E2" />
      <path d="M32 23C32 15.268 26.6274 9 20 9V23H32Z" fill="#7DA343" />
      {/* Stem & three dots */}
      <rect x="19" y="21" width="2" height="12" fill="#ECF1E2" />
      <circle cx="13" cy="28" r="2" fill="#7DA343" />
      <circle cx="20" cy="28" r="2" fill="#ECF1E2" />
      <circle cx="27" cy="28" r="2" fill="#7DA343" />
    </svg>
  );
}

export function CardCornerMotif({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
      {/* Two pointed leaves + olive dot */}
      <path d="M18 28C18 19 12 13 4 13C4 22 10 28 18 28Z" fill="#DCE5CD" />
      <path d="M18 28C18 19 24 13 32 13C32 22 26 28 18 28Z" fill="#7DA343" opacity="0.75" />
      <circle cx="18" cy="9" r="3" fill="#245330" opacity="0.85" />
    </svg>
  );
}

export function HeroAbstractArt({ className = 'w-full h-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 460 340" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="poster-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.14 0"
            in="noise"
            result="softNoise"
          />
          <feComposite in="softNoise" in2="SourceGraphic" operator="atop" />
        </filter>
      </defs>

      {/* Pale sage poster frame */}
      <rect width="460" height="340" rx="24" fill="#ECF1E2" />

      <g filter="url(#poster-grain)">
        {/* COLUMN 1: Drooping arch leaves -> dome + 3 dots -> 2-tier olive pine */}
        <path d="M18 122C18 88 38 66 56 66V122H18Z" fill="#245330" />
        <path d="M94 122C94 88 74 66 56 66V122H94Z" fill="#356E3E" />
        <rect x="54" y="122" width="4" height="32" fill="#245330" />
        <path d="M24 182C24 164.327 38.3269 150 56 150C73.6731 150 88 164.327 88 182H24Z" fill="#356E3E" />
        <circle cx="38" cy="196" r="5" fill="#245330" />
        <circle cx="56" cy="196" r="5" fill="#245330" />
        <circle cx="74" cy="196" r="5" fill="#245330" />
        {/* Pine tree */}
        <polygon points="56,214 26,266 86,266" fill="#7DA343" />
        <polygon points="56,246 18,312 94,312" fill="#6B9436" />
        <rect x="50" y="312" width="12" height="28" fill="#356E3E" />

        {/* COLUMN 2: 3 olive dots -> symmetric petals -> solid circle -> bowl -> stem leaves */}
        <circle cx="136" cy="76" r="4.5" fill="#7DA343" />
        <circle cx="150" cy="68" r="5.5" fill="#7DA343" />
        <circle cx="164" cy="76" r="4.5" fill="#7DA343" />
        <path d="M150 112C132 112 114 96 114 78C132 78 150 94 150 112Z" fill="#7DA343" />
        <path d="M150 112C168 112 186 96 186 78C168 78 150 94 150 112Z" fill="#7DA343" />
        <path d="M150 112C132 112 114 128 114 146C132 146 150 130 150 112Z" fill="#356E3E" />
        <path d="M150 112C168 112 186 128 186 146C168 146 150 130 150 112Z" fill="#356E3E" />
        <rect x="148" y="138" width="4" height="22" fill="#245330" />
        <circle cx="150" cy="182" r="26" fill="#245330" />
        <path d="M128 214H172C172 226.15 162.15 236 150 236C137.85 236 128 226.15 128 214Z" fill="#7DA343" />
        <rect x="148" y="236" width="4" height="104" fill="#245330" />
        <path d="M148 272C128 272 112 256 112 238C130 238 148 254 148 272Z" fill="#356E3E" />
        <path d="M152 272C172 272 188 256 188 238C170 238 152 254 152 272Z" fill="#356E3E" />
        <path d="M148 312C128 312 112 296 112 278C130 278 148 294 148 312Z" fill="#245330" />
        <path d="M152 312C172 312 188 296 188 278C170 278 152 294 152 312Z" fill="#245330" />

        {/* COLUMN 3 (CENTER): Inverted triangle -> olive bowl -> double-circle tree */}
        <polygon points="196,66 264,66 230,126" fill="#245330" />
        <path d="M196 132H264C264 150.778 248.778 166 230 166C211.222 166 196 150.778 196 132Z" fill="#7DA343" />
        <circle cx="230" cy="198" r="28" fill="#356E3E" />
        <circle cx="230" cy="258" r="42" fill="#245330" />
        <rect x="223" y="294" width="14" height="46" fill="#245330" />

        {/* COLUMN 4: Drooping arch leaves -> dome + 3 dots -> leafy stem */}
        <path d="M274 122C274 88 294 66 312 66V122H274Z" fill="#356E3E" />
        <path d="M350 122C350 88 330 66 312 66V122H350Z" fill="#245330" />
        <rect x="310" y="122" width="4" height="32" fill="#245330" />
        <path d="M280 182C280 164.327 294.327 150 312 150C329.673 150 344 164.327 344 182H280Z" fill="#356E3E" />
        <circle cx="294" cy="196" r="5" fill="#245330" />
        <circle cx="312" cy="196" r="5" fill="#245330" />
        <circle cx="330" cy="196" r="5" fill="#245330" />
        <path d="M290 208H334C334 220.15 324.15 230 312 230C299.85 230 290 220.15 290 208Z" fill="#7DA343" />
        <rect x="310" y="230" width="4" height="110" fill="#245330" />
        <path d="M310 272C290 272 274 256 274 238C292 238 310 254 310 272Z" fill="#356E3E" />
        <path d="M314 272C334 272 350 256 350 238C332 238 314 254 314 272Z" fill="#356E3E" />
        <path d="M310 312C290 312 274 296 274 278C292 278 310 294 310 312Z" fill="#245330" />
        <path d="M314 312C334 312 350 296 350 278C332 278 314 294 314 312Z" fill="#245330" />

        {/* COLUMN 5: 3 olive dots -> symmetric petals -> solid circle -> 2-tier olive pine */}
        <circle cx="390" cy="76" r="4.5" fill="#7DA343" />
        <circle cx="404" cy="68" r="5.5" fill="#7DA343" />
        <circle cx="418" cy="76" r="4.5" fill="#7DA343" />
        <path d="M404 112C386 112 368 96 368 78C386 78 404 94 404 112Z" fill="#7DA343" />
        <path d="M404 112C422 112 440 96 440 78C422 78 404 94 404 112Z" fill="#7DA343" />
        <path d="M404 112C386 112 368 128 368 146C386 146 404 130 404 112Z" fill="#356E3E" />
        <path d="M404 112C422 112 440 128 440 146C422 146 404 130 404 112Z" fill="#356E3E" />
        <rect x="402" y="138" width="4" height="22" fill="#245330" />
        <circle cx="404" cy="182" r="26" fill="#245330" />
        <polygon points="404,214 374,266 434,266" fill="#7DA343" />
        <polygon points="404,246 366,312 442,312" fill="#6B9436" />
        <rect x="398" y="312" width="12" height="28" fill="#356E3E" />
      </g>
    </svg>
  );
}

export function UnitStripArt({ className = 'w-full h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 48"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="1200" height="48" fill="#DCE5CD" />
      {/* Left botanical motif */}
      <path d="M0 48C0 21.4903 21.4903 0 48 0V48H0Z" fill="#245330" />
      <path d="M48 48C48 21.4903 69.4903 0 96 0V48H48Z" fill="#356E3E" />
      <polygon points="116,0 164,0 140,42" fill="#245330" />
      <path d="M172 0H220C220 13.2548 209.255 24 196 24C182.745 24 172 13.2548 172 0Z" fill="#7DA343" />
      <circle cx="244" cy="24" r="6" fill="#245330" />
      <circle cx="264" cy="24" r="6" fill="#7DA343" />
      <circle cx="284" cy="24" r="6" fill="#356E3E" />
      {/* Right botanical motif */}
      <circle cx="916" cy="24" r="6" fill="#356E3E" />
      <circle cx="936" cy="24" r="6" fill="#7DA343" />
      <circle cx="956" cy="24" r="6" fill="#245330" />
      <polygon points="984,48 1020,6 1056,48" fill="#7DA343" />
      <path d="M1068 48C1068 21.4903 1089.49 0 1116 0C1142.51 0 1164 21.4903 1164 48H1068Z" fill="#356E3E" />
      <path d="M1164 48C1164 28.1177 1180.12 12 1200 12V48H1164Z" fill="#245330" />
    </svg>
  );
}
