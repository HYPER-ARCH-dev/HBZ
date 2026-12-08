import React from 'react';
import { motion } from 'motion/react';
import { HBZIcon, HBZIconName } from './icons';
import { HBZBrandMark } from './icons/HBZBrandMark';

let motionQuery: MediaQueryList | null = null;
function getMotionQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || !window.matchMedia) return null;
  if (!motionQuery) {
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  return motionQuery;
}

function subscribeReducedMotion(callback: () => void): () => void {
  const mq = getMotionQuery();
  if (!mq) return () => {};
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot(): boolean {
  const mq = getMotionQuery();
  return mq ? mq.matches : false;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

/**
 * High-performance singleton reduced-motion hook.
 * Shared across the entire dApp with zero redundant event listeners.
 */
export function useReducedMotionPref(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
}

/**
 * Shared SVG Linear Gradients for energized HBZ emblems.
 * Rendered once in the root DOM to eliminate duplicate <defs> across dozens of logo badges.
 */
export function SharedQuantumSvgDefs() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute w-0 h-0 overflow-hidden"
      style={{ position: 'absolute', width: 0, height: 0 }}
    >
      <defs>
        <linearGradient id="hbz-feed-grad-shared" x1="0" y1="8" x2="18" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC00FF" />
          <stop offset="52%" stopColor="#3545FF" />
          <stop offset="100%" stopColor="#32DDED" />
        </linearGradient>
        <linearGradient id="hbz-oct-grad-shared" x1="2" y1="14" x2="26" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC00FF" />
          <stop offset="50%" stopColor="#6F85FF" />
          <stop offset="100%" stopColor="#32DDED" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function HBZWithLogo({
  size = 'xs',
  label = 'HBZ',
  className = '',
  textClassName = 'font-heading font-bold tracking-wide',
  energized = false,
}: {
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
  textClassName?: string;
  energized?: boolean;
}) {
  const reducedMotion = useReducedMotionPref();

  if (!energized) {
    return (
      <span className={`inline-flex items-center gap-1 align-middle whitespace-nowrap ${className}`.trim()}>
        <HBZBrandMark size={size} />
        <span className={textClassName}>{label}</span>
      </span>
    );
  }

  const conduitSizeClass =
    size === '2xs'
      ? 'w-3.5 h-3.5'
      : size === 'xs'
      ? 'w-4 h-4'
      : 'w-5 h-5';

  return (
    <span className={`inline-flex items-center gap-1 align-middle whitespace-nowrap ${className}`.trim()}>
      <span className="inline-flex items-center shrink-0">
        {/* Micro-PCB current conduit channeling energy from preceding numeric readout into HBZ octagon */}
        <svg
          viewBox="0 0 18 16"
          className={`${conduitSizeClass} shrink-0 -mr-[2px] pointer-events-none select-none overflow-visible`}
          fill="none"
          aria-hidden="true"
        >
          {/* Static 45-degree dual-rail microchip substrate traces */}
          <path
            d="M 1 8 L 5.5 8 L 8.5 5.5 L 13.5 5.5 L 16.5 8"
            stroke="#6F85FF"
            strokeOpacity="0.42"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 2.5 12.5 L 7 12.5 L 10 10 L 14 10 L 16.5 8"
            stroke="#EC00FF"
            strokeOpacity="0.34"
            strokeWidth="0.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 3.5 3.5 L 6.5 3.5 L 8.5 5.5"
            stroke="#32DDED"
            strokeOpacity="0.32"
            strokeWidth="0.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Origin and entry terminal vias */}
          <circle cx="1.2" cy="8" r="1.05" fill="#EC00FF" fillOpacity="0.78" />
          <circle cx="2.5" cy="12.5" r="0.8" fill="#6F85FF" fillOpacity="0.65" />

          {/* Traveling electric energy pulses flowing from number into HBZ emblem */}
          {!reducedMotion && (
            <>
              <path
                pathLength={100}
                d="M 1 8 L 5.5 8 L 8.5 5.5 L 13.5 5.5 L 16.5 8"
                stroke="url(#hbz-feed-grad-shared)"
                strokeWidth="1.35"
                strokeDasharray="24 110"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="hbz-logo-feed"
              />
              <path
                pathLength={100}
                d="M 2.5 12.5 L 7 12.5 L 10 10 L 14 10 L 16.5 8"
                stroke="url(#hbz-feed-grad-shared)"
                strokeWidth="1.05"
                strokeDasharray="20 112"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="hbz-logo-feed"
                style={{ animationDelay: '0.18s' }}
              />
            </>
          )}

          {/* Docking terminal node at left octagon facet */}
          <circle
            cx="16.5"
            cy="8"
            r="1.15"
            fill="#32DDED"
            className={reducedMotion ? 'opacity-70' : 'hbz-logo-node-flash'}
          />
        </svg>

        {/* HBZ Emblem wrapped in synchronized octagonal current containment */}
        <span className="relative inline-flex items-center justify-center shrink-0">
          <HBZBrandMark
            size={size}
            className={reducedMotion ? '' : 'hbz-logo-core-ignite'}
          />
          <svg
            viewBox="0 0 28 28"
            className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)] overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            {/* Hairline octagonal circuit collar */}
            <polygon
              points="9,2 19,2 26,9 26,19 19,26 9,26 2,19 2,9"
              stroke="#6F85FF"
              strokeOpacity="0.34"
              strokeWidth="0.85"
            />

            {/* Synchronized upper & lower current arcs splitting from left docking pin (2,14) */}
            {!reducedMotion && (
              <>
                <path
                  pathLength={100}
                  d="M 2 14 L 2 9 L 9 2 L 19 2 L 26 9 L 26 14"
                  stroke="url(#hbz-oct-grad-shared)"
                  strokeWidth="1.25"
                  strokeDasharray="28 110"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="hbz-logo-oct-surge"
                />
                <path
                  pathLength={100}
                  d="M 2 14 L 2 19 L 9 26 L 19 26 L 26 19 L 26 14"
                  stroke="url(#hbz-oct-grad-shared)"
                  strokeWidth="1.25"
                  strokeDasharray="28 110"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="hbz-logo-oct-surge"
                />
              </>
            )}

            {/* Exit terminal pin facing HBZ ticker text */}
            <circle
              cx="26"
              cy="14"
              r="1.05"
              fill="#32DDED"
              className={reducedMotion ? 'opacity-65' : 'hbz-logo-node-flash'}
              style={reducedMotion ? undefined : { animationDelay: '0.28s' }}
            />
          </svg>
        </span>
      </span>
      <span className={textClassName}>{label}</span>
    </span>
  );
}

