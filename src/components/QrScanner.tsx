import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface QrScannerProps {
  onResult: (text: string) => void;
  onClose: () => void;
}

type Detector = { detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>> };

/**
 * Full-screen camera scanner for the venue QR. Uses the browser's BarcodeDetector where it exists
 * (Chrome on Android) and the small jsQR decoder everywhere else (iPhone, Firefox). The camera
 * stops as soon as a code is read or the sheet closes.
 */
export default function QrScanner({ onResult, onClose }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser cannot open the camera. Type the code instead.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
          audio: false,
        });
      } catch {
        setError('Camera access was blocked. Allow the camera, or type the code instead.');
        return;
      }
      if (stopped) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play().catch(() => undefined);

      const Ctor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
      const native = Ctor ? new Ctor({ formats: ['qr_code'] }) : null;
      const jsQR = native ? null : (await import('jsqr')).default;

      const tick = async () => {
        if (stopped) return;
        if (video.readyState >= 2 && video.videoWidth > 0) {
          let text: string | null = null;
          try {
            if (native) {
              const found = await native.detect(video);
              text = found[0]?.rawValue ?? null;
            } else if (jsQR && ctx) {
              // Scan a downscaled frame: fast enough for a mid-range phone.
              const scale = Math.min(1, 640 / video.videoWidth);
              canvas.width = Math.round(video.videoWidth * scale);
              canvas.height = Math.round(video.videoHeight * scale);
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
              text = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
            }
          } catch {
            // A bad frame is not an error. Try the next one.
          }
          if (text) {
            stopped = true;
            if (navigator.vibrate) navigator.vibrate(30);
            onResult(text);
            return;
          }
        }
        raf = window.setTimeout(tick, 120) as unknown as number;
      };
      void tick();
    }
    void start();

    return () => {
      stopped = true;
      window.clearTimeout(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Scan the venue QR code" className="fixed inset-0 z-[70] flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] text-white">
        <p className="text-sm font-semibold">Point the camera at the venue QR</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        {!error && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-64 w-64 rounded-3xl border-4 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]" />
          </div>
        )}
        {error && (
          <div role="alert" className="absolute inset-x-4 top-1/3 rounded-2xl bg-white p-5 text-center text-sm font-medium text-ssf-ink">
            {error}
          </div>
        )}
      </div>
      <div className="px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 text-center text-xs text-white/80">
        The code is read on your phone. Nothing is recorded.
      </div>
    </div>
  );
}
