/**
 * The one place the SSF logo is rendered.
 * The official logo lives at public/ssf-logo.png (transparent PNG derived from ssf-logo.jpg).
 * If LOGO_SRC is set to null, a plain text wordmark is shown instead.
 */
const LOGO_SRC: string | null = '/ssf-logo.png';

type LogoSize = 'sm' | 'md' | 'lg';

const TEXT_SIZE: Record<LogoSize, string> = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-5xl sm:text-6xl',
};

const IMG_SIZE: Record<LogoSize, string> = {
  sm: 'h-12',
  md: 'h-14',
  lg: 'h-28 sm:h-36',
};

export function SiteLogo({ size = 'md', className = '' }: { size?: LogoSize; className?: string }) {
  if (LOGO_SRC) {
    return <img src={LOGO_SRC} alt="SSF" width={153} height={148} decoding="async" className={`${IMG_SIZE[size]} w-auto object-contain ${className}`} />;
  }
  // The hero already carries the brand in its heading, so the large size renders only with the image.
  if (size === 'lg') return null;
  return (
    <span
      role="img"
      aria-label="SSF"
      className={`inline-block font-wordmark font-normal leading-none tracking-wide text-ssf-ink ${TEXT_SIZE[size]} ${className}`}
    >
      SSF
    </span>
  );
}
