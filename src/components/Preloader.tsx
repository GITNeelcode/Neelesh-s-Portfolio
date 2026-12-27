import { useCallback, useEffect, useRef, useState } from 'react';

interface PreloaderProps {
  onComplete: () => void;
}

const SCORE_STEPS = ['06', '07', '08', '09', '10'] as const;

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Archery Sightline Lock-On preloader:
 * Concentric recurve target rings draw cleanly as a glowing ember/orchid arc
 * sweeps 360° and steadies the crosshair dead-center onto ring `10`.
 * On lock, a lightweight Canvas2D iris opens cleanly straight into the Hero
 * with zero full-screen SVG mask re-rasterization and zero mid-animation React re-renders.
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const [gone, setGone] = useState(false);

  const irisCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sweepArcRef = useRef<SVGCircleElement | null>(null);
  const ringsRef = useRef<(SVGCircleElement | null)[]>([]);
  const crosshairRef = useRef<SVGGElement | null>(null);
  const dartRef = useRef<SVGGElement | null>(null);
  const reticleWrapRef = useRef<HTMLDivElement | null>(null);
  const brandRef = useRef<HTMLDivElement | null>(null);
  const statusRef = useRef<HTMLParagraphElement | null>(null);
  const scoreRef = useRef<HTMLSpanElement | null>(null);
  const cornersRef = useRef<HTMLDivElement | null>(null);
  const pulseRingRef = useRef<HTMLDivElement | null>(null);

  const completedRef = useRef(false);
  const releasingRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const fireCompleteOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  const triggerRelease = useCallback(() => {
    if (releasingRef.current) return;
    releasingRef.current = true;
    if (scoreRef.current) {
      scoreRef.current.textContent = '10';
      scoreRef.current.classList.add('scale-110', 'text-[#E000A8]', 'dark:text-[#F46E10]');
      scoreRef.current.classList.remove('text-[#0B0A0C]', 'dark:text-[#F0EFEF]');
    }
    if (statusRef.current) {
      statusRef.current.textContent = 'Target locked · Entering';
    }
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setGone(true);
      fireCompleteOnce();
      return;
    }

    const canvas = irisCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    let width = window.innerWidth || 1;
    let height = window.innerHeight || 1;
    let maxRadius = Math.hypot(width, height) * 0.56;
    const bgCache = document.createElement('canvas');
    const bgCtx = bgCache.getContext('2d');

    const paintBackdropCache = () => {
      if (!bgCtx) return;
      const dark = document.documentElement.classList.contains('dark');
      bgCache.width = width;
      bgCache.height = height;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const glowR = Math.min(width, height) * 0.52;

      bgCtx.fillStyle = dark ? '#0A0808' : '#F4ECE2';
      bgCtx.fillRect(0, 0, width, height);

      const glow = bgCtx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      if (dark) {
        glow.addColorStop(0, 'rgba(244, 110, 16, 0.16)');
        glow.addColorStop(0.45, 'rgba(224, 10, 10, 0.08)');
        glow.addColorStop(1, 'rgba(10, 8, 8, 0)');
      } else {
        glow.addColorStop(0, 'rgba(224, 0, 168, 0.12)');
        glow.addColorStop(0.6, 'rgba(184, 0, 136, 0.04)');
        glow.addColorStop(1, 'rgba(244, 236, 226, 0)');
      }
      bgCtx.fillStyle = glow;
      bgCtx.fillRect(0, 0, width, height);
    };

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      width = window.innerWidth || 1;
      height = window.innerHeight || 1;
      maxRadius = Math.hypot(width, height) * 0.56;
      // 1x CSS resolution is crisp for a single flat solid fill + smooth circular edge
      // and avoids expensive high-DPI full-viewport raster fills during the iris reveal.
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      paintBackdropCache();
    };

    const drawIris = (radius: number, ringAlpha: number, ringWidth: number) => {
      if (!ctx) return;
      const dark = document.documentElement.classList.contains('dark');
      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(bgCache, 0, 0);

      if (radius > 0.5) {
        // Punch expanding circular iris straight into the Hero
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#000000';
        ctx.fill();

        // Glowing shockwave rim hugging the iris edge
        if (ringAlpha > 0.01) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.strokeStyle = dark
            ? `rgba(244, 110, 16, ${ringAlpha.toFixed(3)})`
            : `rgba(224, 0, 168, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = ringWidth;
          ctx.stroke();
        }
      }
    };

    resizeCanvas();
    drawIris(0, 0, 0);

    const isMobile = window.innerWidth < 768;
    const drawDuration = isMobile ? 980 : 1480; // Rings draw + sweep closes + crosshair settles onto 10
    const lockHold = isMobile ? 160 : 300; // Crisp beat admiring the 10-ring lock & name
    const releaseDuration = isMobile ? 480 : 720; // Expanding circular iris reveal straight into Hero
    const ringCircumferences = [
      2 * Math.PI * 104,
      2 * Math.PI * 76,
      2 * Math.PI * 48,
      2 * Math.PI * 22,
    ];
    const sweepCircumference = 2 * Math.PI * 116;

    let drawElapsed = 0;
    let releaseElapsed = 0;
    let lastNow = performance.now();
    let lastScoreIdx = 0;
    let lockedSet = false;
    let rafId = 0;

    const handleResize = () => {
      resizeCanvas();
      if (!releasingRef.current) {
        drawIris(0, 0, 0);
      }
    };

    const handleThemeChange = () => {
      paintBackdropCache();
      if (!releasingRef.current) {
        drawIris(0, 0, 0);
      }
    };

    const themeObserver = new MutationObserver(handleThemeChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    window.addEventListener('resize', handleResize, { passive: true });

    const tick = (now: number) => {
      // Clamp frame delta so slow initial decodes or background tabs never skip half the animation
      const dt = Math.min(48, Math.max(0, now - lastNow));
      lastNow = now;

      // Phase 2: GPU-lightweight expanding Canvas2D iris release
      if (releasingRef.current) {
        releaseElapsed += dt;
        const t = Math.min(releaseElapsed / releaseDuration, 1);
        const irisEase = easeInOutQuart(t);

        // Reveal Hero live inside the expanding hole right as it opens
        if (t > 0.08) {
          fireCompleteOnce();
        }

        const radius = irisEase * maxRadius;
        const ringAlpha = t < 0.08 ? t / 0.08 : Math.max(0, 1 - (t - 0.1) / 0.8);
        const ringWidth = Math.max(1.2, 5.2 - irisEase * 3.6);
        drawIris(radius, ringAlpha, ringWidth);

        // Dissolve centered reticle & brand purely via compositor opacity + transform
        const uiFade = Math.max(0, 1 - t / 0.34);
        if (reticleWrapRef.current) {
          const rs = 1 + easeOutCubic(t) * 0.4;
          reticleWrapRef.current.style.opacity = uiFade.toFixed(3);
          reticleWrapRef.current.style.transform = `translate3d(0, 0, 0) scale(${rs.toFixed(4)})`;
        }
        if (brandRef.current) {
          brandRef.current.style.opacity = uiFade.toFixed(3);
          brandRef.current.style.transform = `translate3d(0, ${(easeOutCubic(t) * 18).toFixed(1)}px, 0)`;
        }
        if (cornersRef.current) {
          cornersRef.current.style.opacity = Math.max(0, 1 - t / 0.24).toFixed(3);
        }

        if (t < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          fireCompleteOnce();
          setGone(true);
        }
        return;
      }

      // Phase 1: Sightline draw, arc sweep, crosshair breath-settle, and lock onto `10`
      drawElapsed += dt;
      const p = Math.min(drawElapsed / drawDuration, 1);
      const easedSweep = easeOutExpo(p);

      // Draw concentric rings sequentially from outermost to innermost
      for (let idx = 0; idx < ringCircumferences.length; idx++) {
        const el = ringsRef.current[idx];
        if (!el) continue;
        const circ = ringCircumferences[idx];
        const startFrac = idx * 0.1;
        const local = Math.min(Math.max((p - startFrac) / 0.56, 0), 1);
        el.style.strokeDashoffset = (circ * (1 - easeOutCubic(local))).toFixed(2);
      }

      // Single active 360° charging sweep arc
      if (sweepArcRef.current) {
        sweepArcRef.current.style.strokeDashoffset = (
          sweepCircumference * (1 - easedSweep)
        ).toFixed(2);
      }

      // Crosshair steadies smoothly like an archer settling aim onto dead center
      if (crosshairRef.current) {
        const settle = 1 - easeOutCubic(Math.min(p / 0.92, 1));
        const dx = Math.sin(p * Math.PI * 3.1) * 12 * settle;
        const dy = Math.cos(p * Math.PI * 2.4) * 9 * settle;
        const rot = settle * 14;
        crosshairRef.current.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(
          2
        )}px) rotate(${rot.toFixed(2)}deg)`;
      }

      // Tiny vertical micro-arrow glides cleanly onto the 10-ring right before lock
      if (dartRef.current) {
        const arrowT = Math.min(Math.max((p - 0.58) / 0.36, 0), 1);
        const arrowEase = easeOutExpo(arrowT);
        const ay = (1 - arrowEase) * -46;
        dartRef.current.style.transform = `translate(0px, ${ay.toFixed(2)}px)`;
        dartRef.current.style.opacity = Math.min(arrowT * 2.4, 1).toFixed(3);
      }

      // Advance ring score 06 -> 07 -> 08 -> 09 -> 10 via ref (zero React re-renders)
      const scoreIdx = Math.min(
        Math.floor(easedSweep * SCORE_STEPS.length),
        SCORE_STEPS.length - 1
      );
      if (scoreIdx !== lastScoreIdx) {
        lastScoreIdx = scoreIdx;
        if (scoreRef.current) {
          scoreRef.current.textContent = SCORE_STEPS[scoreIdx];
        }
      }

      // Lock confirmation pulse ring right when reaching `10`
      if (p >= 0.96 && !lockedSet) {
        lockedSet = true;
        if (scoreRef.current) {
          scoreRef.current.textContent = '10';
          scoreRef.current.classList.add('scale-110', 'text-[#E000A8]', 'dark:text-[#F46E10]');
          scoreRef.current.classList.remove('text-[#0B0A0C]', 'dark:text-[#F0EFEF]');
        }
        if (statusRef.current) {
          statusRef.current.textContent = 'Target locked · Entering';
        }
      }

      if (pulseRingRef.current && drawElapsed >= drawDuration * 0.92) {
        const pt = Math.min((drawElapsed - drawDuration * 0.92) / (lockHold + 160), 1);
        const pe = easeOutCubic(pt);
        const scale = 1 + pe * 4.35;
        pulseRingRef.current.style.transform = `scale(${scale.toFixed(3)})`;
        pulseRingRef.current.style.opacity = ((1 - pt) * 0.72).toFixed(3);
      }

      // Bring name lockup in cleanly once outer sightline stabilizes
      if (brandRef.current) {
        const bt = Math.min(Math.max((p - 0.22) / 0.45, 0), 1);
        const be = easeOutCubic(bt);
        brandRef.current.style.opacity = be.toFixed(3);
        brandRef.current.style.transform = `translate3d(0, ${((1 - be) * 16).toFixed(2)}px, 0)`;
      }

      if (drawElapsed >= drawDuration + lockHold) {
        releasingRef.current = true;
        releaseElapsed = 0;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      themeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [fireCompleteOnce]);

  useEffect(() => {
    if (gone) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (releasingRef.current || completedRef.current) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerRelease();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [gone, triggerRelease]);

  if (gone) return null;

  return (
    <div
      onClick={triggerRelease}
      role="status"
      aria-label="Loading Neelesh Paira portfolio"
      className="fixed inset-0 z-[90] flex cursor-pointer select-none items-center justify-center overflow-hidden"
    >
      {/* Lightweight Canvas2D backdrop & circular iris cutout */}
      <canvas
        ref={irisCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Subtle corner coordinates & skip hint */}
      <div
        ref={cornersRef}
        className="pointer-events-none absolute inset-0 flex flex-col justify-between px-6 py-7 font-mono text-[10px] uppercase tracking-[0.09em] text-black/62 will-change-opacity dark:text-white/60 sm:px-10 sm:py-9 sm:text-[11px]"
      >
        <div className="flex items-center justify-between">
          <span>Neelesh Paira</span>
          <span>Kolkata · IN</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Click anywhere to skip</span>
          <span className="tabular-nums">22.57° N · 88.36° E</span>
        </div>
      </div>

      {/* Centered Sightline Target Reticle + Name Lockup */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center px-6">
        <div
          ref={reticleWrapRef}
          className="relative flex h-[230px] w-[230px] items-center justify-center will-change-[transform,opacity] sm:h-[268px] sm:w-[268px]"
        >
          {/* GPU-composited expanding lock pulse ring */}
          <div
            ref={pulseRingRef}
            aria-hidden="true"
            style={{ opacity: 0, transform: 'scale(1)' }}
            className="pointer-events-none absolute h-[17%] w-[17%] rounded-full border-[1.5px] border-[#E000A8] will-change-[transform,opacity] dark:border-[#F46E10]"
          />

          <svg
            viewBox="0 0 260 260"
            className="h-full w-full overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="sweep-dark-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#740202" />
                <stop offset="48%" stopColor="#E00A0A" />
                <stop offset="100%" stopColor="#F46E10" />
              </linearGradient>
              <linearGradient id="sweep-light-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0B0A0C" />
                <stop offset="52%" stopColor="#B80088" />
                <stop offset="100%" stopColor="#E000A8" />
              </linearGradient>
            </defs>

            {/* Cardinal sightline outer ticks */}
            <g className="stroke-black/22 dark:stroke-white/22" strokeWidth="1">
              <line x1="130" y1="2" x2="130" y2="14" />
              <line x1="130" y1="246" x2="130" y2="258" />
              <line x1="2" y1="130" x2="14" y2="130" />
              <line x1="246" y1="130" x2="258" y2="130" />
              {/* Diagonal fine calibration notches */}
              <line x1="42" y1="42" x2="49" y2="49" opacity="0.55" />
              <line x1="218" y1="42" x2="211" y2="49" opacity="0.55" />
              <line x1="42" y1="218" x2="49" y2="211" opacity="0.55" />
              <line x1="218" y1="218" x2="211" y2="211" opacity="0.55" />
            </g>

            {/* Subtle background track for the outer charge sweep */}
            <circle
              cx="130"
              cy="130"
              r="116"
              strokeWidth="1"
              className="stroke-black/10 dark:stroke-white/10"
            />

            {/* Single active 360° charging sweep arc (gradient switches via CSS class) */}
            <circle
              ref={sweepArcRef}
              cx="130"
              cy="130"
              r="116"
              strokeWidth="2.3"
              strokeLinecap="round"
              transform="rotate(-90 130 130)"
              strokeDasharray={2 * Math.PI * 116}
              strokeDashoffset={2 * Math.PI * 116}
              className="[stroke:url(#sweep-light-grad)] dark:[stroke:url(#sweep-dark-grad)]"
            />

            {/* Concentric archery rings drawing sequentially */}
            {[104, 76, 48, 22].map((radius, idx) => {
              const circ = 2 * Math.PI * radius;
              return (
                <circle
                  key={radius}
                  ref={(el) => {
                    ringsRef.current[idx] = el;
                  }}
                  cx="130"
                  cy="130"
                  r={radius}
                  strokeWidth={idx === 3 ? '1.6' : '1'}
                  strokeDasharray={circ}
                  strokeDashoffset={circ}
                  transform={`rotate(${-90 + idx * 45} 130 130)`}
                  className={
                    idx === 3
                      ? 'stroke-[#E000A8] dark:stroke-[#F46E10]'
                      : idx === 1
                        ? 'stroke-black/22 dark:stroke-white/22'
                        : 'stroke-black/14 dark:stroke-white/14'
                  }
                />
              );
            })}

            {/* Settling hairline crosshair animated via CSS transform */}
            <g
              ref={crosshairRef}
              style={{ transformOrigin: '130px 130px', transformBox: 'view-box' }}
              className="stroke-black/40 will-change-transform dark:stroke-white/45"
              strokeWidth="1"
            >
              <line x1="130" y1="74" x2="130" y2="104" />
              <line x1="130" y1="156" x2="130" y2="186" />
              <line x1="74" y1="130" x2="104" y2="130" />
              <line x1="156" y1="130" x2="186" y2="130" />
            </g>

            {/* Tiny crisp dart settling onto the top ring right before lock */}
            <g ref={dartRef} style={{ opacity: 0 }} className="will-change-[transform,opacity]">
              <line
                x1="130"
                y1="62"
                x2="130"
                y2="96"
                strokeWidth="1.6"
                strokeLinecap="round"
                className="stroke-[#0B0A0C] dark:stroke-[#F0EFEF]"
              />
              <path
                d="M130 105L125.8 94.5L130 96.4L134.2 94.5L130 105Z"
                className="fill-[#E000A8] dark:fill-[#F46E10]"
              />
            </g>
          </svg>

          {/* Center Space Mono ring-score readout locking onto `10` */}
          <span
            ref={scoreRef}
            className="absolute font-mono text-lg font-bold tabular-nums text-[#0B0A0C] transition-[color,transform] duration-200 dark:text-[#F0EFEF] sm:text-xl"
          >
            {SCORE_STEPS[0]}
          </span>
        </div>

        {/* Brand name reveal locked right beneath the reticle */}
        <div
          ref={brandRef}
          style={{ opacity: 0, transform: 'translate3d(0, 16px, 0)' }}
          className="mt-7 text-center will-change-[transform,opacity]"
        >
          <p className="font-display text-3xl font-bold leading-none tracking-[-0.035em] text-[#0B0A0C] dark:text-[#F0EFEF] sm:text-4xl">
            Neelesh{' '}
            <span className="font-serif italic font-normal text-[1.14em] text-[#E000A8] dark:text-[#F46E10]">
              Paira
            </span>
          </p>
          <p
            ref={statusRef}
            className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-black/62 dark:text-white/60 sm:text-[11px]"
          >
            Code · AI · Curiosity
          </p>
        </div>
      </div>
    </div>
  );
}
