/**
 * Flat minimalist geometric SVG motifs inspired by mid-century botanical & Earth Day posters.
 * Strictly flat shapes (arches, half-circles, triangles, leaves, dots) in the forest/sage/cream palette.
 */

export function LogoMotif({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect width="40" height="40" rx="12" fill="#0F3D2E" />
      <path d="M9 30C9 21.7157 15.7157 15 24 15H31V30H9Z" fill="#DCE8D5" />
      <path d="M13 30C13 24.4772 17.4772 20 23 20C28.5228 20 31 24.4772 31 30H13Z" fill="#4C9A5F" />
      <circle cx="15" cy="12" r="3" fill="#A8C3A0" />
    </svg>
  );
}

export function CardCornerMotif({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path d="M4 28C4 14.7452 14.7452 4 28 4V28H4Z" fill="#DCE8D5" />
      <path d="M14 28C14 20.268 20.268 14 28 14V28H14Z" fill="#A8C3A0" />
      <circle cx="10" cy="10" r="2.5" fill="#4C9A5F" />
    </svg>
  );
}

export function HeroAbstractArt({ className = 'w-full h-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 340" fill="none" aria-hidden="true" className={className}>
      {/* Cream frame */}
      <rect x="0" y="0" width="420" height="340" rx="24" fill="#DCE8D5" />

      {/* Top quarter-circle sky accent */}
      <path d="M0 0H180C180 99.4113 99.4113 180 0 180V0Z" fill="#F7F5EF" />

      {/* Sun circle */}
      <circle cx="315" cy="78" r="34" fill="#F7F5EF" />
      <circle cx="315" cy="78" r="18" fill="#A8C3A0" />

      {/* Back mountain triangle */}
      <polygon points="40,280 175,96 310,280" fill="#A8C3A0" />

      {/* Mid forest arch */}
      <path d="M160 280C160 198.262 226.262 132 308 132C389.738 132 420 198.262 420 280H160Z" fill="#1B6B4A" />

      {/* Foreground deep forest hill */}
      <path d="M0 280C0 218.144 50.1441 168 112 168C173.856 168 224 218.144 224 280H0Z" fill="#0F3D2E" />

      {/* Geometric pine tree (stacked triangles) */}
      <polygon points="315,154 275,216 355,216" fill="#4C9A5F" />
      <polygon points="315,192 266,262 364,262" fill="#0F3D2E" />
      <rect x="309" y="262" width="12" height="18" fill="#F7F5EF" />

      {/* Geometric leaf pair on left */}
      <path d="M62 246C62 214 88 188 120 188C120 220 94 246 62 246Z" fill="#4C9A5F" />
      <path d="M120 246C120 222 140 202 164 202C164 226 144 246 120 246Z" fill="#DCE8D5" />

      {/* Base horizon band */}
      <rect x="0" y="280" width="420" height="60" fill="#0F3D2E" />
      <path d="M40 340C40 306.863 66.8629 280 100 280C133.137 280 160 306.863 160 340H40Z" fill="#DCE8D5" />
      <circle cx="240" cy="310" r="10" fill="#A8C3A0" />
      <circle cx="276" cy="310" r="6" fill="#4C9A5F" />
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
      <rect width="1200" height="48" fill="#DCE8D5" />
      <path d="M0 48C0 21.4903 21.4903 0 48 0C74.5097 0 96 21.4903 96 48H0Z" fill="#0F3D2E" />
      <path d="M96 48C96 28.1177 112.118 12 132 12C151.882 12 168 28.1177 168 48H96Z" fill="#A8C3A0" />
      <polygon points="220,48 256,8 292,48" fill="#1B6B4A" />
      <circle cx="340" cy="24" r="10" fill="#4C9A5F" />
      <path d="M960 48C960 21.4903 981.49 0 1008 0C1034.51 0 1056 21.4903 1056 48H960Z" fill="#A8C3A0" />
      <polygon points="1080,48 1116,10 1152,48" fill="#4C9A5F" />
      <path d="M1152 48C1152 21.4903 1173.49 0 1200 0V48H1152Z" fill="#0F3D2E" />
    </svg>
  );
}
