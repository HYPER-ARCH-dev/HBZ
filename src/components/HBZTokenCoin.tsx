import { useId } from 'react';
import { HBZ_BRAND_LOGO_SRC } from './icons/HBZBrandMark';

export interface HBZTokenCoinProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  accent?: 'cyan' | 'magenta' | 'emerald' | 'amber';
  depth?: boolean;
  className?: string;
}

const COIN_SIZES: Record<NonNullable<HBZTokenCoinProps['size']>, { outer: string; rim: string; edgeDepth: string }> = {
  xs: { outer: 'w-6 h-6', rim: 'p-[2px]', edgeDepth: '2px' },
  sm: { outer: 'w-8 h-8', rim: 'p-[2.5px]', edgeDepth: '3px' },
  md: { outer: 'w-11 h-11', rim: 'p-[3px]', edgeDepth: '4px' },
  lg: { outer: 'w-14 h-14', rim: 'p-[3.5px]', edgeDepth: '5px' },
};

const COIN_ACCENTS: Record<NonNullable<HBZTokenCoinProps['accent']>, { ring: string; glow: string }> = {
  cyan: {
    ring: 'linear-gradient(135deg, #CBD5E1 0%, #35D6E8 28%, #1E293B 52%, #F1F5F9 76%, #35D6E8 100%)',
    glow: 'rgba(53, 214, 232, 0.34)',
  },
  magenta: {
    ring: 'linear-gradient(135deg, #CBD5E1 0%, #E81CFF 28%, #1E293B 52%, #F1F5F9 76%, #E81CFF 100%)',
    glow: 'rgba(232, 28, 255, 0.32)',
  },
  emerald: {
    ring: 'linear-gradient(135deg, #CBD5E1 0%, #34D399 28%, #1E293B 52%, #F1F5F9 76%, #34D399 100%)',
    glow: 'rgba(52, 211, 153, 0.30)',
  },
  amber: {
    ring: 'linear-gradient(135deg, #CBD5E1 0%, #FBBF24 28%, #1E293B 52%, #F1F5F9 76%, #FBBF24 100%)',
    glow: 'rgba(251, 191, 36, 0.28)',
  },
};

/**
 * Physical 3D metallic HBZ token coin featuring the exact authentic HBZ logo asset
 * pressed onto a recessed dark obsidian face inside a brushed titanium milled bezel.
 */
export function HBZTokenCoin({
  size = 'md',
  accent = 'cyan',
  depth = true,
  className = '',
}: HBZTokenCoinProps) {
  const dim = COIN_SIZES[size];
  const palette = COIN_ACCENTS[accent];

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none ${dim.outer} ${dim.rim} ${className}`.trim()}
      style={{
        background: palette.ring,
        boxShadow: depth
          ? `0 ${dim.edgeDepth} 0 #1E293B, 0 10px 22px -6px ${palette.glow}, inset 0 1px 1px rgba(255,255,255,0.5)`
          : `0 6px 14px -5px ${palette.glow}, inset 0 1px 1px rgba(255,255,255,0.42)`,
      }}
    >
      <span className="relative w-full h-full rounded-full overflow-hidden bg-[#050914] ring-1 ring-white/25 flex items-center justify-center">
        <img
          src={HBZ_BRAND_LOGO_SRC}
          alt=""
          className="w-full h-full object-cover scale-[2.28] pointer-events-none select-none"
        />
        <span
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              'linear-gradient(145deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.04) 36%, transparent 55%, rgba(0,0,0,0.35) 100%)',
          }}
        />
      </span>
    </span>
  );
}

/**
 * Floating 3D isometric stack of metallic HBZ token coins representing the Genesis allocation.
 */
