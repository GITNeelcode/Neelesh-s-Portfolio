import { useEffect, useRef, type ReactNode } from 'react';

interface DepthStageProps {
  children: ReactNode;
  className?: string;
  /** Subtle extra Z-axis pitch strength in degrees (default 5.5). */
  tiltDeg?: number;
  /** How far the stage scales back while receding out of view (default 0.055). */
  recedeScale?: number;
  /** Optional dark-theater shadow veil tint when receding into dark sections (e.g. warp tunnel). */
  darkExitVeil?: boolean;
}

/**
 * Sticky-safe 3D Z-axis camera-stack wrapper.
 * Keeps content razor-flat (rotateX 0, scale 1, opacity 1) across the reading zone,
 * smoothly pushing forward on entrance and receding backward beneath a light shadow veil
 * on exit — using strictly compositor-only transforms with zero per-frame React re-renders.
 */
export function DepthStage({
  children,
  className = '',
  tiltDeg = 5.5,
  recedeScale = 0.055,
  darkExitVeil = false,
}: DepthStageProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.innerWidth < 768) return;

    let rafId = 0;

    const update = () => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) {
        rafId = 0;
        return;
      }

      const rect = outer.getBoundingClientRect();
      const vh = window.innerHeight || 1;

      // Enter curve: 0 while top sits below viewport -> 1 once top passes ~32% up viewport
      const enterRaw = (vh - rect.top) / (vh * 0.72);
      const enter = Math.min(Math.max(enterRaw, 0), 1);
      const enterEase = 1 - Math.pow(1 - enter, 2.8);
      const enterInv = 1 - enterEase; // 1 arriving -> 0 settled flat

      // Exit curve: 0 while bottom sits below viewport -> 1 once bottom approaches top edge
      const exitRaw = (vh * 0.9 - rect.bottom) / (vh * 0.85);
      const exit = Math.min(Math.max(exitRaw, 0), 1);
      const exitEase = exit * exit * (3 - 2 * exit); // smoothstep

      const rotX = enterInv * tiltDeg - exitEase * (tiltDeg * 0.85);
      const scale = 1 - enterInv * 0.042 - exitEase * recedeScale;
      const yShift = enterInv * 36 - exitEase * 24;
      const zShift = -enterInv * 70 - exitEase * 90;

      const origin = exitEase > 0.01 ? 'center bottom' : 'center top';
      inner.style.transformOrigin = origin;
      if (window.innerWidth < 768) {
        inner.style.transform = `translate3d(0, ${(enterInv * 20 - exitEase * 14).toFixed(
          2
        )}px, 0) scale(${(1 - enterInv * 0.02 - exitEase * 0.025).toFixed(4)})`;
      } else {
        inner.style.transform = `perspective(1550px) translate3d(0, ${yShift.toFixed(
          2
        )}px, ${zShift.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }

      if (veilRef.current) {
        const veilOpacity = exitEase * (darkExitVeil ? 0.56 : 0.24);
        veilRef.current.style.opacity = veilOpacity.toFixed(3);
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
  }, [tiltDeg, recedeScale, darkExitVeil]);

  return (
    <div ref={outerRef} className={`relative ${className}`}>
      <div ref={innerRef} className="md:will-change-transform">
        {children}
      </div>
      <div
        ref={veilRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className={`pointer-events-none absolute inset-0 z-20 ${
          darkExitVeil
            ? 'bg-gradient-to-b from-transparent via-[#0B090C]/65 to-[#0B090C] dark:via-[#050404]/70 dark:to-[#050404]'
            : 'bg-black/45 dark:bg-black/70'
        }`}
      />
    </div>
  );
}
