import { memo, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { NavItem } from './LiquidNav';

interface ArcherySightlineProps {
  items: NavItem[];
  activeId: string;
  onSelect: (item: NavItem) => void;
  onScrub?: (scrollTop: number) => void;
}

const TRACK_HEIGHT = 276;

/**
 * Custom desktop vertical scrollbar inspired by a recurve archery sightline:
 * a thin hairline progress rail with real section ticks and a draggable
 * archery arrow thumb that points down when scrolling down and flips up when scrolling up.
 */
export const ArcherySightline = memo(function ArcherySightline({
  items,
  activeId,
  onSelect,
  onScrub,
}: ArcherySightlineProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const dragStartYRef = useRef(0);
  const pendingTickItemRef = useRef<NavItem | null>(null);
  const lastScrollYRef = useRef(0);
  const onScrubRef = useRef(onScrub);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onScrubRef.current = onScrub;
    onSelectRef.current = onSelect;
  }, [onScrub, onSelect]);

  const tickMarkRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const tickLabelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const ticksRef = useRef<{ id: string; label: string; ratio: number }[]>([]);

  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [overDarkFooter, setOverDarkFooter] = useState(false);
  const [scrollDir, setScrollDir] = useState<'down' | 'up'>('down');
  const [ticks, setTicks] = useState<{ id: string; label: string; ratio: number }[]>([]);

  useEffect(() => {
    ticksRef.current = ticks;
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const ratio = window.scrollY / maxScroll;
    const liveTicks = ticks;
    for (let i = 0; i < liveTicks.length; i++) {
      const tick = liveTicks[i];
      const signed = tick.ratio - ratio;
      const proximity = Math.max(0, 1 - Math.abs(signed) / 0.42);
      const depthCurve = proximity * proximity * (3 - 2 * proximity);
      const mark = tickMarkRefs.current[tick.id];
      if (mark) {
        mark.style.transform = `perspective(260px) translate3d(${(-depthCurve * 3.5).toFixed(
          2
        )}px, 0, ${(depthCurve * 18).toFixed(1)}px) rotateY(${(signed * -22).toFixed(
          1
        )}deg) scale(${(0.72 + depthCurve * 1.12).toFixed(3)}, ${(0.85 + depthCurve * 0.55).toFixed(3)})`;
        mark.style.opacity = (0.34 + depthCurve * 0.66).toFixed(3);
      }
      const label = tickLabelRefs.current[tick.id];
      if (label) {
        label.style.transform = `translate3d(${(-depthCurve * 5).toFixed(1)}px, 0, 0) scale(${(
          0.88 +
          depthCurve * 0.16
        ).toFixed(3)})`;
      }
    }
  }, [ticks]);

  const applyRatio = useCallback((ratio: number) => {
    const clamped = Math.min(Math.max(ratio, 0), 1);
    const y = clamped * TRACK_HEIGHT;
    if (progressLineRef.current) {
      progressLineRef.current.style.transform = `scaleY(${clamped.toFixed(4)})`;
    }
    if (thumbRef.current) {
      thumbRef.current.style.transform = `translate3d(-50%, ${y.toFixed(2)}px, 0)`;
    }
    if (pctRef.current) {
      pctRef.current.textContent = `${String(Math.round(clamped * 100)).padStart(2, '0')}%`;
    }
    if (railRef.current) {
      railRef.current.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
    }

    // 3D perspective depth dial: ticks near the arrow project forward; distant ticks recede
    const liveTicks = ticksRef.current;
    for (let i = 0; i < liveTicks.length; i++) {
      const tick = liveTicks[i];
      const signed = tick.ratio - clamped;
      const dist = Math.abs(signed);
      const proximity = Math.max(0, 1 - dist / 0.42);
      const depthCurve = proximity * proximity * (3 - 2 * proximity); // smoothstep

      const mark = tickMarkRefs.current[tick.id];
      if (mark) {
        const scaleX = 0.72 + depthCurve * 1.12;
        const scaleY = 0.85 + depthCurve * 0.55;
        const xPull = -depthCurve * 3.5;
        const rotY = signed * -22;
        const opacity = 0.34 + depthCurve * 0.66;
        mark.style.transform = `perspective(260px) translate3d(${xPull.toFixed(
          2
        )}px, 0, ${(depthCurve * 18).toFixed(1)}px) rotateY(${rotY.toFixed(
          1
        )}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
        mark.style.opacity = opacity.toFixed(3);
      }

      const label = tickLabelRefs.current[tick.id];
      if (label) {
        const lScale = 0.88 + depthCurve * 0.16;
        const lShift = -depthCurve * 5;
        label.style.transform = `translate3d(${lShift.toFixed(1)}px, 0, 0) scale(${lScale.toFixed(3)})`;
      }
    }
  }, []);

  const computeTicks = useCallback(() => {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const nextTicks = items.map((item) => {
      if (item.id === 'home') return { id: item.id, label: item.label, ratio: 0 };
      if (item.id === 'contact') return { id: item.id, label: item.label, ratio: 1 };
      const el = document.getElementById(item.id);
      if (!el) return { id: item.id, label: item.label, ratio: 0 };
      const top = el.getBoundingClientRect().top + window.scrollY;
      return {
        id: item.id,
        label: item.label,
        ratio: Math.min(Math.max(top / maxScroll, 0.04), 0.96),
      };
    });
    setTicks((prev) => {
      if (
        prev.length === nextTicks.length &&
        prev.every(
          (t, i) =>
            t.id === nextTicks[i].id &&
            t.label === nextTicks[i].label &&
            Math.abs(t.ratio - nextTicks[i].ratio) < 0.002
        )
      ) {
        return prev;
      }
      return nextTicks;
    });
  }, [items]);

  useEffect(() => {
    let rafId = 0;
    let needsTicks = false;

    const update = () => {
      if (window.innerWidth < 1024) {
        rafId = 0;
        return;
      }
      if (needsTicks) {
        needsTicks = false;
        computeTicks();
      }

      const scrollTop = window.scrollY;
      const delta = scrollTop - lastScrollYRef.current;
      if (delta > 1.2) {
        setScrollDir('down');
        lastScrollYRef.current = scrollTop;
      } else if (delta < -1.2) {
        setScrollDir('up');
        lastScrollYRef.current = scrollTop;
      }

      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      applyRatio(scrollTop / maxScroll);

      // Flip contrast cleanly when the dark warp tunnel or LiftOffFooter rises behind the right rail
      const railMidY = window.innerHeight * 0.5;
      const mainEl = document.getElementById('top');
      const warp = document.getElementById('process');
      const overFooter = mainEl ? mainEl.getBoundingClientRect().bottom < railMidY : false;
      const overWarp =
        warp && warp.getAttribute('data-immersive-dark') === 'true'
          ? (() => {
              const r = warp.getBoundingClientRect();
              return r.top < railMidY && r.bottom > railMidY;
            })()
          : false;
      setOverDarkFooter(overFooter || overWarp);
      rafId = 0;
    };

    const schedule = (recomputeTicks = false) => {
      if (window.innerWidth < 1024) return;
      if (recomputeTicks) needsTicks = true;
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    const onResize = () => schedule(true);
    const onScroll = () => schedule(false);

    if (window.innerWidth >= 1024) {
      computeTicks();
      update();
    }

    const ro = new ResizeObserver(() => {
      schedule(true);
    });
    ro.observe(document.documentElement);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [applyRatio, computeTicks]);

  const scrubToClientY = useCallback(
    (clientY: number) => {
      const rail = railRef.current;
      if (!rail) return;
      const rect = rail.getBoundingClientRect();
      const ratio = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1);
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
      const nextTop = ratio * maxScroll;
      const delta = nextTop - lastScrollYRef.current;
      if (delta > 1.2) setScrollDir('down');
      else if (delta < -1.2) setScrollDir('up');
      lastScrollYRef.current = nextTop;
      applyRatio(ratio);
      if (onScrubRef.current) {
        onScrubRef.current(nextTop);
      } else {
        window.scrollTo({ top: nextTop, behavior: 'auto' });
      }
    },
    [applyRatio]
  );

  // Global window pointer listeners guarantee silky scrubbing even if pointer leaves the rail sideways
  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      if (Math.abs(e.clientY - dragStartYRef.current) > 4) {
        hasDraggedRef.current = true;
      }
      e.preventDefault();
      scrubToClientY(e.clientY);
    };

    const onWindowPointerUp = () => {
      if (!isDraggingRef.current) return;
      const didDrag = hasDraggedRef.current;
      const pendingTick = pendingTickItemRef.current;
      isDraggingRef.current = false;
      hasDraggedRef.current = false;
      pendingTickItemRef.current = null;
      setIsDragging(false);
      document.body.style.userSelect = '';

      if (!didDrag && pendingTick) {
        onSelectRef.current(pendingTick);
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    window.addEventListener('blur', onWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
      window.removeEventListener('blur', onWindowPointerUp);
      document.body.style.userSelect = '';
    };
  }, [scrubToClientY]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    const tickBtn = (e.target as HTMLElement).closest('button[data-sight-tick]') as HTMLButtonElement | null;
    if (tickBtn) {
      const tickId = tickBtn.getAttribute('data-sight-tick-id');
      pendingTickItemRef.current = items.find((item) => item.id === tickId) ?? null;
    } else {
      pendingTickItemRef.current = null;
    }

    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    dragStartYRef.current = e.clientY;
    setIsDragging(true);
    document.body.style.userSelect = 'none';

    if (!tickBtn) {
      scrubToClientY(e.clientY);
    }
  };

  const showLabels = isHovered || isDragging;

  // Color tokens automatically adapt when gliding over the dark LiftOffFooter in light mode
  const railBg = overDarkFooter ? 'bg-white/18' : 'bg-black/14 dark:bg-white/16';
  const fillBg = overDarkFooter ? 'bg-[#FF2DC8] dark:bg-[#E0240A]' : 'bg-[#E000A8] dark:bg-[#E0240A]';
  const labelColor = overDarkFooter
    ? 'text-[#F4ECE2]/75'
    : 'text-black/58 dark:text-white/62';
  const activeLabelColor = overDarkFooter
    ? 'text-[#FF2DC8] dark:text-[#FF6B2B]'
    : 'text-[#B80088] dark:text-[#FF6B2B]';
  const tickInactiveBg = overDarkFooter ? 'bg-white/30' : 'bg-black/22 dark:bg-white/26';
  const shaftStroke = overDarkFooter
    ? 'stroke-[#F4ECE2]'
    : 'stroke-[#0B0A0C] dark:stroke-[#F3F2EE]';
  const fletchingStroke = overDarkFooter
    ? 'stroke-[#F4ECE2]/78'
    : 'stroke-[#0B0A0C]/70 dark:stroke-[#F3F2EE]/75';
  const arrowheadFill = overDarkFooter
    ? 'fill-[#FF2DC8] dark:fill-[#F46E10]'
    : 'fill-[#E000A8] dark:fill-[#F46E10]';
  const haloBg = overDarkFooter
    ? 'bg-[#0B0A0C]/80 border-white/15'
    : 'bg-[#F4ECE2]/92 border-black/10 dark:bg-[#0A0808]/92 dark:border-white/12';

  return (
    <aside
      aria-label="Page scroll sightline"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="fixed top-1/2 right-4 z-[60] hidden -translate-y-1/2 flex-col items-center select-none lg:flex xl:right-6"
    >
      {/* Live tabular percentage readout above the sightline */}
      <span
        ref={pctRef}
        className={`mb-2 font-mono text-[10px] font-medium tabular-nums transition-[opacity,transform,color] duration-200 ${
          overDarkFooter
            ? 'text-[#FF2DC8] dark:text-[#FF6B2B]'
            : 'text-[#B80088] dark:text-[#FF6B2B]'
        } ${showLabels ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'}`}
      >
        00%
      </span>

      {/* Top tiny cap marker */}
      <span
        aria-hidden="true"
        className={`mb-2 h-px w-2.5 transition-colors duration-300 ${tickInactiveBg}`}
      />

      {/* Interactive vertical sightline track */}
      <div
        ref={railRef}
        role="slider"
        aria-label="Scroll position"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        tabIndex={-1}
        onPointerDown={handlePointerDown}
        style={{ height: `${TRACK_HEIGHT}px` }}
        className={`group relative flex w-12 touch-none justify-center ${
          isDragging ? 'cursor-grabbing' : 'cursor-pointer'
        }`}
      >
        {/* Base vertical hairline */}
        <div
          aria-hidden="true"
          className={`pointer-events-none h-full w-[1.5px] rounded-full transition-colors duration-300 ${railBg}`}
        />

        {/* Active filled sightline */}
        <div
          ref={progressLineRef}
          aria-hidden="true"
          style={{ transform: 'scaleY(0)' }}
          className={`pointer-events-none absolute top-0 left-1/2 h-full w-[1.5px] -translate-x-1/2 origin-top rounded-full transition-colors duration-300 will-change-transform ${fillBg}`}
        />

        {/* Section calibration ticks */}
        {ticks.map((tick) => {
          const isCurrent = tick.id === activeId;
          const navItem = items.find((item) => item.id === tick.id);
          if (!navItem) return null;
          return (
            <button
              key={tick.id}
              type="button"
              data-sight-tick="true"
              data-sight-tick-id={tick.id}
              aria-label={`Scroll to ${tick.label}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(navItem);
                }
              }}
              style={{ top: `${(tick.ratio * TRACK_HEIGHT).toFixed(1)}px` }}
              className="group/tick absolute left-1/2 z-10 flex h-5 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center"
            >
              {/* Horizontal calibration mark with live 3D perspective depth scaling */}
              <span
                ref={(el) => {
                  tickMarkRefs.current[tick.id] = el;
                }}
                aria-hidden="true"
                className={`block h-[1.5px] rounded-full transition-[background-color] duration-200 will-change-[transform,opacity] ${
                  isCurrent
                    ? `w-3.5 ${fillBg}`
                    : showLabels
                      ? overDarkFooter
                        ? 'w-2.5 bg-white/38 group-hover/tick:bg-[#FF2DC8] dark:group-hover/tick:bg-[#F46E10]'
                        : 'w-2.5 bg-black/28 dark:bg-white/32 group-hover/tick:bg-[#E000A8] dark:group-hover/tick:bg-[#F46E10]'
                      : `w-2.5 ${tickInactiveBg}`
                }`}
              />

              {/* Hover section label tracking depth scale */}
              <span
                ref={(el) => {
                  tickLabelRefs.current[tick.id] = el;
                }}
                className={`pointer-events-none absolute right-10 origin-right font-mono text-[10px] tracking-[0.06em] uppercase whitespace-nowrap transition-[opacity,color] duration-200 will-change-transform ${
                  isCurrent ? activeLabelColor : labelColor
                } ${
                  showLabels
                    ? 'opacity-100 group-hover/tick:opacity-100'
                    : 'opacity-0'
                }`}
              >
                {tick.label}
              </span>
            </button>
          );
        })}

        {/* Rotatable archery arrow thumb — directly grabbable handle sitting above ticks */}
        <div
          ref={thumbRef}
          style={{ transform: 'translate3d(-50%, 0, 0)' }}
          className={`absolute top-0 left-1/2 z-20 -mt-[22px] flex items-center justify-center will-change-transform ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className={`flex h-11 w-[24px] items-center justify-center rounded-full border backdrop-blur-md transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${haloBg} ${
              isDragging
                ? 'scale-115 shadow-lg'
                : isHovered
                  ? 'scale-105 shadow-md'
                  : 'scale-100 shadow-sm'
            }`}
          >
            <svg
              viewBox="0 0 20 38"
              className="h-[34px] w-[18px] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
              style={{ transform: scrollDir === 'up' ? 'rotate(180deg)' : 'rotate(0deg)' }}
              fill="none"
              aria-hidden="true"
            >
              {/* Fletching vanes (tail) */}
              <path
                d="M10 9.5L5.2 4.5M10 9.5L14.8 4.5M10 13.5L6.2 9.5M10 13.5L13.8 9.5"
                strokeWidth="1.4"
                strokeLinecap="round"
                className={`transition-colors duration-300 ${fletchingStroke}`}
              />
              {/* Arrow shaft */}
              <line
                x1="10"
                y1="4"
                x2="10"
                y2="27"
                strokeWidth="1.75"
                strokeLinecap="round"
                className={`transition-colors duration-300 ${shaftStroke}`}
              />
              {/* Sharp broadhead tip pointing down */}
              <path
                d="M10 35L4.8 25.5L10 27.6L15.2 25.5L10 35Z"
                className={`transition-colors duration-300 ${arrowheadFill}`}
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom tiny cap marker */}
      <span
        aria-hidden="true"
        className={`mt-2 h-px w-2 transition-colors duration-300 ${tickInactiveBg}`}
      />
    </aside>
  );
});