export type ProvenanceKind =
  | 'ON-CHAIN'
  | 'STALE'
  | 'OFF-CHAIN SERVICE'
  | 'DEMO'
  | 'UNAVAILABLE'
  | 'CONSTANT'
  | 'SECURED';

export type QuantumCardVariant =
  | 'default'
  | 'commit'
  | 'reveal'
  | 'settle'
  | 'analytics'
  | 'vault'
  | 'protocol'
  | 'rewards'
  | 'elevated';

/**
 * Reusable HBZ Octagonal Geometric Motif
 * Derived directly from the HBZ logo frame
 */
export function OctagonalMotif({
  size = 14,
  variant = 'cyan',
  className = '',
}: {
  size?: number;
  variant?: 'cyan' | 'magenta' | 'cobalt' | 'gold' | 'emerald' | 'default';
  className?: string;
}) {
  const strokeColor =
    variant === 'magenta'
      ? '#EC00FF'
      : variant === 'cobalt'
      ? '#6F85FF'
      : variant === 'gold'
      ? '#FBBF24'
      : variant === 'emerald'
      ? '#34D399'
      : variant === 'default'
      ? '#1D2A40'
      : '#32DDED';

  const fillColor =
    variant === 'magenta'
      ? 'rgba(236, 0, 255, 0.15)'
      : variant === 'cobalt'
      ? 'rgba(53, 69, 255, 0.15)'
      : variant === 'gold'
      ? 'rgba(251, 191, 36, 0.15)'
      : variant === 'emerald'
      ? 'rgba(52, 211, 153, 0.15)'
      : variant === 'default'
      ? 'rgba(29, 42, 64, 0.25)'
      : 'rgba(50, 221, 237, 0.15)';

  return (
    <svg
      viewBox="0 0 16 16"
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <polygon
        points="5,1 11,1 15,5 15,11 11,15 5,15 1,11 1,5"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="1.2"
      />
      <circle cx="8" cy="8" r="1.8" fill={strokeColor} />
    </svg>
  );
}

export interface QuantumCardProps {
  children: React.ReactNode;
  variant?: QuantumCardVariant;
  active?: boolean;
  className?: string;
}

