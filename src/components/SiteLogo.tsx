/**
 * The one place the SSF logo is rendered.
 * To use the official logo, set LOGO_SRC to the image path (for example '/ssf-logo.png')
 * after adding the file to public/. Until then a plain text wordmark is shown.
 */
const LOGO_SRC: string | null = null;

type LogoSize = 'sm' | 'md' | 'lg';

const TEXT_SIZE: Record<LogoSize, string> = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-5xl sm:text-6xl',
};

const IMG_SIZE: Record<LogoSize, string> = {
  sm: 'h-7',
  md: 'h-9',
  lg: 'h-16 sm:h-20',
};

export function SiteLogo({ size = 'md', className = '' }: { size?: LogoSize; className?: string }) {
  if (LOGO_SRC) {
    return <img src={LOGO_SRC} alt="SSF" className={`${IMG_SIZE[size]} w-auto ${className}`} />;
  }
  return (
    <span
      role="img"
      aria-label="SSF"
      className={`inline-block font-extrabold leading-none tracking-tight ${TEXT_SIZE[size]} ${className}`}
    >
      <span className="text-ssf-green">SS</span>
      <span className="text-ssf-blue">F</span>
    </span>
  );
}
