import React, { useId, useMemo } from 'react';
import { HBZ_BRAND_LOGO_SRC } from './icons/HBZBrandMark';

export type QuantumWaveVariant =
  | 'hero'
  | 'terminal'
  | 'leaderboard'
  | 'rewards'
  | 'tokenomics'
  | 'reference'
  | 'default';

interface QuantumWaveBackgroundProps {
  variant?: QuantumWaveVariant;
  className?: string;
}

interface ApertureRingSpec {
  index: number;
  path: string;
  baseRotation: number;
  strokeWidth: number;
  strokeOpacity: number;
  delaySeconds: number;
}

/**
 * Builds a softly rounded octagon path centered at (cx, cy) with circumradius r.
 * Mirrors the twisted-octagon camera/telescope aperture motif of Quantum Heisenberg.
 */
function buildRoundedOctagonPath(
  cx: number,
  cy: number,
  r: number,
  cornerRatio = 0.3
): string {
  const vertices: Array<{ x: number; y: number }> = [];
  for (let k = 0; k < 8; k++) {
    const angle = (k * Math.PI) / 4 + Math.PI / 8;
    vertices.push({
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    });
  }

  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });

  const parts: string[] = [];
  for (let k = 0; k < 8; k++) {
    const prev = vertices[(k + 7) % 8];
    const curr = vertices[k];
    const next = vertices[(k + 1) % 8];

    const start = lerp(curr, prev, cornerRatio);
    const end = lerp(curr, next, cornerRatio);

    if (k === 0) {
      parts.push(`M${start.x.toFixed(2)},${start.y.toFixed(2)}`);
    } else {
      parts.push(`L${start.x.toFixed(2)},${start.y.toFixed(2)}`);
    }
    parts.push(
      `Q${curr.x.toFixed(2)},${curr.y.toFixed(2)} ${end.x.toFixed(2)},${end.y.toFixed(2)}`
    );
  }
  parts.push('Z');
  return parts.join(' ');
}

const VARIANT_CONFIG: Record<
  QuantumWaveVariant,
  {
    desktopOpacity: string;
    mobileOpacity: string;
    coreDesktopOpacity: string;
    coreMobileOpacity: string;
    svgPlacementClass: string;
    showGoldAccents: boolean;
  }
> = {
  hero: {
    desktopOpacity: '0.42',
    mobileOpacity: '0.32',
    coreDesktopOpacity: '0.78',
    coreMobileOpacity: '0.58',
    svgPlacementClass:
      'inset-0 m-auto pb-5 w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] lg:w-[500px] lg:h-[500px]',
    showGoldAccents: true,
  },
  terminal: {
    desktopOpacity: '0.24',
    mobileOpacity: '0.18',
    coreDesktopOpacity: '0.42',
    coreMobileOpacity: '0.32',
    svgPlacementClass:
      'right-[-12%] top-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:right-[-4%] sm:w-[640px] sm:h-[640px]',
    showGoldAccents: false,
  },
  leaderboard: {
    desktopOpacity: '0.20',
    mobileOpacity: '0.15',
    coreDesktopOpacity: '0.34',
    coreMobileOpacity: '0.26',
    svgPlacementClass:
      'right-[-12%] top-[-6%] w-[420px] h-[420px] sm:w-[620px] sm:h-[620px]',
    showGoldAccents: false,
  },
  rewards: {
    desktopOpacity: '0.20',
    mobileOpacity: '0.15',
    coreDesktopOpacity: '0.34',
    coreMobileOpacity: '0.26',
    svgPlacementClass:
      'left-[-14%] top-[-8%] w-[400px] h-[400px] sm:w-[580px] sm:h-[580px]',
    showGoldAccents: true,
  },
  tokenomics: {
    desktopOpacity: '0.26',
    mobileOpacity: '0.20',
    coreDesktopOpacity: '0.46',
    coreMobileOpacity: '0.34',
    svgPlacementClass:
      'right-[-12%] top-1/2 -translate-y-1/2 w-[440px] h-[440px] sm:right-[-4%] sm:w-[660px] sm:h-[660px]',
    showGoldAccents: true,
  },
  reference: {
    desktopOpacity: '0.16',
    mobileOpacity: '0.12',
    coreDesktopOpacity: '0.24',
    coreMobileOpacity: '0.18',
    svgPlacementClass:
      'right-[-14%] top-[-10%] w-[400px] h-[400px] sm:w-[580px] sm:h-[580px]',
    showGoldAccents: false,
  },
  default: {
    desktopOpacity: '0.22',
    mobileOpacity: '0.16',
    coreDesktopOpacity: '0.36',
    coreMobileOpacity: '0.28',
    svgPlacementClass:
      'right-[-10%] top-[-12%] w-[420px] h-[420px] sm:w-[620px] sm:h-[620px]',
    showGoldAccents: false,
  },
};