/**
 * Phase 6 Multi-Subsystem Quantum Card
 * Supports module-specific color identities:
 * - Commit: Quantum Magenta (#EC00FF)
 * - Reveal: Electric Cobalt Blue (#3545FF)
 * - Settle: Quantum Cyan (#32DDED)
 * - Analytics: Cobalt-to-Cyan Scientific Visualization
 * - Vault: Cryptographic Containment Chamber
 * - Protocol: Technical Blueprint Frame
 * - Elevated: Dark Obsidian High-Contrast Frame
 */
export function QuantumCard({
  children,
  variant = 'default',
  active = false,
  className = '',
}: QuantumCardProps) {
  const variantClass =
    variant === 'commit'
      ? 'quantum-surface-commit'
      : variant === 'reveal'
      ? 'quantum-surface-reveal'
      : variant === 'settle'
      ? 'quantum-surface-settle'
      : variant === 'analytics'
      ? 'quantum-surface-analytics'
      : variant === 'vault'
      ? 'quantum-vault-surface'
      : variant === 'protocol'
      ? 'quantum-surface-protocol'
      : variant === 'rewards'
      ? 'quantum-surface-rewards'
      : variant === 'elevated'
      ? 'quantum-card-elevated'
      : 'quantum-panel';

  return (
    <div
      className={`${variantClass} ${
        active ? 'quantum-panel-active' : ''
      } rounded-2xl ${className}`}
    >
      {children}
    </div>
  );
}

interface QuantumPanelProps {
  children: React.ReactNode;
  active?: boolean;
  vault?: boolean;
  className?: string;
}

export function QuantumPanel({
  children,
  active = false,
  vault = false,
  className = '',
}: QuantumPanelProps) {
  return (
    <div
      className={`${
        vault ? 'quantum-vault-surface' : 'quantum-panel'
      } ${active ? 'quantum-panel-active' : ''} rounded-2xl ${className}`}
    >
      {children}
    </div>
  );
}

interface QuantumChamberProps {
  children: React.ReactNode;
  className?: string;
}

export function QuantumChamber({ children, className = '' }: QuantumChamberProps) {
  return (
    <div className={`quantum-chamber rounded-xl ${className}`}>
      {children}
    </div>
  );
}

/**
 * Phase 6 Semantic Status Indicator with strict contrast and explicit labels
 */
interface QuantumStatusIndicatorProps {
  kind: ProvenanceKind | string;
  label?: string;
  className?: string;
}

export function QuantumStatusIndicator({
  kind,
  label,
  className = '',
}: QuantumStatusIndicatorProps) {
  const upper = kind.toUpperCase();
  const isNominal =
    upper === 'ON-CHAIN' ||
    upper === 'ON-CHAIN ACTUAL' ||
    upper === 'SECURED' ||
    upper === 'CONNECTED' ||
    upper === 'ACTIVE' ||
    upper === 'VERIFIED';
  const isStaleOrDemo =
    upper.includes('STALE') ||
    upper.includes('DEMO') ||
    upper === 'PENDING';
  const isOffChain = upper.includes('OFF-CHAIN');
  const isCritical =
    upper === 'DOWN' ||
    upper === 'UNVERIFIED' ||
    upper === 'WRONG_NETWORK' ||
    upper === 'SLASHED' ||
    upper === 'ERROR' ||
    upper === 'FAILED';

  const tone = isNominal
    ? 'text-[#34D399]'
    : isCritical
    ? 'text-[#FB7185]'
    : isStaleOrDemo
    ? 'text-[#FBBF24]'
    : isOffChain
    ? 'text-[#32DDED]'
    : 'text-[#B8C5D9]';

  const glyph = isNominal
    ? '●'
    : isCritical
    ? '✖'
    : isStaleOrDemo
    ? '▲'
    : isOffChain
    ? '◆'
    : '○';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono-num text-[11px] font-semibold whitespace-nowrap shrink-0 ${tone} ${className}`}
    >
      <span aria-hidden="true" className="text-[9px] leading-none">
        {glyph}
      </span>
      <span>{label ?? kind}</span>
    </span>
  );
}

/**
 * Phase 6 Lifecycle Phase Indicator (Commit / Reveal / Settlement)
 */
export function QuantumPhaseIndicator({
  phase,
  className = '',
}: {
  phase: 'COMMIT_PHASE' | 'REVEAL_PHASE' | 'SETTLEMENT' | string;
  className?: string;
}) {
  const isCommit = phase.includes('COMMIT');
  const isReveal = phase.includes('REVEAL');

  const config = isCommit
    ? {
        label: 'Commit Window Active',
        badge: 'COMMIT PHASE',
        color: 'text-[#EC00FF]',
        bg: 'bg-[#EC00FF]/10',
        border: 'border-[#EC00FF]/30',
        motifVariant: 'magenta' as const,
      }
    : isReveal
    ? {
        label: 'Reveal Window Open',
        badge: 'REVEAL PHASE',
        color: 'text-[#6F85FF]',
        bg: 'bg-[#3545FF]/10',
        border: 'border-[#3545FF]/30',
        motifVariant: 'cobalt' as const,
      }
    : {
        label: 'Epoch Settling',
        badge: 'SETTLEMENT',
        color: 'text-[#32DDED]',
        bg: 'bg-[#32DDED]/10',
        border: 'border-[#32DDED]/30',
        motifVariant: 'cyan' as const,
      };

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl ${config.bg} border ${config.border} ${className}`}
    >
      <OctagonalMotif size={14} variant={config.motifVariant} />
      <span className={`text-xs font-mono-num font-bold ${config.color} tracking-wider uppercase`}>
        {config.badge}
      </span>
      <span className="text-[11px] text-[#B8C5D9] hidden sm:inline">
        · {config.label}
      </span>
    </div>
  );
}

