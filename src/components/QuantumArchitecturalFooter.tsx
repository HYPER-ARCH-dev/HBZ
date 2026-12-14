import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, type Variants } from 'motion/react';
import { BaseNetworkIcon, EthereumNetworkIcon, HBZBrandMark, HBZIcon } from './icons';
import { OctagonalMotif, useReducedMotionPref } from './QuantumUI';
import { useTheme } from '../context/ThemeContext';
import unifiedEcosystemImg from '../assets/images/hbz_footer_unified_ecosystem_1796822605241.jpg';
import {
  GROUP_DELAYS,
  desktopTraces,
  mobileTraces,
  motherboardBusTraces,
  motherboardSpurs,
  motherboardNodes,
} from './QuantumArchitecturalFooter.constants';

export interface QuantumArchitecturalFooterProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  setVaultOpen: (open: boolean) => void;
  setNetworkModalOpen: (open: boolean) => void;
  deploymentStatus: string;
  rpcHealth: {
    blockNumber?: bigint;
    latencyMs: number;
  };
}

/**
 * Precision Octagonal Micro-Marker for footer navigation links,
 * illuminating smoothly when the traveling PCB energy pulse reaches its group.
 */
function OctagonalNavMarker({
  active = false,
  pulseDelay,
  reducedMotion = false,
  className = '',
}: {
  active?: boolean;
  pulseDelay?: string;
  reducedMotion?: boolean;
  className?: string;
}) {
  const { isDark } = useTheme();
  return (
    <svg
      viewBox="0 0 12 12"
      className={`w-2.5 h-2.5 shrink-0 transition-all duration-200 ${
        active
          ? 'text-[#0369A1] dark:text-[#35D6E8] drop-shadow-[0_0_5px_rgba(2,132,199,0.35)] dark:drop-shadow-[0_0_5px_rgba(53,214,232,0.45)]'
          : 'text-[#475569] dark:text-[#8D9BB3]/75 group-hover:text-[#0369A1] dark:group-hover:text-[#35D6E8]'
      } ${!reducedMotion && pulseDelay ? 'hbz-nav-ignite' : ''} ${className}`}
      style={!reducedMotion && pulseDelay ? { animationDelay: pulseDelay } : undefined}
      aria-hidden="true"
    >
      <polygon
        points="3.5,0.5 8.5,0.5 11.5,3.5 11.5,8.5 8.5,11.5 3.5,11.5 0.5,8.5 0.5,3.5"
        fill={active ? 'currentColor' : isDark ? '#050914' : '#F8FAFC'}
        fillOpacity={active ? '0.28' : '0.85'}
        stroke="currentColor"
        strokeWidth={active ? '1.15' : '0.95'}
        strokeOpacity={active ? '1' : '0.85'}
      />
      <circle
        cx="6"
        cy="6"
        r={active ? '1.6' : '1.15'}
        fill={active ? (isDark ? '#F1F5FF' : '#FFFFFF') : 'currentColor'}
        fillOpacity={active ? '0.95' : '0.75'}
      />
    </svg>
  );
}

/**
 * Small illuminated microchip contact terminal at the top of each navigation column,
 * synchronized with its incoming PCB energy pulse.
 */
function MicrochipTerminalPad({
  delay,
  reducedMotion,
  rimColor = '#35D6E8',
}: {
  delay: string;
  reducedMotion: boolean;
  rimColor?: string;
}) {
  const { isDark } = useTheme();
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <polygon
        points="5,1 11,1 15,5 15,11 11,15 5,15 1,11 1,5"
        fill={isDark ? '#050914' : '#FFFFFF'}
        stroke={rimColor}
        strokeWidth="1"
        strokeOpacity="0.75"
      />
      <circle
        cx="8"
        cy="8"
        r="3"
        fill={isDark ? '#35D6E8' : '#0284C7'}
        className={reducedMotion ? '' : 'hbz-node-ignite'}
        style={reducedMotion ? { opacity: 0.72 } : { animationDelay: delay }}
      />
      <circle cx="8" cy="8" r="1.1" fill={isDark ? '#F1F5FF' : '#FFFFFF'} />
    </svg>
  );
}

/**
 * PHASE 6.5 — QUANTUM CIRCUIT ENERGY FLOW FOOTER
 *
 * Quantum Microchip Circuit Architecture:
 * - Treats the central octagonal HBZ identity and Quantum Reactor as the visual PCB core.
 * - Routes multi-layer 45-degree PCB traces outward with Magenta -> Blue -> Cyan energy pulses.
 * - Connects the core seamlessly to the 4 navigation groups on desktop and compactly on mobile.
 * - Synchronizes traveling energy pulses with subtle sequential navigation icon illumination.
 * - Honors prefers-reduced-motion with a crisp static circuit blueprint.
 */