export function HBZTokenCoinStack({
  count = 4,
  accent = 'magenta',
  className = '',
}: {
  count?: number;
  accent?: HBZTokenCoinProps['accent'];
  className?: string;
}) {
  const discs = Array.from({ length: count }, (_, idx) => idx);
  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex flex-col items-center justify-end select-none ${className}`.trim()}
    >
      {/* Soft ambient floor glow under floating coin stack */}
      <span
        className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-14 h-4 rounded-full blur-md"
        style={{
          background:
            accent === 'magenta'
              ? 'rgba(232, 28, 255, 0.36)'
              : 'rgba(53, 214, 232, 0.36)',
        }}
      />
      <div className="relative w-14 h-[68px] flex items-center justify-center">
        {discs.map((idx) => (
          <div
            key={idx}
            className="absolute left-1/2 -translate-x-1/2"
            style={{
              bottom: `${idx * 8}px`,
              zIndex: idx + 1,
            }}
          >
            {idx === count - 1 ? (
              <HBZTokenCoin size="md" accent={accent} depth />
            ) : (
              <div
                className="w-11 h-11 rounded-full"
                style={{
                  background:
                    accent === 'magenta'
                      ? 'linear-gradient(90deg, #334155 0%, #E2E8F0 24%, #475569 52%, #E81CFF 84%, #0F172A 100%)'
                      : 'linear-gradient(90deg, #334155 0%, #E2E8F0 24%, #475569 52%, #35D6E8 84%, #0F172A 100%)',
                  boxShadow: '0 3px 0 #0F172A, inset 0 1px 1px rgba(255,255,255,0.32)',
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Central sculptural 3D octagonal HBZ Core focal point embedding the exact original HBZ logo asset.
 */
export function HBZCorePedestal({
  reducedMotion = false,
  className = '',
}: {
  reducedMotion?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center w-36 h-36 sm:w-44 sm:h-44 select-none shrink-0 ${className}`.trim()}
    >
      {/* Ambient Studio Core Glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(232,28,255,0.34) 0%, rgba(53,214,232,0.28) 48%, transparent 74%)',
        }}
      />

      {/* Concentric Holographic Orbital Rings */}
      <svg
        viewBox="0 0 180 180"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <circle
          pathLength={100}
          cx="90"
          cy="90"
          r="82"
          fill="none"
          stroke="#35D6E8"
          strokeWidth="1.35"
          strokeOpacity="0.62"
          strokeDasharray="16 14 4 16"
          strokeLinecap="round"
          className={reducedMotion ? undefined : 'hbz-hero-ring-orbit'}
        />
        <circle
          pathLength={100}
          cx="90"
          cy="90"
          r="70"
          fill="none"
          stroke="#E81CFF"
          strokeWidth="1.5"
          strokeOpacity="0.68"
          strokeDasharray="22 28"
          strokeLinecap="round"
          className={reducedMotion ? undefined : 'hbz-hero-ring-orbit-rev'}
        />
        {/* Outer brushed titanium octagonal collar */}
        <polygon
          points="56,22 124,22 158,56 158,124 124,158 56,158 22,124 22,56"
          fill="rgba(10, 16, 32, 0.72)"
          stroke="rgba(148, 163, 184, 0.48)"
          strokeWidth="1.4"
        />
        <polygon
          points="61,31 119,31 149,61 149,119 119,149 61,149 31,119 31,61"
          fill="#050914"
          stroke="rgba(53, 214, 232, 0.35)"
          strokeWidth="1"
        />
      </svg>

      {/* Authentic HBZ Logo Asset Centered in Deep Obsidian Chamber */}
      <div className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#050914] flex items-center justify-center shadow-[0_0_32px_-4px_rgba(232,28,255,0.42)]">
        <img
          src={HBZ_BRAND_LOGO_SRC}
          alt="Quantum Heisenberg HBZ Core Logo"
          className="w-full h-full object-cover scale-[2.32] pointer-events-none select-none"
        />
      </div>
    </div>
  );
}

/**
 * Floating 3D metallic Mining Reserve stepped containment cylinder (matches hero hardware aesthetic).
 */
