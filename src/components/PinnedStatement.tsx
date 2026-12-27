import { memo, useEffect, useRef, useState } from 'react';

interface WarpStreak {
  angle: number;
  baseRadius: number;
  z: number;
  speed: number;
  thickness: number;
  colorIdx: number;
  lengthFactor: number;
}

interface FloatingNote {
  id: string;
  eyebrow: string;
  headline: string;
  detail: string;
  quadrant: 'top-right' | 'mid-left' | 'bottom-left' | 'mid-right';
  /** Radial direction from center vanishing point */
  dirX: number;
  dirY: number;
}

interface BeatMeta {
  index: string;
  label: string;
  ratio: number;
}

const BEATS: BeatMeta[] = [
  { index: '01', label: 'Purpose', ratio: 0.16 },
  { index: '02', label: 'Fundamentals', ratio: 0.37 },
  { index: '03', label: 'Journey', ratio: 0.58 },
  { index: '04', label: 'Horizon', ratio: 0.81 },
];

const CORRIDOR_NOTES: FloatingNote[] = [
  {
    id: 'kiit',
    eyebrow: 'B.Tech CSE · KIIT ’30',
    headline: 'Building software & AI from first principles.',
    detail: 'Python · C++ · React · TypeScript · Agentic AI',
    quadrant: 'top-right',
    dirX: 1,
    dirY: -0.68,
  },
  {
    id: 'archery',
    eyebrow: 'CISCE National Archery',
    headline: 'Discipline before code.',
    detail: 'National 2nd-place medal · West Bengal & North East',
    quadrant: 'mid-left',
    dirX: -1,
    dirY: -0.1,
  },
  {
    id: 'sih',
    eyebrow: 'Smart India Hackathon',
    headline: 'Scope the real problem first.',
    detail: 'Legal Metrology Verification · Civic Workflows',
    quadrant: 'bottom-left',
    dirX: -0.85,
    dirY: 0.66,
  },
  {
    id: 'horizon',
    eyebrow: 'Kolkata → Ahead',
    headline: 'Aiming toward Germany & Singapore research.',
    detail: 'Open source · Hackathons · Real working builds',
    quadrant: 'mid-right',
    dirX: 0.94,
    dirY: 0.24,
  },
];

const STREAK_COUNT = 340;
const RING_COUNT = 7;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Envelope that smoothly fades in from [inStart..inEnd], holds, then fades out [outStart..outEnd]. */
function windowEnvelope(
  p: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number
): number {
  return smoothstep(inStart, inEnd, p) * (1 - smoothstep(outStart, outEnd, p));
}

function createStreaks(): WarpStreak[] {
  const list: WarpStreak[] = [];
  for (let i = 0; i < STREAK_COUNT; i++) {
    // Golden-angle jitter prevents visible grid spokes while staying lush & evenly radial
    const angle = Math.random() * Math.PI * 2;
    const baseRadius = 0.04 + Math.pow(Math.random(), 0.72) * 0.68;
    const z = Math.random();
    const speed = 0.55 + Math.random() * 1.15;
    const thickness = 0.9 + Math.random() * 2.1;
    const colorIdx = i % 10;
    const lengthFactor = 0.65 + Math.random() * 0.95;
    list.push({ angle, baseRadius, z, speed, thickness, colorIdx, lengthFactor });
  }
  return list;
}

interface PinnedStatementProps {
  onJumpTo?: (scrollTop: number) => void;
}

/**
 * Full-screen hyperspace warp-tunnel immersion for Neelesh Paira's Journey & Manifesto.
 * Combines:
 *  - 340 perspective-projected radial warp streaks driven by live scroll velocity + mouse parallax.
 *  - 7 rushing concentric archery sightline rings opening through the depth corridor.
 *  - 4 scroll-choreographed manifesto beats culminating in "CURIOUS. ALWAYS."
 *  - Theme-matched palettes (Orchid/Magenta/Cream cinema in Light mode; Emberline Orange/Scarlet/Oxblood in Dark mode).
 */
