import { useEffect, useRef } from 'react';

interface AmbientFieldProps {
  isDark: boolean;
  contained?: boolean;
  paused?: boolean;
}

/**
 * Full-viewport interactive dot-lattice canvas that responds softly to both
 * pointer movement and live scroll velocity/offset for living-paper depth.
 */
export function AmbientField({ isDark, contained = false, paused = false }: AmbientFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const darkRef = useRef(isDark);
  const pausedRef = useRef(paused);
  const drawRef = useRef<((time: number) => void) | null>(null);
  const startRef = useRef<(() => void) | null>(null);
  const isTouchMobile =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia) &&
    window.matchMedia('(pointer: coarse)').matches &&
    window.innerWidth < 1024;

  useEffect(() => {
    if (isTouchMobile) return;
    darkRef.current = isDark;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || pausedRef.current) {
      drawRef.current?.(0);
    }
  }, [isDark, isTouchMobile]);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused && !isTouchMobile) {
      startRef.current?.();
    }
  }, [paused, isTouchMobile]);

  useEffect(() => {
    if (isTouchMobile) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const staticMode = reduced;
    const spacing = 42;
    const radius = 160;
    let width = 0;
    let height = 0;
    let rafId = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    const smooth = { x: -9999, y: -9999 };
    let lastScrollY = window.scrollY;
    let smoothVelocity = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!pointer.active) {
        smooth.x = e.clientX;
        smooth.y = e.clientY;
        pointer.active = true;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const handleLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      const currentScroll = window.scrollY;
      const rawVelocity = currentScroll - lastScrollY;
      lastScrollY = currentScroll;
      smoothVelocity += (rawVelocity - smoothVelocity) * 0.12;
      const clampedVel = Math.max(-24, Math.min(24, smoothVelocity));

      if (pointer.active) {
        smooth.x += (pointer.x - smooth.x) * 0.12;
        smooth.y += (pointer.y - smooth.y) * 0.12;
      } else {
        smooth.x = -9999;
        smooth.y = -9999;
      }

      const dark = darkRef.current;
      const baseColor = dark ? '243, 242, 238' : '11, 10, 12';
      const baseAlpha = 0.11;
      const wavePhase = reduced ? 0 : time * 0.00055;
      const scrollParallax = reduced ? 0 : ((currentScroll * 0.28) % spacing + spacing) % spacing;

      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 2;
      const offsetX = (width - (cols - 1) * spacing) / 2 || 0;

      for (let r = -1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const bx = offsetX + c * spacing;
          const by = r * spacing - scrollParallax;

          const drift = reduced ? 0 : Math.sin(wavePhase + c * 0.35 + r * 0.25) * 0.85;
          const velCurve = reduced ? 0 : clampedVel * 0.28 * Math.sin((c / cols) * Math.PI);
          let x = bx;
          let y = by + drift - velCurve;
          let size = 1.15;
          let influence = 0;

          if (!reduced && pointer.active) {
            const dx = bx - smooth.x;
            const dy = by - smooth.y;
            const dist = Math.hypot(dx, dy);
            if (dist < radius && dist > 0.01) {
              influence = Math.pow(1 - dist / radius, 2);
              const push = influence * 14;
              x += (dx / dist) * push;
              y += (dy / dist) * push;
              size = 1.15 + influence * 2.1;
            }
          }

          if (influence > 0.04) {
            ctx.fillStyle = dark
              ? influence > 0.5
                ? `rgba(244, 110, 16, ${Math.min(0.94, baseAlpha + influence * 0.84).toFixed(3)})`
                : `rgba(224, 10, 10, ${Math.min(0.88, baseAlpha + influence * 0.78).toFixed(3)})`
              : `rgba(224, 0, 168, ${Math.min(0.86, baseAlpha + influence * 0.74).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(${baseColor}, ${baseAlpha})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!staticMode && !document.hidden && !pausedRef.current) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!staticMode && !document.hidden && !pausedRef.current && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const onVisibilityChange = () => {
      if (staticMode) return;
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    drawRef.current = draw;
    startRef.current = startLoop;
    resize();
    draw(0);

    let resizeRafId = 0;
    const scheduleResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        resize();
        if (staticMode || pausedRef.current) draw(0);
      });
    };

    window.addEventListener('resize', scheduleResize, { passive: true });
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('blur', handleLeave);
    document.addEventListener('pointerleave', handleLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      drawRef.current = null;
      startRef.current = null;
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('blur', handleLeave);
      document.removeEventListener('pointerleave', handleLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isTouchMobile]);

  if (isTouchMobile) {
    return (
      <div
        aria-hidden="true"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(rgba(243, 242, 238, 0.13) 1px, transparent 1px)'
            : 'radial-gradient(rgba(11, 10, 12, 0.13) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
          backgroundPosition: 'center top',
        }}
        className={`pointer-events-none inset-0 z-0 opacity-90 ${contained ? 'absolute' : 'fixed'}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none inset-0 z-0 opacity-90 ${contained ? 'absolute' : 'fixed'}`}
    />
  );
}
