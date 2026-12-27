import { useEffect, useRef } from 'react';

interface AboutInteractiveBackdropProps {
  hostRef: React.RefObject<HTMLElement | null>;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
}

interface NodePt {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
}

/**
 * Translucent, luminous interactive backdrop for the About section.
 * Features:
 *  - Soft cursor-tracking optical spotlight glowing across frosted glass.
 *  - Subtle magnetic node lattice that gently flexes and links near the pointer
 *    (echoing neural/agentic graphs).
 *  - Click anywhere inside About's backdrop to emit an expanding concentric
 *    archery ripple ring that softly illuminates nearby nodes as it passes.
 */
export function AboutInteractiveBackdrop({ hostRef }: AboutInteractiveBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    if (reduced || isMobile) return;

    let width = 0;
    let height = 0;
    let nodes: NodePt[] = [];
    let ripples: Ripple[] = [];
    let rafId = 0;
    let inView = true;

    const pointer = {
      x: -9999,
      y: -9999,
      targetX: -9999,
      targetY: -9999,
      active: false,
      strength: 0,
    };

    const isDarkMode = () => document.documentElement.classList.contains('dark');

    const buildNodes = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const spacing = width < 640 ? 64 : width < 1024 ? 76 : 86;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      nodes = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const offsetX = r % 2 === 0 ? 0 : spacing * 0.5;
          const bx = c * spacing + offsetX - spacing * 0.25;
          const by = r * spacing - spacing * 0.15;
          nodes.push({ baseX: bx, baseY: by, x: bx, y: by });
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDarkMode();

      // Smooth pointer tracking
      if (pointer.active) {
        if (pointer.x < -1000) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        } else {
          pointer.x += (pointer.targetX - pointer.x) * 0.12;
          pointer.y += (pointer.targetY - pointer.y) * 0.12;
        }
        pointer.strength += (1 - pointer.strength) * 0.1;
      } else {
        pointer.strength += (0 - pointer.strength) * 0.08;
      }

      // 1. Soft optical spotlight wash beneath the pointer
      if (pointer.strength > 0.01 && pointer.x > -500) {
        const spotRadius = Math.min(Math.max(width * 0.3, 280), 460);
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          spotRadius
        );
        if (dark) {
          grad.addColorStop(0, `rgba(244, 110, 16, ${(0.17 * pointer.strength).toFixed(3)})`);
          grad.addColorStop(0.38, `rgba(224, 10, 10, ${(0.09 * pointer.strength).toFixed(3)})`);
          grad.addColorStop(0.7, `rgba(116, 2, 2, ${(0.04 * pointer.strength).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(10, 8, 8, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 255, 255, ${(0.52 * pointer.strength).toFixed(3)})`);
          grad.addColorStop(0.35, `rgba(224, 0, 168, ${(0.1 * pointer.strength).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(244, 236, 226, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Update & draw subtle magnetic lattice nodes + dynamic neural links
      const influenceR = 195;
      const influenceRSq = influenceR * influenceR;
      const activeNodes: { x: number; y: number; boost: number }[] = [];

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        let targetX = node.baseX;
        let targetY = node.baseY;
        let boost = 0;

        if (pointer.strength > 0.01) {
          const dx = pointer.x - node.baseX;
          const dy = pointer.y - node.baseY;
          const distSq = dx * dx + dy * dy;
          if (distSq < influenceRSq) {
            const dist = Math.sqrt(distSq);
            const t = 1 - dist / influenceR;
            const pull = t * t * 14 * pointer.strength;
            const angle = Math.atan2(dy, dx);
            targetX = node.baseX + Math.cos(angle) * pull;
            targetY = node.baseY + Math.sin(angle) * pull;
            boost = Math.max(boost, t * pointer.strength);
          }
        }

        // Gently excite nodes when an expanding click ripple ring crosses them
        for (let r = 0; r < ripples.length; r++) {
          const rip = ripples[r];
          const dx = node.baseX - rip.x;
          const dy = node.baseY - rip.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const ringDelta = Math.abs(dist - rip.r);
          if (ringDelta < 34) {
            const wave = (1 - ringDelta / 34) * rip.life;
            boost = Math.max(boost, wave);
            const push = wave * 7;
            if (dist > 0.1) {
              targetX += (dx / dist) * push;
              targetY += (dy / dist) * push;
            }
          }
        }

        node.x += (targetX - node.x) * 0.16;
        node.y += (targetY - node.y) * 0.16;

        // Only draw subtle ambient dots or boosted active nodes
        if (boost > 0.03) {
          activeNodes.push({ x: node.x, y: node.y, boost });
          ctx.fillStyle = dark
            ? `rgba(244, 110, 16, ${(0.22 + boost * 0.56).toFixed(3)})`
            : `rgba(224, 0, 168, ${(0.18 + boost * 0.52).toFixed(3)})`;
          const rad = 1.15 + boost * 1.45;
          ctx.beginPath();
          ctx.arc(node.x, node.y, rad, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(11, 10, 12, 0.075)';
          ctx.beginPath();
          ctx.arc(node.x, node.y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Connect nearby illuminated nodes with delicate hairlines
      const linkDist = 112;
      const linkDistSq = linkDist * linkDist;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < activeNodes.length; i++) {
        const a = activeNodes[i];
        for (let j = i + 1; j < activeNodes.length; j++) {
          const b = activeNodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < linkDistSq) {
            const fade = (1 - Math.sqrt(dSq) / linkDist) * Math.min(a.boost, b.boost);
            if (fade > 0.04) {
              ctx.strokeStyle = dark
                ? `rgba(244, 110, 16, ${(fade * 0.34).toFixed(3)})`
                : `rgba(224, 0, 168, ${(fade * 0.28).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      // 3. Expanding concentric archery click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.r += 5.2;
        rip.life = Math.max(0, 1 - rip.r / rip.maxR);

        if (rip.life <= 0.01) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = dark
          ? `rgba(244, 110, 16, ${(rip.life * 0.44).toFixed(3)})`
          : `rgba(224, 0, 168, ${(rip.life * 0.36).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
        ctx.stroke();

        // Trailing inner echo ring
        if (rip.r > 22) {
          ctx.strokeStyle = dark
            ? `rgba(224, 10, 10, ${(rip.life * 0.25).toFixed(3)})`
            : `rgba(184, 0, 136, ${(rip.life * 0.22).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rip.r - 18, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Continue animation loop only while visibly active
      const keepAlive = inView && (pointer.active || pointer.strength > 0.02 || ripples.length > 0);
      if (keepAlive) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId && inView) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.targetX = e.clientX - rect.left;
      pointer.targetY = e.clientY - rect.top;
      pointer.active = true;
      wake();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      wake();
    };

    const onClick = (e: MouseEvent) => {
      // Spawn ripple smoothly on any click across About (without blocking interactive controls)
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      ripples.push({ x, y, r: 6, maxR: 290, life: 1 });
      if (ripples.length > 4) ripples.shift();
      wake();
    };

    let dirtyTheme = false;

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) {
          if (dirtyTheme) {
            dirtyTheme = false;
            draw();
          } else {
            wake();
          }
        }
      },
      { threshold: 0 }
    );
    io.observe(host);

    let resizeRafId = 0;
    const ro = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        buildNodes();
        draw();
      });
    });
    ro.observe(host);

    buildNodes();
    draw();

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });
    host.addEventListener('click', onClick, { passive: true });

    const themeObserver = new MutationObserver(() => {
      if (inView) {
        wake();
      } else {
        dirtyTheme = true;
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      io.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('click', onClick);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hostRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full rounded-t-[28px] md:rounded-t-[44px]"
    />
  );
}