export const PinnedStatement = memo(function PinnedStatement({
  onJumpTo,
}: PinnedStatementProps = {}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const hintRef = useRef<HTMLSpanElement | null>(null);

  // Beat DOM refs (pure compositor transforms, zero per-frame React re-renders)
  const beat1Ref = useRef<HTMLDivElement | null>(null);
  const b1WordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beat2Ref = useRef<HTMLDivElement | null>(null);
  const b2WordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beat3Ref = useRef<HTMLDivElement | null>(null);
  const noteRefs = useRef<(HTMLDivElement | null)[]>([]);
  const beat4Ref = useRef<HTMLDivElement | null>(null);

  // Arrow-split ignition curtain refs (eliminates blank gap before Beat 1)
  const splitOverlayRef = useRef<HTMLDivElement | null>(null);
  const leftDoorRef = useRef<HTMLDivElement | null>(null);
  const rightDoorRef = useRef<HTMLDivElement | null>(null);
  const seamLineRef = useRef<HTMLDivElement | null>(null);
  const bullseyeRef = useRef<HTMLDivElement | null>(null);
  const arrowWholeRef = useRef<HTMLDivElement | null>(null);
  const arrowLeftHalfRef = useRef<HTMLDivElement | null>(null);
  const arrowRightHalfRef = useRef<HTMLDivElement | null>(null);
  const impactFlashRef = useRef<HTMLDivElement | null>(null);
  const topHudRef = useRef<HTMLDivElement | null>(null);
  const bottomHudRef = useRef<HTMLDivElement | null>(null);

  const [activeBeat, setActiveBeat] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setReducedMotion(true);
      return;
    }

    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const streaks = createStreaks();

    let width = 1;
    let height = 1;
    let dpr = 1;
    let isDisposed = false;
    let inView = false;
    let rafId = 0;
    let resizeRafId = 0;

    let smoothP = 0;
    let lastSmoothP = 0;
    let smoothVelocity = 0;
    let driftPhase = 0;
    let lastBeatIdx = -1;
    let lastTime = performance.now();

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const isDark = () => document.documentElement.classList.contains('dark');

    let mobileLite = window.innerWidth < 768;
    let trackScrollable = Math.max(track.offsetHeight - window.innerHeight, 1);

    const updateCanvasSize = (force = false) => {
      if (isDisposed) return;
      const nextW = Math.max(1, window.innerWidth);
      const nextH = Math.max(1, window.innerHeight);
      // Ignore small mobile browser URL-bar height oscillations during active scrolling
      if (!force && mobileLite && nextW === width && Math.abs(nextH - height) < 96) {
        return;
      }
      mobileLite = nextW < 768;
      dpr = mobileLite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      width = nextW;
      height = nextH;
      trackScrollable = Math.max(track.offsetHeight - nextH, 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const scheduleResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        updateCanvasSize(false);
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerTarget.x = clamp((e.clientX / (window.innerWidth || 1) - 0.5) * 2, -1, 1);
      pointerTarget.y = clamp((e.clientY / (window.innerHeight || 1) - 0.5) * 2, -1, 1);
    };

    // Theme-matched streak color picking
    const pickStreakColor = (idx: number, dark: boolean): string => {
      if (dark) {
        // Emberline dark mode: molten ember-orange, scarlet red, oxblood, crisp white
        if (idx <= 2) return '#F46E10';
        if (idx <= 4) return '#FF8C3B';
        if (idx <= 6) return '#E00A0A';
        if (idx === 7) return '#9A0C0C';
        return '#F0EFEF';
      }
      // Light mode cinema theater: vivid orchid pink, electric magenta, warm cream, soft rose
      if (idx <= 2) return '#E000A8';
      if (idx <= 4) return '#FF2DC8';
      if (idx <= 6) return '#FF8CE0';
      if (idx === 7) return '#9E2CFF';
      return '#F4ECE2';
    };

    const renderFrame = (dt: number) => {
      const dark = isDark();

      // Track live scroll progress across the pinned tunnel (uses cached trackScrollable to avoid layout thrash)
      const rect = track.getBoundingClientRect();
      const targetP = clamp(-rect.top / trackScrollable, 0, 1);

      const k = 1 - Math.exp(-dt * 11);
      lastSmoothP = smoothP;
      smoothP += (targetP - smoothP) * k;
      if (Math.abs(targetP - smoothP) < 0.00018) smoothP = targetP;

      const rawVel = (smoothP - lastSmoothP) / Math.max(dt, 0.001);
      const velK = 1 - Math.exp(-dt * 8);
      smoothVelocity += (rawVel - smoothVelocity) * velK;

      // Smooth cursor parallax for the cockpit vanishing point
      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * (1 - Math.exp(-dt * 5));
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * (1 - Math.exp(-dt * 5));

      // Keep the tunnel gently alive even when paused, surging sharply when scrolling
      const scrollEnergy = clamp(Math.abs(smoothVelocity) * 6.5, 0, 3.8);
      const signedDir = smoothVelocity < -0.004 ? -1 : 1;
      // Surge dramatically during the Depth Corridor (0.48–0.78) and Climax (0.78–0.96)
      const climaxBoost =
        1 +
        windowEnvelope(smoothP, 0.44, 0.62, 0.92, 1.0) * 0.95 +
        windowEnvelope(smoothP, 0.72, 0.84, 0.95, 1.0) * 0.7;

      const frameSpeed = (0.14 + scrollEnergy * 0.62) * climaxBoost * signedDir;
      driftPhase += dt * (0.28 + scrollEnergy * 0.55);

      const cx = width * 0.5 - pointerSmooth.x * Math.min(width * 0.045, 58);
      const cy = height * 0.5 - pointerSmooth.y * Math.min(height * 0.045, 42);
      const maxDim = Math.hypot(width, height) * 0.68;

      // 1. Paint deep cinema background + subtle radial center glow
      ctx.fillStyle = dark ? '#050404' : '#0B090C';
      ctx.fillRect(0, 0, width, height);

      // Subtle luminous vanishing-point halo (blooms during corridor & climax)
      const haloStrength =
        0.16 +
        windowEnvelope(smoothP, 0.46, 0.64, 0.84, 0.98) * 0.16 +
        windowEnvelope(smoothP, 0.75, 0.88, 0.97, 1.0) * 0.18 +
        clamp(scrollEnergy * 0.04, 0, 0.14);

      const bgGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxDim * 0.72);
      if (dark) {
        bgGlow.addColorStop(0, `rgba(244, 110, 16, ${(haloStrength * 0.42).toFixed(3)})`);
        bgGlow.addColorStop(0.28, `rgba(224, 10, 10, ${(haloStrength * 0.24).toFixed(3)})`);
        bgGlow.addColorStop(0.58, `rgba(116, 2, 2, ${(haloStrength * 0.22).toFixed(3)})`);
        bgGlow.addColorStop(1, 'rgba(5, 4, 4, 0)');
      } else {
        bgGlow.addColorStop(0, `rgba(224, 0, 168, ${(haloStrength * 0.38).toFixed(3)})`);
        bgGlow.addColorStop(0.32, `rgba(168, 0, 136, ${(haloStrength * 0.2).toFixed(3)})`);
        bgGlow.addColorStop(0.65, `rgba(48, 8, 42, ${(haloStrength * 0.25).toFixed(3)})`);
        bgGlow.addColorStop(1, 'rgba(11, 9, 12, 0)');
      }
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. Render radial hyperspace warp streaks rushing past camera
      const densityMask =
        0.34 + smoothstep(0.0, 0.2, smoothP) * 0.44 + smoothstep(0.45, 0.72, smoothP) * 0.22;
      const maxStreaks = mobileLite ? 110 : STREAK_COUNT;
      const activeStreaks = Math.floor(maxStreaks * clamp(densityMask, 0.3, 1));
      const baseTail =
        0.045 +
        smoothstep(0.05, 0.65, smoothP) * 0.085 +
        clamp(scrollEnergy * 0.055, 0, 0.21);

      ctx.lineCap = 'round';
      for (let i = 0; i < activeStreaks; i++) {
        const s = streaks[i];
        s.z -= dt * s.speed * frameSpeed;
        if (s.z <= 0.012) {
          s.z += 0.988;
        } else if (s.z > 1) {
          s.z -= 0.988;
        }

        const zHead = Math.max(s.z, 0.02);
        const zTail = Math.min(1.06, zHead + baseTail * s.lengthFactor * (0.45 + s.speed * 0.55));

        // 3D perspective projection from vanishing point
        const rHead = s.baseRadius / zHead;
        const rTail = s.baseRadius / zTail;

        const cosA = Math.cos(s.angle);
        const sinA = Math.sin(s.angle);

        const x1 = cx + cosA * rTail * maxDim * 0.42;
        const y1 = cy + sinA * rTail * maxDim * 0.42;
        const x2 = cx + cosA * rHead * maxDim * 0.42;
        const y2 = cy + sinA * rHead * maxDim * 0.42;

        // Skip streaks completely off-screen
        if (
          (x1 < -120 && x2 < -120) ||
          (x1 > width + 120 && x2 > width + 120) ||
          (y1 < -120 && y2 < -120) ||
          (y1 > height + 120 && y2 > height + 120)
        ) {
          continue;
        }

        const depthFade = clamp(1 - zHead, 0, 1);
        const alpha = clamp(Math.pow(depthFade, 0.72) * (0.42 + scrollEnergy * 0.22), 0.06, 0.96);
        const lw = s.thickness * (0.45 + depthFade * 1.15);

        ctx.strokeStyle = pickStreakColor(s.colorIdx, dark);
        ctx.globalAlpha = alpha;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3. Signature 3D Concentric Archery Sightline Rings rushing through the vanishing point (Beat 3!)
      const ringEnv = windowEnvelope(smoothP, 0.42, 0.52, 0.68, 0.77);
      if (ringEnv > 0.01) {
        const ringBaseRadius = Math.min(width, height) * 0.62;
        for (let i = 0; i < RING_COUNT; i++) {
          // Continuously fly forward through depth space synced to scroll + gentle drift
          const rawPhase = (i / RING_COUNT + smoothP * 2.8 + driftPhase * 0.14) % 1;
          const depth = Math.pow(rawPhase, 2.35);
          const rx = ringBaseRadius * (0.04 + depth * 1.25);
          const ry = rx * (0.38 + (1 - ringEnv) * 0.24);
          const ringAlpha =
            Math.sin(rawPhase * Math.PI) * ringEnv * (i % 2 === 0 ? 0.9 : 0.52);

          if (ringAlpha < 0.02 || rx < 4) continue;

          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = dark
            ? i % 3 === 0
              ? `rgba(240, 239, 239, ${(ringAlpha * 0.75).toFixed(3)})`
              : `rgba(244, 110, 16, ${(ringAlpha * 0.95).toFixed(3)})`
            : i % 3 === 0
              ? `rgba(244, 236, 226, ${(ringAlpha * 0.72).toFixed(3)})`
              : `rgba(224, 0, 168, ${(ringAlpha * 0.92).toFixed(3)})`;
          ctx.lineWidth = 1.2 + depth * 2.4;
          if (!mobileLite) {
            ctx.shadowColor = dark ? '#F46E10' : '#FF2DC8';
            ctx.shadowBlur = 12 * depth;
          }
          ctx.stroke();
          ctx.restore();
        }

        // Subtle bullseye crosshair lock at exact center vanishing point
        ctx.save();
        ctx.strokeStyle = dark
          ? `rgba(244, 110, 16, ${(ringEnv * 0.48).toFixed(3)})`
          : `rgba(255, 45, 200, ${(ringEnv * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy);
        ctx.lineTo(cx - 6, cy);
        ctx.moveTo(cx + 6, cy);
        ctx.lineTo(cx + 16, cy);
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx, cy - 6);
        ctx.moveTo(cx, cy + 6);
        ctx.lineTo(cx, cy + 16);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Center soft vignette scrim so monumental white typography stays razor legible
      const scrim = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(width, height) * 0.56);
      if (dark) {
        scrim.addColorStop(0, 'rgba(5, 4, 4, 0.58)');
        scrim.addColorStop(0.55, 'rgba(5, 4, 4, 0.22)');
        scrim.addColorStop(1, 'rgba(5, 4, 4, 0)');
      } else {
        scrim.addColorStop(0, 'rgba(11, 9, 12, 0.6)');
        scrim.addColorStop(0.55, 'rgba(11, 9, 12, 0.24)');
        scrim.addColorStop(1, 'rgba(11, 9, 12, 0)');
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);

      // 5. Arrow-split impact shockwave & radial spark burst synced directly on the warp canvas
      const impactProgress = clamp((smoothP - 0.028) / 0.115, 0, 1);
      if (impactProgress > 0 && impactProgress < 1) {
        const easedBurst = 1 - Math.pow(1 - impactProgress, 3);
        const blastAlpha = (1 - impactProgress) * 0.95;
        const maxBlastR = Math.min(width, height) * 0.64;
        const blastR = 16 + easedBurst * maxBlastR;

        // Primary shockwave ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, blastR, 0, Math.PI * 2);
        ctx.strokeStyle = dark
          ? `rgba(244, 110, 16, ${blastAlpha.toFixed(3)})`
          : `rgba(255, 45, 200, ${blastAlpha.toFixed(3)})`;
        ctx.lineWidth = (1 - impactProgress) * 6 + 1;
        if (!mobileLite) {
          ctx.shadowColor = dark ? '#F46E10' : '#FF2DC8';
          ctx.shadowBlur = 22 * (1 - impactProgress);
        }
        ctx.stroke();

        // Crisp trailing white echo ring
        if (blastR > 42) {
          ctx.beginPath();
          ctx.arc(cx, cy, blastR * 0.72, 0, Math.PI * 2);
          ctx.strokeStyle = dark
            ? `rgba(240, 239, 239, ${(blastAlpha * 0.62).toFixed(3)})`
            : `rgba(244, 236, 226, ${(blastAlpha * 0.58).toFixed(3)})`;
          ctx.lineWidth = (1 - impactProgress) * 2.5 + 0.6;
          ctx.stroke();
        }

        // High-energy radial ember/magenta splinter sparks shooting out from the split
        const sparkCount = 26;
        ctx.lineCap = 'round';
        for (let s = 0; s < sparkCount; s++) {
          const ang = (s / sparkCount) * Math.PI * 2 + (s % 3) * 0.08;
          const speedBias = 0.68 + ((s * 37) % 10) * 0.07;
          const innerR = 24 + easedBurst * maxBlastR * 0.45 * speedBias;
          const outerR = innerR + (24 + 62 * (1 - impactProgress)) * speedBias;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
          ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
          ctx.strokeStyle =
            s % 3 === 0
              ? `rgba(255, 255, 255, ${(blastAlpha * 0.85).toFixed(3)})`
              : dark
                ? `rgba(244, 110, 16, ${(blastAlpha * 0.9).toFixed(3)})`
                : `rgba(255, 45, 200, ${(blastAlpha * 0.9).toFixed(3)})`;
          ctx.lineWidth = s % 2 === 0 ? 2.2 : 1.3;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5b. Symmetrical Arrow-Split (0.0 -> 0.135) & Arrow-Rejoin (0.875 -> 1.0) Curtain Choreography
      const inOpening = smoothP < 0.14;
      const inClosing = smoothP > 0.868;
      const overlayVisible = inOpening || inClosing;

      if (splitOverlayRef.current) {
        splitOverlayRef.current.style.visibility = overlayVisible ? 'visible' : 'hidden';
      }

      if (inOpening) {
        // Vertical glowing seam charges before impact, flares brightly at split
        const seamCharge = smoothstep(0.0, 0.032, smoothP);
        const seamFade = 1 - smoothstep(0.045, 0.095, smoothP);
        if (seamLineRef.current) {
          seamLineRef.current.style.transform = `translateX(-50%) scaleY(${seamCharge.toFixed(4)})`;
          seamLineRef.current.style.opacity = ((0.32 + seamCharge * 0.68) * seamFade).toFixed(3);
        }

        // Centered archery bullseye target ring locks in, trembles on hit, then bursts outward
        const bullLock = smoothstep(0.0, 0.025, smoothP);
        const bullPop = smoothstep(0.034, 0.09, smoothP);
        if (bullseyeRef.current) {
          const hitShake =
            smoothP > 0.026 && smoothP < 0.048
              ? Math.sin(smoothP * 920) * 4 * (1 - (smoothP - 0.026) / 0.022)
              : 0;
          const bScale = 0.82 + bullLock * 0.18 + bullPop * 1.45;
          const bOpacity = (0.55 + bullLock * 0.45) * (1 - bullPop);
          bullseyeRef.current.style.transform = `translate3d(${hitShake.toFixed(1)}px, 0, 0) scale(${bScale.toFixed(4)})`;
          bullseyeRef.current.style.opacity = bOpacity.toFixed(3);
        }

        // Whole arrow dives vertically straight down into the center bullseye (0.0 -> 0.034)
        const arrowTravel = smoothstep(0.0, 0.034, smoothP);
        const beforeSplit = smoothP < 0.036;
        if (arrowWholeRef.current) {
          const dropY = (1 - arrowTravel) * -46; // vh above center -> exact 0 bullseye strike
          const arrowScale = 0.92 + arrowTravel * 0.12;
          arrowWholeRef.current.style.opacity = beforeSplit ? '1' : '0';
          arrowWholeRef.current.style.transform = `translate3d(-50%, calc(-50% + ${dropY.toFixed(2)}vh), 0) scale(${arrowScale.toFixed(4)})`;
        }

        // At impact (0.036), arrow splits cleanly down its shaft into twin diverging halves
        const splitT = smoothstep(0.034, 0.11, smoothP);
        const halvesOpacity = beforeSplit ? 0 : 1 - smoothstep(0.068, 0.112, smoothP);
        const splitDist = splitT * Math.min(width * 0.44, 420);
        const splitTilt = splitT * 26;
        if (arrowLeftHalfRef.current) {
          arrowLeftHalfRef.current.style.opacity = halvesOpacity.toFixed(3);
          arrowLeftHalfRef.current.style.transform = `translate3d(calc(-50% - ${splitDist.toFixed(1)}px), calc(-50% + ${(splitT * 18).toFixed(1)}px), 0) rotate(${(-splitTilt).toFixed(2)}deg)`;
        }
        if (arrowRightHalfRef.current) {
          arrowRightHalfRef.current.style.opacity = halvesOpacity.toFixed(3);
          arrowRightHalfRef.current.style.transform = `translate3d(calc(-50% + ${splitDist.toFixed(1)}px), calc(-50% + ${(splitT * 18).toFixed(1)}px), 0) rotate(${splitTilt.toFixed(2)}deg)`;
        }

        // Brief radiant impact flare right at the moment the arrow splits open the seam
        const flashEnv = windowEnvelope(smoothP, 0.028, 0.04, 0.055, 0.092);
        if (impactFlashRef.current) {
          impactFlashRef.current.style.opacity = (flashEnv * 0.85).toFixed(3);
          impactFlashRef.current.style.transform = `translate(-50%, -50%) scale(${(0.3 + flashEnv * 1.4).toFixed(3)})`;
        }

        // Twin full-height curtain halves part dramatically left & right to reveal the warp tunnel
        const doorOpen = smoothstep(0.038, 0.125, smoothP);
        const doorEase = 1 - Math.pow(1 - doorOpen, 2.6);
        const slidePct = doorEase * 102;
        if (leftDoorRef.current) {
          leftDoorRef.current.style.transform = `translate3d(-${slidePct.toFixed(3)}%, 0, 0)`;
        }
        if (rightDoorRef.current) {
          rightDoorRef.current.style.transform = `translate3d(${slidePct.toFixed(3)}%, 0, 0)`;
        }
      } else if (inClosing) {
        // Closing bookend: twin curtains sweep back shut as the split arrow halves fly in & fuse whole
        const closeT = smoothstep(0.87, 0.955, smoothP);
        const closeEase = 1 - Math.pow(1 - closeT, 2.4);
        const slidePct = (1 - closeEase) * 102;

        if (leftDoorRef.current) {
          leftDoorRef.current.style.transform = `translate3d(-${slidePct.toFixed(3)}%, 0, 0)`;
        }
        if (rightDoorRef.current) {
          rightDoorRef.current.style.transform = `translate3d(${slidePct.toFixed(3)}%, 0, 0)`;
        }

        // Twin split halves converge inward from left/right and straighten upright
        const joinT = smoothstep(0.88, 0.956, smoothP);
        const hasJoined = smoothP >= 0.956;
        const convergeDist = (1 - joinT) * Math.min(width * 0.42, 400);
        const convergeTilt = (1 - joinT) * 26;
        const halvesInOpacity = hasJoined ? 0 : smoothstep(0.878, 0.905, smoothP);

        if (arrowLeftHalfRef.current) {
          arrowLeftHalfRef.current.style.opacity = halvesInOpacity.toFixed(3);
          arrowLeftHalfRef.current.style.transform = `translate3d(calc(-50% - ${convergeDist.toFixed(
            1
          )}px), calc(-50% + ${((1 - joinT) * 16).toFixed(1)}px), 0) rotate(${(
            -convergeTilt
          ).toFixed(2)}deg)`;
        }
        if (arrowRightHalfRef.current) {
          arrowRightHalfRef.current.style.opacity = halvesInOpacity.toFixed(3);
          arrowRightHalfRef.current.style.transform = `translate3d(calc(-50% + ${convergeDist.toFixed(
            1
          )}px), calc(-50% + ${((1 - joinT) * 16).toFixed(1)}px), 0) rotate(${convergeTilt.toFixed(
            2
          )}deg)`;
        }

        // Whole arrow locks cleanly back together at center with a subtle settling recoil
        if (arrowWholeRef.current) {
          const lockBounce = hasJoined
            ? Math.sin(smoothstep(0.956, 0.992, smoothP) * Math.PI) * 0.08
            : 0;
          const wholeOpacity = hasJoined ? 1 : 0;
          arrowWholeRef.current.style.opacity = wholeOpacity.toFixed(3);
          arrowWholeRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(
            1 + lockBounce
          ).toFixed(4)})`;
        }

        // Glowing vertical weld seam seals top-to-bottom as halves fuse
        const seamSeal = smoothstep(0.94, 0.985, smoothP);
        if (seamLineRef.current) {
          const seamGlow = windowEnvelope(smoothP, 0.935, 0.958, 0.975, 1.0);
          seamLineRef.current.style.transform = `translateX(-50%) scaleY(${seamSeal.toFixed(4)})`;
          seamLineRef.current.style.opacity = (seamGlow * 0.95).toFixed(3);
        }

        // Bullseye target ring locks smoothly around the rejoined arrow
        const bullIn = smoothstep(0.94, 0.985, smoothP);
        if (bullseyeRef.current) {
          const bScale = 1.4 - bullIn * 0.4;
          bullseyeRef.current.style.transform = `translate3d(0, 0, 0) scale(${bScale.toFixed(4)})`;
          bullseyeRef.current.style.opacity = (bullIn * 0.92).toFixed(3);
        }

        // Crisp luminous welding flash at the exact rejoin frame
        const weldFlash = windowEnvelope(smoothP, 0.942, 0.958, 0.97, 0.996);
        if (impactFlashRef.current) {
          impactFlashRef.current.style.opacity = (weldFlash * 0.82).toFixed(3);
          impactFlashRef.current.style.transform = `translate(-50%, -50%) scale(${(
            0.25 +
            weldFlash * 1.15
          ).toFixed(3)})`;
        }

        // Subtle closing shockwave ring drawn straight on the canvas right before curtains seal
        const closeBlast = clamp((smoothP - 0.915) / 0.06, 0, 1);
        if (closeBlast > 0 && closeBlast < 1) {
          const revR = (1 - closeBlast) * Math.min(width, height) * 0.42 + 18;
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, revR, 0, Math.PI * 2);
          ctx.strokeStyle = dark
            ? `rgba(244, 110, 16, ${(Math.sin(closeBlast * Math.PI) * 0.72).toFixed(3)})`
            : `rgba(255, 45, 200, ${(Math.sin(closeBlast * Math.PI) * 0.68).toFixed(3)})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Fade dark-mode HUD chrome in once opening doors clear & out before closing doors seal
      const hudReveal =
        smoothstep(0.065, 0.135, smoothP) * (1 - smoothstep(0.865, 0.92, smoothP));
      if (topHudRef.current) {
        topHudRef.current.style.opacity = hudReveal.toFixed(3);
      }
      if (bottomHudRef.current) {
        bottomHudRef.current.style.opacity = hudReveal.toFixed(3);
        bottomHudRef.current.style.pointerEvents = hudReveal > 0.25 ? 'auto' : 'none';
      }

      // 6. Scroll-choreographed typography beats
      // Beat 1: BUILD / WITH / PURPOSE. punches straight out of the arrow split (0.068 -> 0.31)
      const b1Env = windowEnvelope(smoothP, 0.068, 0.135, 0.235, 0.31);
      if (beat1Ref.current) {
        const scale = 0.82 + smoothstep(0.068, 0.31, smoothP) * 0.36;
        beat1Ref.current.style.opacity = b1Env.toFixed(3);
        beat1Ref.current.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
        beat1Ref.current.style.visibility = b1Env > 0.005 ? 'visible' : 'hidden';

        b1WordsRef.current.forEach((word, i) => {
          if (!word) return;
          const wordIn = smoothstep(0.072 + i * 0.026, 0.135 + i * 0.026, smoothP);
          word.style.opacity = (0.18 + wordIn * 0.82).toFixed(3);
          word.style.transform = `translate3d(0, ${((1 - wordIn) * 26).toFixed(1)}px, 0)`;
        });
      }

      // Beat 2: FUNDAMENTALS / BEFORE / HYPE. (0.26 -> 0.495)
      const b2Env = windowEnvelope(smoothP, 0.26, 0.33, 0.425, 0.495);
      if (beat2Ref.current) {
        const scale = 0.84 + smoothstep(0.26, 0.495, smoothP) * 0.36;
        beat2Ref.current.style.opacity = b2Env.toFixed(3);
        beat2Ref.current.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
        beat2Ref.current.style.visibility = b2Env > 0.005 ? 'visible' : 'hidden';

        b2WordsRef.current.forEach((word, i) => {
          if (!word) return;
          const wordIn = smoothstep(0.27 + i * 0.024, 0.33 + i * 0.024, smoothP);
          word.style.opacity = (0.16 + wordIn * 0.84).toFixed(3);
          word.style.transform = `translate3d(0, ${((1 - wordIn) * 28).toFixed(1)}px, 0)`;
        });
      }

      // Beat 3: The 4 orbiting journey statements flying past the concentric archery rings (0.42 -> 0.74)
      if (beat3Ref.current) {
        beat3Ref.current.style.visibility = ringEnv > 0.005 ? 'visible' : 'hidden';
        beat3Ref.current.style.opacity = ringEnv.toFixed(3);
      }
      CORRIDOR_NOTES.forEach((note, i) => {
        const el = noteRefs.current[i];
        if (!el) return;
        const start = 0.415 + i * 0.036;
        const end = 0.68 + i * 0.02;
        const local = clamp((smoothP - start) / (end - start), 0, 1);
        const noteOpacity = windowEnvelope(local, 0, 0.22, 0.76, 1.0);
        // Radiate subtly outward from closer to the vanishing point to wide full-screen wings
        const spread = 0.42 + smoothstep(0, 1, local) * 0.78;
        const tx = note.dirX * (spread - 0.85) * (width < 768 ? 28 : 96);
        const ty = note.dirY * (spread - 0.85) * (height < 768 ? 24 : 72);
        const scale = 0.78 + smoothstep(0, 1, local) * 0.32;

        el.style.opacity = noteOpacity.toFixed(3);
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      });

      // Beat 4: Grand climax "CURIOUS. / ALWAYS." settles cleanly before the arrow rejoins (0.71 -> 0.90)
      const b4Env = windowEnvelope(smoothP, 0.705, 0.79, 0.855, 0.908);
      if (beat4Ref.current) {
        const scale = 0.82 + smoothstep(0.705, 0.908, smoothP) * 0.24;
        beat4Ref.current.style.opacity = b4Env.toFixed(3);
        beat4Ref.current.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
        beat4Ref.current.style.visibility = b4Env > 0.005 ? 'visible' : 'hidden';
      }

      // 7. HUD progress thread & counter
      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleX(${smoothP.toFixed(4)})`;
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${String(Math.round(smoothP * 100)).padStart(2, '0')}%`;
      }
      if (hintRef.current) {
        const hintAlpha = 1 - smoothstep(0.05, 0.22, smoothP);
        hintRef.current.style.opacity = hintAlpha.toFixed(3);
      }

      const nextBeat =
        smoothP < 0.27 ? 0 : smoothP < 0.5 ? 1 : smoothP < 0.78 ? 2 : 3;
      if (nextBeat !== lastBeatIdx) {
        lastBeatIdx = nextBeat;
        setActiveBeat(nextBeat);
        if (counterRef.current) {
          counterRef.current.textContent = `${BEATS[nextBeat].index} / 04`;
        }
      }
    };

    const tick = (now: number) => {
      if (isDisposed || !inView || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && inView && !isDisposed && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    // Pause heavy 60fps warp canvas when scrolled well away from #process
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) {
          startLoop();
        }
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0 }
    );
    io.observe(track);

    updateCanvasSize(true);
    // Draw one initial frame right away so entry never flashes empty
    renderFrame(0.016);

    window.addEventListener('resize', scheduleResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      isDisposed = true;
      io.disconnect();
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const jumpToBeat = (ratio: number) => {
    const track = trackRef.current;
    if (!track) return;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
    const targetTop = trackTop + ratio * scrollable;
    if (onJumpTo) {
      onJumpTo(targetTop);
    } else {
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  };

  if (reducedMotion) {
    return (
      <section
        id="process"
        aria-label="Journey manifesto"
        className="relative scroll-mt-20 bg-[#0B090C] px-6 py-28 text-[#F4ECE2] dark:bg-[#050404] dark:text-[#F0EFEF] md:px-10 lg:px-14 xl:px-20 2xl:px-24"
      >
        <div className="mx-auto max-w-[1840px] space-y-20">
          <div className="text-center">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#FF2DC8] dark:text-[#FF6B2B]">
              Journey &amp; Principles
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.8rem,7vw,6.8rem)] font-bold leading-[0.94] tracking-[-0.04em]">
              Build with{' '}
              <span className="font-serif italic font-normal text-[#FF2DC8] dark:text-[#FF6B2B]">
                purpose.
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-10 border-y border-white/12 py-12 md:grid-cols-2 lg:grid-cols-4">
            {CORRIDOR_NOTES.map((note) => (
              <div key={note.id} className="space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.09em] text-[#FF2DC8] dark:text-[#FF6B2B]">
                  {note.eyebrow}
                </p>
                <p className="text-lg font-medium leading-snug text-white">{note.headline}</p>
                <p className="text-sm text-white/60">{note.detail}</p>
              </div>
            ))}
          </div>

          <p className="text-center font-display text-[clamp(2.4rem,6vw,5.6rem)] font-bold leading-none tracking-[-0.04em]">
            Curious.{' '}
            <span className="font-serif italic font-normal text-[#FF2DC8] dark:text-[#FF6B2B]">
              Always.
            </span>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="process"
      ref={trackRef}
      data-immersive-dark="true"
      aria-label="Immersive warp journey"
      className="relative h-[380vh] w-full scroll-mt-0 bg-[#0B090C] dark:bg-[#050404] md:h-[540vh]"
    >
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
        {/* Live 60fps full-bleed hyperspace warp + concentric archery rings canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Arrow-Split Curtain Ignition Overlay — parts cleanly down the center right before Build with purpose */}
        <div
          ref={splitOverlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[25] overflow-hidden"
        >
          {/* Left parting curtain door with glowing inner fracture edge */}
          <div
            ref={leftDoorRef}
            className="absolute inset-y-0 left-0 w-1/2 border-r border-[#E000A8]/55 bg-[#F4ECE2] shadow-[16px_0_48px_rgba(224,0,168,0.28)] will-change-transform dark:border-[#F46E10]/65 dark:bg-[#0A0808] dark:shadow-[16px_0_48px_rgba(244,110,16,0.3)]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_100%_50%,rgba(224,0,168,0.12),transparent_70%)] dark:bg-[radial-gradient(60%_50%_at_100%_50%,rgba(244,110,16,0.16),transparent_70%)]" />
          </div>

          {/* Right parting curtain door with glowing inner fracture edge */}
          <div
            ref={rightDoorRef}
            className="absolute inset-y-0 right-0 w-1/2 border-l border-[#E000A8]/55 bg-[#F4ECE2] shadow-[-16px_0_48px_rgba(224,0,168,0.28)] will-change-transform dark:border-[#F46E10]/65 dark:bg-[#0A0808] dark:shadow-[-16px_0_48px_rgba(244,110,16,0.3)]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_0%_50%,rgba(224,0,168,0.12),transparent_70%)] dark:bg-[radial-gradient(60%_50%_at_0%_50%,rgba(244,110,16,0.16),transparent_70%)]" />
          </div>

          {/* Razor-thin glowing vertical seam line charging down center before split */}
          <div
            ref={seamLineRef}
            className="absolute top-0 bottom-0 left-1/2 w-[2px] origin-center bg-gradient-to-b from-transparent via-[#E000A8] to-transparent shadow-[0_0_18px_rgba(224,0,168,0.9)] will-change-[transform,opacity] dark:via-[#F46E10] dark:shadow-[0_0_20px_rgba(244,110,16,0.95)]"
            style={{ transform: 'translateX(-50%) scaleY(0)', opacity: 0.3 }}
          />

          {/* Centered archery bullseye sightline waiting for the incoming arrow */}
          <div
            ref={bullseyeRef}
            className="absolute top-1/2 left-1/2 flex h-44 w-44 -translate-x-1/2 -translate-y-1/2 items-center justify-center will-change-[transform,opacity] md:h-56 md:w-56"
          >
            <svg viewBox="0 0 180 180" className="h-full w-full" fill="none">
              <circle
                cx="90"
                cy="90"
                r="82"
                strokeWidth="1.2"
                strokeDasharray="6 6"
                className="stroke-[#0B0A0C]/22 dark:stroke-white/22"
              />
              <circle
                cx="90"
                cy="90"
                r="56"
                strokeWidth="1.4"
                className="stroke-[#0B0A0C]/35 dark:stroke-white/32"
              />
              <circle
                cx="90"
                cy="90"
                r="30"
                strokeWidth="1.8"
                className="stroke-[#E000A8] dark:stroke-[#F46E10]"
              />
              <circle cx="90" cy="90" r="6" className="fill-[#E000A8] dark:fill-[#F46E10]" />
              {/* Precision crosshair ticks */}
              <path
                d="M90 2V18M90 162V178M2 90H18M162 90H178"
                strokeWidth="1.4"
                strokeLinecap="round"
                className="stroke-[#E000A8]/75 dark:stroke-[#F46E10]/75"
              />
            </svg>
            <span className="absolute -bottom-9 font-mono text-[10px] uppercase tracking-[0.18em] whitespace-nowrap text-[#0B0A0C]/55 dark:text-white/50">
              Release ↓
            </span>
          </div>

          {/* Radiant center flare popping at the exact split instant */}
          <div
            ref={impactFlashRef}
            className="absolute top-1/2 left-1/2 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(224,0,168,0.65)_34%,transparent_72%)] will-change-[transform,opacity] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(244,110,16,0.72)_34%,rgba(224,10,10,0.32)_54%,transparent_72%)] md:blur-xl"
            style={{ opacity: 0, transform: 'translate(-50%, -50%) scale(0.3)' }}
          />

          {/* Intact descending archery arrow diving straight into the bullseye */}
          <div
            ref={arrowWholeRef}
            className="absolute top-1/2 left-1/2 h-[220px] w-14 will-change-[transform,opacity] md:h-[260px]"
            style={{ transform: 'translate3d(-50%, calc(-50% - 46vh), 0)' }}
          >
            <svg viewBox="0 0 56 260" className="h-full w-full md:drop-shadow-[0_0_16px_rgba(224,0,168,0.55)] md:dark:drop-shadow-[0_0_18px_rgba(244,110,16,0.65)]" fill="none">
              {/* Fletching vanes */}
              <path
                d="M28 42L10 14M28 42L46 14M28 62L14 38M28 62L42 38"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="stroke-[#0B0A0C]/85 dark:stroke-[#F0EFEF]"
              />
              {/* Main arrow shaft */}
              <line
                x1="28"
                y1="10"
                x2="28"
                y2="218"
                strokeWidth="4.5"
                strokeLinecap="round"
                className="stroke-[#0B0A0C] dark:stroke-[#F0EFEF]"
              />
              {/* Glowing core energy vein */}
              <line
                x1="28"
                y1="26"
                x2="28"
                y2="212"
                strokeWidth="1.6"
                strokeLinecap="round"
                className="stroke-[#E000A8] dark:stroke-[#F46E10]"
              />
              {/* Razor broadhead arrowhead */}
              <path
                d="M28 254L10 206L28 218L46 206L28 254Z"
                className="fill-[#E000A8] dark:fill-[#F46E10]"
              />
            </svg>
          </div>

          {/* Left split half of the arrow flying away left on impact */}
          <div
            ref={arrowLeftHalfRef}
            className="absolute top-1/2 left-1/2 h-[220px] w-14 will-change-[transform,opacity] md:h-[260px]"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
          >
            <svg viewBox="0 0 56 260" className="h-full w-full md:drop-shadow-[0_0_16px_rgba(224,0,168,0.65)] md:dark:drop-shadow-[0_0_18px_rgba(244,110,16,0.75)]" fill="none">
              <defs>
                <clipPath id="arrow-split-left">
                  <rect x="0" y="0" width="28" height="260" />
                </clipPath>
              </defs>
              <g clipPath="url(#arrow-split-left)">
                <path
                  d="M28 42L10 14M28 62L14 38"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  className="stroke-[#0B0A0C]/85 dark:stroke-[#F0EFEF]"
                />
                <line
                  x1="28"
                  y1="10"
                  x2="28"
                  y2="218"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  className="stroke-[#0B0A0C] dark:stroke-[#F0EFEF]"
                />
                <path
                  d="M28 254L10 206L28 218V254Z"
                  className="fill-[#E000A8] dark:fill-[#F46E10]"
                />
              </g>
              {/* Bright split edge seam */}
              <line
                x1="27.2"
                y1="16"
                x2="27.2"
                y2="246"
                strokeWidth="1.4"
                className="stroke-white"
              />
            </svg>
          </div>

          {/* Right split half of the arrow flying away right on impact */}
          <div
            ref={arrowRightHalfRef}
            className="absolute top-1/2 left-1/2 h-[220px] w-14 will-change-[transform,opacity] md:h-[260px]"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
          >
            <svg viewBox="0 0 56 260" className="h-full w-full md:drop-shadow-[0_0_16px_rgba(224,0,168,0.65)] md:dark:drop-shadow-[0_0_18px_rgba(244,110,16,0.75)]" fill="none">
              <defs>
                <clipPath id="arrow-split-right">
                  <rect x="28" y="0" width="28" height="260" />
                </clipPath>
              </defs>
              <g clipPath="url(#arrow-split-right)">
                <path
                  d="M28 42L46 14M28 62L42 38"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  className="stroke-[#0B0A0C]/85 dark:stroke-[#F0EFEF]"
                />
                <line
                  x1="28"
                  y1="10"
                  x2="28"
                  y2="218"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  className="stroke-[#0B0A0C] dark:stroke-[#F0EFEF]"
                />
                <path
                  d="M28 254L46 206L28 218V254Z"
                  className="fill-[#E000A8] dark:fill-[#F46E10]"
                />
              </g>
              {/* Bright split edge seam */}
              <line
                x1="28.8"
                y1="16"
                x2="28.8"
                y2="246"
                strokeWidth="1.4"
                className="stroke-white"
              />
            </svg>
          </div>
        </div>

        {/* Beat 1: BUILD WITH PURPOSE. */}
        <div
          ref={beat1Ref}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <h2 className="font-display text-[clamp(3rem,9.2vw,10.5rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em] text-[#F4ECE2] dark:text-[#F0EFEF]">
            <span
              ref={(el) => {
                b1WordsRef.current[0] = el;
              }}
              className="block will-change-[transform,opacity]"
            >
              Build
            </span>
            <span
              ref={(el) => {
                b1WordsRef.current[1] = el;
              }}
              className="block text-white/85 will-change-[transform,opacity]"
            >
              with
            </span>
            <span
              ref={(el) => {
                b1WordsRef.current[2] = el;
              }}
              className="block font-serif italic font-normal lowercase text-[1.16em] leading-[0.88] text-[#FF2DC8] will-change-[transform,opacity] dark:text-[#FF6B2B]"
            >
              purpose.
            </span>
          </h2>
        </div>

        {/* Beat 2: FUNDAMENTALS BEFORE HYPE. */}
        <div
          ref={beat2Ref}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <h2 className="font-display text-[clamp(2.4rem,7.8vw,8.6rem)] font-bold uppercase leading-[0.9] tracking-[-0.045em] text-[#F4ECE2] dark:text-[#F0EFEF]">
            <span
              ref={(el) => {
                b2WordsRef.current[0] = el;
              }}
              className="block will-change-[transform,opacity]"
            >
              Fundamentals
            </span>
            <span
              ref={(el) => {
                b2WordsRef.current[1] = el;
              }}
              className="block text-white/80 will-change-[transform,opacity]"
            >
              before
            </span>
            <span
              ref={(el) => {
                b2WordsRef.current[2] = el;
              }}
              className="block font-serif italic font-normal lowercase text-[1.16em] leading-[0.9] text-[#FF2DC8] will-change-[transform,opacity] dark:text-[#FF6B2B]"
            >
              hype.
            </span>
          </h2>
        </div>

        {/* Beat 3: Floating 4-Quadrant Journey Notes radiating past the concentric archery target tunnel */}
        <div
          ref={beat3Ref}
          className="pointer-events-none absolute inset-0 z-20 will-change-opacity"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <div className="relative mx-auto h-full w-full max-w-[1840px]">
            {CORRIDOR_NOTES.map((note, idx) => {
              const posClass =
                note.quadrant === 'top-right'
                  ? 'top-[13%] right-5 text-right md:top-[21%] md:right-14 lg:right-20 xl:right-24'
                  : note.quadrant === 'mid-left'
                    ? 'top-[32%] left-5 text-left md:top-[42%] md:left-14 lg:left-20 xl:left-24'
                    : note.quadrant === 'bottom-left'
                      ? 'bottom-[13%] left-5 text-left md:bottom-[22%] md:left-24 lg:left-40 xl:left-52'
                      : 'top-[52%] right-5 text-right md:top-[56%] md:right-14 lg:right-24 xl:right-32';

              return (
                <div
                  key={note.id}
                  ref={(el) => {
                    noteRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0 }}
                  className={`absolute max-w-[235px] will-change-[transform,opacity] sm:max-w-[320px] xl:max-w-[360px] ${posClass}`}
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#FF2DC8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] dark:text-[#FF8547] md:text-[11px]">
                    {note.eyebrow}
                  </p>
                  <p className="mt-1 font-display text-base font-semibold leading-snug tracking-[-0.02em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] sm:mt-1.5 sm:text-xl md:text-2xl">
                    {note.headline}
                  </p>
                  <p className="mt-1 font-mono text-[10px] leading-relaxed text-white/65 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:mt-1.5 sm:text-[11px]">
                    {note.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Beat 4: Monumental Closing Climax */}
        <div
          ref={beat4Ref}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <h2 className="font-display text-[clamp(3rem,9.6vw,11rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em] text-[#F4ECE2] dark:text-[#F0EFEF]">
            <span className="block">Curious.</span>
            <span className="block font-serif italic font-normal lowercase text-[1.16em] leading-[0.88] text-[#FF2DC8] dark:text-[#FF6B2B]">
              Always.
            </span>
          </h2>
          <p className="mt-6 font-mono text-xs uppercase tracking-[0.14em] text-white/68 md:text-sm">
            Code, AI &amp; systems — Neelesh Paira
          </p>
        </div>

        {/* Minimal edge HUD chrome — unobtrusive, unboxed, zero pills */}
        <div
          ref={topHudRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-x-0 top-20 z-30 mx-auto flex max-w-[1840px] items-center justify-between px-6 font-mono text-[10px] uppercase tracking-[0.11em] text-white/55 will-change-opacity md:top-24 md:px-10 md:text-[11px] lg:px-14 xl:px-20 2xl:px-24"
        >
          <div className="flex items-center gap-3">
            <span className="text-white/80">Journey</span>
            <span ref={hintRef} className="hidden transition-opacity sm:inline text-white/62">
              · Scroll to fly through
            </span>
          </div>
          <div className="flex items-center gap-4 tabular-nums">
            <span ref={counterRef} className="text-[#FF2DC8] dark:text-[#FF6B2B]">
              01 / 04
            </span>
            <span ref={pctRef} className="hidden sm:inline text-white/62">
              00%
            </span>
          </div>
        </div>

        {/* Bottom quiet clickable beat anchors + razor-thin progress filament */}
        <div
          ref={bottomHudRef}
          style={{ opacity: 0, pointerEvents: 'none' }}
          className="absolute inset-x-0 bottom-7 z-30 mx-auto w-full max-w-[1840px] px-6 will-change-opacity md:bottom-9 md:px-10 lg:px-14 xl:px-20 2xl:px-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 font-mono text-[10px] uppercase tracking-[0.09em] md:text-[11px]">
            {BEATS.map((beat, idx) => {
              const active = idx === activeBeat;
              return (
                <button
                  key={beat.index}
                  type="button"
                  onClick={() => jumpToBeat(beat.ratio)}
                  className={`cursor-pointer whitespace-nowrap transition-colors duration-200 ${
                    active
                      ? 'font-bold text-[#FF2DC8] dark:text-[#FF6B2B]'
                      : 'text-white/62 hover:text-white'
                  }`}
                >
                  {beat.index}. {beat.label}
                </button>
              );
            })}
          </div>
          <div className="h-px w-full bg-white/14">
            <div
              ref={progressLineRef}
              style={{ transform: 'scaleX(0)' }}
              className="h-[1.5px] w-full origin-left bg-gradient-to-r from-white/40 via-[#E000A8] to-[#FF2DC8] will-change-transform dark:from-[#740202] dark:via-[#E00A0A] dark:to-[#F46E10]"
            />
          </div>
        </div>
      </div>
    </section>
  );
});
