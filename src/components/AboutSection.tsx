import { memo, useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, ChevronDown, Expand } from 'lucide-react';
import {
  ABOUT_LENSES,
  ACADEMIC_TIMELINE,
  ARCHERY_HIGHLIGHTS,
  EXPLORING_GROUPS,
  LONG_TERM_GOALS,
  MARQUEE_ITEMS,
  PERSONAL_TRAITS,
  PORTFOLIO_PHOTOS,
  PROFILE,
  PROJECTS,
  TOOL_NOTES,
  TRAIT_NOTES,
  type PhotoItem,
  type ProjectItem,
} from '../data/portfolioData';
import { ParallaxPhotoFrame } from './ParallaxPhotoFrame';
import { Reveal } from './Reveal';
import { ScrollRevealText } from './ScrollRevealText';
import { AboutInteractiveBackdrop } from './AboutInteractiveBackdrop';

interface AboutSectionProps {
  projects?: ProjectItem[];
  onOpenProject: (project: ProjectItem) => void;
  onOpenLightbox: (items: PhotoItem[], index: number) => void;
}

/**
 * 3D pointer-tilt portrait card with cursor-following specular sheen,
 * safely clamped scroll parallax, and click-to-enlarge lightbox access.
 */
function InteractivePortraitCard({
  photo,
  onOpen,
}: {
  photo: PhotoItem;
  onOpen: () => void;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLImageElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [photo.src]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    if (reduced || isMobile || errored) {
      if (mediaRef.current) mediaRef.current.style.transform = '';
      return;
    }

    let rafId = 0;
    const updateScroll = () => {
      const frame = outerRef.current;
      const media = mediaRef.current;
      if (!frame || !media) {
        rafId = 0;
        return;
      }
      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = vh + rect.height;
      const progress = Math.min(Math.max((vh - rect.top) / total, 0), 1);
      const centered = (progress - 0.5) * 2;
      const safeStrength = Math.min(22, rect.height * 0.033);
      const yOffset = centered * safeStrength;
      const scale = 1.09 - Math.abs(centered) * 0.02;
      media.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      rafId = 0;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [errored]);

  const handlePointerMove = (e: MouseEvent<HTMLDivElement>) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tilt = tiltRef.current;
    if (reduced || !tilt) return;

    const rect = tilt.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width; // 0..1
    const ny = (e.clientY - rect.top) / rect.height; // 0..1
    const rotateY = (nx - 0.5) * 9;
    const rotateX = (0.5 - ny) * 8;

    tilt.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -3px, 0)`;

    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.background = `radial-gradient(360px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(255,255,255,0.28), rgba(224,0,168,0.12) 32%, transparent 68%)`;
    }
  };

  const handlePointerLeave = () => {
    if (tiltRef.current) {
      tiltRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <figure className="w-full max-w-[430px] xl:max-w-[480px] 2xl:max-w-[540px] lg:ml-auto">
      <div
        ref={outerRef}
        style={{ perspective: '1200px' }}
        onMouseMove={handlePointerMove}
        onMouseLeave={handlePointerLeave}
      >
        <div
          ref={tiltRef}
          role="button"
          tabIndex={0}
          aria-label={`Open photo: ${photo.alt}`}
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen();
            }
          }}
          style={{ transformStyle: 'preserve-3d' }}
          className="dotted-frame group relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-2xl border border-black/12 bg-[#ECE2D6] shadow-[0_24px_60px_-28px_rgba(11,10,12,0.28)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:will-change-transform hover:border-[#E000A8]/55 hover:shadow-[0_32px_70px_-26px_rgba(224,0,168,0.22)] dark:border-white/12 dark:bg-[#140F0E] dark:shadow-[0_28px_70px_-30px_rgba(0,0,0,0.85)] dark:hover:border-[#F46E10]/55 dark:hover:shadow-[0_32px_70px_-28px_rgba(244,110,16,0.16)]"
        >
          {errored ? (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
              <p className="font-mono text-xs text-black/55 dark:text-white/55">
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
                className="h-full w-full object-cover md:will-change-transform"
              />

              {/* Subtle bottom vignette strictly for legibility of expand hint on hover */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />

              {/* Cursor-following optical glare */}
              <div
                ref={glareRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden opacity-0 mix-blend-soft-light transition-opacity duration-300 md:block"
              />

              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between text-white opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 translate-y-1.5">
                <span className="font-mono text-[11px] tracking-wide">
                  Tap to view full frame
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/55 md:bg-black/45 md:backdrop-blur-md">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      <figcaption className="mt-3 flex items-center justify-between gap-4 px-1 font-mono text-[11px] tracking-wide text-black/55 dark:text-white/55">
        <span>{photo.caption}</span>
        <span className="text-[#B80088] dark:text-[#FF6B2B]">Portrait</span>
      </figcaption>
    </figure>
  );
}

/**
 * Interactive concentric archery target emblem whose inner rings subtly
 * track pointer offset inside the Archery card.
 */
function MagneticTarget({
  ring1Ref,
  ring2Ref,
  coreRef,
}: {
  ring1Ref: React.RefObject<SVGCircleElement | null>;
  ring2Ref: React.RefObject<SVGCircleElement | null>;
  coreRef: React.RefObject<SVGCircleElement | null>;
}) {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0 overflow-visible" fill="none" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="21"
        className="stroke-black/20 dark:stroke-white/20"
        strokeWidth="1.25"
      />
      <circle
        ref={ring1Ref}
        cx="24"
        cy="24"
        r="14"
        className="stroke-black/40 transition-transform duration-200 ease-out dark:stroke-white/40"
        strokeWidth="1.25"
        style={{ transformOrigin: 'center' }}
      />
      <circle
        ref={ring2Ref}
        cx="24"
        cy="24"
        r="7.5"
        className="stroke-[#B80088]/70 transition-transform duration-200 ease-out dark:stroke-[#F46E10]/70"
        strokeWidth="1.25"
        style={{ transformOrigin: 'center' }}
      />
      <circle
        ref={coreRef}
        cx="24"
        cy="24"
        r="3.2"
        className="fill-[#E000A8] transition-transform duration-150 ease-out dark:fill-[#F46E10]"
        style={{ transformOrigin: 'center' }}
      />
    </svg>
  );
}

const EXPLORING_CATEGORIES = ['All', ...EXPLORING_GROUPS.map((g) => g.group)];

export const AboutSection = memo(function AboutSection({
  projects = PROJECTS,
  onOpenProject,
  onOpenLightbox,
}: AboutSectionProps) {
  const [activeLens, setActiveLens] = useState<'snapshot' | 'mindset' | 'beyond'>('snapshot');
  const [activeTrait, setActiveTrait] = useState<string>(PERSONAL_TRAITS[0]);
  const [openTimelineIdx, setOpenTimelineIdx] = useState<number>(0);
  const [activeToolGroup, setActiveToolGroup] = useState<string>('All');
  const [activeTool, setActiveTool] = useState<string>('Agentic AI');
  const [hoveredArcheryIdx, setHoveredArcheryIdx] = useState<number | null>(null);
  const targetRing1Ref = useRef<SVGCircleElement | null>(null);
  const targetRing2Ref = useRef<SVGCircleElement | null>(null);
  const targetCoreRef = useRef<SVGCircleElement | null>(null);

  const timelineTrackRef = useRef<HTMLDivElement | null>(null);
  const timelineLineRef = useRef<HTMLDivElement | null>(null);

  // Scroll-scrubbed vertical progress line on the academic timeline
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (timelineLineRef.current) timelineLineRef.current.style.transform = 'scaleY(1)';
      return;
    }

    let rafId = 0;
    const updateLine = () => {
      const track = timelineTrackRef.current;
      const line = timelineLineRef.current;
      if (!track || !line) {
        rafId = 0;
        return;
      }
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const start = vh * 0.82;
      const end = vh * 0.28;
      const denom = rect.height + (start - end);
      const progress = Math.min(Math.max((start - rect.top) / Math.max(denom, 1), 0.12), 1);
      line.style.transform = `scaleY(${progress.toFixed(4)})`;
      rafId = 0;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateLine);
    };

    updateLine();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const currentLens = ABOUT_LENSES.find((l) => l.id === activeLens) ?? ABOUT_LENSES[0];

  const handleSheenMove = (e: MouseEvent<HTMLElement>, trackTarget = false) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}px`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}px`);
    e.currentTarget.style.setProperty('--sheen-o', '1');

    if (trackTarget) {
      const tx = Math.max(-1, Math.min(1, (x / rect.width - 0.5) * 2));
      const ty = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2));
      if (targetRing1Ref.current) {
        targetRing1Ref.current.style.transform = `translate3d(${(tx * 2.5).toFixed(2)}px, ${(ty * 2.5).toFixed(2)}px, 0)`;
      }
      if (targetRing2Ref.current) {
        targetRing2Ref.current.style.transform = `translate3d(${(tx * 4.5).toFixed(2)}px, ${(ty * 4.5).toFixed(2)}px, 0)`;
      }
      if (targetCoreRef.current) {
        targetCoreRef.current.style.transform = `translate3d(${(tx * 6.5).toFixed(2)}px, ${(ty * 6.5).toFixed(2)}px, 0)`;
      }
    }
  };

  const handleSheenLeave = (e: MouseEvent<HTMLElement>, resetTarget = false) => {
    e.currentTarget.style.setProperty('--sheen-o', '0');
    if (resetTarget) {
      if (targetRing1Ref.current) targetRing1Ref.current.style.transform = '';
      if (targetRing2Ref.current) targetRing2Ref.current.style.transform = '';
      if (targetCoreRef.current) targetCoreRef.current.style.transform = '';
    }
  };

  const visibleToolGroups =
    activeToolGroup === 'All'
      ? EXPLORING_GROUPS
      : EXPLORING_GROUPS.filter((g) => g.group === activeToolGroup);

  const activeToolParent =
    EXPLORING_GROUPS.find((g) => g.items.includes(activeTool))?.group ?? 'Currently Exploring';

  const lensTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleLensKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % ABOUT_LENSES.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + ABOUT_LENSES.length) % ABOUT_LENSES.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ABOUT_LENSES.length - 1;
    if (next === -1) return;

    e.preventDefault();
    setActiveLens(ABOUT_LENSES[next].id);
    lensTabRefs.current[next]?.focus();
  };

  const aboutSectionRef = useRef<HTMLElement | null>(null);
  const aboutSheetInnerRef = useRef<HTMLDivElement | null>(null);
  const aboutVeilRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.innerWidth < 768) return;

    let rafId = 0;

    const update = () => {
      const section = aboutSectionRef.current;
      const inner = aboutSheetInnerRef.current;
      if (!section || !inner) {
        rafId = 0;
        return;
      }
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Enter: 0 as the rounded sheet edge rises from bottom -> 1 once settled flat in viewport
      const enter = Math.min(Math.max((vh - rect.top) / (vh * 0.8), 0), 1);
      const enterEase = 1 - Math.pow(1 - enter, 3);
      const enterInv = 1 - enterEase;

      // Exit: 0 while reading -> 1 as bottom of About recedes past viewport
      const exitRaw = (vh * 0.9 - rect.bottom) / (vh * 0.85);
      const exit = Math.min(Math.max(exitRaw, 0), 1);
      const exitEase = exit * exit * (3 - 2 * exit);

      const y = enterInv * 34 - exitEase * 22;
      const z = -enterInv * 58 - exitEase * 88;
      const rotX = enterInv * 4.2 - exitEase * 3.8;
      const scale = 1 - enterInv * 0.036 - exitEase * 0.048;

      inner.style.transformOrigin = exitEase > 0.01 ? 'center bottom' : 'center top';
      if (window.innerWidth < 768) {
        inner.style.transform = `translate3d(0, ${(enterInv * 20 - exitEase * 12).toFixed(
          2
        )}px, 0) scale(${(1 - enterInv * 0.02 - exitEase * 0.02).toFixed(4)})`;
      } else {
        inner.style.transform = `perspective(1550px) translate3d(0, ${y.toFixed(
          2
        )}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }

      if (aboutVeilRef.current) {
        aboutVeilRef.current.style.opacity = (exitEase * 0.28).toFixed(3);
      }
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
  }, []);

  return (
    <section
      id="about"
      ref={aboutSectionRef}
      className="relative z-10 scroll-mt-24 overflow-hidden rounded-t-[28px] border-t border-black/[0.08] bg-[#FFFBF6]/94 shadow-[0_-24px_70px_-24px_rgba(11,10,12,0.08)] transition-colors duration-300 dark:border-white/[0.12] dark:bg-[#1C1413]/94 dark:shadow-[0_-28px_80px_-20px_rgba(0,0,0,0.52)] md:rounded-t-[44px] md:bg-[#FFFBF6]/56 md:backdrop-blur-md md:dark:bg-[#1C1413]/48"
    >
      <AboutInteractiveBackdrop hostRef={aboutSectionRef} />

      <div
        ref={aboutVeilRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-20 rounded-t-[28px] bg-[#0B0A0C]/45 dark:bg-black/70 md:rounded-t-[44px]"
      />

      <div
        ref={aboutSheetInnerRef}
        className="relative z-10 mx-auto max-w-[1840px] origin-top px-6 py-24 md:px-10 md:py-32 md:will-change-transform lg:px-14 xl:px-20 2xl:px-24"
      >
        {/* Top Interactive Split: Kinetic Headline + Lenses + Interactive Portrait */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14 xl:gap-16">
          <div className="lg:col-span-7">
            <h2 className="text-[clamp(2.4rem,5.2vw,6.2rem)] font-bold leading-[0.98] tracking-[-0.035em] text-[#0B0A0C] text-balance dark:text-[#F0EFEF]">
              <ScrollRevealText text="Generalist by curiosity." delayMs={60} staggerMs={60} />
              <br />
              <ScrollRevealText
                text="Builder in progress."
                delayMs={220}
                staggerMs={65}
                wordClassName="font-serif italic font-normal text-[1.12em] leading-[0.92] text-[#E000A8] dark:text-[#FF6B2B]"
              />
            </h2>

            <Reveal delay={110} variant="curtain">
              {/* Clean editorial underline lens switcher */}
              <div
                role="tablist"
                aria-label="About perspectives"
                className="mt-10 flex flex-wrap items-center gap-7 border-b border-black/10 dark:border-white/10"
              >
                {ABOUT_LENSES.map((lens, idx) => {
                  const isActive = lens.id === activeLens;
                  return (
                    <button
                      key={lens.id}
                      ref={(el) => {
                        lensTabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveLens(lens.id)}
                      onKeyDown={(e) => handleLensKeyDown(e, idx)}
                      className={`group relative cursor-pointer pb-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'text-[#0B0A0C] dark:text-[#F0EFEF]'
                          : 'text-black/60 hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]'
                      }`}
                    >
                      <span>{lens.label}</span>
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 -bottom-px h-[2px] origin-left bg-[#E000A8] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:bg-[#E0240A] ${
                          isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Active lens narrative */}
              <div key={currentLens.id} className="animate-panel-rise mt-7 min-h-[144px]">
                <p className="max-w-[60ch] text-lg leading-relaxed text-black/78 dark:text-white/78 md:text-xl">
                  {currentLens.lead}
                </p>
                <p className="mt-4 font-mono text-xs tracking-wide text-[#B80088] dark:text-[#FF6B2B]">
                  {currentLens.caption}
                </p>
              </div>

              {/* Inline quick project link */}
              <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-black/62 dark:text-white/62">
                Currently featuring my Smart India Hackathon build in{' '}
                <button
                  type="button"
                  onClick={() => {
                    const target =
                      projects.find((p) => p.id === 'sih-legal-metrology') ?? projects[0];
                    if (target) onOpenProject(target);
                  }}
                  className="cursor-pointer font-medium text-[#0B0A0C] underline decoration-[#E000A8]/80 decoration-[1.5px] underline-offset-4 transition-colors hover:text-[#B80088] dark:text-[#F0EFEF] dark:decoration-[#E0240A]/80 dark:hover:text-[#FF8547]"
                >
                  Legal Metrology
                </button>{' '}
                — with more builds on the way as I keep learning and shipping.
              </p>

              {/* Unboxed interactive traits selector */}
              <div className="mt-8 border-t border-black/10 pt-5 dark:border-white/10">
                <div
                  role="group"
                  aria-label="Core traits"
                  className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-sm"
                >
                  {PERSONAL_TRAITS.map((trait, i) => {
                    const isActive = trait === activeTrait;
                    return (
                      <span key={trait} className="inline-flex items-center gap-2.5">
                        <button
                          type="button"
                          onMouseEnter={() => setActiveTrait(trait)}
                          onClick={() => setActiveTrait(trait)}
                          className={`cursor-pointer font-serif transition-colors duration-200 ${
                            isActive
                              ? 'italic font-medium text-[#B80088] dark:text-[#FF6B2B]'
                              : 'text-black/60 hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]'
                          }`}
                        >
                          {trait}
                        </button>
                        {i < PERSONAL_TRAITS.length - 1 && (
                          <span aria-hidden="true" className="text-black/22 dark:text-white/22">
                            ·
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
                <p
                  key={activeTrait}
                  className="animate-panel-rise mt-2.5 min-h-[20px] text-xs leading-relaxed text-black/62 dark:text-white/62"
                >
                  {TRAIT_NOTES[activeTrait]}
                </p>
              </div>

              {/* Clean editorial fact strip */}
              <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-black/10 pt-6 dark:border-white/10 sm:grid-cols-4">
                <div>
                  <dt className="font-mono text-[11px] text-black/60 dark:text-white/58">Home</dt>
                  <dd className="mt-1 text-sm font-medium text-[#0B0A0C] dark:text-[#F0EFEF]">
                    Kolkata, IN
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-black/60 dark:text-white/58">
                    University
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#0B0A0C] dark:text-[#F0EFEF]">
                    KIIT University
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-black/60 dark:text-white/58">
                    Graduation
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-[#0B0A0C] dark:text-[#F0EFEF]">
                    {PROFILE.graduationYear}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-black/60 dark:text-white/58">
                    Exploring
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#0B0A0C] dark:text-[#F0EFEF]">
                    AI &amp; Web
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>

          {PORTFOLIO_PHOTOS.portrait.length > 0 && (
            <Reveal delay={140} variant="scale" className="lg:col-span-5">
              <InteractivePortraitCard
                photo={PORTFOLIO_PHOTOS.portrait[0]}
                onOpen={() => onOpenLightbox(PORTFOLIO_PHOTOS.portrait, 0)}
              />
            </Reveal>
          )}
        </div>
      </div>

      {/* Seamless Editorial Marquee Ribbon (pauses softly on hover) */}
      <div
        aria-hidden="true"
        className="marquee-wrap relative z-10 overflow-hidden border-y border-black/[0.08] bg-[#FFFBF6]/85 py-4 dark:border-white/10 dark:bg-[#150F0E]/85 md:bg-[#FFFBF6]/40 md:backdrop-blur-sm md:dark:bg-[#150F0E]/40"
      >
        <div className="marquee-track items-center gap-10">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((phrase, idx) => (
            <span key={`${phrase}-${idx}`} className="inline-flex items-center gap-10 whitespace-nowrap">
              <span
                className={
                  idx % 2 === 0
                    ? 'font-serif text-lg italic text-[#0B0A0C]/80 dark:text-[#F0EFEF]/80 md:text-xl'
                    : 'font-mono text-xs tracking-wide text-[#B80088] dark:text-[#FF6B2B]'
                }
              >
                {phrase}
              </span>
              <span className="h-1 w-1 rounded-full bg-black/25 dark:bg-white/25" />
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-[1840px] px-6 pt-24 pb-16 md:px-10 md:pt-28 md:pb-20 lg:px-14 xl:px-20 2xl:px-24">
        {/* Interactive Academic Timeline + Archery Spotlight */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal variant="slide-right" className="lg:col-span-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs tracking-wide text-[#B80088] dark:text-[#FF6B2B]">
                  Academic Background
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF] sm:text-3xl">
                  Where I’m studying &amp; headed.
                </h3>
              </div>
              <span className="hidden font-mono text-[11px] text-black/60 dark:text-white/58 sm:inline">
                Click a stage to inspect
              </span>
            </div>

            {/* Scroll-lit vertical rail */}
            <div ref={timelineTrackRef} className="relative mt-9 pl-7 sm:pl-9">
              <div
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-[5px] w-px bg-black/12 dark:bg-white/12 sm:left-[7px]"
              />
              <div
                ref={timelineLineRef}
                aria-hidden="true"
                style={{ transform: 'scaleY(0.15)' }}
                className="absolute top-2 bottom-2 left-[5px] w-[1.5px] origin-top bg-[#E000A8] will-change-transform dark:bg-[#E0240A] sm:left-[7px]"
              />

              <div className="divide-y divide-black/10 dark:divide-white/10">
                {ACADEMIC_TIMELINE.map((entry, idx) => {
                  const isOpen = idx === openTimelineIdx;
                  return (
                    <div key={entry.title} className="relative py-5 first:pt-1">
                      {/* Rail node */}
                      <span
                        aria-hidden="true"
                        className={`absolute top-7 -left-7 h-3 w-3 rounded-full border-2 transition-[transform,background-color,border-color] duration-200 sm:-left-9 sm:h-[15px] sm:w-[15px] ${
                          isOpen
                            ? 'scale-110 border-[#E000A8] bg-[#E000A8] dark:border-[#F46E10] dark:bg-[#E0240A]'
                            : 'border-black/25 bg-[#ECE2D6] dark:border-white/30 dark:bg-[#0F0B0B]'
                        }`}
                      />

                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenTimelineIdx(idx)}
                        className="group flex w-full cursor-pointer items-start justify-between gap-4 text-left"
                      >
                        <div>
                          <span className="font-mono text-xs tabular-nums text-black/50 dark:text-white/50">
                            {entry.period}
                          </span>
                          <h4
                            className={`mt-1 text-lg font-semibold tracking-tight transition-colors sm:text-xl ${
                              isOpen
                                ? 'text-[#0B0A0C] dark:text-[#F0EFEF]'
                                : 'text-black/72 group-hover:text-[#0B0A0C] dark:text-white/70 dark:group-hover:text-[#F0EFEF]'
                            }`}
                          >
                            {entry.title}
                          </h4>
                          <p className="mt-0.5 text-sm font-medium text-[#B80088] dark:text-[#FF6B2B]">
                            {entry.institution}
                          </p>
                        </div>

                        <ChevronDown
                          className={`mt-2 h-4 w-4 shrink-0 text-black/60 transition-transform duration-300 dark:text-white/58 ${
                            isOpen ? 'rotate-180 text-[#B80088] dark:text-[#FF6B2B]' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="animate-panel-rise mt-3 max-w-[58ch] text-sm leading-relaxed text-black/68 dark:text-white/68">
                          {entry.detail}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>

          {/* Interactive Competitive Archery Card with sheen + magnetic target */}
          <Reveal delay={90} variant="slide-left" className="lg:col-span-5">
            <div
              onMouseMove={(e) => handleSheenMove(e, true)}
              onMouseLeave={(e) => handleSheenLeave(e, true)}
              className="sheen-card flex h-full flex-col justify-between rounded-2xl border border-black/10 bg-[#F4ECE2] p-7 shadow-[0_20px_50px_-30px_rgba(11,10,12,0.18)] transition-colors duration-300 hover:border-[#E000A8]/35 dark:border-white/10 dark:bg-[#140F0E] dark:shadow-none dark:hover:border-[#F46E10]/35 sm:p-8"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs tracking-wide text-[#B80088] dark:text-[#FF6B2B]">
                      Beyond Code
                    </p>
                    <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF]">
                      Competitive Archery
                    </h3>
                  </div>
                  <MagneticTarget
                    ring1Ref={targetRing1Ref}
                    ring2Ref={targetRing2Ref}
                    coreRef={targetCoreRef}
                  />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-black/68 dark:text-white/68">
                  Outside computer science, archery has taught me patience, focus, and steady
                  consistency under pressure.
                </p>

                {PORTFOLIO_PHOTOS.archery.length > 0 && (
                  <div className="mt-6">
                    {PORTFOLIO_PHOTOS.archery.length === 2 ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                          <div
                            onMouseEnter={() => setHoveredArcheryIdx(0)}
                            onMouseLeave={() => setHoveredArcheryIdx(null)}
                            className={`transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:col-span-7 ${
                              hoveredArcheryIdx === 1
                                ? 'opacity-70 scale-[0.985]'
                                : 'opacity-100 scale-100'
                            }`}
                          >
                            <ParallaxPhotoFrame
                              photo={PORTFOLIO_PHOTOS.archery[0]}
                              onOpen={() => onOpenLightbox(PORTFOLIO_PHOTOS.archery, 0)}
                              aspectClass="aspect-[4/3] sm:aspect-auto sm:h-[228px]"
                              parallaxStrength={16}
                              showCaption={false}
                            />
                          </div>
                          <div
                            onMouseEnter={() => setHoveredArcheryIdx(1)}
                            onMouseLeave={() => setHoveredArcheryIdx(null)}
                            className={`transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:col-span-5 ${
                              hoveredArcheryIdx === 0
                                ? 'opacity-70 scale-[0.985]'
                                : 'opacity-100 scale-100'
                            }`}
                          >
                            <ParallaxPhotoFrame
                              photo={PORTFOLIO_PHOTOS.archery[1]}
                              onOpen={() => onOpenLightbox(PORTFOLIO_PHOTOS.archery, 1)}
                              aspectClass="aspect-[4/5] sm:aspect-auto sm:h-[228px]"
                              parallaxStrength={22}
                              showCaption={false}
                            />
                          </div>
                        </div>
                        <p className="font-mono text-[11px] tracking-wide text-black/52 dark:text-white/50">
                          {hoveredArcheryIdx !== null
                            ? PORTFOLIO_PHOTOS.archery[hoveredArcheryIdx].caption
                            : 'CISCE Archery Nationals · Click either photo to enlarge'}
                        </p>
                      </div>
                    ) : (
                      <ParallaxPhotoFrame
                        photo={PORTFOLIO_PHOTOS.archery[0]}
                        onOpen={() => onOpenLightbox(PORTFOLIO_PHOTOS.archery, 0)}
                        aspectClass="aspect-[4/3]"
                        parallaxStrength={20}
                      />
                    )}
                  </div>
                )}

                <ul className="mt-6 space-y-2.5 border-t border-black/10 pt-5 text-sm text-[#1E1B1D] dark:border-white/10 dark:text-white/82">
                  {ARCHERY_HIGHLIGHTS.map((item) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-3 transition-transform duration-200 hover:translate-x-1"
                    >
                      <span
                        aria-hidden="true"
                        className="font-mono text-[11px] text-[#B80088] dark:text-[#FF6B2B]"
                      >
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-7 border-t border-black/10 pt-4 font-mono text-[11px] tracking-wide text-black/60 dark:border-white/10 dark:text-white/58">
                National 2nd Place · West Bengal &amp; North East
              </p>
            </div>
          </Reveal>
        </div>

        {/* Interactive Desk Workbench: Filterable honest exploration stack */}
        <Reveal delay={110} variant="scale">
          <div className="mt-24 border-t border-black/10 pt-16 dark:border-white/10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="font-mono text-xs tracking-wide text-[#B80088] dark:text-[#FF6B2B]">
                  Currently Exploring
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF] sm:text-3xl">
                  Tools &amp; concepts on my desk.
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-black/58 dark:text-white/58">
                  Click any item to see why it’s on my list — intentionally shared without inflated
                  skill percentages.
                </p>
              </div>

              {/* Interactive group filter */}
              <div
                role="tablist"
                aria-label="Filter tools by category"
                className="flex flex-wrap items-center gap-1 rounded-xl border border-black/10 bg-[#F4ECE2]/85 p-1 dark:border-white/10 dark:bg-[#140F0E]"
              >
                {EXPLORING_CATEGORIES.map((group) => {
                  const isActive = activeToolGroup === group;
                  return (
                    <button
                      key={group}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveToolGroup(group);
                        const match = EXPLORING_GROUPS.find((g) => g.group === group);
                        if (match && !match.items.includes(activeTool)) {
                          setActiveTool(match.items[0]);
                        }
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                        isActive
                          ? 'bg-[#E000A8] text-white shadow-sm dark:bg-[#E0240A] dark:text-white'
                          : 'text-black/62 hover:text-[#0B0A0C] dark:text-white/62 dark:hover:text-[#F0EFEF]'
                      }`}
                    >
                      {group === 'Web Development' ? 'Web' : group === 'Developer Tools' ? 'Tools' : group}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive inspection bar */}
            <div className="mt-8 rounded-2xl border border-black/10 bg-[#F4ECE2] px-6 py-5 transition-colors dark:border-white/10 dark:bg-[#140F0E] sm:px-7">
              <div
                key={activeTool}
                className="animate-panel-rise flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline sm:gap-8"
              >
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-serif text-xl italic text-[#B80088] dark:text-[#FF6B2B]">
                    {activeTool}
                  </span>
                  <span className="font-mono text-[11px] text-black/60 dark:text-white/58">
                    {activeToolParent}
                  </span>
                </div>
                <p className="max-w-xl text-sm leading-relaxed text-black/75 dark:text-white/75">
                  {TOOL_NOTES[activeTool] ?? 'Exploring this area through small hands-on experiments.'}
                </p>
              </div>
            </div>

            {/* Interactive group grid */}
            <div
              className={`mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 ${
                visibleToolGroups.length >= 4
                  ? 'lg:grid-cols-4'
                  : visibleToolGroups.length === 1
                    ? 'lg:grid-cols-1'
                    : 'lg:grid-cols-2'
              }`}
            >
              {visibleToolGroups.map((col) => (
                <div
                  key={col.group}
                  className="border-t border-black/12 pt-5 dark:border-white/12"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#0B0A0C] dark:text-[#F0EFEF]">
                      {col.group}
                    </h4>
                    <span className="font-mono text-[11px] text-[#B80088] dark:text-[#FF6B2B]">
                      {col.note}
                    </span>
                  </div>

                  <ul
                    className={`mt-4 ${
                      visibleToolGroups.length === 1
                        ? 'grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-3'
                        : 'space-y-1'
                    }`}
                  >
                    {col.items.map((item) => {
                      const isSelected = activeTool === item;
                      return (
                        <li key={item}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveTool(item)}
                            onFocus={() => setActiveTool(item)}
                            onClick={() => setActiveTool(item)}
                            className={`group flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-[background-color,color,transform] duration-200 ${
                              isSelected
                                ? 'bg-[#E000A8]/10 font-medium text-[#0B0A0C] translate-x-1 dark:bg-[#E0240A]/12 dark:text-[#F0EFEF]'
                                : 'text-black/68 hover:bg-black/[0.04] hover:text-[#0B0A0C] dark:text-white/68 dark:hover:bg-white/[0.05] dark:hover:text-[#F0EFEF]'
                            }`}
                          >
                            <span>{item}</span>
                            <ArrowUpRight
                              className={`h-3.5 w-3.5 shrink-0 transition-[opacity,transform] duration-200 ${
                                isSelected
                                  ? 'opacity-100 text-[#B80088] dark:text-[#FF6B2B]'
                                  : 'opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0'
                              }`}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Interactive Looking Ahead horizon list */}
        <Reveal delay={130} variant="curtain">
          <div className="mt-24 border-t border-black/10 pt-16 dark:border-white/10">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs tracking-wide text-[#B80088] dark:text-[#FF6B2B]">
                  Looking Ahead
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF] sm:text-3xl">
                  What I’m working toward.
                </h3>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-black/60 dark:text-white/58">
                05 priorities
              </span>
            </div>

            <div className="mt-8 divide-y divide-black/10 border-y border-black/10 dark:divide-white/10 dark:border-white/10">
              {LONG_TERM_GOALS.map((goal, i) => (
                <div
                  key={goal}
                  className="group relative flex items-baseline gap-5 py-5 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.025] sm:gap-8 sm:px-2"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-[#E000A8] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 dark:bg-[#E0240A]"
                  />
                  <span className="font-mono text-xs tabular-nums text-[#B80088] dark:text-[#FF6B2B]">
                    0{i + 1}
                  </span>
                  <p className="text-base leading-relaxed text-black/78 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1.5 group-hover:text-[#0B0A0C] dark:text-white/78 dark:group-hover:text-[#F0EFEF]">
                    {goal}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
});