export function QuantumArchitecturalFooter({
  activeTab,
  setActiveTab,
  setVaultOpen,
  setNetworkModalOpen,
  deploymentStatus,
  rpcHealth,
}: QuantumArchitecturalFooterProps) {
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotionPref();
  const [brandHovered, setBrandHovered] = useState(false);
  const footerRef = useRef<HTMLElement | null>(null);

  const mouseRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (mouseRafRef.current !== null) {
        cancelAnimationFrame(mouseRafRef.current);
      }
    };
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion || !footerRef.current) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (mouseRafRef.current !== null) return;

      mouseRafRef.current = requestAnimationFrame(() => {
        mouseRafRef.current = null;
        if (!footerRef.current) return;
        const rect = footerRef.current.getBoundingClientRect();
        const x = ((clientX - rect.left) / rect.width) * 100;
        const y = ((clientY - rect.top) / rect.height) * 100;
        const normX = ((clientX - rect.left) / rect.width - 0.5) * 2;
        const normY = ((clientY - rect.top) / rect.height - 0.5) * 2;

        footerRef.current.style.setProperty('--glow-x', `${x.toFixed(1)}%`);
        footerRef.current.style.setProperty('--glow-y', `${y.toFixed(1)}%`);
        footerRef.current.style.setProperty('--parallax-x', `${(normX * 6).toFixed(1)}px`);
        footerRef.current.style.setProperty('--parallax-y', `${(normY * 4).toFixed(1)}px`);
      });
    },
    [reducedMotion]
  );

  const handleMouseLeave = useCallback(() => {
    if (mouseRafRef.current !== null) {
      cancelAnimationFrame(mouseRafRef.current);
      mouseRafRef.current = null;
    }
    if (!footerRef.current) return;
    footerRef.current.style.setProperty('--glow-x', '78%');
    footerRef.current.style.setProperty('--glow-y', '32%');
    footerRef.current.style.setProperty('--parallax-x', '0px');
    footerRef.current.style.setProperty('--parallax-y', '0px');
  }, []);

  const containerVariants: Variants = {
    hidden: { opacity: reducedMotion ? 1 : 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: reducedMotion ? 0 : 0.06,
        delayChildren: reducedMotion ? 0 : 0.04,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: reducedMotion ? 1 : 0,
      y: reducedMotion ? 0 : 10,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reducedMotion ? 0 : 0.4,
        ease: [0.16, 1, 0.3, 1] as const,
      },
    },
  };

  const networkLabel =
    deploymentStatus === 'MAINNET'
      ? 'Base Mainnet (8453)'
      : deploymentStatus === 'TESTNET'
      ? 'Base Sepolia (84532)'
      : deploymentStatus === 'WRONG_NETWORK'
      ? 'Wrong Network'
      : deploymentStatus === 'UNVERIFIED'
      ? 'Unverified Contract'
      : 'Sandbox Demo';

  const networkVariant =
    deploymentStatus === 'MAINNET'
      ? 'cyan'
      : deploymentStatus === 'TESTNET'
      ? 'cobalt'
      : deploymentStatus === 'WRONG_NETWORK' || deploymentStatus === 'UNVERIFIED'
      ? 'magenta'
      : 'gold';



  return (
    <footer
      ref={footerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="HBZ Quantum Microchip Circuit Footer"
      className="mt-auto relative overflow-x-clip overflow-y-hidden border-t border-slate-300/80 dark:border-[#1D2A40] bg-slate-100/95 dark:bg-[#050914] pt-10 sm:pt-12 pb-28 md:pb-12 px-4 sm:px-8 text-xs text-[#475569] dark:text-[#8D9BB3]"
      style={
        {
          '--glow-x': '78%',
          '--glow-y': '32%',
          '--parallax-x': '0px',
          '--parallax-y': '0px',
        } as React.CSSProperties
      }
    >
      {/* ============================================================== */}
      {/* CHAMBER ARCHITECTURAL THRESHOLD RAIL                           */}
      {/* ============================================================== */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-[3px] bg-slate-200 dark:bg-[#050914] border-b border-slate-300 dark:border-[#1D2A40]/80 pointer-events-none"
      >
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-1.5 h-full">
            <span className="w-12 sm:w-20 h-[1.5px] bg-gradient-to-r from-transparent via-[#A21CAF]/75 dark:via-[#E81CFF]/75 to-[#4338CA]/55 dark:to-[#3545FF]/55" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[#A21CAF]/90 dark:bg-[#E81CFF]/90" />
            <span className="w-16 sm:w-28 h-[1px] bg-slate-300 dark:bg-[#1D2A40]" />
          </div>

          <div className="flex items-center gap-2 text-[9px] font-mono-num text-[#475569] dark:text-[#B8C5D9]/85 tracking-widest uppercase">
            <OctagonalMotif size={10} variant="cyan" />
            <span className="hidden sm:inline">Quantum Microchip Distribution Architecture</span>
          </div>

          <div className="flex items-center gap-1.5 h-full">
            <span className="w-16 sm:w-28 h-[1px] bg-slate-300 dark:bg-[#1D2A40]" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[#0284C7]/90 dark:bg-[#35D6E8]/90" />
            <span className="w-12 sm:w-20 h-[1.5px] bg-gradient-to-l from-transparent via-[#0284C7]/75 dark:via-[#35D6E8]/75 to-[#4338CA]/55 dark:to-[#6F85FF]/55" />
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* RESTRAINED HBZ OPTICAL FIELDS (Magenta -> Cobalt -> Cyan)      */}
      {/* ============================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-0 w-[520px] h-[420px] opacity-48 blur-3xl transition-opacity duration-700"
        style={{
          background:
            'radial-gradient(circle 320px at var(--glow-x, 78%) var(--glow-y, 32%), rgba(53, 214, 232, 0.14), rgba(53, 69, 255, 0.08) 45%, rgba(232, 28, 255, 0.035) 72%, transparent 88%)',
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 w-[420px] h-[340px] opacity-38 blur-3xl"
        style={{
          background:
            'radial-gradient(circle 240px at 28% 35%, rgba(232, 28, 255, 0.11), rgba(111, 133, 255, 0.05) 52%, transparent 82%)',
        }}
      />

      {/* ============================================================== */}
      {/* FULL-CHAMBER QUANTUM MOTHERBOARD SUBSTRATE & OCTAGONAL ROUTING */}
      {/* ============================================================== */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 680"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-75"
      >
        <defs>
          <pattern id="hbz-microchip-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke={isDark ? 'rgba(111, 133, 255, 0.055)' : 'rgba(55, 48, 163, 0.07)'}
              strokeWidth="0.7"
            />
            <polygon
              points="15,4 33,4 44,15 44,33 33,44 15,44 4,33 4,15"
              fill="none"
              stroke={isDark ? 'rgba(111, 133, 255, 0.065)' : 'rgba(55, 48, 163, 0.08)'}
              strokeWidth="0.6"
            />
            <polygon
              points="19,11 29,11 37,19 37,29 29,37 19,37 11,29 11,19"
              fill="none"
              stroke={isDark ? 'rgba(53, 214, 232, 0.04)' : 'rgba(2, 132, 199, 0.06)'}
              strokeWidth="0.45"
            />
            <path
              d="M 4 12 L 12 4 M 36 4 L 44 12 M 4 36 L 12 44 M 36 44 L 44 36 M 24 0 L 24 11 M 24 37 L 24 48 M 0 24 L 11 24 M 37 24 L 48 24"
              fill="none"
              stroke={isDark ? 'rgba(53, 69, 255, 0.055)' : 'rgba(55, 48, 163, 0.07)'}
              strokeWidth="0.55"
            />
            <path
              d="M 22 24 L 26 24 M 24 22 L 24 26"
              stroke={isDark ? 'rgba(53, 214, 232, 0.16)' : 'rgba(2, 132, 199, 0.2)'}
              strokeWidth="0.75"
            />
            <circle cx="0" cy="0" r="1" fill={isDark ? 'rgba(232, 28, 255, 0.16)' : 'rgba(162, 28, 175, 0.16)'} />
            <circle cx="24" cy="24" r="0.8" fill={isDark ? 'rgba(111, 133, 255, 0.18)' : 'rgba(55, 48, 163, 0.18)'} />
          </pattern>

          <linearGradient id="hbz-mb-magenta-cyan" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#E81CFF' : '#A21CAF'} />
            <stop offset="32%" stopColor="#8B5CF6" />
            <stop offset="62%" stopColor="#3545FF" />
            <stop offset="100%" stopColor={isDark ? '#35D6E8' : '#0284C7'} />
          </linearGradient>

          <linearGradient id="hbz-mb-indigo-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#6F85FF' : '#4338CA'} />
            <stop offset="50%" stopColor="#3545FF" />
            <stop offset="100%" stopColor={isDark ? '#35D6E8' : '#0284C7'} />
          </linearGradient>

          <linearGradient id="hbz-mb-magenta-violet" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#E81CFF' : '#A21CAF'} />
            <stop offset="48%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor={isDark ? '#35D6E8' : '#0284C7'} />
          </linearGradient>

          <filter id="hbz-pcb-soft-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Fine Silicon Die Matrix */}
        <rect width="1440" height="680" fill="url(#hbz-microchip-grid)" />

        {/* Multi-Layer Octagonal Reactor Field Bus Rings + Radial PCB Fan-Outs */}
        <g transform="translate(1152, 148)" opacity="0.52">
          <polygon
            points="-195,-82 -82,-195 82,-195 195,-82 195,82 82,195 -82,195 -195,82"
            fill="none"
            stroke="url(#hbz-mb-magenta-cyan)"
            strokeWidth="0.95"
            strokeDasharray="18 8 6 8"
          />
          <polygon
            points="-228,-96 -96,-228 96,-228 228,-96 228,96 96,228 -96,228 -228,96"
            fill="none"
            stroke="#3545FF"
            strokeWidth="0.8"
            strokeOpacity="0.48"
          />
          <polygon
            points="-262,-110 -110,-262 110,-262 262,-110 262,110 110,262 -110,262 -262,110"
            fill="none"
            stroke="#6F85FF"
            strokeWidth="0.65"
            strokeOpacity="0.36"
            strokeDasharray="10 12"
          />
          <polygon
            points="-298,-126 -126,-298 126,-298 298,-126 298,126 126,298 -126,298 -298,126"
            fill="none"
            stroke="#E81CFF"
            strokeWidth="0.55"
            strokeOpacity="0.24"
            strokeDasharray="6 14"
          />
          {/* Radial PCB Feeders Extending Outward from Octagonal Reactor Bus */}
          <path d="M -228 -44 L -290 -44 L -326 -80 L -420 -80" fill="none" stroke="#35D6E8" strokeWidth="0.85" strokeOpacity="0.42" />
          <path d="M -228 44 L -298 44 L -336 82 L -440 82" fill="none" stroke="#E81CFF" strokeWidth="0.85" strokeOpacity="0.38" />
          <path d="M -140 168 L -186 214 L -186 294 L -230 338" fill="none" stroke="#6F85FF" strokeWidth="0.85" strokeOpacity="0.4" />
          <path d="M 44 228 L 44 300 L 82 338 L 82 418" fill="none" stroke="#35D6E8" strokeWidth="0.8" strokeOpacity="0.38" />
          <path d="M -44 228 L -44 288 L -86 330 L -86 410" fill="none" stroke="#8B5CF6" strokeWidth="0.8" strokeOpacity="0.36" />
          <path d="M 180 -120 L 236 -120 L 270 -86" fill="none" stroke="#35D6E8" strokeWidth="0.8" strokeOpacity="0.35" />
        </g>

        {/* Secondary & Tertiary Motherboard Spur Traces */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {motherboardSpurs.map((d, idx) => (
            <path
              key={`mb-spur-${idx}`}
              d={d}
              stroke={idx % 3 === 0 ? '#6F85FF' : idx % 3 === 1 ? '#E81CFF' : '#35D6E8'}
              strokeWidth="0.85"
              strokeOpacity="0.26"
            />
          ))}
        </g>

        {/* Long-Haul Parallel Motherboard Buses & Restrained Ambient Pulses */}
        {motherboardBusTraces.map((bus) => (
          <g key={bus.id}>
            <path
              d={bus.d}
              fill="none"
              stroke={isDark ? '#0A1020' : '#CBD5E1'}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={bus.d}
              fill="none"
              stroke={bus.color}
              strokeWidth="0.95"
              strokeOpacity={bus.opacity}
              strokeLinejoin="round"
            />
            {!reducedMotion && (
              <path
                pathLength={100}
                d={bus.d}
                fill="none"
                stroke={bus.color}
                strokeWidth="1.6"
                strokeDasharray="14 120"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="hbz-pcb-ambient"
                style={{ animationDelay: bus.delay }}
              />
            )}
          </g>
        ))}

        {/* Small Octagonal IC Chips & Micro-Terminal Pin Packages Across Motherboard */}
        <g opacity="0.68">
          <polygon points="502,26 530,26 538,34 530,42 502,42 494,34" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#6F85FF" strokeWidth="0.85" />
          <polygon points="914,198 942,198 950,206 942,214 914,214 906,206" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#E81CFF" strokeWidth="0.85" />
          <polygon points="340,120 364,120 370,128 364,136 340,136 334,128" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#35D6E8" strokeWidth="0.8" />
          <polygon points="824,270 848,270 854,278 848,286 824,286 818,278" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#8B5CF6" strokeWidth="0.8" />
          <rect x="688" y="558" width="28" height="16" rx="2" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#35D6E8" strokeWidth="0.85" />
          <line x1="694" y1="554" x2="694" y2="558" stroke="#35D6E8" strokeWidth="0.8" />
          <line x1="700" y1="554" x2="700" y2="558" stroke="#35D6E8" strokeWidth="0.8" />
          <line x1="706" y1="554" x2="706" y2="558" stroke="#35D6E8" strokeWidth="0.8" />
          <line x1="712" y1="554" x2="712" y2="558" stroke="#35D6E8" strokeWidth="0.8" />
          <rect x="282" y="602" width="24" height="14" rx="2" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#6F85FF" strokeWidth="0.8" />
          <line x1="288" y1="616" x2="288" y2="620" stroke="#6F85FF" strokeWidth="0.8" />
          <line x1="294" y1="616" x2="294" y2="620" stroke="#6F85FF" strokeWidth="0.8" />
          <line x1="300" y1="616" x2="300" y2="620" stroke="#6F85FF" strokeWidth="0.8" />
          <rect x="1030" y="636" width="24" height="14" rx="2" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#E81CFF" strokeWidth="0.8" />
        </g>

        {/* Illuminated Motherboard Junction Nodes */}
        {motherboardNodes.map((node, idx) => (
          <g key={`mb-node-${idx}`}>
            <circle
              cx={node.cx}
              cy={node.cy}
              r="3"
              fill={isDark ? '#050914' : '#F8FAFC'}
              stroke={node.color}
              strokeWidth="0.85"
              strokeOpacity="0.68"
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r="1.45"
              fill={node.color}
              filter="url(#hbz-pcb-soft-glow)"
              className={reducedMotion ? '' : 'hbz-subnode-glow'}
              style={reducedMotion ? { opacity: 0.72 } : { animationDelay: node.delay }}
            />
          </g>
        ))}
      </svg>

      {/* ============================================================== */}
      {/* MAIN CHAMBER CONTAINER                                         */}
      {/* ============================================================== */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.08 }}
        className="relative z-10 max-w-7xl mx-auto"
      >
        {/* ============================================================ */}
        {/* TIER 1: PROTOCOL IDENTITY + UNIFIED 3D ECOSYSTEM FLOW STAGE  */}
        {/* ============================================================ */}
        <motion.div variants={itemVariants} className="space-y-6">
          {/* Compact Top Header Row: Identity Left + Provenance & Real RPC Status Right */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6">
            <div
              onMouseEnter={() => setBrandHovered(true)}
              onMouseLeave={() => setBrandHovered(false)}
              className="flex items-start sm:items-center gap-3.5 sm:gap-4 group min-w-0"
            >
              <div className="relative shrink-0 pt-0.5 sm:pt-0">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-3 rounded-2xl bg-gradient-to-tr from-[#E81CFF]/25 via-[#3545FF]/20 to-[#35D6E8]/25 blur-lg transition-opacity duration-500 ${
                    brandHovered ? 'opacity-90' : 'opacity-35'
                  }`}
                />
                <HBZBrandMark
                  size="lg"
                  alt="Quantum Heisenberg HBZ Protocol Logo"
                  className={`relative transition-transform duration-300 ${
                    reducedMotion ? '' : 'group-hover:scale-105'
                  }`}
                />
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-heading font-bold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] tracking-wide">
                    QUANTUM HEISENBERG
                  </span>
                  <span className="font-mono-num text-[11px] font-semibold text-[#0369A1] dark:text-[#35D6E8] tracking-wide">
                    HBZ PROTOCOL
                  </span>
                </div>

                <p className="text-xs text-[#334155] dark:text-[#B8C5D9] font-normal">
                  Unified Base L2 Commit–Reveal Mining, Chainlink ETH/USD Oracle &amp; Deterministic Settlement System
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:justify-end shrink-0">
              {/* Clean Unboxed Multi-Ecosystem Provenance */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono-num text-[#475569] dark:text-[#B8C5D9]/85">
                <span className="inline-flex items-center gap-1">
                  <BaseNetworkIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Base L2</span>
                </span>
                <span aria-hidden="true" className="text-[#4338CA]/50 dark:text-[#6F85FF]/45">·</span>
                <span className="inline-flex items-center gap-1">
                  <EthereumNetworkIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>ETH/USD</span>
                </span>
                <span aria-hidden="true" className="text-[#4338CA]/50 dark:text-[#6F85FF]/45">·</span>
                <span>Chainlink Verified</span>
                <span aria-hidden="true" className="text-[#4338CA]/50 dark:text-[#6F85FF]/45">·</span>
                <span>AES-GCM Vault</span>
              </div>

              {/* Real RPC & Network Provenance Readout */}
              <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-[#0A1020]/90 border border-slate-300 dark:border-[#1D2A40] shadow-xs dark:shadow-[inset_0_1px_0_rgba(241,245,255,0.06),0_8px_20px_-10px_rgba(0,0,0,0.65)] text-[11px] font-mono-num text-[#334155] dark:text-[#B8C5D9] self-start sm:self-auto">
                <span className="inline-flex items-center gap-1.5 text-[#0B1324] dark:text-[#F1F5FF]">
                  <OctagonalMotif size={11} variant={networkVariant} />
                  <span className="font-medium">{networkLabel}</span>
                </span>

                {rpcHealth.blockNumber && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-white/20">·</span>
                    <span className="text-[#334155] dark:text-[#B8C5D9]">Block #{rpcHealth.blockNumber.toString()}</span>
                  </>
                )}

                {rpcHealth.latencyMs > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-white/20">·</span>
                    <span className="text-[#047857] dark:text-[#34D399] font-semibold">{rpcHealth.latencyMs}ms</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Unified 3D Ecosystem Hardware Panorama with Live Optical Currents */}
          <figure className="space-y-2">
            <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-slate-300/90 via-sky-500/30 to-fuchsia-500/30 dark:from-white/[0.15] dark:via-[#35D6E8]/32 dark:to-[#E81CFF]/32 shadow-[0_20px_56px_-24px_rgba(2,132,199,0.26)] dark:shadow-[0_24px_64px_-22px_rgba(53,214,232,0.22)]">
              <div className="relative w-full aspect-[16/9] sm:aspect-[16/7.5] overflow-hidden rounded-[15px] bg-slate-200 dark:bg-[#060B18]">
                <img
                  src={unifiedEcosystemImg}
                  alt="Unified 3D hardware panorama connecting Miner Commit-Reveal & Salt Vault on the left, central HBZ Core and Base L2 medallion at center, Chainlink and Ethereum ETH/USD oracle on upper right, and Keeper Settlement, Top 3 reward pillars, and 96M Reserve Vault on lower right"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center select-none contrast-[1.03] saturate-[1.04] dark:brightness-[0.94] dark:contrast-[1.06]"
                />

                {/* Precision Coordinate-Locked Animated Optical Current Streams */}
                {!reducedMotion && (
                  <svg
                    viewBox="0 0 1600 900"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full"
                  >
                    <defs>
                      <filter id="hbz-foot-flow-glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="4.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>

                      <linearGradient id="hbz-flow-commit" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#E81CFF" stopOpacity="0.2" />
                        <stop offset="45%" stopColor="#8B5CF6" stopOpacity="0.95" />
                        <stop offset="85%" stopColor="#35D6E8" stopOpacity="1" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                      </linearGradient>

                      <linearGradient id="hbz-flow-oracle" x1="100%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#627EEA" stopOpacity="0.25" />
                        <stop offset="45%" stopColor="#3545FF" stopOpacity="0.95" />
                        <stop offset="85%" stopColor="#35D6E8" stopOpacity="1" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                      </linearGradient>

                      <linearGradient id="hbz-flow-settle" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#E81CFF" stopOpacity="0.35" />
                        <stop offset="35%" stopColor="#35D6E8" stopOpacity="1" />
                        <stop offset="75%" stopColor="#34D399" stopOpacity="0.98" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                      </linearGradient>

                      <linearGradient id="hbz-flow-base" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#0052FF" stopOpacity="0.25" />
                        <stop offset="55%" stopColor="#35D6E8" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>

                    {/* 1. Left Triple Glass Fiber Conduits: Commit Cube -> Salt Vault -> HBZ Core */}
                    {[
                      { d: 'M 0 434 L 626 434', delay: '0s', grad: 'url(#hbz-flow-commit)' },
                      { d: 'M 0 458 L 626 458', delay: '0.8s', grad: 'url(#hbz-flow-commit)' },
                      { d: 'M 0 482 L 626 482', delay: '1.6s', grad: 'url(#hbz-flow-commit)' },
                    ].map((stream, idx) => (
                      <g key={`foot-left-${idx}`}>
                        <path
                          d={stream.d}
                          fill="none"
                          stroke="#C026D3"
                          strokeWidth="1.6"
                          strokeOpacity="0.28"
                          strokeLinecap="round"
                        />
                        <path
                          pathLength={100}
                          d={stream.d}
                          fill="none"
                          stroke={stream.grad}
                          strokeWidth="7.8"
                          strokeOpacity="0.6"
                          strokeDasharray="22 78"
                          strokeLinecap="round"
                          filter="url(#hbz-foot-flow-glow)"
                          className="hbz-footer-flow-stream"
                          style={{ animationDelay: stream.delay }}
                        />
                        <path
                          pathLength={100}
                          d={stream.d}
                          fill="none"
                          stroke="#E0F7FF"
                          strokeWidth="2.6"
                          strokeOpacity="0.96"
                          strokeDasharray="13 87"
                          strokeLinecap="round"
                          className="hbz-footer-flow-stream"
                          style={{ animationDelay: stream.delay }}
                        />
                        <path
                          pathLength={100}
                          d={stream.d}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="3.1"
                          strokeDasharray="2.5 47.5"
                          strokeLinecap="round"
                          className="hbz-footer-flow-spark"
                          style={{ animationDelay: `${idx * 0.6}s` }}
                        />
                      </g>
                    ))}

                    {/* 2. Lower-Left Outbound Glass Fiber Tube */}
                    <g>
                      <path
                        d="M 684 522 L 382 726"
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth="1.6"
                        strokeOpacity="0.28"
                        strokeLinecap="round"
                      />
                      <path
                        pathLength={100}
                        d="M 684 522 L 382 726"
                        fill="none"
                        stroke="url(#hbz-flow-base)"
                        strokeWidth="7.5"
                        strokeOpacity="0.58"
                        strokeDasharray="22 78"
                        strokeLinecap="round"
                        filter="url(#hbz-foot-flow-glow)"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '0.45s' }}
                      />
                      <path
                        pathLength={100}
                        d="M 684 522 L 382 726"
                        fill="none"
                        stroke="#BAE6FD"
                        strokeWidth="2.5"
                        strokeOpacity="0.95"
                        strokeDasharray="12 88"
                        strokeLinecap="round"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '0.45s' }}
                      />
                    </g>

                    {/* 3. Upper-Right Oracle Feed: Ethereum Crystal -> Chainlink Prism -> HBZ Core */}
                    <g>
                      <path
                        d="M 1412 292 L 1368 338 L 1280 338"
                        fill="none"
                        stroke="#2563EB"
                        strokeWidth="1.4"
                        strokeOpacity="0.28"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        pathLength={100}
                        d="M 1412 292 L 1368 338 L 1280 338"
                        fill="none"
                        stroke="url(#hbz-flow-oracle)"
                        strokeWidth="6"
                        strokeOpacity="0.58"
                        strokeDasharray="22 78"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#hbz-foot-flow-glow)"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '0.35s' }}
                      />
                      <path
                        d="M 1168 282 L 1112 282 L 974 394"
                        fill="none"
                        stroke="#2563EB"
                        strokeWidth="1.7"
                        strokeOpacity="0.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        pathLength={100}
                        d="M 1168 282 L 1112 282 L 974 394"
                        fill="none"
                        stroke="url(#hbz-flow-oracle)"
                        strokeWidth="8.2"
                        strokeOpacity="0.64"
                        strokeDasharray="22 78"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#hbz-foot-flow-glow)"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '1.05s' }}
                      />
                      <path
                        pathLength={100}
                        d="M 1168 282 L 1112 282 L 974 394"
                        fill="none"
                        stroke="#E0F7FF"
                        strokeWidth="2.8"
                        strokeOpacity="0.96"
                        strokeDasharray="13 87"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '1.05s' }}
                      />
                      <path
                        pathLength={100}
                        d="M 1168 282 L 1112 282 L 974 394"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="3.1"
                        strokeDasharray="2.5 47.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="hbz-footer-flow-spark"
                        style={{ animationDelay: '0.65s' }}
                      />
                    </g>

                    {/* 4. Lower-Right Settlement & Rewards Conduit: HBZ Core -> Keeper Turbine -> Top 3 Pillars -> Reserve Vault */}
                    <g>
                      <path
                        d="M 922 514 L 1060 624 L 1600 624"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="1.7"
                        strokeOpacity="0.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        pathLength={100}
                        d="M 922 514 L 1060 624 L 1600 624"
                        fill="none"
                        stroke="url(#hbz-flow-settle)"
                        strokeWidth="8.2"
                        strokeOpacity="0.64"
                        strokeDasharray="22 78"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#hbz-foot-flow-glow)"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '1.75s' }}
                      />
                      <path
                        pathLength={100}
                        d="M 922 514 L 1060 624 L 1600 624"
                        fill="none"
                        stroke="#ECFDF5"
                        strokeWidth="2.8"
                        strokeOpacity="0.96"
                        strokeDasharray="13 87"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '1.75s' }}
                      />
                      <path
                        pathLength={100}
                        d="M 922 514 L 1060 624 L 1600 624"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="3.1"
                        strokeDasharray="2.5 47.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="hbz-footer-flow-spark"
                        style={{ animationDelay: '1.1s' }}
                      />
                    </g>

                    {/* 5. Upper Motherboard Chamfer Optical Trench Currents */}
                    <g opacity="0.82">
                      <path
                        pathLength={100}
                        d="M 0 184 L 462 184 L 632 336"
                        fill="none"
                        stroke="#35D6E8"
                        strokeWidth="2.6"
                        strokeDasharray="16 84"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#hbz-foot-flow-glow)"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '0.2s' }}
                      />
                      <path
                        pathLength={100}
                        d="M 1600 184 L 1138 184 L 968 336"
                        fill="none"
                        stroke="#E81CFF"
                        strokeWidth="2.6"
                        strokeDasharray="16 84"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#hbz-foot-flow-glow)"
                        className="hbz-footer-flow-stream"
                        style={{ animationDelay: '1.35s' }}
                      />
                    </g>

                    {/* 6. Central HBZ Core & Base L2 Elliptical Orbital Optical Resonance */}
                    <path
                      pathLength={100}
                      d="M 664 384 L 736 324 L 864 324 L 936 384 L 936 502 L 864 562 L 736 562 L 664 502 Z"
                      fill="none"
                      stroke="#E81CFF"
                      strokeWidth="3.6"
                      strokeOpacity="0.78"
                      strokeDasharray="16 34"
                      strokeLinecap="round"
                      filter="url(#hbz-foot-flow-glow)"
                      className="hbz-footer-ring-orbit"
                    />
                    <ellipse
                      pathLength={100}
                      cx="800"
                      cy="708"
                      rx="98"
                      ry="74"
                      fill="none"
                      stroke="#0052FF"
                      strokeWidth="3"
                      strokeOpacity="0.76"
                      strokeDasharray="22 78"
                      strokeLinecap="round"
                      filter="url(#hbz-foot-flow-glow)"
                      className="hbz-footer-ring-orbit"
                    />
                  </svg>
                )}
              </div>
            </div>
            <figcaption className="text-[11px] font-mono-num text-[#475569] dark:text-[#8D9BB3] text-center">
              End-to-End Protocol Flow: Encrypted Commit &amp; Faraday Salt Vault → Base L2 HBZ Core ← Chainlink ETH/USD Oracle → Keeper Settlement, Top 10 Rewards &amp; 96M Mining Reserve
            </figcaption>
          </figure>
        </motion.div>

        {/* ============================================================ */}
        {/* DESKTOP DENSE MOTHERBOARD PCB MANIFOLD (Core -> 4 Groups)    */}
        {/* ============================================================ */}
        <div aria-hidden="true" className="hidden lg:block w-full h-[76px] relative">
          <svg
            viewBox="0 0 1200 76"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
          >
            <defs>
              {/* Controlled Magenta -> Violet -> Blue -> Indigo -> Cyan PCB Trace Gradient */}
              <linearGradient id="hbz-pcb-trace-grad" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#E81CFF" />
                <stop offset="28%" stopColor="#8B5CF6" />
                <stop offset="56%" stopColor="#3545FF" />
                <stop offset="78%" stopColor="#6F85FF" />
                <stop offset="100%" stopColor="#35D6E8" />
              </linearGradient>

              <linearGradient id="hbz-pcb-pulse-grad" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#E81CFF" stopOpacity="0.96" />
                <stop offset="32%" stopColor="#8B5CF6" stopOpacity="0.98" />
                <stop offset="65%" stopColor="#6F85FF" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#35D6E8" stopOpacity="1" />
              </linearGradient>

              <linearGradient id="hbz-pcb-branch-grad" x1="100%" y1="0%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#6F85FF" />
                <stop offset="50%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#35D6E8" />
              </linearGradient>
            </defs>

            {/* Motherboard Ground Plane Rails & Clock Bus Lines */}
            <line x1="0" y1="6" x2="1190" y2="6" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.55" strokeOpacity="0.48" />
            <line x1="0" y1="12" x2="980" y2="12" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.6" strokeOpacity="0.45" />
            <line x1="0" y1="36" x2="1200" y2="36" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.7" strokeOpacity="0.55" />
            <line x1="24" y1="40" x2="1176" y2="40" stroke="#6F85FF" strokeWidth="0.5" strokeOpacity="0.25" strokeDasharray="4 6" />
            <line x1="0" y1="68" x2="1200" y2="68" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.6" strokeOpacity="0.45" />

            {/* Reactor Collector Header Bus Bar */}
            <rect x="1016" y="-2" width="122" height="5" rx="1.5" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#E81CFF" strokeWidth="0.85" strokeOpacity="0.7" />

            {/* Multiple Mid-Manifold Octagonal IC Routing Hubs */}
            <g opacity="0.88">
              {/* Left IC Hub */}
              <polygon
                points="266,4 288,4 294,10 294,18 288,24 266,24 260,18 260,10"
                fill={isDark ? '#050914' : '#F8FAFC'}
                stroke="#35D6E8"
                strokeWidth="0.85"
                strokeOpacity="0.72"
              />
              <circle cx="277" cy="14" r="2" fill="#E81CFF" className={reducedMotion ? '' : 'hbz-subnode-glow'} />
              <line x1="260" y1="14" x2="238" y2="14" stroke="#35D6E8" strokeWidth="0.75" strokeOpacity="0.45" />
              <line x1="294" y1="14" x2="316" y2="14" stroke="#6F85FF" strokeWidth="0.75" strokeOpacity="0.45" />

              {/* Center IC Hub */}
              <polygon
                points="674,10 698,10 706,18 706,26 698,34 674,34 666,26 666,18"
                fill={isDark ? '#050914' : '#F8FAFC'}
                stroke="#6F85FF"
                strokeWidth="0.9"
                strokeOpacity="0.75"
              />
              <circle cx="686" cy="22" r="2.2" fill="#35D6E8" className={reducedMotion ? '' : 'hbz-subnode-glow'} />
              <line x1="666" y1="22" x2="638" y2="22" stroke="#35D6E8" strokeWidth="0.8" strokeOpacity="0.48" />
              <line x1="706" y1="22" x2="736" y2="22" stroke="#E81CFF" strokeWidth="0.8" strokeOpacity="0.48" />

              {/* Right IC Hub */}
              <polygon
                points="892,16 914,16 920,22 920,30 914,36 892,36 886,30 886,22"
                fill={isDark ? '#050914' : '#F8FAFC'}
                stroke="#E81CFF"
                strokeWidth="0.85"
                strokeOpacity="0.72"
              />
              <circle cx="903" cy="26" r="2" fill="#6F85FF" className={reducedMotion ? '' : 'hbz-subnode-glow'} />
              <line x1="886" y1="26" x2="862" y2="26" stroke="#6F85FF" strokeWidth="0.75" strokeOpacity="0.45" />
              <line x1="920" y1="26" x2="946" y2="26" stroke="#35D6E8" strokeWidth="0.75" strokeOpacity="0.45" />
            </g>

            {desktopTraces.map((trace) => (
              <g key={trace.id}>
                {/* 5-Lane Parallel Motherboard Ribbon Traces */}
                <path
                  d={trace.outerA}
                  fill="none"
                  stroke="#35D6E8"
                  strokeWidth="0.65"
                  strokeOpacity="0.24"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.parallelA}
                  fill="none"
                  stroke="#6F85FF"
                  strokeWidth="0.85"
                  strokeOpacity="0.38"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.parallelB}
                  fill="none"
                  stroke="#E81CFF"
                  strokeWidth="0.8"
                  strokeOpacity="0.30"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.outerB}
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="0.65"
                  strokeOpacity="0.24"
                  strokeLinejoin="round"
                />

                {/* Asymmetric Secondary, Tertiary & Quaternary 45°/90° Micro-Branches */}
                <path d={trace.branch} fill="none" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="1.5" strokeLinejoin="round" />
                <path d={trace.branch} fill="none" stroke="url(#hbz-pcb-branch-grad)" strokeWidth="0.85" strokeOpacity="0.52" strokeLinejoin="round" />
                <path d={trace.tertiary} fill="none" stroke="#35D6E8" strokeWidth="0.8" strokeOpacity="0.38" strokeLinejoin="round" />
                <path d={trace.quaternary} fill="none" stroke="#E81CFF" strokeWidth="0.7" strokeOpacity="0.32" strokeLinejoin="round" />

                {!reducedMotion && (
                  <path
                    pathLength={100}
                    d={trace.branch}
                    fill="none"
                    stroke="url(#hbz-pcb-branch-grad)"
                    strokeWidth="1.5"
                    strokeDasharray="20 120"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-pcb-branch"
                    style={{ animationDelay: trace.branchDelay }}
                  />
                )}

                {/* Primary 45° PCB Recessed Channel */}
                <path
                  d={trace.d}
                  fill="none"
                  stroke={isDark ? '#0A1020' : '#E2E8F0'}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                {/* Layered Static Circuit Trace */}
                <path
                  d={trace.d}
                  fill="none"
                  stroke="url(#hbz-pcb-trace-grad)"
                  strokeWidth="1.15"
                  strokeOpacity={reducedMotion ? '0.62' : '0.48'}
                  strokeLinejoin="round"
                />

                {/* Traveling Energy Signal Pulse */}
                {!reducedMotion && (
                  <path
                    pathLength={100}
                    d={trace.d}
                    fill="none"
                    stroke="url(#hbz-pcb-pulse-grad)"
                    strokeWidth="2.2"
                    strokeDasharray="18 120"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-pcb-signal"
                    style={{ animationDelay: trace.delay }}
                  />
                )}

                {/* Primary, Secondary & Auxiliary Microchip Via Pads */}
                <circle
                  cx={trace.via.x}
                  cy={trace.via.y}
                  r="2.6"
                  fill={isDark ? '#050914' : '#F8FAFC'}
                  stroke="#6F85FF"
                  strokeWidth="1.1"
                />
                <circle cx={trace.via.x} cy={trace.via.y} r="1.15" fill="#35D6E8" opacity="0.85" />

                <circle
                  cx={trace.subVia.x}
                  cy={trace.subVia.y}
                  r="2.1"
                  fill={isDark ? '#050914' : '#F8FAFC'}
                  stroke="#E81CFF"
                  strokeWidth="0.95"
                />
                <circle
                  cx={trace.subVia.x}
                  cy={trace.subVia.y}
                  r="0.95"
                  fill="#E81CFF"
                  className={reducedMotion ? '' : 'hbz-subnode-glow'}
                  style={reducedMotion ? { opacity: 0.7 } : { animationDelay: trace.branchDelay }}
                />

                <circle
                  cx={trace.auxVia.x}
                  cy={trace.auxVia.y}
                  r="1.9"
                  fill={isDark ? '#050914' : '#F8FAFC'}
                  stroke="#35D6E8"
                  strokeWidth="0.85"
                />
                <circle cx={trace.auxVia.x} cy={trace.auxVia.y} r="0.85" fill="#35D6E8" opacity="0.8" />

                {/* Multi-Pin Endpoint Terminal Collar above Navigation Group */}
                <polygon
                  points={`${trace.terminal.x - 6},${trace.terminal.y - 4} ${trace.terminal.x + 6},${trace.terminal.y - 4} ${trace.terminal.x + 8},${trace.terminal.y} ${trace.terminal.x + 6},${trace.terminal.y + 4} ${trace.terminal.x - 6},${trace.terminal.y + 4} ${trace.terminal.x - 8},${trace.terminal.y}`}
                  fill={isDark ? '#050914' : '#F8FAFC'}
                  stroke="#35D6E8"
                  strokeWidth="0.95"
                  strokeOpacity="0.65"
                />
                <circle
                  cx={trace.terminal.x}
                  cy={trace.terminal.y}
                  r="2.1"
                  fill="#35D6E8"
                  className={reducedMotion ? '' : 'hbz-node-ignite'}
                  style={reducedMotion ? { opacity: 0.8 } : { animationDelay: trace.delay }}
                />
              </g>
            ))}
          </svg>
        </div>

        {/* ============================================================ */}
        {/* MOBILE COMPACT MULTI-LANE PCB CIRCUIT MANIFOLD               */}
        {/* ============================================================ */}
        <div aria-hidden="true" className="lg:hidden w-full h-14 overflow-hidden my-1">
          <svg
            viewBox="0 0 360 56"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="hbz-mobile-pcb-grad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#E81CFF" />
                <stop offset="30%" stopColor="#8B5CF6" />
                <stop offset="60%" stopColor="#3545FF" />
                <stop offset="82%" stopColor="#6F85FF" />
                <stop offset="100%" stopColor="#35D6E8" />
              </linearGradient>
            </defs>

            <line x1="0" y1="8" x2="360" y2="8" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.5" strokeOpacity="0.4" />
            <line x1="0" y1="16" x2="360" y2="16" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.55" strokeOpacity="0.48" />
            <line x1="0" y1="28" x2="360" y2="28" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="0.65" strokeOpacity="0.55" />
            <line x1="12" y1="42" x2="348" y2="42" stroke="#6F85FF" strokeWidth="0.45" strokeOpacity="0.24" strokeDasharray="3 5" />

            {/* Compact Reactor Collector Pin Header */}
            <rect x="142" y="0" width="76" height="3.5" rx="1" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#E81CFF" strokeWidth="0.7" strokeOpacity="0.72" />

            {mobileTraces.map((trace) => (
              <g key={trace.id}>
                <path
                  d={trace.outer}
                  fill="none"
                  stroke="#35D6E8"
                  strokeWidth="0.6"
                  strokeOpacity="0.25"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.parallel}
                  fill="none"
                  stroke="#6F85FF"
                  strokeWidth="0.75"
                  strokeOpacity="0.36"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.branch}
                  fill="none"
                  stroke="#E81CFF"
                  strokeWidth="0.75"
                  strokeOpacity="0.35"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.subBranch}
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="0.65"
                  strokeOpacity="0.3"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.d}
                  fill="none"
                  stroke={isDark ? '#0A1020' : '#E2E8F0'}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <path
                  d={trace.d}
                  fill="none"
                  stroke="url(#hbz-mobile-pcb-grad)"
                  strokeWidth="1.05"
                  strokeOpacity={reducedMotion ? '0.62' : '0.48'}
                  strokeLinejoin="round"
                />
                {!reducedMotion && (
                  <path
                    pathLength={100}
                    d={trace.d}
                    fill="none"
                    stroke="url(#hbz-mobile-pcb-grad)"
                    strokeWidth="1.9"
                    strokeDasharray="22 120"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-pcb-signal"
                    style={{ animationDelay: trace.delay }}
                  />
                )}
                <circle cx={trace.via.x} cy={trace.via.y} r="1.8" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#6F85FF" strokeWidth="0.85" />
                <circle cx={trace.via.x} cy={trace.via.y} r="0.8" fill="#35D6E8" opacity="0.85" />
                <circle
                  cx={trace.terminal.x}
                  cy={trace.terminal.y}
                  r="2.9"
                  fill={isDark ? '#050914' : '#F8FAFC'}
                  stroke="#35D6E8"
                  strokeWidth="1"
                />
                <circle
                  cx={trace.terminal.x}
                  cy={trace.terminal.y}
                  r="1.6"
                  fill="#35D6E8"
                  className={reducedMotion ? '' : 'hbz-node-ignite'}
                  style={reducedMotion ? { opacity: 0.78 } : { animationDelay: trace.delay }}
                />
              </g>
            ))}
          </svg>
        </div>

        {/* ============================================================ */}
        {/* TIER 2: 4-COLUMN NAVIGATION + BEHIND-COLUMN PCB TRACES       */}
        {/* ============================================================ */}
        <div className="relative">
          {/* Desktop Behind-Column Vertical, Cross-Connect & Gutter Motherboard Circuit Network */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 176"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none select-none absolute inset-0 w-full h-full z-0 opacity-90"
          >
            <defs>
              <linearGradient id="hbz-col-rail-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#35D6E8" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#3545FF" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="hbz-col-cross-grad" x1="100%" y1="0%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#E81CFF" stopOpacity="0.42" />
                <stop offset="50%" stopColor="#6F85FF" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#35D6E8" stopOpacity="0.42" />
              </linearGradient>
            </defs>

            {/* Inter-Column Horizontal Cross-Connect Motherboard Buses */}
            <path d="M 12 22 L 260 22 L 274 36 L 318 36" fill="none" stroke="url(#hbz-col-cross-grad)" strokeWidth="0.75" strokeOpacity="0.32" />
            <path d="M 318 68 L 570 68 L 584 54 L 626 54" fill="none" stroke="url(#hbz-col-cross-grad)" strokeWidth="0.75" strokeOpacity="0.32" />
            <path d="M 626 112 L 876 112 L 892 96 L 934 96" fill="none" stroke="url(#hbz-col-cross-grad)" strokeWidth="0.75" strokeOpacity="0.32" />
            <path d="M 12 146 L 1168 146 L 1188 126" fill="none" stroke="#6F85FF" strokeWidth="0.65" strokeOpacity="0.2" strokeDasharray="6 6" />

            {/* Gutter Vertical IC Bus Columns & Mini Octagonal Chip Pads */}
            {[286, 594, 902].map((gx, gIdx) => (
              <g key={`gutter-bus-${gx}`}>
                <path d={`M ${gx} 0 L ${gx} 166 L ${gx + 16} 176`} fill="none" stroke={isDark ? '#1D2A40' : '#CBD5E1'} strokeWidth="1.2" strokeOpacity="0.75" />
                <path d={`M ${gx} 0 L ${gx} 166 L ${gx + 16} 176`} fill="none" stroke="#6F85FF" strokeWidth="0.7" strokeOpacity="0.28" />
                <path d={`M ${gx + 5} 0 L ${gx + 5} 158 L ${gx + 21} 174`} fill="none" stroke="#E81CFF" strokeWidth="0.6" strokeOpacity="0.2" />
                <polygon
                  points={`${gx - 6},72 ${gx + 6},72 ${gx + 9},76 ${gx + 9},86 ${gx + 6},90 ${gx - 6},90 ${gx - 9},86 ${gx - 9},76`}
                  fill={isDark ? '#050914' : '#F8FAFC'}
                  stroke={gIdx === 1 ? '#E81CFF' : '#35D6E8'}
                  strokeWidth="0.75"
                  strokeOpacity="0.58"
                />
                <circle
                  cx={gx}
                  cy="81"
                  r="1.8"
                  fill={gIdx === 1 ? '#E81CFF' : '#35D6E8'}
                  className={reducedMotion ? '' : 'hbz-subnode-glow'}
                  style={reducedMotion ? { opacity: 0.65 } : { animationDelay: `${gIdx * 1.4}s` }}
                />
              </g>
            ))}

            {/* Column Drop Rails + Horizontal Tap Stubs Beside Icon Rows */}
            {[
              { x: 12, delay: GROUP_DELAYS.protocolModules, taps: [36, 62, 88, 114] },
              { x: 318, delay: GROUP_DELAYS.subsystemsVault, taps: [36, 62, 88] },
              { x: 626, delay: GROUP_DELAYS.documentation, taps: [36, 62, 88] },
              { x: 934, delay: GROUP_DELAYS.securityState, taps: [36, 86] },
            ].map((col, idx) => (
              <g key={`col-rail-${idx}`}>
                {/* Main Drop Rail Behind Column Left Edge */}
                <path
                  d={`M ${col.x} 0 L ${col.x} 148 L ${col.x + 14} 162 L ${col.x + 168} 162`}
                  fill="none"
                  stroke="url(#hbz-col-rail-grad)"
                  strokeWidth="0.95"
                  strokeOpacity="0.38"
                />
                {/* Twin Parallel Flanking Traces */}
                <path
                  d={`M ${col.x - 5} 0 L ${col.x - 5} 152 L ${col.x + 11} 168 L ${col.x + 150} 168`}
                  fill="none"
                  stroke="#6F85FF"
                  strokeWidth="0.7"
                  strokeOpacity="0.25"
                />
                <path
                  d={`M ${col.x + 5} 0 L ${col.x + 5} 142 L ${col.x + 19} 156 L ${col.x + 124} 156`}
                  fill="none"
                  stroke="#E81CFF"
                  strokeWidth="0.6"
                  strokeOpacity="0.2"
                />
                {!reducedMotion && (
                  <path
                    pathLength={100}
                    d={`M ${col.x} 0 L ${col.x} 148 L ${col.x + 14} 162 L ${col.x + 168} 162`}
                    fill="none"
                    stroke="#35D6E8"
                    strokeWidth="1.45"
                    strokeDasharray="16 120"
                    strokeLinecap="round"
                    className="hbz-pcb-branch"
                    style={{ animationDelay: col.delay }}
                  />
                )}
                {/* Subtle Micro-Tap Stubs Aligning Near Link Markers */}
                {col.taps.map((ty, tIdx) => (
                  <g key={`tap-${idx}-${tIdx}`}>
                    <path
                      d={`M ${col.x} ${ty} L ${Math.max(3, col.x - 7)} ${ty} L ${Math.max(1, col.x - 10)} ${ty + 4}`}
                      fill="none"
                      stroke="#6F85FF"
                      strokeWidth="0.7"
                      strokeOpacity="0.34"
                    />
                    <circle
                      cx={col.x}
                      cy={ty}
                      r="1.45"
                      fill="#35D6E8"
                      className={reducedMotion ? '' : 'hbz-subnode-glow'}
                      style={reducedMotion ? { opacity: 0.65 } : { animationDelay: col.delay }}
                    />
                  </g>
                ))}
              </g>
            ))}

            {/* Right Perimeter Asymmetric Collector Bus */}
            <path
              d="M 1188 0 L 1188 134 L 1166 156 L 1040 156"
              fill="none"
              stroke="#E81CFF"
              strokeWidth="0.9"
              strokeOpacity="0.32"
            />
            <path
              d="M 1193 0 L 1193 138 L 1170 162 L 1068 162"
              fill="none"
              stroke="#35D6E8"
              strokeWidth="0.65"
              strokeOpacity="0.24"
            />
            <circle cx="1188" cy="64" r="2.2" fill={isDark ? '#050914' : '#F8FAFC'} stroke="#E81CFF" strokeWidth="0.85" />
            <circle cx="1188" cy="64" r="1" fill="#E81CFF" opacity="0.85" />
          </svg>

          {/* Mobile Behind-Columns Multi-Rail Perimeter, Center Bus & Cross-Connect Traces */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 220"
            preserveAspectRatio="none"
            className="lg:hidden pointer-events-none select-none absolute inset-0 w-full h-full z-0 opacity-80"
          >
            <path d="M 8 0 L 8 194 L 22 208 L 160 208" fill="none" stroke="#35D6E8" strokeWidth="0.85" strokeOpacity="0.32" />
            <path d="M 13 0 L 13 188 L 26 202 L 140 202" fill="none" stroke="#6F85FF" strokeWidth="0.6" strokeOpacity="0.22" />
            <path d="M 178 0 L 178 192 L 194 208 L 340 208" fill="none" stroke="#6F85FF" strokeWidth="0.85" strokeOpacity="0.3" />
            <path d="M 183 0 L 183 186 L 198 202 L 320 202" fill="none" stroke="#E81CFF" strokeWidth="0.6" strokeOpacity="0.2" />
            <path d="M 352 0 L 352 190 L 336 206 L 240 206" fill="none" stroke="#E81CFF" strokeWidth="0.8" strokeOpacity="0.28" />
            <path d="M 8 112 L 164 112 L 178 98 L 352 98" fill="none" stroke="#6F85FF" strokeWidth="0.65" strokeOpacity="0.24" strokeDasharray="5 5" />
            <circle cx="8" cy="66" r="1.6" fill="#35D6E8" opacity="0.72" />
            <circle cx="178" cy="66" r="1.6" fill="#6F85FF" opacity="0.72" />
            <circle cx="178" cy="112" r="1.8" fill="#E81CFF" opacity="0.72" />
            <circle cx="352" cy="66" r="1.6" fill="#E81CFF" opacity="0.72" />
          </svg>

          <motion.div
            variants={itemVariants}
            className="relative z-10 pt-2 lg:pt-1 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-7 sm:gap-8 text-xs font-mono-num"
          >
          {/* Column 1: Protocol Modules */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MicrochipTerminalPad
                delay={GROUP_DELAYS.protocolModules}
                reducedMotion={reducedMotion}
                rimColor="#E81CFF"
              />
              <h3 className="text-[#0B1324] dark:text-[#F1F5FF] font-heading font-semibold text-[11px] uppercase tracking-wider">
                Protocol Modules
              </h3>
            </div>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={`group flex items-center gap-2 py-0.5 transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm ${
                    activeTab === 'overview'
                      ? 'text-[#0369A1] dark:text-[#35D6E8] font-semibold'
                      : 'text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8]'
                  }`}
                >
                  <OctagonalNavMarker
                    active={activeTab === 'overview'}
                    pulseDelay={GROUP_DELAYS.protocolModules}
                    reducedMotion={reducedMotion}
                  />
                  <span>Overview</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('mining')}
                  className={`group flex items-center gap-2 py-0.5 transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm ${
                    activeTab === 'mining'
                      ? 'text-[#0369A1] dark:text-[#35D6E8] font-semibold'
                      : 'text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8]'
                  }`}
                >
                  <OctagonalNavMarker
                    active={activeTab === 'mining'}
                    pulseDelay={GROUP_DELAYS.protocolModules}
                    reducedMotion={reducedMotion}
                  />
                  <span>Prediction Mining</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('rewards')}
                  className={`group flex items-center gap-2 py-0.5 transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm ${
                    activeTab === 'rewards'
                      ? 'text-[#0369A1] dark:text-[#35D6E8] font-semibold'
                      : 'text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8]'
                  }`}
                >
                  <OctagonalNavMarker
                    active={activeTab === 'rewards'}
                    pulseDelay={GROUP_DELAYS.protocolModules}
                    reducedMotion={reducedMotion}
                  />
                  <span>Mining Rewards</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('leaderboard')}
                  className={`group flex items-center gap-2 py-0.5 transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm ${
                    activeTab === 'leaderboard'
                      ? 'text-[#0369A1] dark:text-[#35D6E8] font-semibold'
                      : 'text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8]'
                  }`}
                >
                  <OctagonalNavMarker
                    active={activeTab === 'leaderboard'}
                    pulseDelay={GROUP_DELAYS.protocolModules}
                    reducedMotion={reducedMotion}
                  />
                  <span>Analytics</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: Subsystems & Vault */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MicrochipTerminalPad
                delay={GROUP_DELAYS.subsystemsVault}
                reducedMotion={reducedMotion}
                rimColor="#6F85FF"
              />
              <h3 className="text-[#0B1324] dark:text-[#F1F5FF] font-heading font-semibold text-[11px] uppercase tracking-wider">
                Subsystems &amp; Vault
              </h3>
            </div>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => setVaultOpen(true)}
                  className="group flex items-center gap-2 py-0.5 text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8] transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm"
                >
                  <OctagonalNavMarker
                    pulseDelay={GROUP_DELAYS.subsystemsVault}
                    reducedMotion={reducedMotion}
                  />
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={reducedMotion ? '' : 'hbz-nav-ignite inline-flex'}
                      style={reducedMotion ? undefined : { animationDelay: GROUP_DELAYS.subsystemsVault }}
                    >
                      <HBZIcon name="vault" size={12} className="text-[#3730A3] dark:text-[#6F85FF] group-hover:text-[#0369A1] dark:group-hover:text-[#35D6E8]" />
                    </span>
                    <span>Secret Salt Vault</span>
                  </span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('protocol')}
                  className={`group flex items-center gap-2 py-0.5 transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm ${
                    activeTab === 'protocol'
                      ? 'text-[#0369A1] dark:text-[#35D6E8] font-semibold'
                      : 'text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8]'
                  }`}
                >
                  <OctagonalNavMarker
                    active={activeTab === 'protocol'}
                    pulseDelay={GROUP_DELAYS.subsystemsVault}
                    reducedMotion={reducedMotion}
                  />
                  <span>Tokenomics &amp; Economics</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setNetworkModalOpen(true)}
                  className="group flex items-center gap-2 py-0.5 text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8] transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm"
                >
                  <OctagonalNavMarker
                    pulseDelay={GROUP_DELAYS.subsystemsVault}
                    reducedMotion={reducedMotion}
                  />
                  <span>Contract Configuration</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Documentation */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MicrochipTerminalPad
                delay={GROUP_DELAYS.documentation}
                reducedMotion={reducedMotion}
                rimColor="#E81CFF"
              />
              <h3 className="text-[#0B1324] dark:text-[#F1F5FF] font-heading font-semibold text-[11px] uppercase tracking-wider">
                Documentation
              </h3>
            </div>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('docs')}
                  className={`group flex items-center gap-2 py-0.5 transition-colors duration-200 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm ${
                    activeTab === 'docs'
                      ? 'text-[#0369A1] dark:text-[#35D6E8] font-semibold'
                      : 'text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8]'
                  }`}
                >
                  <OctagonalNavMarker
                    active={activeTab === 'docs'}
                    pulseDelay={GROUP_DELAYS.documentation}
                    reducedMotion={reducedMotion}
                  />
                  <span>ABI &amp; Specifications</span>
                </button>
              </li>
              <li>
                <a
                  href="https://basescan.org"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2 py-0.5 text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm"
                >
                  <OctagonalNavMarker
                    pulseDelay={GROUP_DELAYS.documentation}
                    reducedMotion={reducedMotion}
                  />
                  <span className="inline-flex items-center gap-1.5">
                    <span>BaseScan Explorer</span>
                    <span
                      className={reducedMotion ? '' : 'hbz-nav-ignite inline-flex'}
                      style={reducedMotion ? undefined : { animationDelay: GROUP_DELAYS.documentation }}
                    >
                      <HBZIcon name="external-link" size={11} className="opacity-75 group-hover:opacity-100" />
                    </span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href="https://chain.link"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2 py-0.5 text-[#334155] dark:text-[#B8C5D9] hover:text-[#0369A1] dark:hover:text-[#35D6E8] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] rounded-sm"
                >
                  <OctagonalNavMarker
                    pulseDelay={GROUP_DELAYS.documentation}
                    reducedMotion={reducedMotion}
                  />
                  <span className="inline-flex items-center gap-1.5">
                    <span>Chainlink Data Feeds</span>
                    <span
                      className={reducedMotion ? '' : 'hbz-nav-ignite inline-flex'}
                      style={reducedMotion ? undefined : { animationDelay: GROUP_DELAYS.documentation }}
                    >
                      <HBZIcon name="external-link" size={11} className="opacity-75 group-hover:opacity-100" />
                    </span>
                  </span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Security & State */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MicrochipTerminalPad
                delay={GROUP_DELAYS.securityState}
                reducedMotion={reducedMotion}
                rimColor="#35D6E8"
              />
              <h3 className="text-[#0B1324] dark:text-[#F1F5FF] font-heading font-semibold text-[11px] uppercase tracking-wider">
                Security &amp; State
              </h3>
            </div>
            <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Atomic oracle snapshots, zero-slash principal protection, and local AES-GCM salt isolation.
            </p>
            <div className="pt-0.5 flex items-center gap-2 text-[11px] text-[#334155] dark:text-[#B8C5D9] font-medium">
              <span
                className={reducedMotion ? 'inline-flex' : 'hbz-nav-ignite inline-flex'}
                style={reducedMotion ? undefined : { animationDelay: GROUP_DELAYS.securityState }}
              >
                <OctagonalMotif size={11} variant="cyan" />
              </span>
              <span className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">Immutable Verification</span>
            </div>
          </div>
          </motion.div>
        </div>

        {/* ============================================================ */}
        {/* TIER 3: PROTOCOL PROVENANCE & COPYRIGHT                      */}
        {/* ============================================================ */}
        <motion.div
          variants={itemVariants}
          className="mt-9 sm:mt-10 pt-6 border-t border-slate-300 dark:border-[#1D2A40]/85 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono-num text-[#475569] dark:text-[#B8C5D9]/85"
        >
          <div className="text-center sm:text-left">
            © 2026 Quantum Heisenberg Protocol. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-2.5 gap-y-1 text-center">
            <span>Secured by Base L2</span>
            <span aria-hidden="true" className="text-[#4338CA]/50 dark:text-[#6F85FF]/45">·</span>
            <span>AggregatorV3 Verified</span>
            <span aria-hidden="true" className="text-[#4338CA]/50 dark:text-[#6F85FF]/45">·</span>
            <span>Zero-Knowledge Salt Isolation</span>
          </div>
        </motion.div>
      </motion.div>
    </footer>
  );
}
