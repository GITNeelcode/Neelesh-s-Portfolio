import { useEffect, useRef } from 'react';

interface SleekCursorProps {
  isDark: boolean;
}

/**
 * Ultra-sleek, desktop-only optical trailing cursor that complements the native
 * pointer (never hiding it for zero-latency ergonomics).
 * Features:
 *  - Silky inertia-damped outer ring with subtle velocity stretch.
 *  - Crisp micro core dot tracking smoothly beneath.
 *  - Expands softly over interactive links, buttons, tabs, and inputs.
 *  - Subtle concentric pulse ring on click.
 *  - Syncs live with Light (Orchid/Ink), Dark (Emberline Orange/Scarlet),
 *    and dark full-screen sections (warp tunnel / footer) in Light mode.
 */
export function SleekCursor({ isDark }: SleekCursorProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const pulseRef = useRef<HTMLDivElement | null>(null);
  const darkRef = useRef(isDark);

  useEffect(() => {
    darkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reduced) return;

    const wrap = wrapRef.current;
    const ring = ringRef.current;
    const dot = dotRef.current;
    const pulse = pulseRef.current;
    if (!wrap || !ring || !dot || !pulse) return;

    const target = { x: -200, y: -200 };
    const ringPos = { x: -200, y: -200 };
    const dotPos = { x: -200, y: -200 };
    let visible = false;
    let hovering = false;
    let pressed = false;
    let overDarkSurface = false;
    let hoverScale = 1;
    let pulseT = 1; // 0 -> 1 animation progress
    let pulseX = -200;
    let pulseY = -200;
    let rafId = 0;

    let lastPaletteKey = '';

    const applyThemePalette = (force = false) => {
      const useDark = darkRef.current || overDarkSurface;
      const key = `${darkRef.current ? 1 : 0}:${useDark ? 1 : 0}:${hovering ? 1 : 0}`;
      if (!force && key === lastPaletteKey) return;
      lastPaletteKey = key;

      if (darkRef.current) {
        // Emberline Dark Mode: molten ember orange + soft white + scarlet click pulse
        dot.style.backgroundColor = hovering ? '#FF8547' : '#F46E10';
        dot.style.boxShadow = '0 0 10px rgba(244, 110, 16, 0.55)';
        ring.style.borderColor = hovering
          ? 'rgba(244, 110, 16, 0.78)'
          : 'rgba(240, 239, 239, 0.34)';
        ring.style.backgroundColor = hovering
          ? 'rgba(244, 110, 16, 0.09)'
          : 'rgba(244, 110, 16, 0)';
        pulse.style.borderColor = 'rgba(224, 10, 10, 0.72)';
      } else if (useDark) {
        // Light Mode gliding over dark warp tunnel or Lift-Off footer
        dot.style.backgroundColor = hovering ? '#FF5CD6' : '#FF2DC8';
        dot.style.boxShadow = '0 0 10px rgba(255, 45, 200, 0.5)';
        ring.style.borderColor = hovering
          ? 'rgba(255, 45, 200, 0.8)'
          : 'rgba(244, 236, 226, 0.42)';
        ring.style.backgroundColor = hovering
          ? 'rgba(255, 45, 200, 0.10)'
          : 'rgba(255, 45, 200, 0)';
        pulse.style.borderColor = 'rgba(255, 45, 200, 0.65)';
      } else {
        // Light Mode: crisp orchid pink + deep ink hairline
        dot.style.backgroundColor = hovering ? '#B80088' : '#E000A8';
        dot.style.boxShadow = '0 0 8px rgba(224, 0, 168, 0.35)';
        ring.style.borderColor = hovering
          ? 'rgba(224, 0, 168, 0.72)'
          : 'rgba(11, 10, 12, 0.28)';
        ring.style.backgroundColor = hovering
          ? 'rgba(224, 0, 168, 0.07)'
          : 'rgba(224, 0, 168, 0)';
        pulse.style.borderColor = 'rgba(224, 0, 168, 0.55)';
      }
    };

    const tick = () => {
      const dx = target.x - ringPos.x;
      const dy = target.y - ringPos.y;
      ringPos.x += dx * 0.15;
      ringPos.y += dy * 0.15;

      dotPos.x += (target.x - dotPos.x) * 0.38;
      dotPos.y += (target.y - dotPos.y) * 0.38;

      const targetScale = pressed ? 0.78 : hovering ? 1.56 : 1;
      hoverScale += (targetScale - hoverScale) * 0.18;

      // Subtle velocity-aligned liquid stretch while gliding quickly
      const speed = Math.hypot(dx, dy);
      const stretch = Math.min(speed * 0.0045, 0.22);
      const angle = speed > 0.6 ? Math.atan2(dy, dx) : 0;

      wrap.style.opacity = visible ? '1' : '0';

      ring.style.transform = `translate3d(${ringPos.x.toFixed(2)}px, ${ringPos.y.toFixed(
        2
      )}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(3)}rad) scale(${(
        hoverScale + stretch
      ).toFixed(3)}, ${Math.max(0.55, hoverScale - stretch * 0.55).toFixed(3)})`;

      const dotScale = pressed ? 0.7 : hovering ? 0.65 : 1;
      dot.style.transform = `translate3d(${dotPos.x.toFixed(2)}px, ${dotPos.y.toFixed(
        2
      )}px, 0) translate(-50%, -50%) scale(${dotScale})`;

      if (pulseT < 1) {
        pulseT = Math.min(1, pulseT + 0.048);
        const eased = 1 - Math.pow(1 - pulseT, 3);
        const pScale = 0.7 + eased * 1.9;
        pulse.style.opacity = ((1 - pulseT) * 0.85).toFixed(3);
        pulse.style.transform = `translate3d(${pulseX.toFixed(1)}px, ${pulseY.toFixed(
          1
        )}px, 0) translate(-50%, -50%) scale(${pScale.toFixed(3)})`;
      } else {
        pulse.style.opacity = '0';
      }

      applyThemePalette();

      const unsettled =
        Math.abs(target.x - ringPos.x) > 0.12 ||
        Math.abs(target.y - ringPos.y) > 0.12 ||
        Math.abs(targetScale - hoverScale) > 0.005 ||
        pulseT < 1;

      if (unsettled && visible) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const detectContext = (el: EventTarget | null) => {
      if (!(el instanceof Element)) {
        hovering = false;
        overDarkSurface = false;
        return;
      }
      hovering = Boolean(
        el.closest('a, button, [role="button"], [role="tab"], input, textarea, select, label')
      );
      overDarkSurface = Boolean(el.closest('[data-immersive-dark="true"], footer'));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!visible) {
        ringPos.x = e.clientX;
        ringPos.y = e.clientY;
        dotPos.x = e.clientX;
        dotPos.y = e.clientY;
        visible = true;
      }
      target.x = e.clientX;
      target.y = e.clientY;
      detectContext(e.target);
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      pulseX = e.clientX;
      pulseY = e.clientY;
      pulseT = 0;
      wake();
    };

    const onPointerUp = () => {
      pressed = false;
      wake();
    };

    const onLeave = () => {
      visible = false;
      pressed = false;
      wrap.style.opacity = '0';
    };

    const onThemeClassChange = () => {
      applyThemePalette(true);
      wake();
    };

    const mo = new MutationObserver(onThemeClassChange);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('blur', onLeave);
    document.addEventListener('pointerleave', onLeave);

    return () => {
      mo.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('pointerleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed inset-0 z-[95] hidden transition-opacity duration-200 lg:block"
    >
      {/* Click echo ripple ring */}
      <div
        ref={pulseRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 h-8 w-8 rounded-full border will-change-[transform,opacity]"
      />

      {/* Sleek velocity-stretched optical outer ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 h-7 w-7 rounded-full border transition-[background-color,border-color] duration-200 will-change-transform"
      />

      {/* Precision trailing micro dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-[5px] w-[5px] rounded-full transition-[background-color,box-shadow] duration-200 will-change-transform"
      />
    </div>
  );
}
