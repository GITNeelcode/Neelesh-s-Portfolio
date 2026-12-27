import { useEffect, useId, useRef, useState } from 'react';

interface HeroMannequin3DProps {
  isDark: boolean;
  ready: boolean;
}

interface TurnaroundFrame {
  id: 'front' | 'right' | 'back' | 'left';
  label: string;
  src: string;
  yawDeg: number;
  core?: { x: number; y: number; size: number };
}

const TURNAROUND_FRAMES: TurnaroundFrame[] = [
  {
    id: 'front',
    label: 'Front',
    src: '/assets/aistudio/image_fcf00ac5.png',
    yawDeg: 0,
    // Measured exact normalized chest Arc Reactor coordinates on image_fcf00ac5.png
    core: { x: 0.465, y: 0.226, size: 120 },
  },
  {
    id: 'right',
    label: 'Right',
    src: '/assets/aistudio/image_f0442a86.png',
    yawDeg: 90,
  },
  {
    id: 'back',
    label: 'Back',
    src: '/assets/aistudio/image_2c7cd9bd.png',
    yawDeg: 180,
    // Measured exact normalized back thruster core coordinates on image_2c7cd9bd.png
    core: { x: 0.484, y: 0.243, size: 126 },
  },
  {
    id: 'left',
    label: 'Left',
    src: '/assets/aistudio/image_0daea033.png',
    yawDeg: 270,
  },
];

interface ProcessedSprite {
  id: TurnaroundFrame['id'];
  dataUrl: string;
  objectUrl?: string;
  /** Core bloom coordinates mapped cleanly into normalized square sprite space (0..1). */
  core?: { x: number; y: number; size: number };
}

/**
 * Removes the smooth radial charcoal studio vignette strictly via gradient-aware
 * border-seeded BFS flood-fill (preserving every dark mechanical joint inside the armor),
 * feathers and decontaminates outer silhouette edges to eliminate grey halos on Light
 * and Dark backgrounds, then applies 2x high-res supersampling, unsharp-mask sharpening,
 * and subtle metallic contrast/vibrance enhancement.
 */
function detectCompactDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
}