export function QuantumWaveBackground({
  variant = 'default',
  className = '',
}: QuantumWaveBackgroundProps) {
  const uid = useId().replace(/:/g, '');
  const cfg = VARIANT_CONFIG[variant];

  const apertureRings = useMemo<ApertureRingSpec[]>(() => {
    const cx = 400;
    const cy = 400;
    const count = 21;
    const outerRadius = 368;
    const decay = 0.945; // Exact inscribed rounded-octagon scale progression (~119px inner octagon)

    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1); // 0 outer upright -> 1 inner upright (180deg twist)
      const r = outerRadius * Math.pow(decay, i);
      const baseRotation = Number((i * 9.0).toFixed(2));
      return {
        index: i,
        path: buildRoundedOctagonPath(cx, cy, r, 0.3),
        baseRotation,
        strokeWidth: Number((2.05 - t * 0.4).toFixed(2)),
        strokeOpacity: Number((0.9 + t * 0.1).toFixed(2)),
        delaySeconds: Number((-(i * 0.35)).toFixed(2)),
      };
    });
  }, []);

  const apertureGradId = `hbz-aperture-grad-${uid}`;
  const innerGradId = `hbz-aperture-inner-${uid}`;
  const coreGlowId = `hbz-aperture-core-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 z-0 overflow-hidden ${className}`}
      style={
        {
          '--hbz-wave-opacity': cfg.desktopOpacity,
          '--hbz-wave-opacity-mobile-override': cfg.mobileOpacity,
          '--hbz-core-opacity': cfg.coreDesktopOpacity,
          '--hbz-core-opacity-mobile-override': cfg.coreMobileOpacity,
        } as React.CSSProperties
      }
    >
      {/* Subtle atmospheric gradient wash controlled by design tokens */}
      <div
        className="absolute inset-0 hbz-wave-layer hbz-wave-drift"
        style={{
          background:
            'radial-gradient(circle at 75% 24%, rgba(232, 28, 255, 0.14) 0%, rgba(139, 92, 246, 0.12) 36%, rgba(53, 214, 232, 0.11) 64%, transparent 82%)',
        }}
      />

      {/* Twisted Octagon Camera/Telescope Aperture Spiral + Centered HBZ Optical Core */}
      <div className={`absolute ${cfg.svgPlacementClass}`}>
        <svg
          viewBox="0 0 800 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full hbz-wave-layer hbz-wave-breathe"
        >
          <defs>
            {/* Rotates with each octagon ring so magenta & cyan spiral helically into the inner rim */}
            <linearGradient id={apertureGradId} x1="0%" y1="58%" x2="100%" y2="42%">
              <stop offset="0%" stopColor="var(--hbz-quantum-magenta)" />
              <stop offset="48%" stopColor="var(--hbz-quantum-violet)" />
              <stop offset="100%" stopColor="var(--hbz-precision-cyan)" />
            </linearGradient>

            <linearGradient id={innerGradId} x1="0%" y1="45%" x2="100%" y2="55%">
              <stop offset="0%" stopColor="var(--hbz-quantum-magenta)" />
              <stop offset="50%" stopColor="var(--hbz-quantum-violet)" />
              <stop offset="100%" stopColor="var(--hbz-precision-cyan)" />
            </linearGradient>

            <radialGradient id={coreGlowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--hbz-deep-navy)" stopOpacity="0" />
              <stop offset="36%" stopColor="var(--hbz-precision-cyan)" stopOpacity="0.22" />
              <stop offset="64%" stopColor="var(--hbz-quantum-violet)" stopOpacity="0.18" />
              <stop offset="88%" stopColor="var(--hbz-quantum-magenta)" stopOpacity="0.09" />
              <stop offset="100%" stopColor="var(--hbz-deep-navy)" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Probability Field Halo around Central Aperture */}
          <circle cx="400" cy="400" r="245" fill={`url(#${coreGlowId})`} />

          {/* Nested Twisted-Octagon Blades with Staggered Telescope Iris Spiral Motion */}
          <g className="hbz-wave-spin-slow">
            {apertureRings.map((ring) => (
              <g
                key={ring.index}
                transform={`rotate(${ring.baseRotation} 400 400)`}
              >
                <path
                  d={ring.path}
                  className="hbz-aperture-ring"
                  style={{ animationDelay: `${ring.delaySeconds}s` }}
                  stroke={
                    ring.index > 13 ? `url(#${innerGradId})` : `url(#${apertureGradId})`
                  }
                  strokeWidth={ring.strokeWidth}
                  strokeOpacity={ring.strokeOpacity}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
          </g>

          {/* Precision Calibration Aperture Nodes */}
          {cfg.showGoldAccents && (
            <g className="hbz-wave-spin-reverse" opacity="0.65">
              <circle cx="400" cy="286" r="2.1" fill="var(--hbz-precision-cyan)" />
              <circle cx="514" cy="400" r="2.1" fill="var(--hbz-signal-gold)" />
              <circle cx="400" cy="514" r="2.1" fill="var(--hbz-quantum-magenta)" />
              <circle cx="286" cy="400" r="2.1" fill="var(--hbz-signal-gold)" />
            </g>
          )}
        </svg>

        {/* Centered HBZ Octagon Brand Core inside the Inner Aperture Opening */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-[36%] h-[36%] flex items-center justify-center hbz-core-logo rounded-full bg-[#060C1E] dark:bg-transparent">
            <img
              src={HBZ_BRAND_LOGO_SRC}
              alt=""
              className="w-full h-full object-contain dark:mix-blend-screen hbz-core-spin-ccw"
              style={{
                maskImage:
                  'radial-gradient(circle closest-side, rgba(0,0,0,1) 46%, rgba(0,0,0,0.85) 54%, rgba(0,0,0,0) 70%)',
                WebkitMaskImage:
                  'radial-gradient(circle closest-side, rgba(0,0,0,1) 46%, rgba(0,0,0,0.85) 54%, rgba(0,0,0,0) 70%)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
