import { ProjectItem } from '../data/portfolioData';

interface ProjectArtworkProps {
  project: ProjectItem;
  className?: string;
  interactiveZoom?: boolean;
}

/**
 * Minimal architectural SVG artwork tailored directly to each authentic project
 * and problem exploration — zero mismatched placeholder imagery.
 */
export function ProjectArtwork({
  project,
  className = '',
  interactiveZoom = true,
}: ProjectArtworkProps) {
  const zoomClass = interactiveZoom
    ? 'transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045]'
    : '';

  if (project.artworkVariant === 'auction') {
    const bars = [26, 44, 38, 64, 58, 86, 108, 134, 158];
    return (
      <div
        className={`relative h-full w-full overflow-hidden bg-[#ECE2D6] dark:bg-[#0F0B0B] ${className}`}
        aria-label={project.imageAlt}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(224,0,168,0.18),transparent_60%)] dark:bg-[radial-gradient(circle_at_78%_28%,rgba(244,110,16,0.14),transparent_60%)]" />
        <svg
          className={`h-full w-full ${zoomClass}`}
          viewBox="0 0 600 450"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Subtle coordinate grid */}
          {[90, 180, 270, 360].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="600"
              y2={y}
              className="stroke-[#D4C5B6] dark:stroke-[#232727]"
              strokeWidth="1"
            />
          ))}
          {[120, 240, 360, 480].map((x) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="450"
              className="stroke-[#D4C5B6] dark:stroke-[#232727]"
              strokeWidth="1"
            />
          ))}

          {/* Stepped ascending bid increments */}
          {bars.map((h, i) => {
            const x = 92 + i * 48;
            const y = 345 - h;
            const isTop = i === bars.length - 1;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width="26"
                height={h}
                rx="4"
                className={
                  isTop
                    ? 'fill-[#E000A8] dark:fill-[#F46E10]'
                    : 'fill-[#0B0A0C]/18 dark:fill-white/15'
                }
              />
            );
          })}

          {/* Bid trajectory line */}
          <path
            d="M 105 318 L 153 300 L 201 306 L 249 280 L 297 286 L 345 258 L 393 236 L 441 210 L 489 186"
            className="stroke-[#0B0A0C] dark:stroke-[#F3F2EE]"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4 5"
            opacity="0.7"
          />
          <circle
            cx="489"
            cy="186"
            r="6"
            className="fill-[#E000A8] dark:fill-[#F46E10]"
          />
        </svg>
        <div className="absolute bottom-5 left-6 font-mono text-[11px] uppercase tracking-wider text-black/50 dark:text-white/50">
          Hackathon · Bidding Flow Study
        </div>
      </div>
    );
  }

  if (project.artworkVariant === 'portfolio') {
    return (
      <div
        className={`relative h-full w-full overflow-hidden bg-[#ECE2D6] dark:bg-[#0F0B0B] ${className}`}
        aria-label={project.imageAlt}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(224,0,168,0.18),transparent_58%)] dark:bg-[radial-gradient(circle_at_30%_30%,rgba(244,110,16,0.12),transparent_58%)]" />
        <svg
          className={`h-full w-full ${zoomClass}`}
          viewBox="0 0 600 450"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Perspective nested browser/viewport frames */}
          <rect
            x="96"
            y="84"
            width="408"
            height="282"
            rx="14"
            className="stroke-[#C2B1A2] dark:stroke-[#2F3333]"
            strokeWidth="1.25"
          />
          <rect
            x="130"
            y="112"
            width="340"
            height="226"
            rx="10"
            className="fill-[#F4ECE2]/85 stroke-[#0B0A0C]/20 dark:fill-[#1C1413]/82 dark:stroke-white/20"
            strokeWidth="1.25"
          />
          {/* Pill header miniature */}
          <rect
            x="196"
            y="132"
            width="208"
            height="24"
            rx="12"
            className="stroke-[#0B0A0C]/30 dark:stroke-white/25"
            strokeWidth="1"
          />
          <rect
            x="236"
            y="138"
            width="44"
            height="12"
            rx="6"
            className="fill-[#E000A8] dark:fill-[#F46E10]"
          />
          {/* Abstract editorial type lines */}
          <rect
            x="166"
            y="196"
            width="180"
            height="16"
            rx="3"
            className="fill-[#0B0A0C]/85 dark:fill-[#F3F2EE]/85"
          />
          <rect
            x="166"
            y="224"
            width="124"
            height="16"
            rx="3"
            className="fill-[#E000A8] dark:fill-[#F46E10]"
          />
          <rect
            x="166"
            y="262"
            width="240"
            height="6"
            rx="3"
            className="fill-[#0B0A0C]/20 dark:fill-white/20"
          />
          <rect
            x="166"
            y="278"
            width="192"
            height="6"
            rx="3"
            className="fill-[#0B0A0C]/15 dark:fill-white/15"
          />
        </svg>
        <div className="absolute bottom-5 left-6 font-mono text-[11px] uppercase tracking-wider text-black/50 dark:text-white/50">
          React · TypeScript · Lenis Motion
        </div>
      </div>
    );
  }

  // 'metrology'
  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#ECE2D6] dark:bg-[#0F0B0B] ${className}`}
      aria-label={project.imageAlt}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(224,0,168,0.16),transparent_60%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(244,110,16,0.11),transparent_60%)]" />
      <svg
        className={`h-full w-full ${zoomClass}`}
        viewBox="0 0 600 450"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {/* Concentric precision dial / calibration scale */}
        <circle
          cx="300"
          cy="225"
          r="138"
          className="stroke-[#CEBDAE] dark:stroke-[#2A2D2D]"
          strokeWidth="1"
        />
        <circle
          cx="300"
          cy="225"
          r="102"
          className="stroke-[#0B0A0C]/25 dark:stroke-white/20"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <line
          x1="120"
          y1="225"
          x2="480"
          y2="225"
          className="stroke-[#0B0A0C]/45 dark:stroke-white/40"
          strokeWidth="1.25"
        />
        <line
          x1="300"
          y1="95"
          x2="300"
          y2="355"
          className="stroke-[#0B0A0C]/20 dark:stroke-white/15"
          strokeWidth="1"
        />
        {/* Calibration ticks */}
        {Array.from({ length: 13 }, (_, idx) => {
          const x = 156 + idx * 24;
          const tall = idx % 3 === 0;
          return (
            <line
              key={idx}
              x1={x}
              y1={tall ? 209 : 217}
              x2={x}
              y2={tall ? 241 : 233}
              className={
                idx === 6
                  ? 'stroke-[#E000A8] dark:stroke-[#F46E10]'
                  : 'stroke-[#0B0A0C]/45 dark:stroke-white/35'
              }
              strokeWidth={idx === 6 ? 2.5 : 1}
            />
          );
        })}
        {/* Verification check node */}
        <circle
          cx="300"
          cy="225"
          r="16"
          className="fill-[#E000A8]/16 stroke-[#E000A8] dark:fill-[#F46E10]/20 dark:stroke-[#F46E10]"
          strokeWidth="1.5"
        />
        <path
          d="M293 225.5 L298 230.5 L308 220"
          className="stroke-[#E000A8] dark:stroke-[#F46E10]"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="absolute bottom-5 left-6 font-mono text-[11px] uppercase tracking-wider text-black/50 dark:text-white/50">
        SIH Project · Online Verification
      </div>
    </div>
  );
}