export function MiningReserveVault3D({
  fillRatio = 1,
  className = '',
}: {
  fillRatio?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const bodyGrad = `vault-body-${uid}`;
  const rimGrad = `vault-rim-${uid}`;
  const clamped = Math.max(0.15, Math.min(1, fillRatio));

  return (
    <div
      aria-hidden="true"
      className={`relative w-20 h-24 sm:w-24 sm:h-28 shrink-0 flex items-center justify-center select-none ${className}`.trim()}
    >
      <span
        className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full blur-md"
        style={{ background: 'rgba(53, 214, 232, 0.34)' }}
      />
      <svg viewBox="0 0 96 112" className="w-full h-full drop-shadow-[0_14px_18px_rgba(5,9,20,0.45)]" fill="none">
        <defs>
          <linearGradient id={bodyGrad} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="28%" stopColor="#94A3B8" />
            <stop offset="56%" stopColor="#334155" />
            <stop offset="86%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="50%" stopColor="#35D6E8" />
            <stop offset="100%" stopColor="#6F85FF" />
          </linearGradient>
        </defs>

        {/* Stepped base plinth */}
        <ellipse cx="48" cy="96" rx="34" ry="10" fill="#09101E" stroke="#475569" strokeWidth="1.2" />
        <path
          d="M16 86 V94 A32 9 0 0 0 80 94 V86 Z"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth="1"
        />

        {/* Lower metallic barrel */}
        <path
          d="M22 24 V86 A26 8 0 0 0 74 86 V24 Z"
          fill={`url(#${bodyGrad})`}
          stroke="#475569"
          strokeWidth="1.2"
        />

        {/* Luminous cyan internal containment strata */}
        {[0, 1, 2, 3, 4].map((step) => {
          const y = 76 - step * 11;
          const active = step / 4 <= clamped;
          return (
            <ellipse
              key={step}
              cx="48"
              cy={y}
              rx="26"
              ry="7"
              fill="none"
              stroke={active ? '#35D6E8' : '#334155'}
              strokeOpacity={active ? 0.85 : 0.4}
              strokeWidth={active ? '1.6' : '1'}
            />
          );
        })}

        {/* Upper obsidian cap & luminous cyan/magenta iris aperture */}
        <ellipse cx="48" cy="24" rx="26" ry="8.5" fill="#0B1324" stroke={`url(#${rimGrad})`} strokeWidth="1.8" />
        <ellipse cx="48" cy="24" rx="16" ry="5" fill="#050914" stroke="#E81CFF" strokeOpacity="0.82" strokeWidth="1.4" />
        <ellipse cx="48" cy="24" rx="6.5" ry="2.2" fill="#35D6E8" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

/**
 * Floating 3D sculptural autonomous prediction miner node (chamfered brushed titanium chassis,
 * glowing optic visor, telemetry antennae — zero rectangular outer box).
 */
export function MinerAgentNodeHardware({
  accent = 'cyan',
  className = '',
}: {
  accent?: 'cyan' | 'magenta' | 'emerald';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const chassisGrad = `agent-chassis-${uid}`;
  const wingGrad = `agent-wing-${uid}`;
  const strokeMain =
    accent === 'magenta' ? '#E81CFF' : accent === 'emerald' ? '#34D399' : '#35D6E8';
  const floorGlow =
    accent === 'magenta'
      ? 'rgba(232, 28, 255, 0.32)'
      : accent === 'emerald'
      ? 'rgba(52, 211, 153, 0.30)'
      : 'rgba(53, 214, 232, 0.32)';

  return (
    <div
      aria-hidden="true"
      className={`relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center shrink-0 select-none ${className}`.trim()}
    >
      <span
        className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-3 rounded-full blur-md"
        style={{ background: floorGlow }}
      />
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_12px_16px_rgba(5,9,20,0.42)]" fill="none">
        <defs>
          <linearGradient id={chassisGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="42%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id={wingGrad} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        {/* Orbiting holographic halo arc */}
        <path
          d="M12 46 A23 23 0 1 1 52 46"
          stroke={strokeMain}
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeDasharray="10 6"
          strokeLinecap="round"
        />

        {/* Twin swept V-tail dorsal stabilizer fins */}
        <path d="M23 19 L19 10 L24 12 L27 19 Z" fill="#475569" stroke="#94A3B8" strokeWidth="0.9" />
        <path d="M41 19 L45 10 L40 12 L37 19 Z" fill="#475569" stroke="#94A3B8" strokeWidth="0.9" />
        <circle cx="20.5" cy="11" r="1.4" fill={strokeMain} />
        <circle cx="43.5" cy="11" r="1.4" fill={strokeMain} />

        {/* Detached floating swept side wings */}
        <path d="M13 30 L4 27 L6 37 L13 36 Z" fill={`url(#${wingGrad})`} stroke="#64748B" strokeWidth="1" />
        <path d="M51 30 L60 27 L58 37 L51 36 Z" fill={`url(#${wingGrad})`} stroke="#64748B" strokeWidth="1" />

        {/* Aerodynamic chamfered titanium sentinel monocoque */}
        <polygon
          points="20,18 44,18 51,28 48,43 39,49 25,49 16,43 13,28"
          fill={`url(#${chassisGrad})`}
          stroke="#94A3B8"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <polygon
          points="21.5,21 42.5,21 48,28.5 45.5,41 38,46 26,46 18.5,41 16,28.5"
          fill="#060A14"
          stroke={strokeMain}
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />

        {/* Panoramic optical visor bar + twin scan nodes */}
        <rect x="17.5" y="27.5" width="29" height="9.5" rx="4.75" fill="#091326" stroke={strokeMain} strokeWidth="1.4" />
        <line x1="22" y1="32.2" x2="42" y2="32.2" stroke={strokeMain} strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="24.5" cy="32.2" r="2.3" fill={strokeMain} />
        <circle cx="39.5" cy="32.2" r="2.3" fill={strokeMain} />

        {/* Lower aerodynamic intake vent slot */}
        <path d="M25 41.5 H39" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export interface EmissionDecayTier {
  period: number;
  days: string;
  budget: string;
  retentionPct: number;
}

/**
 * Elegant descending 3D isometric sequence of 10 luminous holographic elliptical rings
 * illustrating the 180-day adaptive emission decay curve (zero boxed bar charts).
 */
export function EmissionDecayHologram({
  tiers,
  selectedTier,
  livePeriod,
  isLiveActive,
  onSelectTier,
}: {
  tiers: EmissionDecayTier[];
  selectedTier: number;
  livePeriod: number;
  isLiveActive: boolean;
  onSelectTier: (period: number) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const axisGrad = `decay-axis-${uid}`;

  return (
    <div className="relative w-full max-w-[300px] mx-auto select-none">
      {/* Subtle central holographic vertical projector beam */}
      <svg viewBox="0 0 280 184" className="w-full h-auto overflow-visible" fill="none">
        <defs>
          <linearGradient id={axisGrad} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#35D6E8" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#6F85FF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        <line x1="140" y1="10" x2="140" y2="174" stroke={`url(#${axisGrad})`} strokeWidth="1.5" strokeDasharray="3 4" />

        {tiers.map((tier, idx) => {
          const isSelected = selectedTier === tier.period;
          const isLive = isLiveActive && livePeriod === tier.period;
          const rx = 38 + (tier.retentionPct / 100) * 86;
          const ry = 8 + (tier.retentionPct / 100) * 11;
          const cy = 22 + idx * 15.5;
          const ringColor = isSelected
            ? '#35D6E8'
            : isLive
            ? '#34D399'
            : idx < 4
            ? '#35D6E8'
            : idx < 7
            ? '#6F85FF'
            : '#E81CFF';

          return (
            <g
              key={tier.period}
              role="button"
              tabIndex={0}
              aria-label={`Period ${tier.period}: ${tier.budget} HBZ (${tier.retentionPct.toFixed(1)}%)`}
              onClick={() => onSelectTier(tier.period)}
              onMouseEnter={() => onSelectTier(tier.period)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTier(tier.period);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              {/* Soft outer luminous ring */}
              <ellipse
                cx="140"
                cy={cy}
                rx={rx}
                ry={ry}
                fill={isSelected ? 'rgba(53, 214, 232, 0.14)' : 'rgba(6, 10, 20, 0.25)'}
                stroke={ringColor}
                strokeWidth={isSelected ? '2.4' : isLive ? '2' : '1.25'}
                strokeOpacity={isSelected ? 1 : isLive ? 0.9 : 0.46}
              />
              {/* Metallic top rim glint */}
              <path
                d={`M ${140 - rx * 0.72} ${cy - ry * 0.62} A ${rx} ${ry} 0 0 1 ${140 + rx * 0.72} ${cy - ry * 0.62}`}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={isSelected ? 0.65 : 0.22}
                strokeWidth="0.9"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
