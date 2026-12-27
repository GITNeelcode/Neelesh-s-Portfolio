# 3D Z-Axis Camera Stack Scroll System

Upgrade the entire portfolio's vertical scroll into a cohesive **3D Z-axis camera stack** where every section from Hero to Footer glides through real perceived depth — receding softly into the background as the next layer rises forward in perspective — paired with **3D perspective depth ticks** along the right-side archery scroll indicator.

> [!IMPORTANT]
> **Confirmed Direction**
> - **Signature 3D Scroll Style**: 3D Z-axis camera stack with receding depth.
> - **Coverage**: Every major section handoff from **Hero → About → Work → Journey (Arrow-Split Warp Tunnel) → Contact → Lift-Off Footer**.
> - **Archery Scroll Indicator**: Keep the draggable archery arrow and upgrade its calibration ticks with 3D perspective depth scaling.

---

## 1. Overview & Core Concept

- **What It Does**: Adds one unified depth-camera physics model across the entire page so scrolling feels like stepping forward through layered glass plates suspended in space rather than sliding past flat stacked bands.
- **Who It's For**: Visitors exploring Neelesh Paira's portfolio on full-screen desktop displays and laptops (with graceful light-weight behavior on mobile and full `prefers-reduced-motion` support).
- **Key Value**: Ties together everything already built — the 3D Hero robot, the translucent interactive About sheet, the asymmetric Work showcase, the arrow-split warp tunnel, and the Lift-Off curtain footer — into one unmistakable, seamless 3D journey without adding visual clutter or slowing down scrolling.

---

## 2. User Experience & Visual Design

### Key Scroll Journey (Top to Bottom)

1. **Hero → About (Opening Stack Push)**: As you scroll down past the Hero, the entire Hero stage (headline, copy, and 3D robot) smoothly **recedes backward in Z-depth** — scaling down slightly, tilting gently along the X-axis, and softening beneath a subtle shadow veil — while the frosted translucent **About sheet rises up cleanly in the foreground** to settle flat at full clarity.
2. **About → Work (Depth Unfold)**: As you leave the About section, its frosted glass sheet subtly compresses and tilts back into space while the **Work showcase** enters from forward-lower depth, and each project card keeps its existing lateral drift enhanced with deeper forward Z-settle as it locks onto center screen.
3. **Work → Journey (Arrow-Split Warp Portal)**: Leaving Work, the gallery smoothly tucks backward into darkness just as the **archery bullseye locks in**, the arrow dives and splits down the center seam, and the **3D warp tunnel** erupts forward at full-bleed viewport scale.
4. **Journey → Contact (Emergence from Space)**: Exiting the warp tunnel, the **Contact finale** pushes forward out of receding depth with a gentle optical perspective tilt and settles flat at reading scale.
5. **Contact → Lift-Off Footer (Final Curtain Depth)**: Continuing to the bottom lifts the entire main sheet slightly back in scale and reveals the **Lift-Off Footer** gliding forward from deep shadow to 100% crispness.
6. **Right-Side Archery Sightline (3D Perspective Depth Ticks)**:
   - Ticks near your current scroll position gently **project forward** (wider, brighter, subtly scaled up with crisp perspective spacing).
   - Ticks farther away from the arrow **recede smoothly** in scale, width, and opacity — evoking a precision 3D depth dial alongside the existing draggable, direction-flipping archery arrow.

### Visual Identity & Theme

- **Aesthetic Direction**: Minimalist editorial precision layered with futuristic sci-fi depth — zero extra clutter, zero decorative badges, letting pure motion and light create the wow factor.
- **Color Palette & Dual-Theme Parity**: Preserves both existing palettes completely untouched:
  - *Light Mode*: Warm cream canvas, deep ink, vivid orchid pink accents for active depth rims and shadow tinting.
  - *Dark Mode ("Emberline")*: Void obsidian canvas, crisp soft white typography, deep oxblood recessed shadows, scarlet/molten ember-orange active highlights.
- **Typography & Spatial Math**: Keeps **Space Grotesk**, **Instrument Serif**, **Inter**, and **Space Mono**, plus the widened full-screen container scale (`1840px` max width) so wide desktop monitors feel expansive and cinematic.

### Interactive Feedback & Motion