interface QuantumMetricDisplayProps {
  label: string;
  value: string;
  unit?: string;
  provenance?: ProvenanceKind | string;
  sublabel?: string;
  valueClassName?: string;
  className?: string;
}

export function QuantumMetricDisplay({
  label,
  value,
  unit,
  provenance,
  sublabel,
  valueClassName = 'text-[#F1F5FF]',
  className = '',
}: QuantumMetricDisplayProps) {
  return (
    <QuantumPanel className={`p-4 sm:p-5 flex flex-col justify-between gap-2 ${className}`}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="text-xs text-[#B8C5D9] font-medium truncate">{label}</span>
        {provenance && <QuantumStatusIndicator kind={provenance} className="text-[10px]" />}
      </div>
      <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap">
        <span
          className={`text-xl sm:text-2xl font-heading font-bold font-mono-num tracking-tight ${valueClassName}`}
        >
          {value}
        </span>
        {unit && value !== 'UNAVAILABLE' && (
          <span className="text-[11px] font-mono-num font-semibold text-[#B8C5D9]/85 inline-flex items-center">
            {unit === 'HBZ' ? <HBZWithLogo size="2xs" energized /> : unit}
          </span>
        )}
      </div>
      {sublabel && (
        <span className="text-[11px] text-[#B8C5D9]/80 leading-snug block">
          {sublabel}
        </span>
      )}
    </QuantumPanel>
  );
}

interface QuantumModuleHeaderProps {
  subsystem: string;
  context?: string;
  provenance?: ProvenanceKind | string;
  title: string;
  subtitle?: string;
  icon?: HBZIconName;
  rightSlot?: React.ReactNode;
}

export function QuantumModuleHeader({
  subsystem,
  context,
  provenance,
  title,
  subtitle,
  icon,
  rightSlot,
}: QuantumModuleHeaderProps) {
  return (
    <header className="relative pb-4 border-b border-[#1D2A40]/90 flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8C5D9]">
          <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-[#32DDED]">
            <OctagonalMotif size={14} variant="cyan" />
            {icon && <HBZIcon name={icon} size={14} className="text-[#32DDED]" />}
            <span>{subsystem}</span>
          </span>
          {context && (
            <>
              <span aria-hidden="true" className="text-[#6F85FF]/40">·</span>
              <span className="text-[#B8C5D9]/85">{context}</span>
            </>
          )}
          {provenance && (
            <>
              <span aria-hidden="true" className="text-white/20">·</span>
              <QuantumStatusIndicator kind={provenance} />
            </>
          )}
        </div>
        <h1 className="font-heading font-bold text-xl sm:text-3xl text-[#F1F5FF] text-balance tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[#B8C5D9] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0 w-full md:w-auto">{rightSlot}</div>}
    </header>
  );
}

interface QuantumNavigationTransitionProps {
  moduleKey: string;
  children: React.ReactNode;
}

export function QuantumNavigationTransition({
  moduleKey,
  children,
}: QuantumNavigationTransitionProps) {
  const reducedMotion = useReducedMotionPref();

  if (reducedMotion) {
    return <div key={moduleKey}>{children}</div>;
  }

  return (
    <motion.div
      key={moduleKey}
      initial={{ opacity: 0.9, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      style={{ willChange: 'transform, opacity' }}
    >
      {children}
    </motion.div>
  );
}
