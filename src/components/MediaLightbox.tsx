import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { PhotoItem } from '../data/portfolioData';

interface MediaLightboxProps {
  items: PhotoItem[];
  index: number;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

/**
 * Unobstructed fullscreen photograph viewer supporting keyboard navigation
 * (Escape, ArrowLeft, ArrowRight), smooth fade/scale entry, and quiet
 * unboxed captions matching both light and dark themes.
 */
export function MediaLightbox({ items, index, onChangeIndex, onClose }: MediaLightboxProps) {
  const total = items.length;
  const active = items[index];

  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && total > 1) {
        onChangeIndex((index + 1) % total);
      } else if (e.key === 'ArrowLeft' && total > 1) {
        onChangeIndex((index - 1 + total) % total);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, index, total, onChangeIndex, onClose]);

  if (!active) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={active.alt}
      onClick={onClose}
      className="fixed inset-0 z-[88] flex flex-col justify-between bg-[#0B0A0C]/92 p-5 backdrop-blur-md dark:bg-black/92 sm:p-8 animate-fade-in"
    >
      {/* Top quiet header */}
      <div
        className="flex items-center justify-between gap-4 font-mono text-xs text-white/75"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          {total > 1 && (
            <span className="tabular-nums text-[#FF2DC8] dark:text-[#FF6B2B] shrink-0">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          )}
          <span className="truncate">{active.caption ?? active.alt}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo viewer"
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-[#FF2DC8] hover:text-[#FF2DC8] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Centered unobstructed photo */}
      <div
        className="relative my-auto flex flex-1 items-center justify-center py-4 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((index - 1 + total) % total)}
            aria-label="Previous photo"
            className="absolute left-0 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-[#FF2DC8] hover:text-[#FF2DC8] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547] sm:left-2"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}

        <img
          src={active.src}
          alt={active.alt}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl animate-modal-rise"
        />

        {total > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((index + 1) % total)}
            aria-label="Next photo"
            className="absolute right-0 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-[#FF2DC8] hover:text-[#FF2DC8] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547] sm:right-2"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Bottom dot/label caption bar */}
      <div
        className="flex min-h-5 items-center justify-center font-mono text-[11px] text-white/55"
        onClick={(e) => e.stopPropagation()}
      >
        <span>{total > 1 ? 'Use arrow keys to browse · ESC to close' : 'Press ESC to close'}</span>
      </div>
    </div>
  );
}
