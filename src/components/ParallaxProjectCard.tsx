import { useEffect, useRef } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { ProjectItem } from '../data/portfolioData';
import { ProjectArtwork } from './ProjectArtwork';

interface ParallaxProjectCardProps {
  project: ProjectItem;
  isSaved: boolean;
  onOpen: (project: ProjectItem) => void;
  onToggleSave: (id: string) => void;
  parallaxStrength?: number;
  aspectClass?: string;
  /** Alternating left/right scroll glide index so cards feel like curated prints settling in. */
  orderIndex?: number;
}

/**
 * Editorial showcase card with alternating scroll-linked lateral drift, subtle 3D pitch/roll
 * that flattens seamlessly at viewport center, and inner counter-parallax artwork.
 */
export function ParallaxProjectCard({
  project,
  isSaved,
  onOpen,
  onToggleSave,
  parallaxStrength = 48,
  aspectClass = 'aspect-[16/10]',
  orderIndex = 0,
}: ParallaxProjectCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.innerWidth < 768) return;

    let rafId = 0;
    const dir = orderIndex % 2 === 0 ? -1 : 1;

    const update = () => {
      const card = cardRef.current;
      const media = mediaRef.current;
      if (!card || !media) return;

      const rect = card.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = vh + rect.height;
      const progress = Math.min(Math.max((vh - rect.top) / total, 0), 1);
      const centered = (progress - 0.5) * 2; // -1 below -> 0 center -> +1 above

      // Inner artwork glides opposite the scroll + subtle breathing zoom
      const yOffset = centered * parallaxStrength;
      const xMedia = centered * dir * -10;
      const scale = 1.13 - Math.abs(centered) * 0.04;
      media.style.transform = `translate3d(${xMedia.toFixed(2)}px, ${yOffset.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

      // Card settles flat from opposing lateral angle and gentle 3D perspective pitch
      const cardCenter = rect.top + rect.height / 2;
      const distNorm = (cardCenter - vh * 0.5) / (vh * 0.68);
      const clamped = Math.max(-1.15, Math.min(1.15, distNorm));
      const belowFactor = Math.max(0, clamped); // >0 below center, 0 once arrived
      const aboveFactor = Math.max(0, -clamped);

      const rotateX = clamped >= 0 ? Math.pow(clamped, 1.15) * 16 : clamped * 5;
      const rotateZ = dir * belowFactor * 1.9 - dir * aboveFactor * 0.6;
      const xShift = dir * belowFactor * 28;
      const zShift = -belowFactor * 82 - aboveFactor * 36;
      const cardScale = 1 - belowFactor * 0.055 - aboveFactor * 0.022;
      const entry = Math.min(Math.max(progress * 2.5, 0), 1);
      const eased = 1 - Math.pow(1 - entry, 3);
      const cardShift = (1 - eased) * 32;
      const cardOpacity = 0.28 + eased * 0.72;

      if (window.innerWidth < 768) {
        card.style.transform = `translate3d(0, ${cardShift.toFixed(2)}px, 0) scale(${(
          0.96 +
          eased * 0.04
        ).toFixed(4)})`;
      } else {
        card.style.transform = `translate3d(${xShift.toFixed(2)}px, ${cardShift.toFixed(
          2
        )}px, ${zShift.toFixed(1)}px) rotateX(${rotateX.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(
          2
        )}deg) scale(${cardScale.toFixed(4)})`;
      }
      card.style.opacity = cardOpacity.toFixed(3);
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          update();
          rafId = 0;
        });
      }
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [parallaxStrength, orderIndex]);

  return (
    <div style={{ perspective: '1400px' }}>
      <article
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onOpen(project)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(project);
          }
        }}
        style={{ transformOrigin: 'center bottom', transformStyle: 'preserve-3d' }}
        className="dotted-frame group cursor-pointer rounded-xl p-1 md:will-change-transform"
      >
        <div
          className={`relative ${aspectClass} w-full overflow-hidden rounded-xl border border-black/10 bg-[#ECE2D6] dark:border-white/10 dark:bg-[#140F0E]`}
        >
          <div ref={mediaRef} className="h-full w-full md:will-change-transform">
            <ProjectArtwork project={project} />
          </div>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-4 px-1">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#0B0A0C] transition-colors group-hover:text-[#B80088] dark:text-[#F0EFEF] dark:group-hover:text-[#FF8547] sm:text-xl truncate">
              <span className="font-mono text-xs tabular-nums text-[#B80088] dark:text-[#FF6B2B]">
                {project.index}
              </span>
              <span className="truncate">{project.title}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 opacity-0 transition-[opacity,transform] duration-200 group-hover:opacity-100 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </h3>
            <p className="mt-0.5 text-xs text-black/55 dark:text-white/55 truncate">
              {project.category} · {project.status}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open live site for ${project.title}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[#B80088] transition-opacity hover:opacity-75 dark:text-[#FF6B2B]"
              >
                <span>Live</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              aria-label={isSaved ? `Remove ${project.title} from saved` : `Save ${project.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(project.id);
              }}
              className={`cursor-pointer p-1 transition-colors ${
                isSaved
                  ? 'text-[#B80088] dark:text-[#FF6B2B]'
                  : 'text-black/55 hover:text-[#0B0A0C] dark:text-white/55 dark:hover:text-[#F0EFEF]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            <span className="font-mono text-sm tabular-nums text-black/60 dark:text-white/60">
              {project.year}
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