- **60fps Compositor-Only Transforms**: Drives every camera depth shift strictly with `transform` (`perspective`, `translate3d`, `scale`, `rotateX`), `opacity`, and subtle receding shadow veils — never animating layout geometry or triggering resize loops.
- **Velocity-Aware Feel**: Pairs naturally with the existing Lenis smooth inertia scroll so fast scrolling intensifies the sensation of gliding past floating planes while pausing settles every plane razor-sharp and readable.
- **Accessibility & Safety**: Respects `prefers-reduced-motion` (disabling 3D tilts/recessions while keeping instant readability) and avoids putting `overflow: hidden` or perspective clipping on sticky sections (`Journey` and `Lift-Off Footer`) or the interactive `About` backdrop.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Dedicated Depth-Stage Wrapper Pattern**
  - *Chosen Approach*: Wrap each major section handoff in a lightweight scroll-linked depth controller that transforms inner planes via direct DOM refs (`requestAnimationFrame`), avoiding React re-renders during scroll.
  - *Why*: Preserves sticky positioning inside the **Journey** warp tunnel and **About** parallax elements while maintaining locked 60fps smoothness on both laptops and wide 1440p/4K desktops.
  - *Alternatives Considered*: Putting CSS `perspective` directly on `<main>` or animating via React state — rejected because CSS transform ancestors break `position: sticky` and React state updates cause frame drops.

- **Decision 2: Recessed Atmospheric Veil Over Heavy Blur**
  - *Chosen Approach*: Use a lightweight opacity-driven dark scrim overlay combined with subtle scale/tilt recession instead of heavy animated CSS `filter: blur(...)` on entire full-page sections.
  - *Why*: Full-section live blur drops frame rates dramatically during rapid scrolling, whereas GPU-composited scrims + Z-depth transforms look crisp, cinematic, and stay buttery smooth.

- **Decision 3: Subtle Restraint at Rest**
  - *Chosen Approach*: Keep sections perfectly flat (`rotateX: 0deg`, `scale: 1`, `opacity: 1`) across the main reading zone, activating the 3D Z-axis recession only during the exit and entrance handoffs between sections.
  - *Why*: Ensures text, forms, buttons, and photos remain crisp, sharp, and effortless to read while delivering unmistakable 3D cinema between every chapter.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Scroll Pipeline

```text
┌────────────────────────────────────────────────────────────────────┐
│  Lenis Smooth Inertia Scroll Loop (Single Source of Truth)         │
└───────────────────────────────┬────────────────────────────────────┘
                                │ scroll + rAF frame sync
         ┌──────────────────────┴────────────────────────┐
         ▼                                               ▼
┌─────────────────────────────────┐    ┌─────────────────────────────┐
│  3D Depth Stage Choreography    │    │  Archery Sightline Rail     │
│  (Direct DOM ref transforms)    │    │  (3D Depth Ticks + Drag)    │
├─────────────────────────────────┤    ├─────────────────────────────┤
│  • Hero Stage (recedes back)    │    │  • Distance-to-arrow curve  │
│  • About Sheet (rises/recedes)  │    │  • Scale / width / opacity  │
│  • Work Stage (arrives/tucks)   │    │  • Crisp perspective tilt   │
│    └─ Project Cards (Z-pitch)   │    │  • Dark/warp contrast flip  │
│  • Journey Warp (arrow-split)   │    │  • Smooth Lenis scrubbing   │
│  • Contact Finale (pushes in)   │    └─────────────────────────────┘
│  • Lift-Off Footer (emerges)    │
└─────────────────────────────────┘
```

### State & Integration Mapping

- **No New External Dependencies**: Built entirely with native browser compositor transforms, `requestAnimationFrame`, and existing Lenis scroll synchronization.
- **Sticky-Safe Layering**: Keeps **Journey**'s sticky full-screen warp canvas and **Lift-Off Footer**'s sticky curtain reveal outside any ancestor transform so pinning works identically across every viewport size.
- **Resize Stability**: Uses `requestAnimationFrame`-deferred resize listeners across every new scroll stage to keep the codebase completely free of `ResizeObserver` loop warnings.
- **Preserved Interactions**: All existing modals, contact drawer, lightbox, theme toggle, saved project bookmarks, interactive About backdrop ripples, arrow-split warp tunnel, and draggable scroll sightline continue working seamlessly.
