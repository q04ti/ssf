import { t } from '../lib/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';
import { IconTile } from './Assets';
import { useConfirm } from './ConfirmDialog';
import { addProgramPhoto, deleteProgramPhoto, listProgramPhotos, type ProgramPhoto } from '../lib/photoWall';
import { haptic } from '../lib/motion';
import { ui } from '../lib/ui';

interface PhotoWallProps {
  programId: string;
  unitId: string;
  userId: string | null;
  /** Approved members of the unit can add photos. */
  canAdd: boolean;
  isUnitAdmin?: boolean;
}

/** Photo grid for a program with a full-screen viewer. Renders nothing until the photo wall is set up in the database. */
export function PhotoWall({ programId, unitId, userId, canAdd, isUnitAdmin = false }: PhotoWallProps) {
  const [photos, setPhotos] = useState<ProgramPhoto[] | null | undefined>(undefined);
  const [open, setOpen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const confirm = useConfirm();

  useEffect(() => {
    let alive = true;
    void listProgramPhotos(programId).then((rows) => {
      if (alive) setPhotos(rows);
    });
    return () => {
      alive = false;
    };
  }, [programId]);

  const onPick = async (files: FileList | null) => {
    if (!files || files.length === 0 || !userId) return;
    setBusy(true);
    setError(null);
    const added: ProgramPhoto[] = [];
    try {
      for (const file of Array.from(files).slice(0, 6)) {
        added.push(await addProgramPhoto(programId, unitId, userId, file));
      }
      haptic(12);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the photo.');
    } finally {
      if (added.length > 0) setPhotos((prev) => [...added.reverse(), ...(prev ?? [])]);
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const remove = async (photo: ProgramPhoto) => {
    const ok = await confirm({
      title: 'Remove this photo?',
      message: 'It will be removed from the photo wall for everyone.',
      confirmLabel: 'Remove',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteProgramPhoto(photo);
      setPhotos((prev) => (prev ?? []).filter((p) => p.id !== photo.id));
      setOpen(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the photo.');
    }
  };

  if (photos === undefined || photos === null) return null;
  if (photos.length === 0 && !canAdd) return null;

  return (
    <section className={ui.panel} aria-label="Photo wall">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <IconTile icon={Camera} />
          <h3 className="text-lg font-bold text-ssf-ink">{t('Photo Wall')}</h3>
        </div>
        {canAdd && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => void onPick(e.target.files)}
            />
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={`${ui.btnSecondary} text-xs`}>
              <Camera className="h-4 w-4 text-ssf-green" aria-hidden="true" />
              {busy ? 'Adding...' : 'Add photos'}
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-ssf-danger">
          {error}
        </p>
      )}
      {photos.length === 0 ? (
        <p className="mt-3 text-xs text-ssf-muted">No photos yet. Add the first one from this program.</p>
      ) : (
        <ul className="ssf-stagger mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2">
          {photos.map((photo, i) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Open photo ${i + 1} of ${photos.length}`}
                className="block aspect-square w-full overflow-hidden rounded-xl bg-ssf-skeleton focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
              >
                <img src={photo.image_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open !== null && photos[open] && (
        <Viewer
          photos={photos}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          canDelete={(p) => p.uploaded_by === userId || isUnitAdmin}
          onDelete={remove}
        />
      )}
    </section>
  );
}

function Viewer({
  photos,
  index,
  onIndex,
  onClose,
  canDelete,
  onDelete,
}: {
  photos: ProgramPhoto[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  canDelete: (p: ProgramPhoto) => boolean;
  onDelete: (p: ProgramPhoto) => void;
}) {
  const touchX = useRef<number | null>(null);
  const photo = photos[index];
  const go = useCallback(
    (dir: number) => onIndex((index + dir + photos.length) % photos.length),
    [index, onIndex, photos.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${photos.length}`}
      className="fixed inset-0 z-[70] flex flex-col bg-black/95"
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between px-3 pb-2 pt-[max(10px,env(safe-area-inset-top))] text-white">
        <span className="text-sm font-semibold tabular-nums">
          {index + 1} / {photos.length}
        </span>
        <div className="flex items-center gap-1">
          {canDelete(photo) && (
            <button
              type="button"
              onClick={() => onDelete(photo)}
              aria-label="Remove this photo"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center" onClick={onClose}>
        <img
          key={photo.id}
          src={photo.image_url}
          alt=""
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full object-contain"
        />
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              aria-label="Previous photo"
              className="absolute left-2 hidden h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:inline-flex"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              aria-label="Next photo"
              className="absolute right-2 hidden h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:inline-flex"
            >
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      <div className="pb-[max(12px,env(safe-area-inset-bottom))]" />
    </div>
  );
}
