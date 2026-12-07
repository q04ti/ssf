import { useEffect, useRef, useState } from 'react';

/**
 * Image in a fixed-size frame. A skeleton fills the frame until the image loads,
 * then the image fades in. The frame size comes from `frameClassName`, so nothing
 * shifts on load. On error the whole frame is removed.
 */
export default function FadeImage({
  src,
  alt,
  frameClassName = '',
  imgClassName = 'object-cover',
}: {
  src: string;
  alt: string;
  frameClassName?: string;
  imgClassName?: string;
}) {
  const [state, setState] = useState<{ src: string; status: 'loading' | 'loaded' | 'error' }>({ src, status: 'loading' });
  const ref = useRef<HTMLImageElement>(null);
  const status = state.src === src ? state.status : 'loading';

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth > 0) setState({ src, status: 'loaded' });
  }, [src]);

  if (status === 'error') return null;
  return (
    <div className={`relative overflow-hidden ${frameClassName}`}>
      {status === 'loading' && <div aria-hidden="true" className="ssf-skeleton absolute inset-0" />}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setState({ src, status: 'loaded' })}
        onError={() => setState({ src, status: 'error' })}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${imgClassName} ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