function processArmorSprite(frame: TurnaroundFrame, compact: boolean): Promise<ProcessedSprite> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const work = document.createElement('canvas');
        work.width = w;
        work.height = h;
        const ctx = work.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ id: frame.id, dataUrl: frame.src, core: frame.core });
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        // Gradient-aware studio background classifier:
        // The reference studio backdrop is a smooth cool neutral-gray vignette (RGB ~24..64)
        // with very low chroma. Checking pixel-to-neighbor diff stops the flood-fill cleanly
        // at the armor's sharp silhouette without eating inner dark joints.
        const isStudioGray = (idx: number) => {
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const chroma = maxC - minC;
          return maxC <= 64 && chroma <= 10 && b >= r - 2 && g >= r - 2;
        };

        const neighborDiff = (i1: number, i2: number) =>
          Math.abs(d[i1] - d[i2]) +
          Math.abs(d[i1 + 1] - d[i2 + 1]) +
          Math.abs(d[i1 + 2] - d[i2 + 2]);

        const bgMask = new Uint8Array(w * h);
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let qHead = 0;
        let qTail = 0;

        const seedIfBg = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          visited[p] = 1;
          if (isStudioGray(p * 4)) {
            bgMask[p] = 1;
            queue[qTail++] = p;
          }
        };

        for (let x = 0; x < w; x++) {
          seedIfBg(x, 0);
          seedIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          seedIfBg(0, y);
          seedIfBg(w - 1, y);
        }

        while (qHead < qTail) {
          const p = queue[qHead++];
          const pIdx = p * 4;
          const x = p % w;
          const y = (p - x) / w;

          if (x > 0) {
            const np = p - 1;
            if (!visited[np]) {
              const ni = np * 4;
              if (isStudioGray(ni) && neighborDiff(pIdx, ni) <= 12) {
                visited[np] = 1;
                bgMask[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
          if (x < w - 1) {
            const np = p + 1;
            if (!visited[np]) {
              const ni = np * 4;
              if (isStudioGray(ni) && neighborDiff(pIdx, ni) <= 12) {
                visited[np] = 1;
                bgMask[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
          if (y > 0) {
            const np = p - w;
            if (!visited[np]) {
              const ni = np * 4;
              if (isStudioGray(ni) && neighborDiff(pIdx, ni) <= 12) {
                visited[np] = 1;
                bgMask[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
          if (y < h - 1) {
            const np = p + w;
            if (!visited[np]) {
              const ni = np * 4;
              if (isStudioGray(ni) && neighborDiff(pIdx, ni) <= 12) {
                visited[np] = 1;
                bgMask[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
        }

        // Remove any lingering neutral dark floor-shadow specks in the bottom 8%
        for (let y = Math.floor(h * 0.92); y < h; y++) {
          for (let x = 0; x < w; x++) {
            const p = y * w + x;
            if (bgMask[p]) continue;
            const i = p * 4;
            const maxC = Math.max(d[i], d[i + 1], d[i + 2]);
            const chroma = maxC - Math.min(d[i], d[i + 1], d[i + 2]);
            if (maxC <= 50 && chroma <= 8) bgMask[p] = 1;
          }
        }

        // Tight bounding box of the clean armor cutout
        let minX = w;
        let maxX = 0;
        let minY = h;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (!bgMask[y * w + x]) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        // Soft 1px silhouette alpha feathering + anti-halo edge decontamination
        const alphaOut = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const p = y * w + x;
            if (bgMask[p]) {
              alphaOut[p] = 0;
              continue;
            }
            let bgNeighbors = 0;
            let avgR = 0;
            let avgG = 0;
            let avgB = 0;
            let solidN = 0;
            for (let dy = -1; dy <= 1; dy++) {
              const ny = y + dy;
              if (ny < 0 || ny >= h) continue;
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx;
                if (nx < 0 || nx >= w || (dx === 0 && dy === 0)) continue;
                const np = ny * w + nx;
                if (bgMask[np]) {
                  bgNeighbors++;
                } else {
                  const ni = np * 4;
                  avgR += d[ni];
                  avgG += d[ni + 1];
                  avgB += d[ni + 2];
                  solidN++;
                }
              }
            }

            const idx = p * 4;
            if (bgNeighbors === 0) {
              alphaOut[p] = 255;
            } else {
              const maxC = Math.max(d[idx], d[idx + 1], d[idx + 2]);
              const chroma = maxC - Math.min(d[idx], d[idx + 1], d[idx + 2]);
              // Drop residual low-chroma grey fringe clinging right to the edge
              if (maxC <= 76 && chroma <= 12 && bgNeighbors >= 2) {
                alphaOut[p] = 0;
              } else {
                alphaOut[p] = Math.max(48, Math.round(255 * (1 - bgNeighbors * 0.12)));
                // Pull fringe pixel color toward clean inner armor neighbors to kill dark halo
                if (solidN > 0) {
                  d[idx] = Math.round(d[idx] * 0.45 + (avgR / solidN) * 0.55);
                  d[idx + 1] = Math.round(d[idx + 1] * 0.45 + (avgG / solidN) * 0.55);
                  d[idx + 2] = Math.round(d[idx + 2] * 0.45 + (avgB / solidN) * 0.55);
                }
              }
            }
          }
        }

        for (let p = 0; p < w * h; p++) {
          d[p * 4 + 3] = alphaOut[p];
        }
        ctx.putImageData(imageData, 0, 0);

        if (maxX <= minX || maxY <= minY) {
          resolve({ id: frame.id, dataUrl: frame.src, core: frame.core });
          return;
        }

        // Right-size output buffer: 540x740 on desktop, 320x438 on mobile phones (~2.85x fewer pixels)
        const OUT_W = compact ? 320 : 540;
        const OUT_H = compact ? 438 : 740;
        const TARGET_ARMOR_H = compact ? 396 : 670;

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;
        const scale = TARGET_ARMOR_H / cropH;
        const drawW = cropW * scale;
        const drawH = cropH * scale;
        const drawX = (OUT_W - drawW) / 2;
        const drawY = (OUT_H - drawH) / 2 - (compact ? 2 : 4);

        const out = document.createElement('canvas');
        out.width = OUT_W;
        out.height = OUT_H;
        const octx = out.getContext('2d', { willReadFrequently: !compact });
        if (!octx) {
          resolve({ id: frame.id, dataUrl: frame.src, core: frame.core });
          return;
        }
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(work, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);

        // Apply crisp luminance unsharp-mask sharpening + subtle metallic punch strictly on desktop
        // (mobile stays razor sharp natively while skipping ~1.6M interior pixel ops on phone CPUs)
        if (!compact) {
          const hd = octx.getImageData(0, 0, OUT_W, OUT_H);
          const px = hd.data;
          const copy = new Uint8ClampedArray(px);
          const amount = 0.85;
          const contrast = 1.07;
          const satBoost = 1.12;

          for (let y = 1; y < OUT_H - 1; y++) {
            const row = y * OUT_W;
            for (let x = 1; x < OUT_W - 1; x++) {
              const p = row + x;
              const i = p * 4;
              const a = copy[i + 3];
              if (a < 18) continue;

              // Only sharpen interior pixels so silhouette edges stay silky smooth
              const neighborsOpaque =
                copy[(p - 1) * 4 + 3] > 180 &&
                copy[(p + 1) * 4 + 3] > 180 &&
                copy[(p - OUT_W) * 4 + 3] > 180 &&
                copy[(p + OUT_W) * 4 + 3] > 180;

              let r = copy[i];
              let g = copy[i + 1];
              let b = copy[i + 2];

              if (neighborsOpaque) {
                const lapR =
                  r * 4 - copy[(p - 1) * 4] - copy[(p + 1) * 4] - copy[(p - OUT_W) * 4] - copy[(p + OUT_W) * 4];
                const lapG =
                  g * 4 -
                  copy[(p - 1) * 4 + 1] -
                  copy[(p + 1) * 4 + 1] -
                  copy[(p - OUT_W) * 4 + 1] -
                  copy[(p + OUT_W) * 4 + 1];
                const lapB =
                  b * 4 -
                  copy[(p - 1) * 4 + 2] -
                  copy[(p + 1) * 4 + 2] -
                  copy[(p - OUT_W) * 4 + 2] -
                  copy[(p + OUT_W) * 4 + 2];

                // Soft luminance-guided sharpening to keep micro-seams crisp with zero noise halos
                const lumLap = lapR * 0.299 + lapG * 0.587 + lapB * 0.114;
                const sharp = Math.max(-28, Math.min(28, lumLap * amount * 0.45));
                r += sharp;
                g += sharp;
                b += sharp;
              }

              // Subtle photographic S-curve contrast + candy-crimson / gold vibrance lift
              r = (r - 128) * contrast + 128;
              g = (g - 128) * contrast + 128;
              b = (b - 128) * contrast + 128;
              const lum = r * 0.299 + g * 0.587 + b * 0.114;
              r = lum + (r - lum) * satBoost;
              g = lum + (g - lum) * satBoost;
              b = lum + (b - lum) * satBoost;

              px[i] = r < 0 ? 0 : r > 255 ? 255 : r;
              px[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
              px[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
            }
          }
          octx.putImageData(hd, 0, 0);
        }

        let mappedCore: ProcessedSprite['core'] = undefined;
        if (frame.core) {
          const cxPx = frame.core.x * w;
          const cyPx = frame.core.y * h;
          const mappedX = (drawX + (cxPx - minX) * scale) / OUT_W;
          const mappedY = (drawY + (cyPx - minY) * scale) / OUT_H;
          mappedCore = { x: mappedX, y: mappedY, size: frame.core.size };
        }

        if (typeof out.toBlob === 'function') {
          out.toBlob((blob) => {
            if (blob) {
              const objectUrl = URL.createObjectURL(blob);
              resolve({
                id: frame.id,
                dataUrl: objectUrl,
                objectUrl,
                core: mappedCore,
              });
            } else {
              resolve({
                id: frame.id,
                dataUrl: out.toDataURL('image/png'),
                core: mappedCore,
              });
            }
          }, 'image/png');
        } else {
          resolve({
            id: frame.id,
            dataUrl: out.toDataURL('image/png'),
            core: mappedCore,
          });
        }
      } catch {
        resolve({ id: frame.id, dataUrl: frame.src, core: frame.core });
      }
    };
    img.onerror = () => resolve({ id: frame.id, dataUrl: frame.src, core: frame.core });
    img.src = frame.src;
  });
}

interface DepthSliceConfig {
  z: number;
  scale: number;
  brightness: number;
  saturate: number;
}

// Extruded rear silhouette slices creating tangible machined 3D armor thickness on tilt/spin
const DEPTH_SLICES: DepthSliceConfig[] = [
  { z: -22, scale: 0.99, brightness: 0.26, saturate: 0.65 },
  { z: -16, scale: 0.993, brightness: 0.38, saturate: 0.72 },
  { z: -10, scale: 0.996, brightness: 0.52, saturate: 0.8 },
  { z: -5, scale: 0.9985, brightness: 0.68, saturate: 0.88 },
];

interface OrbitMoteConfig {
  radiusX: number;
  radiusZ: number;
  baseY: number;
  bobAmp: number;
  speed: number;
  phase: number;
  size: number;
  tone: 'cyan' | 'accent';
}

// True 3D orbiting energy motes sweeping behind (z < 0) and in front of (z > 0) the armor
const ORBIT_MOTES: OrbitMoteConfig[] = [
  { radiusX: 43, radiusZ: 72, baseY: 22, bobAmp: 3.2, speed: 0.62, phase: 0.2, size: 4, tone: 'cyan' },
  { radiusX: 46, radiusZ: 82, baseY: 36, bobAmp: 2.8, speed: -0.48, phase: 1.8, size: 3, tone: 'accent' },
  { radiusX: 40, radiusZ: 68, baseY: 50, bobAmp: 3.5, speed: 0.54, phase: 3.1, size: 3.5, tone: 'cyan' },
  { radiusX: 44, radiusZ: 78, baseY: 64, bobAmp: 2.4, speed: -0.58, phase: 4.4, size: 4, tone: 'accent' },
  { radiusX: 37, radiusZ: 64, baseY: 78, bobAmp: 2.6, speed: 0.68, phase: 5.5, size: 3, tone: 'cyan' },
  { radiusX: 48, radiusZ: 88, baseY: 28, bobAmp: 4.0, speed: -0.36, phase: 2.5, size: 2.5, tone: 'cyan' },
  { radiusX: 42, radiusZ: 74, baseY: 44, bobAmp: 3.0, speed: 0.44, phase: 0.9, size: 2.5, tone: 'accent' },
  { radiusX: 35, radiusZ: 60, baseY: 16, bobAmp: 2.2, speed: -0.52, phase: 3.9, size: 3, tone: 'cyan' },
  { radiusX: 45, radiusZ: 80, baseY: 70, bobAmp: 3.4, speed: 0.4, phase: 1.2, size: 3.5, tone: 'accent' },
  { radiusX: 39, radiusZ: 66, baseY: 57, bobAmp: 2.8, speed: -0.64, phase: 5.0, size: 2.5, tone: 'cyan' },
];

function wrapAngle360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestDeltaDeg(a: number, b: number): number {
  const diff = wrapAngle360(a - b + 180) - 180;
  return diff;
}

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Interactive volumetric 3D turnaround avatar showcasing the user's real Iron Man suit
 * reference angles (Front, Right, Back, Left) with studio background removed, 100%-solid
 * critically-damped turntable rotation, drag flick inertia, directional horizontal motion
 * blur, extruded depth thickness, silhouette-masked specular sheen & Fresnel rim lighting,
 * multi-plane orbital HUD arcs, 3D orbiting micro-motes, dynamic ground shadow, and live
 * Arc Reactor bloom.
 */
export function HeroMannequin3D({ isDark, ready }: HeroMannequin3DProps) {
  const rawId = useId();
  const blurFilterId = `im-turn-blur-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sliceGroupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frontFaceRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const coreRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const moteRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const blurNodeRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const ringOuterRef = useRef<HTMLDivElement | null>(null);
  const ringInnerRef = useRef<HTMLDivElement | null>(null);
  const backHaloRef = useRef<HTMLDivElement | null>(null);
  const diagBackRef = useRef<HTMLDivElement | null>(null);
  const diagFrontRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);

  const [compactMode] = useState<boolean>(() => detectCompactDevice());
  const [sprites, setSprites] = useState<Partial<Record<TurnaroundFrame['id'], ProcessedSprite>>>(
    {}
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const yawTargetRef = useRef(0);
  const yawSmoothRef = useRef(0);
  const yawVelRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startYaw: number;
    lastX: number;
    lastTime: number;
    vel: number;
  }>({
    active: false,
    startX: 0,
    startYaw: 0,
    lastX: 0,
    lastTime: 0,
    vel: 0,
  });
  const activeIdxRef = useRef(0);

  // Process armor frames sequentially with yields so the preloader stays buttery smooth.
  // On mobile phones, process ONLY the visible Front frame immediately so opening is ~4x faster,
  // then process Right/Back/Left quietly in the background after the preloader finishes.
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];
    const framesToRun = compactMode ? [TURNAROUND_FRAMES[0]] : TURNAROUND_FRAMES;

    const run = async () => {
      const map: Partial<Record<TurnaroundFrame['id'], ProcessedSprite>> = {};
      for (const frame of framesToRun) {
        if (cancelled) break;
        const res = await processArmorSprite(frame, compactMode);
        if (res.objectUrl) {
          if (cancelled) {
            URL.revokeObjectURL(res.objectUrl);
            break;
          }
          createdUrls.push(res.objectUrl);
        }
        map[res.id] = res;
        // Yield a macrotask between frames so the preloader animation never drops frames
        await new Promise((r) => window.setTimeout(r, compactMode ? 24 : 16));
      }
      if (!cancelled) {
        setSprites((prev) => ({ ...prev, ...map }));
      }
    };

    void run();

    return () => {
      cancelled = true;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [compactMode]);

  // On mobile, lazily process the remaining 3 turnaround angles only after the hero is open
  useEffect(() => {
    if (!compactMode || !ready) return;
    let cancelled = false;
    const createdUrls: string[] = [];
    const remaining = TURNAROUND_FRAMES.slice(1);

    const runRest = async () => {
      await new Promise((r) => window.setTimeout(r, 220));
      for (const frame of remaining) {
        if (cancelled) break;
        const res = await processArmorSprite(frame, true);
        if (res.objectUrl) {
          if (cancelled) {
            URL.revokeObjectURL(res.objectUrl);
            break;
          }
          createdUrls.push(res.objectUrl);
        }
        if (!cancelled) {
          setSprites((prev) => ({ ...prev, [res.id]: res }));
        }
        await new Promise((r) => window.setTimeout(r, 90));
      }
    };

    void runRest();

    return () => {
      cancelled = true;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [compactMode, ready]);

  const readyRef = useRef(ready);
  const startLoopRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    readyRef.current = ready;
    if (ready) {
      startLoopRef.current?.();
    }
  }, [ready]);

  // Silky 60fps volumetric tilt, idle breathing/yaw sway, cursor specular lighting,
  // extruded 3D cross-turn, orbiting HUD arcs, 3D motes & dynamic ground shadow
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let inView = true;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerTargetRef.current.x = Math.max(
        -1,
        Math.min(1, (e.clientX / (window.innerWidth || 1) - 0.5) * 2)
      );
      pointerTargetRef.current.y = Math.max(
        -1,
        Math.min(1, -(e.clientY / (window.innerHeight || 1) - 0.5) * 2)
      );
    };

    const tick = (now: number) => {
      const vh = window.innerHeight || 1;
      if (!readyRef.current || document.hidden || !inView || window.scrollY > vh * 1.25) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      if (!reduced) elapsed += dt;

      const kPtr = 1 - Math.exp(-dt * 5.0);
      pointerSmoothRef.current.x +=
        (pointerTargetRef.current.x - pointerSmoothRef.current.x) * kPtr;
      pointerSmoothRef.current.y +=
        (pointerTargetRef.current.y - pointerSmoothRef.current.y) * kPtr;

      // Critically damped turntable spring when settling / button-spinning;
      // crisp direct tracking while dragging so the suit feels locked to your hand.
      if (dragStateRef.current.active) {
        const prevYaw = yawSmoothRef.current;
        const kDrag = 1 - Math.exp(-dt * 22);
        yawSmoothRef.current += (yawTargetRef.current - yawSmoothRef.current) * kDrag;
        yawVelRef.current = (yawSmoothRef.current - prevYaw) / dt;
      } else {
        const omega = 5.2;
        const zeta = 0.96;
        const error = yawTargetRef.current - yawSmoothRef.current;
        const accel = omega * omega * error - 2 * zeta * omega * yawVelRef.current;
        yawVelRef.current += accel * dt;
        yawSmoothRef.current += yawVelRef.current * dt;
        if (Math.abs(error) < 0.04 && Math.abs(yawVelRef.current) < 0.2) {
          yawSmoothRef.current = yawTargetRef.current;
          yawVelRef.current = 0;
        }
      }

      const px = pointerSmoothRef.current.x;
      const py = pointerSmoothRef.current.y;
      const normYaw = wrapAngle360(yawSmoothRef.current);
      const speedDeg = Math.abs(yawVelRef.current);
      const scrollRatio = Math.min(window.scrollY / vh, 1);

      // Living idle levitation, subtle breathing pitch & hero yaw sway when settled
      const turnQuiet = Math.max(0, 1 - speedDeg / 45);
      const floatY = reduced ? 0 : Math.sin(elapsed * 1.4) * (compactMode ? 6 : 9);
      const idleYaw =
        reduced || dragStateRef.current.active
          ? 0
          : Math.sin(elapsed * 0.58) * (compactMode ? 3.5 : 5.2) * turnQuiet;
      const idlePitch = reduced ? 0 : Math.cos(elapsed * 1.1) * 1.25;
      const breathe = reduced ? 1 : 0.94 + Math.sin(elapsed * 2.6) * 0.08;

      const tiltY = px * 14 + idleYaw;
      const tiltX = py * 8.5 + idlePitch;

      if (rigRef.current) {
        rigRef.current.style.transform = `translate3d(0, ${(
          floatY -
          scrollRatio * 28
        ).toFixed(2)}px, 0) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
      }

      // Pure horizontal whip-pan motion blur scaled strictly to angular velocity (desktop only)
      const blurX =
        reduced || compactMode ? 0 : Math.min(3.4, Math.max(0, speedDeg - 16) * 0.0085);
      const useBlur = blurX > 0.07;
      if (useBlur && blurNodeRef.current) {
        blurNodeRef.current.setAttribute('stdDeviation', `${blurX.toFixed(2)} 0`);
      }

        // Sector-based 100%-solid 3D turntable rotation:
        // Adjacent views rotate together along a unified cylindrical arc with zero opacity dip.
        const sectorF = normYaw / 90;
        const idxA = Math.floor(sectorF) % 4;
        const idxB = (idxA + 1) % 4;
        const u = sectorF - Math.floor(sectorF);
        const s = smootherstep(0, 1, u);
        const turnPulse = Math.sin(u * Math.PI);

        // Dynamic light vector driven by mouse + idle yaw drift + rotation angle sweep
        const baseLightX = Math.max(10, Math.min(90, 50 + px * 32 + idleYaw * 1.4));
        const baseLightY = Math.max(8, Math.min(82, 26 - py * 24));
        const nearestIdx = Math.round(sectorF) % 4;

        for (let i = 0; i < TURNAROUND_FRAMES.length; i++) {
          const el = layerRefs.current[i];
          if (!el) continue;

          const isA = i === idxA;
          const isB = i === idxB && u > 0.0005;

          if (!isA && !isB) {
            el.style.visibility = 'hidden';
            el.style.opacity = '0';
            continue;
          }

          let alpha = 1;
          let rotY = 0;
          let zShift = 0;
          let scale = 1;
          let xShift = 0;
          let zIdx = 18;
          let shade = 1;

          if (isA) {
            // Outgoing face stays 100% solid past halfway (u <= 0.50), turning away smoothly
            alpha = u <= 0.5 ? 1 : 1 - smootherstep(0.5, 0.96, u);
            rotY = s * 56;
            const rotRad = (rotY * Math.PI) / 180;
            xShift = -Math.sin(rotRad) * 9;
            zShift = -smootherstep(0.15, 1, u) * 16;
            scale = 1 - s * 0.03;
            zIdx = 14;
            shade = 1 - 0.14 * s;
          } else {
            // Incoming face glides in from -56° and locks 100% solid at halfway (u >= 0.50)
            alpha = u >= 0.5 ? 1 : smootherstep(0.04, 0.5, u);
            rotY = -56 * (1 - s);
            const rotRad = (rotY * Math.PI) / 180;
            xShift = -Math.sin(rotRad) * 9;
            zShift = -(1 - smootherstep(0, 0.85, u)) * 16;
            scale = 0.97 + s * 0.03;
            zIdx = 18;
            shade = 0.86 + 0.14 * s;
          }

          // Leave opacity empty at 1.0 so preserve-3d depth slices stay unflattened when settled
          el.style.opacity = alpha >= 0.998 ? '' : alpha.toFixed(3);
          el.style.visibility = alpha > 0.008 ? 'visible' : 'hidden';
          el.style.transform = `translate3d(${xShift.toFixed(2)}px, 0, ${zShift.toFixed(
            1
          )}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          el.style.zIndex = String(zIdx);

          // Tuck rear depth extrusion smoothly during turns so silhouettes never poke out
          const sliceGroup = sliceGroupRefs.current[i];
          if (sliceGroup) {
            const sliceVis = alpha >= 0.998 ? Math.max(0, 1 - Math.abs(rotY) / 22) : 0;
            sliceGroup.style.opacity = sliceVis.toFixed(3);
          }

          // Subtle rotational self-shadowing + horizontal whip-pan motion blur on front face
          const faceEl = frontFaceRefs.current[i];
          if (faceEl) {
            const parts: string[] = [];
            if (useBlur) parts.push(`url(#${blurFilterId})`);
            if (shade < 0.992) parts.push(`brightness(${shade.toFixed(3)})`);
            faceEl.style.filter = parts.length > 0 ? parts.join(' ') : '';
          }

          // Cursor + rotation-swept silhouette-masked specular softbox sheen
          const sheenEl = sheenRefs.current[i];
          if (sheenEl && alpha > 0.05) {
            const lightX = Math.max(6, Math.min(94, baseLightX + rotY * 0.95));
            const sheenAlpha = Math.min(0.6, 0.42 + turnPulse * 0.18);
            sheenEl.style.background = `radial-gradient(circle 175px at ${lightX.toFixed(
              1
            )}% ${baseLightY.toFixed(
              1
            )}%, rgba(255,250,240,${sheenAlpha.toFixed(
              2
            )}) 0%, rgba(255,215,175,0.18) 40%, rgba(255,255,255,0) 76%)`;
          }

          // Directional Fresnel rim highlight wrapping across the turning shoulder
          const rimEl = rimRefs.current[i];
          if (rimEl && alpha > 0.05) {
            const rimDir =
              turnPulse > 0.18
                ? rotY >= 0
                  ? '270deg'
                  : '90deg'
                : px >= 0
                  ? '90deg'
                  : '270deg';
            const rimAlpha = Math.min(0.76, 0.24 + Math.abs(px) * 0.3 + turnPulse * 0.36);
            rimEl.style.opacity = rimAlpha.toFixed(3);
            rimEl.style.background = `linear-gradient(${rimDir}, rgba(56,220,255,0.0) 0%, rgba(56,220,255,0.0) 56%, rgba(165,244,255,0.5) 91%, rgba(255,255,255,0.78) 100%)`;
          }

          // Breathing parallax-popped Arc Reactor / Back Thruster core bloom
          const coreEl = coreRefs.current[i];
          if (coreEl && alpha > 0.05) {
            coreEl.style.transform = `translate(-50%, -50%) translateZ(14px) scale(${breathe.toFixed(
              3
            )})`;
            coreEl.style.opacity = (0.78 + (breathe - 0.94) * 2.2).toFixed(3);
          }
        }

        if (nearestIdx !== activeIdxRef.current) {
          activeIdxRef.current = nearestIdx;
          setActiveIdx(nearestIdx);
        }

        // Dynamic cast shadow beneath hovering boots — shifts opposite light & scales with altitude
        if (shadowRef.current) {
          const shadowScale = 1 - (floatY / 9) * 0.1;
          const shadowX = -px * 18;
          const shadowOpacity = 0.92 - (floatY / 9) * 0.16;
          shadowRef.current.style.transform = `translate3d(${shadowX.toFixed(
            1
          )}px, 0, 0) rotateX(75deg) scale(${shadowScale.toFixed(3)})`;
          shadowRef.current.style.opacity = shadowOpacity.toFixed(3);
        }

        // Multi-plane holographic pedestal turntable rings under the boots
        if (ringOuterRef.current && !reduced) {
          ringOuterRef.current.style.transform = `rotateX(76deg) rotateZ(${(
            elapsed * 16 +
            normYaw * 0.85
          ).toFixed(2)}deg)`;
        }
        if (ringInnerRef.current && !reduced) {
          ringInnerRef.current.style.transform = `rotateX(76deg) rotateZ(${(
            -elapsed * 24 -
            normYaw * 0.55
          ).toFixed(2)}deg)`;
        }

        // Precision halo ring framing shoulders from far behind in Z-depth
        if (backHaloRef.current && !reduced) {
          backHaloRef.current.style.transform = `translate3d(0, -10%, -92px) rotateZ(${(
            elapsed * 7 +
            normYaw * 0.25
          ).toFixed(2)}deg)`;
        }

        // Split diagonal orbital scanner arcs (stationary horizontal clip wrapper + spinning inner ring)
        const orbitSpin = reduced ? 0 : elapsed * 22 + normYaw * 0.4;
        if (diagBackRef.current) {
          diagBackRef.current.style.transform = `rotateX(72deg) rotateY(-22deg) rotateZ(${orbitSpin.toFixed(
            2
          )}deg)`;
        }
        if (diagFrontRef.current) {
          diagFrontRef.current.style.transform = `rotateX(72deg) rotateY(-22deg) rotateZ(${orbitSpin.toFixed(
            2
          )}deg)`;
        }

        // True 3D orbiting micro-motes animated strictly via GPU transforms (zero layout thrash)
        if (!compactMode) {
          const stageW = stageRef.current?.clientWidth || 440;
          const stageH = stageRef.current?.clientHeight || 600;
          for (let m = 0; m < ORBIT_MOTES.length; m++) {
            const el = moteRefs.current[m];
            if (!el) continue;
            const cfg = ORBIT_MOTES[m];
            const angle = cfg.phase + elapsed * cfg.speed + normYaw * 0.012;
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            const xPx = (0.5 + (cosA * cfg.radiusX) / 100) * stageW;
            const yPx =
              ((cfg.baseY + Math.sin(elapsed * 1.6 + cfg.phase) * cfg.bobAmp) / 100) * stageH;
            const zPx = sinA * cfg.radiusZ;
            const depthScale = 0.65 + ((sinA + 1) / 2) * 0.72;
            const depthOpacity = 0.26 + ((sinA + 1) / 2) * 0.68;

            el.style.transform = `translate3d(${xPx.toFixed(1)}px, ${yPx.toFixed(
              1
            )}px, ${zPx.toFixed(1)}px) translate(-50%, -50%) scale(${depthScale.toFixed(3)})`;
            el.style.opacity = depthOpacity.toFixed(3);
          }
        }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && readyRef.current && !document.hidden && inView) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    startLoopRef.current = startLoop;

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

    const stage = stageRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) {
          startLoop();
        }
      },
      { threshold: 0 }
    );
    if (stage) io.observe(stage);

    if (!compactMode) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }
    window.addEventListener('scroll', startLoop, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      startLoopRef.current = null;
      io.disconnect();
      if (!compactMode) {
        window.removeEventListener('pointermove', onPointerMove);
      }
      window.removeEventListener('scroll', startLoop);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.cancelAnimationFrame(rafId);
    };
  }, [blurFilterId, compactMode]);

  // Drag anywhere on the suit to scrub seamlessly or flick-spin with real turntable inertia
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic or non-capturable pointer events
    }
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startYaw: yawSmoothRef.current,
      lastX: e.clientX,
      lastTime: performance.now(),
      vel: 0,
    };
    yawTargetRef.current = yawSmoothRef.current;
    yawVelRef.current = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    const now = performance.now();
    const dt = Math.max(4, now - ds.lastTime);
    const stepDx = e.clientX - ds.lastX;
    const instVel = (-stepDx * 0.58) / (dt * 0.001);
    ds.vel = ds.vel * 0.55 + instVel * 0.45;
    ds.lastX = e.clientX;
    ds.lastTime = now;

    const dx = e.clientX - ds.startX;
    yawTargetRef.current = ds.startYaw - dx * 0.58;
  };

  const handlePointerUp = () => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    ds.active = false;
    setIsDragging(false);

    // Apply clamped flick inertia and coast smoothly to the nearest natural turnaround angle
    const clampedVel = Math.max(-520, Math.min(520, ds.vel));
    yawVelRef.current = clampedVel * 0.72;
    const projected = yawSmoothRef.current + clampedVel * 0.22;
    yawTargetRef.current = Math.round(projected / 90) * 90;
  };

  const jumpToAngle = (idx: number) => {
    const targetDeg = TURNAROUND_FRAMES[idx].yawDeg;
    const cur = yawSmoothRef.current;
    const delta = shortestDeltaDeg(targetDeg, wrapAngle360(cur));
    yawTargetRef.current = cur + delta;
  };

  const allReady = compactMode
    ? Boolean(sprites.front)
    : TURNAROUND_FRAMES.every((f) => Boolean(sprites[f.id]));

  return (
    <div
      ref={stageRef}
      className={`relative mx-auto flex w-full max-w-[340px] flex-col items-center select-none sm:max-w-[390px] lg:max-w-[440px] xl:max-w-[500px] 2xl:max-w-[560px] transition-opacity duration-700 ${
        ready && allReady ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Hidden directional horizontal motion-blur filter driven live by spin velocity (desktop only) */}
      {!compactMode && (
        <svg aria-hidden="true" width="0" height="0" className="pointer-events-none absolute">
          <defs>
            <filter id={blurFilterId} x="-18%" y="-4%" width="136%" height="108%">
              <feGaussianBlur ref={blurNodeRef} in="SourceGraphic" stdDeviation="0 0" />
            </filter>
          </defs>
        </svg>
      )}

      {/* Interactive 3D perspective turnaround stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ perspective: '1180px', touchAction: 'pan-y' }}
        role="img"
        aria-label="Interactive 3D turnaround view of an Iron Man armored suit — drag horizontally to rotate"
        className={`relative aspect-[540/740] w-full ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Layered atmospheric rim backlight grounding the armor against Light & Dark modes */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[8%] rounded-full transition-colors duration-500 ${
            compactMode
              ? isDark
                ? 'bg-[radial-gradient(circle,rgba(56,220,255,0.18)_0%,rgba(56,220,255,0)_70%)]'
                : 'bg-[radial-gradient(circle,rgba(224,0,168,0.14)_0%,rgba(224,0,168,0)_70%)]'
              : `blur-[72px] ${isDark ? 'bg-[#38DCFF]/14' : 'bg-[#E000A8]/11'}`
          }`}
        />
        {!compactMode && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-[18%] top-[14%] h-[34%] rounded-full blur-[46px] transition-colors duration-500 ${
              isDark ? 'bg-[#F46E10]/14' : 'bg-[#38DCFF]/12'
            }`}
          />
        )}

        {/* Grounded dual-altitude holographic turntable base beneath the hovering boots */}
        <div
          aria-hidden="true"
          style={{ perspective: '920px' }}
          className="pointer-events-none absolute inset-x-0 bottom-[-2.5%] flex h-28 items-center justify-center"
        >
          {/* Dynamic cast shadow synced to cursor light and hover altitude */}
          <div
            ref={shadowRef}
            className={`absolute h-20 w-[62%] rounded-full will-change-transform ${
              compactMode
                ? isDark
                  ? 'bg-[radial-gradient(circle,rgba(0,0,0,0.68)_0%,rgba(0,0,0,0)_72%)]'
                  : 'bg-[radial-gradient(circle,rgba(11,10,12,0.22)_0%,rgba(11,10,12,0)_72%)]'
                : `blur-2xl ${isDark ? 'bg-[#000000]/75' : 'bg-[#0B0A0C]/22'}`
            }`}
            style={{ transform: 'rotateX(75deg)' }}
          />
          {/* Subtle cyan/orchid repulsor wash onto the pedestal */}
          {!compactMode && (
            <div
              className={`absolute h-16 w-[46%] rounded-full blur-xl ${
                isDark ? 'bg-[#38DCFF]/22' : 'bg-[#E000A8]/14'
              }`}
              style={{ transform: 'rotateX(75deg)' }}
            />
          )}
          <div
            ref={ringOuterRef}
            className={`h-56 w-56 rounded-full border border-dashed sm:h-64 sm:w-64 will-change-transform ${
              isDark
                ? 'border-[#38DCFF]/42 shadow-[0_0_24px_rgba(56,220,255,0.16)]'
                : 'border-[#0B0A0C]/24'
            }`}
          />
          <div
            ref={ringInnerRef}
            className={`absolute h-36 w-36 rounded-full border sm:h-42 sm:w-42 will-change-transform ${
              isDark
                ? 'border-[#F46E10]/55 shadow-[0_0_18px_rgba(244,110,16,0.22)]'
                : 'border-[#E000A8]/40'
            }`}
          />
        </div>

        {/* Cursor-tilted hovering 3D rig containing depth-extruded armor, rings & orbiting motes */}
        <div
          ref={rigRef}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative h-full w-full will-change-transform"
        >
          {/* Precision rear halo ring positioned deep behind shoulders for strong Z parallax */}
          <div
            ref={backHaloRef}
            aria-hidden="true"
            style={{ transform: 'translate3d(0, -10%, -92px)' }}
            className="pointer-events-none absolute inset-x-[9%] top-[10%] aspect-square will-change-transform"
          >
            <div
              className={`h-full w-full rounded-full border ${
                isDark ? 'border-[#38DCFF]/22' : 'border-[#0B0A0C]/14'
              }`}
            />
            <div
              className={`absolute inset-[9%] rounded-full border border-dashed ${
                isDark ? 'border-[#F46E10]/24' : 'border-[#E000A8]/18'
              }`}
            />
            {/* Cardinal calibration ticks */}
            <span
              className={`absolute left-1/2 top-[-4px] h-2 w-px -translate-x-1/2 ${
                isDark ? 'bg-[#38DCFF]/60' : 'bg-[#B80088]/45'
              }`}
            />
            <span
              className={`absolute bottom-[-4px] left-1/2 h-2 w-px -translate-x-1/2 ${
                isDark ? 'bg-[#38DCFF]/60' : 'bg-[#B80088]/45'
              }`}
            />
            <span
              className={`absolute left-[-4px] top-1/2 h-px w-2 -translate-y-1/2 ${
                isDark ? 'bg-[#F46E10]/60' : 'bg-[#0B0A0C]/35'
              }`}
            />
            <span
              className={`absolute right-[-4px] top-1/2 h-px w-2 -translate-y-1/2 ${
                isDark ? 'bg-[#F46E10]/60' : 'bg-[#0B0A0C]/35'
              }`}
            />
          </div>

          {/* Split diagonal orbital scanner arc — back half strictly behind the suit */}
          <div
            aria-hidden="true"
            style={{
              left: '50%',
              top: '44%',
              clipPath: 'inset(0 0 50% 0)',
              transform: 'translate3d(-50%, -50%, -44px)',
            }}
            className="pointer-events-none absolute h-[74%] w-[94%]"
          >
            <div
              ref={diagBackRef}
              style={{ transform: 'rotateX(72deg) rotateY(-22deg)' }}
              className={`relative h-full w-full rounded-full border will-change-transform ${
                isDark ? 'border-[#38DCFF]/28' : 'border-[#0B0A0C]/16'
              }`}
            >
              <span
                className={`absolute left-1/2 top-[-3px] h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
                  isDark
                    ? 'bg-[#38DCFF] shadow-[0_0_8px_rgba(56,220,255,0.9)]'
                    : 'bg-[#B80088]'
                }`}
              />
            </div>
          </div>

          {/* True 3D orbiting energy motes sweeping behind (z < 0) and ahead (z > 0) of armor (desktop) */}
          {!compactMode &&
            ORBIT_MOTES.map((mote, m) => (
              <span
                key={m}
                ref={(el) => {
                  moteRefs.current[m] = el;
                }}
                aria-hidden="true"
                style={{
                  left: 0,
                  top: 0,
                  width: `${mote.size}px`,
                  height: `${mote.size}px`,
                }}
                className={`pointer-events-none absolute rounded-full will-change-transform ${
                  mote.tone === 'cyan'
                    ? 'bg-[#7CEBFF] shadow-[0_0_10px_rgba(56,220,255,0.9)]'
                    : isDark
                      ? 'bg-[#FF8547] shadow-[0_0_10px_rgba(244,110,16,0.9)]'
                      : 'bg-[#E000A8] shadow-[0_0_8px_rgba(224,0,168,0.65)]'
                }`}
              />
            ))}

          {/* All 4 real cutout turnaround angles with extruded 3D thickness & dynamic lighting */}
          {TURNAROUND_FRAMES.map((frame, i) => {
            const sprite = sprites[frame.id];
            const core = sprite?.core ?? frame.core;
            const maskStyle = sprite
              ? ({
                  maskImage: `url(${sprite.dataUrl})`,
                  WebkitMaskImage: `url(${sprite.dataUrl})`,
                  maskSize: 'contain',
                  WebkitMaskSize: 'contain',
                  maskPosition: 'center',
                  WebkitMaskPosition: 'center',
                  maskRepeat: 'no-repeat',
                  WebkitMaskRepeat: 'no-repeat',
                } as const)
              : undefined;

            return (
              <div
                key={frame.id}
                ref={(el) => {
                  layerRefs.current[i] = el;
                }}
                style={{
                  opacity: i === 0 ? undefined : 0,
                  visibility: i === 0 ? 'visible' : 'hidden',
                  transformOrigin: 'center center',
                  transformStyle: 'preserve-3d',
                }}
                className="pointer-events-none absolute inset-0 will-change-[transform,opacity]"
              >
                {/* Volumetric rear depth extrusion slices revealing solid thickness on desktop tilt/spin */}
                {sprite && !compactMode && (
                  <div
                    ref={(el) => {
                      sliceGroupRefs.current[i] = el;
                    }}
                    aria-hidden="true"
                    style={{ transformStyle: 'preserve-3d' }}
                    className="pointer-events-none absolute inset-0"
                  >
                    {DEPTH_SLICES.map((slice) => (
                      <img
                        key={slice.z}
                        src={sprite.dataUrl}
                        alt=""
                        draggable={false}
                        style={{
                          transform: `translateZ(${slice.z}px) scale(${slice.scale})`,
                          filter: `brightness(${slice.brightness}) saturate(${slice.saturate}) contrast(1.08)`,
                        }}
                        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                      />
                    ))}
                  </div>
                )}

                {/* Razor-sharp hero front face + desktop specular sheen & Fresnel rim */}
                {sprite && (
                  <div
                    ref={(el) => {
                      frontFaceRefs.current[i] = el;
                    }}
                    style={{ transform: 'translateZ(0px)' }}
                    className="pointer-events-none relative h-full w-full"
                  >
                    <img
                      src={sprite.dataUrl}
                      alt={`Iron Man armor — ${frame.label} view`}
                      draggable={false}
                      className={`h-full w-full object-contain ${
                        compactMode
                          ? ''
                          : isDark
                            ? 'drop-shadow-[0_18px_36px_rgba(0,0,0,0.72)]'
                            : 'drop-shadow-[0_24px_34px_rgba(11,10,12,0.24)]'
                      }`}
                    />
                    {!compactMode && (
                      <>
                        <div
                          ref={(el) => {
                            sheenRefs.current[i] = el;
                          }}
                          aria-hidden="true"
                          style={maskStyle}
                          className="pointer-events-none absolute inset-0 mix-blend-screen"
                        />
                        <div
                          ref={(el) => {
                            rimRefs.current[i] = el;
                          }}
                          aria-hidden="true"
                          style={{
                            ...maskStyle,
                            opacity: 0.3,
                          }}
                          className="pointer-events-none absolute inset-0 mix-blend-screen"
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Parallax-popped breathing cyan Arc Reactor / Back Thruster core pulse */}
                {sprite && core && (
                  <span
                    ref={(el) => {
                      coreRefs.current[i] = el;
                    }}
                    aria-hidden="true"
                    style={{
                      left: `${(core.x * 100).toFixed(2)}%`,
                      top: `${(core.y * 100).toFixed(2)}%`,
                      width: `${core.size}px`,
                      height: `${core.size}px`,
                      transform: 'translate(-50%, -50%) translateZ(14px)',
                    }}
                    className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle,rgba(205,250,255,0.74)_0%,rgba(56,220,255,0.32)_32%,rgba(56,220,255,0)_72%)] mix-blend-screen will-change-transform"
                  />
                )}
              </div>
            );
          })}

          {/* Split diagonal orbital scanner arc — front half strictly sweeping in front of suit */}
          <div
            aria-hidden="true"
            style={{
              left: '50%',
              top: '44%',
              clipPath: 'inset(50% 0 0 0)',
              transform: 'translate3d(-50%, -50%, 44px)',
            }}
            className="pointer-events-none absolute h-[74%] w-[94%]"
          >
            <div
              ref={diagFrontRef}
              style={{ transform: 'rotateX(72deg) rotateY(-22deg)' }}
              className={`relative h-full w-full rounded-full border will-change-transform ${
                isDark
                  ? 'border-[#F46E10]/45 shadow-[0_0_16px_rgba(244,110,16,0.2)]'
                  : 'border-[#E000A8]/32'
              }`}
            >
              <span
                className={`absolute bottom-[-3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
                  isDark
                    ? 'bg-[#FF8547] shadow-[0_0_8px_rgba(244,110,16,0.9)]'
                    : 'bg-[#E000A8]'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Ultra-minimal angle switcher — zero clutter, lets visitors inspect all 4 views */}
      <div className="mt-2 flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.12em]">
        {TURNAROUND_FRAMES.map((frame, i) => {
          const active = i === activeIdx;
          return (
            <button
              key={frame.id}
              type="button"
              aria-pressed={active}
              onClick={() => jumpToAngle(i)}
              className={`cursor-pointer py-1 transition-colors ${
                active
                  ? 'text-[#B80088] dark:text-[#FF6B2B]'
                  : 'text-black/60 hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]'
              }`}
            >
              {frame.label}
            </button>
          );
        })}
      </div>
      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-black/55 dark:text-white/55">
        Drag to rotate · 360°
      </p>
    </div>
  );
}
