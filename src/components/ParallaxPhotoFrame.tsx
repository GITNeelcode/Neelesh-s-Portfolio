import { useEffect, useRef, useState } from 'react';
import { Expand } from 'lucide-react';
import type { PhotoItem } from '../data/portfolioData';

interface ParallaxPhotoFrameProps {
  photo: PhotoItem;
  onOpen?: () => void;
  className?: string;
  aspectClass?: string;
  parallaxStrength?: number;
  showCaption?: boolean;
}

/**
 * Clean rounded photograph frame with continuous scroll-linked vertical
 * parallax, gentle hover zoom, focal-point control, lightbox trigger, and
 * resilient fallback UI if an image fails to load.
 */
export function ParallaxPhotoFrame({
  photo,
  onOpen,
  className = '',
  aspectClass,
  parallaxStrength = 26,
  showCaption = true,
}: ParallaxPhotoFrameProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLImageElement | null>(null);
  const [errored, setErrored] = useState(false);

  const resolvedAspect =
    aspectClass ??
    (photo.aspect === 'landscape'
      ? 'aspect-[4/3]'
      : photo.aspect === 'square'
        ? 'aspect-square'
        : 'aspect-[4/5]');

  const objectPosition = photo.focalPoint === 'center' ? 'object-center' : 'object-top';

  useEffect(() => {
    setErrored(false);
  }, [photo.src]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.innerWidth < 768 || errored) {
      if (mediaRef.current) {
        mediaRef.current.style.transform = '';
      }
      return;
    }

    let rafId = 0;

    const update = () => {
      const frame = frameRef.current;
      const media = mediaRef.current;
      if (!frame || !media) {
        rafId = 0;
        return;
      }
      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = vh + rect.height;
      const progress = Math.min(Math.max((vh - rect.top) / total, 0), 1);
      const centered = (progress - 0.5) * 2; // -1 .. +1
      const safeStrength = Math.min(parallaxStrength, rect.height * 0.033);
      const yOffset = centered * safeStrength;
      const scale = 1.09 - Math.abs(centered) * 0.02;
      media.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      rafId = 0;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [parallaxStrength, errored]);

  const interactive = Boolean(onOpen) && !errored;

  return (
    <figure className={`flex flex-col ${className}`}>
      <div
        ref={frameRef}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? `Open photo: ${photo.alt}` : undefined}
        onClick={interactive ? onOpen : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen?.();
                }
              }
            : undefined
        }
        className={`group relative ${resolvedAspect} w-full overflow-hidden rounded-xl border border-black/10 bg-[#ECE2D6] transition-colors duration-300 dark:border-white/10 dark:bg-[#1A1312] ${
          interactive
            ? 'cursor-pointer hover:border-[#E000A8]/60 dark:hover:border-[#F46E10]/60 focus-visible:outline-[#B80088] dark:focus-visible:outline-[#FF6B2B]'
            : ''
        }`}
      >
        {errored ? (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <svg viewBox="0 0 48 48" className="h-10 w-10 opacity-70" fill="none" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r="19"
                className="stroke-black/25 dark:stroke-white/25"
                strokeWidth="1.5"
              />
              <circle
                cx="24"
                cy="24"
                r="11"
                className="stroke-black/45 dark:stroke-white/45"
                strokeWidth="1.5"
              />
              <circle cx="24" cy="24" r="4" className="fill-[#E000A8] dark:fill-[#F46E10]" />
            </svg>
            <p className="mt-3 max-w-[24ch] font-mono text-[11px] text-black/55 dark:text-white/55">
              {photo.caption ?? photo.alt}
            </p>
          </div>
        ) : (
          <>
            <img
              ref={mediaRef}
              src={photo.src}
              alt={photo.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setErrored(true)}
              style={photo.objectPosition ? { objectPosition: photo.objectPosition } : undefined}
              className={`h-full w-full object-cover ${
                photo.objectPosition ? '' : objectPosition
              } transition-[filter] duration-300 md:will-change-transform`}
            />

            {interactive && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white opacity-0 transition-[opacity,transform] duration-200 group-hover:scale-105 group-hover:opacity-100 group-focus-visible:opacity-100 md:bg-black/55 md:backdrop-blur-md"
              >
                <Expand className="h-3.5 w-3.5" />
              </span>
            )}
          </>
        )}
      </div>

      {showCaption && photo.caption && (
        <figcaption className="mt-2.5 font-mono text-[11px] tracking-wide text-black/55 dark:text-white/55">
          {photo.caption}
        </figcaption>
      )}
    </figure>
  );
}
