import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { haptic } from '../lib/motion';
import { ui } from '../lib/ui';

interface ShareButtonProps {
  title: string;
  text: string;
  url: string;
  /** Opened in a new tab when the device has no share sheet (for example a WhatsApp link). Copies the link when absent. */
  fallbackHref?: string;
  label?: string;
  className?: string;
}

/**
 * Opens the phone's own share sheet (WhatsApp, Instagram, Messages and so on).
 * Without one it opens `fallbackHref`, or copies the link.
 */
export function ShareButton({ title, text, url, fallbackHref, label = 'Share', className = ui.btnSecondary }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick() {
    haptic(8);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        // The person closed the sheet: nothing more to do.
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    if (fallbackHref) {
      window.open(fallbackHref, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked. Sharing is optional, so stay quiet.
    }
  }

  return (
    <>
      <button type="button" onClick={onClick} className={className}>
        {copied ? (
          <Check className="h-4 w-4 text-ssf-green" aria-hidden="true" />
        ) : (
          <Share2 className="h-4 w-4 text-ssf-green" aria-hidden="true" />
        )}
        {copied ? 'Link copied' : label}
      </button>
      <span role="status" className="sr-only">
        {copied ? 'Link copied' : ''}
      </span>
    </>
  );
}
