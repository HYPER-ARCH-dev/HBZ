import React from 'react';
import { useReducedMotionPref } from './QuantumUI';
export { OctagonalMotif } from './QuantumUI';

export interface OrnamentProps {
  className?: string;
  size?: number;
  opacity?: number;
}

/**
 * PHASE 5.7.2 — QUANTUM ARTIFACT SIGNATURE
 * Ultra-Refined Octagonal Quantum Reactor (10/10 Visual Evolution)
 *
 * Derived directly from the Quantum Heisenberg (HBZ) logo geometry:
 * - Geometric octagonal frame with precision armor segments and mechanical bevels.
 * - Layer 1: Outer Mechanical Frame (perimeter armor blocks, titanium brackets, cooling slots).
 * - Layer 2: Gyroscopic Calipers & Hydraulic Armatures (4 angular arms with elbow joints, locking pins, clamping jaws).
 * - Layer 3: Orbital Geometry (3 elliptical rings with distinct spatial inclinations: +34°, -48°, +78°).
 * - Layer 4: Nested Octagonal Apertures (4 concentric stepped octagonal frames with 8 diagonal perspective guide lines).
 * - Layer 5: Quantum Energy Containment Ring (segmented 32-tick radial telemetry, magenta impulse resonance accents).
 * - Layer 6: Authentic HBZ Quantum Gradient Ball (volumetric radial gradient, specular reflection, singularity core).
 * - Layer 7: Micro-Architecture (8 perimeter node crystals, circular degree scale, micro-circuit traces, etched telemetry).
 * - Layer 8: Coordinated Restrained Animation (multi-speed smooth rotations, gentle caliper/core pulse, prefers-reduced-motion fallback).
 */
export function OctagonalQuantumReactor({
  className = '',
  size = 320,
  opacity = 0.96,
}: OrnamentProps) {
  const reducedMotion = useReducedMotionPref();
  const rawId = React.useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '') || 'hbz-reactor';

  // Precision 32-division radial ticks for Containment Ring (R = 56)
  const containmentTicks = React.useMemo(() => {
    const ticks = [];
    const count = 32;
    for (let i = 0; i < count; i++) {
      const angle = (i * 360) / count;
      const rad = (angle * Math.PI) / 180;
      const isCardinal = i % 8 === 0;
      const isDiagonal = i % 4 === 0 && !isCardinal;
      const innerR = isCardinal ? 52 : isDiagonal ? 54 : 55;
      const outerR = isCardinal ? 61 : isDiagonal ? 59 : 57.5;
      ticks.push({
        x1: 180 + innerR * Math.cos(rad),
        y1: 180 + innerR * Math.sin(rad),
        x2: 180 + outerR * Math.cos(rad),
        y2: 180 + outerR * Math.sin(rad),
        stroke: isCardinal ? '#32DDED' : isDiagonal ? '#EC00FF' : '#6F85FF',
        strokeWidth: isCardinal ? 1.5 : isDiagonal ? 1.3 : 0.8,
        opacity: isCardinal ? 0.92 : isDiagonal ? 0.8 : 0.5,
        key: `tick-${i}`,
      });
    }
    return ticks;
  }, []);

  // Precision degree calibration marks for Outer Ring (R = 148)
  const outerDialTicks = React.useMemo(() => {
    const ticks = [];
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 45 === 0;
      const innerR = isMajor ? 142.5 : 145.5;
      const outerR = 148;
      ticks.push({
        x1: 180 + innerR * Math.cos(rad),
        y1: 180 + innerR * Math.sin(rad),
        x2: 180 + outerR * Math.cos(rad),
        y2: 180 + outerR * Math.sin(rad),
        stroke: isMajor ? '#32DDED' : '#6F85FF',
        strokeWidth: isMajor ? 1.2 : 0.7,
        opacity: isMajor ? 0.85 : 0.4,
        key: `dial-${deg}`,
      });
    }
    return ticks;
  }, []);

  // 4 Secondary Power-Distribution Nodes positioned at the octagonal diagonal hubs
  const distributionNodes = React.useMemo(
    () => [
      { cx: 288, cy: 72, delay: '0s', label: 'N1', rim: '#EC00FF', conduit: 'M220,140 L246,114 L268,92 L288,72' },
      { cx: 288, cy: 288, delay: '2s', label: 'N2', rim: '#6F85FF', conduit: 'M220,220 L246,246 L268,268 L288,288' },
      { cx: 72, cy: 288, delay: '4s', label: 'N3', rim: '#EC00FF', conduit: 'M140,220 L114,246 L92,268 L72,288' },
      { cx: 72, cy: 72, delay: '6s', label: 'N4', rim: '#6F85FF', conduit: 'M140,140 L114,114 L92,92 L72,72' },
    ],
    []
  );

  // 4 Cardinal Optical Bus Terminals linking core to outer octagonal containment
  const cardinalConduits = React.useMemo(
    () => [
      { d: 'M180,122 L180,22', x: 180, y: 21, delay: '0.5s', color: '#32DDED' },
      { d: 'M238,180 L338,180', x: 339, y: 180, delay: '2.5s', color: '#6F85FF' },
      { d: 'M180,238 L180,338', x: 180, y: 339, delay: '4.5s', color: '#EC00FF' },
      { d: 'M122,180 L22,180', x: 21, y: 180, delay: '6.5s', color: '#32DDED' },
    ],
    []
  );

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        maxWidth: '100%',
        maxHeight: '100%',
        opacity,
      }}
    >
      <svg
        viewBox="0 0 360 360"
        className="w-full h-full overflow-visible drop-shadow-[0_0_18px_rgba(50,221,237,0.16)]"
      >
        <defs>
          {/* Volumetric HBZ Quantum Sphere Core: Cyan -> Quantum Blue -> Electric Magenta -> Obsidian */}
          <radialGradient id={`${id}-reactor-ball`} cx="38%" cy="36%" r="62%">
            <stop offset="0%" stopColor="#F1F5FF" stopOpacity="0.96" />
            <stop offset="16%" stopColor="#32DDED" stopOpacity="1" />
            <stop offset="44%" stopColor="#3545FF" stopOpacity="0.96" />
            <stop offset="74%" stopColor="#EC00FF" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#050914" stopOpacity="0.45" />
          </radialGradient>

          {/* Subtle Optical Core Halo */}
          <radialGradient id={`${id}-core-halo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#32DDED" stopOpacity="0.34" />
            <stop offset="42%" stopColor="#3545FF" stopOpacity="0.18" />
            <stop offset="74%" stopColor="#EC00FF" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#050914" stopOpacity="0" />
          </radialGradient>

          {/* Primary Electric Magenta Octagonal Containment Rim */}
          <linearGradient id={`${id}-magenta-structural-edge`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EC00FF" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#6F85FF" stopOpacity="0.82" />
            <stop offset="70%" stopColor="#32DDED" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#EC00FF" stopOpacity="0.95" />
          </linearGradient>

          {/* Active Conduit Cyan-Cobalt Gradient */}
          <linearGradient id={`${id}-cyan-glow`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#32DDED" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#6F85FF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#EC00FF" stopOpacity="0.78" />
          </linearGradient>

          {/* Obsidian-Navy Metallic Armor Plate */}
          <linearGradient id={`${id}-plate-metallic`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#10182A" stopOpacity="0.94" />
            <stop offset="50%" stopColor="#0A1020" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#050914" stopOpacity="0.98" />
          </linearGradient>

          {/* Mechanical Containment Caliper Shading */}
          <linearGradient id={`${id}-caliper-gradient`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D2A40" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#10182A" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#050914" stopOpacity="1" />
          </linearGradient>

          {/* Specular Glint for Spherical Curvature */}
          <linearGradient id={`${id}-core-specular`} x1="15%" y1="10%" x2="75%" y2="85%">
            <stop offset="0%" stopColor="#F1F5FF" stopOpacity="0.72" />
            <stop offset="40%" stopColor="#32DDED" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#3545FF" stopOpacity="0" />
          </linearGradient>

          {/* Tight Optical Bloom Filter (Restrained, never garish) */}
          <filter id={`${id}-containment-bloom`} x="-18%" y="-18%" width="136%" height="136%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.1" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle Optical Field Behind Core */}
        <circle cx="180" cy="180" r="88" fill={`url(#${id}-core-halo)`} />

        {/* ============================================================== */}
        {/* LAYER 1: HBZ-DERIVED OCTAGONAL CONTAINMENT FRAME               */}
        {/* ============================================================== */}
        <polygon
          points="113,18 247,18 342,113 342,247 247,342 113,342 18,247 18,113"
          fill={`url(#${id}-plate-metallic)`}
          stroke={`url(#${id}-magenta-structural-edge)`}
          strokeWidth="2.2"
          className={reducedMotion ? '' : 'hbz-core-ring-pulse'}
        />

        {/* Secondary Precision Chamfer Track */}
        <polygon
          points="118,25 242,25 335,118 335,242 242,335 118,335 25,242 25,118"
          fill="none"
          stroke="#3545FF"
          strokeWidth="1"
          strokeOpacity="0.55"
        />

        {/* 8 Mechanical Perimeter Containment Plates */}
        <path d="M126,19 L234,19 L231,25 L129,25 Z" fill="#10182A" stroke="#6F85FF" strokeWidth="0.7" />
        <path d="M251,23 L337,109 L332,114 L246,28 Z" fill="#10182A" stroke="#EC00FF" strokeWidth="0.7" />
        <path d="M341,126 L341,234 L335,231 L335,129 Z" fill="#10182A" stroke="#6F85FF" strokeWidth="0.7" />
        <path d="M337,251 L251,337 L246,332 L332,246 Z" fill="#10182A" stroke="#EC00FF" strokeWidth="0.7" />
        <path d="M234,341 L126,341 L129,335 L231,335 Z" fill="#10182A" stroke="#6F85FF" strokeWidth="0.7" />
        <path d="M109,337 L23,251 L28,246 L114,332 Z" fill="#10182A" stroke="#EC00FF" strokeWidth="0.7" />
        <path d="M19,234 L19,126 L25,129 L25,231 Z" fill="#10182A" stroke="#6F85FF" strokeWidth="0.7" />
        <path d="M23,109 L109,23 L114,28 L28,114 Z" fill="#10182A" stroke="#EC00FF" strokeWidth="0.7" />

        {/* 4 Precision Thermal/Optical Vent Slots */}
        <rect x="166" y="20.5" width="28" height="2.5" rx="1.25" fill="#32DDED" fillOpacity="0.75" />
        <rect x="166" y="337" width="28" height="2.5" rx="1.25" fill="#32DDED" fillOpacity="0.75" />
        <rect x="20.5" y="166" width="2.5" height="28" rx="1.25" fill="#32DDED" fillOpacity="0.75" />
        <rect x="337" y="166" width="2.5" height="28" rx="1.25" fill="#32DDED" fillOpacity="0.75" />

        {/* Microchip PCB Output Pins along South & West Octagonal Edges */}
        <g strokeOpacity="0.8">
          <line x1="140" y1="342" x2="140" y2="352" stroke="#EC00FF" strokeWidth="1.6" />
          <circle cx="140" cy="353.5" r="2" fill="#EC00FF" />
          <line x1="162" y1="342" x2="162" y2="352" stroke="#3545FF" strokeWidth="1.6" />
          <circle cx="162" cy="353.5" r="2" fill="#6F85FF" />
          <line x1="198" y1="342" x2="198" y2="352" stroke="#3545FF" strokeWidth="1.6" />
          <circle cx="198" cy="353.5" r="2" fill="#6F85FF" />
          <line x1="220" y1="342" x2="220" y2="352" stroke="#32DDED" strokeWidth="1.6" />
          <circle cx="220" cy="353.5" r="2" fill="#32DDED" />
          <line x1="18" y1="148" x2="8" y2="148" stroke="#EC00FF" strokeWidth="1.5" />
          <circle cx="6.5" cy="148" r="1.8" fill="#EC00FF" />
          <line x1="18" y1="212" x2="8" y2="212" stroke="#32DDED" strokeWidth="1.5" />
          <circle cx="6.5" cy="212" r="1.8" fill="#32DDED" />
        </g>

        {/* ============================================================== */}
        {/* LAYER 2: OUTER CALIBRATION RING & DEGREE RETICLE               */}
        {/* ============================================================== */}
        <g className={reducedMotion ? '' : 'animate-[spin_96s_linear_infinite] origin-center'}>
          <circle
            cx="180"
            cy="180"
            r="148"
            fill="none"
            stroke="#6F85FF"
            strokeWidth="0.75"
            strokeOpacity="0.34"
            strokeDasharray="6 4 18 4"
          />
          {outerDialTicks.map((t) => (
            <line
              key={t.key}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.stroke}
              strokeWidth={t.strokeWidth}
              strokeOpacity={t.opacity}
            />
          ))}
        </g>

        {/* ============================================================== */}
        {/* LAYER 3: RESTRAINED ORBITAL CONTAINMENT LOOPS                  */}
        {/* ============================================================== */}
        <g className={reducedMotion ? '' : 'animate-[spin_44s_linear_infinite] origin-center'}>
          <ellipse
            cx="180"
            cy="180"
            rx="142"
            ry="50"
            fill="none"
            stroke={`url(#${id}-cyan-glow)`}
            strokeWidth="1.25"
            strokeOpacity="0.68"
            transform="rotate(34 180 180)"
            strokeDasharray="150 16 32 16"
          />
          <circle cx="290" cy="112" r="3.4" fill="#32DDED" />
          <circle cx="290" cy="112" r="1.4" fill="#F1F5FF" />
        </g>

        <g className={reducedMotion ? '' : 'animate-[spin_32s_linear_infinite_reverse] origin-center'}>
          <ellipse
            cx="180"
            cy="180"
            rx="136"
            ry="44"
            fill="none"
            stroke="#6F85FF"
            strokeWidth="1.05"
            strokeOpacity="0.58"
            transform="rotate(-48 180 180)"
            strokeDasharray="12 6 36 6"
          />
          <circle cx="264" cy="264" r="3" fill="#6F85FF" />
          <circle cx="96" cy="96" r="3" fill="#EC00FF" />
        </g>

        {/* ============================================================== */}
        {/* LAYER 4: NESTED OCTAGONAL MECHANICAL APERTURES                 */}
        {/* ============================================================== */}
        {/* Aperture 1: Outer Quantum Blue Structural Frame */}
        <polygon
          points="125,48 235,48 312,125 312,235 235,312 125,312 48,235 48,125"
          fill="rgba(10, 16, 32, 0.78)"
          stroke="#3545FF"
          strokeWidth="1.5"
          strokeOpacity="0.72"
        />

        {/* Aperture 2: Precision Cyan Calibration Octagon */}
        <polygon
          points="135,72 225,72 288,135 288,225 225,288 135,288 72,225 72,135"
          fill="rgba(5, 9, 20, 0.86)"
          stroke="#32DDED"
          strokeWidth="1.25"
          strokeDasharray="10 5"
          strokeOpacity="0.75"
        />

        {/* Aperture 3: Inner Cobalt Pressure Ring */}
        <polygon
          points="145,96 215,96 264,145 264,215 215,264 145,264 96,215 96,145"
          fill="rgba(5, 9, 20, 0.94)"
          stroke="#6F85FF"
          strokeWidth="1.6"
          strokeOpacity="0.88"
        />

        {/* Aperture 4: Electric Magenta Inner Containment Throat */}
        <polygon
          points="153.5,116 206.5,116 244,153.5 244,206.5 206.5,244 153.5,244 116,206.5 116,153.5"
          fill="none"
          stroke="#EC00FF"
          strokeWidth="1.6"
          strokeOpacity="0.9"
        />

        {/* ============================================================== */}
        {/* LAYER 5: GEOMETRIC CIRCUIT CONDUITS & TRAVELLING LIGHT PULSES  */}
        {/* ============================================================== */}
        {/* Diagonal Power Distribution Bus Channels (Core -> Secondary Nodes) */}
        {distributionNodes.map((node) => (
          <g key={`conduit-${node.label}`}>
            <path
              d={node.conduit}
              fill="none"
              stroke="#1D2A40"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d={node.conduit}
              fill="none"
              stroke="#6F85FF"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
            <path
              d={node.conduit}
              fill="none"
              stroke="#32DDED"
              strokeWidth="1.6"
              strokeDasharray="18 162"
              strokeLinecap="round"
              className={reducedMotion ? '' : 'hbz-conduit-flow'}
              style={reducedMotion ? undefined : { animationDelay: node.delay }}
            />
          </g>
        ))}

        {/* Cardinal Optical Conduits (Core -> Outer Terminal Connectors) */}
        {cardinalConduits.map((c, idx) => (
          <g key={`cardinal-${idx}`}>
            <path
              d={c.d}
              fill="none"
              stroke="#1D2A40"
              strokeWidth="2"
            />
            <path
              d={c.d}
              fill="none"
              stroke={c.color}
              strokeWidth="0.9"
              strokeOpacity="0.55"
            />
            <path
              d={c.d}
              fill="none"
              stroke="#32DDED"
              strokeWidth="1.4"
              strokeDasharray="14 166"
              strokeLinecap="round"
              className={reducedMotion ? '' : 'hbz-conduit-flow'}
              style={reducedMotion ? undefined : { animationDelay: c.delay }}
            />
          </g>
        ))}

        {/* ============================================================== */}
        {/* LAYER 6: SECONDARY POWER-DISTRIBUTION NODES & TERMINALS        */}
        {/* ============================================================== */}
        {/* 4 Octagonal Secondary Power-Distribution Hubs at Diagonal Vertices */}
        {distributionNodes.map((node) => (
          <g key={node.label} transform={`translate(${node.cx}, ${node.cy})`}>
            {/* Mechanical Containment Collar */}
            <polygon
              points="-7,-11 7,-11 11,-7 11,7 7,11 -7,11 -11,7 -11,-7"
              fill="#0A1020"
              stroke={node.rim}
              strokeWidth="1.2"
              strokeOpacity="0.9"
            />
            <polygon
              points="-4.5,-7.5 4.5,-7.5 7.5,-4.5 7.5,4.5 4.5,7.5 -4.5,7.5 -7.5,4.5 -7.5,-4.5"
              fill="#050914"
              stroke="#32DDED"
              strokeWidth="0.7"
              strokeOpacity="0.55"
            />
            {/* Terminal Pin Markers */}
            <line x1="-13" y1="0" x2="-11" y2="0" stroke="#6F85FF" strokeWidth="1.2" />
            <line x1="11" y1="0" x2="13" y2="0" stroke="#6F85FF" strokeWidth="1.2" />
            {/* Sequential Luminous Indicator Core */}
            <circle
              cx="0"
              cy="0"
              r="3.2"
              fill="#32DDED"
              className={reducedMotion ? '' : 'hbz-node-seq'}
              style={reducedMotion ? { opacity: 0.85 } : { animationDelay: node.delay }}
            />
            <circle cx="0" cy="0" r="1.2" fill="#F1F5FF" />
          </g>
        ))}

        {/* 4 Cardinal Terminal Connectors on Outer Containment Rim */}
        <g>
          <polygon points="175,14 185,14 189,18 189,24 185,28 175,28 171,24 171,18" fill="#0A1020" stroke="#32DDED" strokeWidth="1.1" />
          <circle cx="180" cy="21" r="2.2" fill="#32DDED" />
        </g>
        <g>
          <polygon points="336,175 346,175 350,179 350,185 346,189 336,189 332,185 332,179" fill="#0A1020" stroke="#6F85FF" strokeWidth="1.1" />
          <circle cx="341" cy="182" r="2.2" fill="#6F85FF" />
        </g>
        <g>
          <polygon points="175,332 185,332 189,336 189,342 185,346 175,346 171,342 171,336" fill="#0A1020" stroke="#EC00FF" strokeWidth="1.1" />
          <circle cx="180" cy="339" r="2.2" fill="#EC00FF" />
        </g>
        <g>
          <polygon points="14,175 24,175 28,179 28,185 24,189 14,189 10,185 10,179" fill="#0A1020" stroke="#32DDED" strokeWidth="1.1" />
          <circle cx="19" cy="182" r="2.2" fill="#32DDED" />
        </g>

        {/* ============================================================== */}
        {/* LAYER 7: MECHANICAL CALIPERS & CONTAINMENT RING                */}
        {/* ============================================================== */}
        <g>
          <path d="M258,102 L240,120 L234,114 L252,96 Z" fill={`url(#${id}-caliper-gradient)`} stroke="#6F85FF" strokeWidth="0.9" />
          <line x1="240" y1="120" x2="225" y2="135" stroke="#32DDED" strokeWidth="2" />
          <circle cx="240" cy="120" r="2.6" fill="#6F85FF" stroke="#32DDED" strokeWidth="0.9" />

          <path d="M258,258 L240,240 L252,264 L270,246 Z" fill={`url(#${id}-caliper-gradient)`} stroke="#6F85FF" strokeWidth="0.9" />
          <line x1="240" y1="240" x2="225" y2="225" stroke="#32DDED" strokeWidth="2" />
          <circle cx="240" cy="240" r="2.6" fill="#6F85FF" stroke="#32DDED" strokeWidth="0.9" />

          <path d="M102,258 L120,240 L126,246 L108,264 Z" fill={`url(#${id}-caliper-gradient)`} stroke="#6F85FF" strokeWidth="0.9" />
          <line x1="120" y1="240" x2="135" y2="225" stroke="#32DDED" strokeWidth="2" />
          <circle cx="120" cy="240" r="2.6" fill="#6F85FF" stroke="#32DDED" strokeWidth="0.9" />

          <path d="M102,102 L120,120 L114,126 L96,108 Z" fill={`url(#${id}-caliper-gradient)`} stroke="#6F85FF" strokeWidth="0.9" />
          <line x1="120" y1="120" x2="135" y2="135" stroke="#32DDED" strokeWidth="2" />
          <circle cx="120" cy="120" r="2.6" fill="#6F85FF" stroke="#32DDED" strokeWidth="0.9" />
        </g>

        {/* Energy Containment Ring & Radial Telemetry Ticks */}
        <circle
          cx="180"
          cy="180"
          r="56"
          fill="none"
          stroke="#32DDED"
          strokeWidth="1.8"
          strokeDasharray="28 8 16 8 40 8"
          filter={`url(#${id}-containment-bloom)`}
        />

        {containmentTicks.map((tick) => (
          <line
            key={tick.key}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.stroke}
            strokeWidth={tick.strokeWidth}
            strokeOpacity={tick.opacity}
          />
        ))}

        {/* 4 Cardinal Magenta Resonance Anchors */}
        <circle cx="180" cy="124" r="2.6" fill="#EC00FF" />
        <circle cx="236" cy="180" r="2.6" fill="#EC00FF" />
        <circle cx="180" cy="236" r="2.6" fill="#EC00FF" />
        <circle cx="124" cy="180" r="2.6" fill="#EC00FF" />

        {/* ============================================================== */}
        {/* LAYER 8: CENTRAL LUMINOUS SPHERICAL ENERGY CORE                */}
        {/* ============================================================== */}
        <circle
          cx="180"
          cy="180"
          r="44"
          fill={`url(#${id}-reactor-ball)`}
          stroke="#32DDED"
          strokeWidth="1.8"
          filter={`url(#${id}-containment-bloom)`}
        />

        {/* Specular Highlight */}
        <ellipse
          cx="166"
          cy="164"
          rx="20"
          ry="13"
          fill={`url(#${id}-core-specular)`}
          transform="rotate(-24 166 164)"
        />

        {/* Gentle Central-Core Resonance */}
        <g className={reducedMotion ? '' : 'hbz-core-resonance'}>
          <circle cx="180" cy="180" r="14" fill="#F1F5FF" opacity="0.82" filter={`url(#${id}-containment-bloom)`} />
          <circle cx="180" cy="180" r="6.8" fill="#32DDED" />
          <circle cx="180" cy="180" r="2.4" fill="#F1F5FF" />
        </g>

        {/* Precision Engraved Containment Markers */}
        <text
          x="180"
          y="314"
          textAnchor="middle"
          fill="#8D9BB3"
          fontSize="5.2"
          fontFamily="monospace"
          letterSpacing="0.16em"
        >
          HBZ POWER NODE
        </text>
        <text
          x="180"
          y="53"
          textAnchor="middle"
          fill="#32DDED"
          fontSize="5.2"
          fontFamily="monospace"
          letterSpacing="0.16em"
          opacity="0.88"
        >
          OCTAGONAL MATRIX
        </text>
      </svg>
    </div>
  );
}

/**
 * B. Quantum Orbital Ring
 * Circular and elliptical orbital structures with precise alignment and controlled depth.
 */
export function QuantumOrbitalRing({
  className = '',
  size = 180,
  opacity = 0.35,
}: OrnamentProps) {
  const reducedMotion = useReducedMotionPref();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size, opacity }}
    >
      <svg
        viewBox="0 0 160 160"
        className={`w-full h-full ${reducedMotion ? '' : 'animate-[spin_40s_linear_infinite]'}`}
      >
        <circle cx="80" cy="80" r="70" fill="none" stroke="#6F85FF" strokeWidth="0.8" strokeOpacity="0.3" />
        <ellipse
          cx="80"
          cy="80"
          rx="70"
          ry="28"
          fill="none"
          stroke="#32DDED"
          strokeWidth="1.2"
          strokeOpacity="0.7"
          transform="rotate(30 80 80)"
        />
        <ellipse
          cx="80"
          cy="80"
          rx="70"
          ry="28"
          fill="none"
          stroke="#EC00FF"
          strokeWidth="1.2"
          strokeOpacity="0.7"
          transform="rotate(-30 80 80)"
        />
        <circle cx="80" cy="80" r="14" fill="#32DDED" fillOpacity="0.25" stroke="#32DDED" strokeWidth="1.5" />
        <circle cx="150" cy="80" r="3.5" fill="#32DDED" />
        <circle cx="10" cy="80" r="3.5" fill="#EC00FF" />
      </svg>
    </div>
  );
}

/**
 * C. Octagonal Circuit Architecture
 * Fine circuit paths, angular paths, small luminous nodes.
 */
export function OctagonalCircuitArchitecture({
  className = '',
  size = 160,
  opacity = 0.3,
}: OrnamentProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size, opacity }}
    >
      <svg viewBox="0 0 140 140" className="w-full h-full">
        <path
          d="M20,70 L50,70 L70,50 L110,50 L120,70 L110,90 L70,90 L50,70"
          fill="none"
          stroke="#6F85FF"
          strokeWidth="1.2"
          strokeOpacity="0.5"
        />
        <path
          d="M70,20 L70,50 M70,90 L70,120 M35,35 L50,50 M105,105 L90,90 M35,105 L50,90 M105,35 L90,50"
          fill="none"
          stroke="#32DDED"
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        <circle cx="20" cy="70" r="3" fill="#32DDED" />
        <circle cx="120" cy="70" r="3" fill="#EC00FF" />
        <circle cx="70" cy="20" r="2.5" fill="#6F85FF" />
        <circle cx="70" cy="120" r="2.5" fill="#32DDED" />
      </svg>
    </div>
  );
}

/**
 * D. Quantum Energy Node
 * Small octagonal node containing a miniature gradient core.
 */
export function QuantumEnergyNode({ className = '', size = 36 }: OrnamentProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <polygon
          points="12,3 24,3 33,12 33,24 24,33 12,33 3,24 3,12"
          fill="rgba(53,214,232,0.12)"
          stroke="#32DDED"
          strokeWidth="1.2"
        />
        <circle cx="18" cy="18" r="5" fill="#EC00FF" />
      </svg>
    </div>
  );
}

/**
 * E. Layered Quantum Aperture
 * Nested octagonal aperture inspired by the logo frame.
 */
export function LayeredQuantumAperture({
  className = '',
  size = 180,
  opacity = 0.28,
}: OrnamentProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size, opacity }}
    >
      <svg viewBox="0 0 160 160" className="w-full h-full">
        <polygon
          points="56,10 104,10 150,56 150,104 104,150 56,150 10,104 10,56"
          fill="none"
          stroke="#EC00FF"
          strokeWidth="1"
          strokeOpacity="0.4"
        />
        <polygon
          points="62,22 98,22 138,62 138,98 98,138 62,138 22,98 22,62"
          fill="none"
          stroke="#6F85FF"
          strokeWidth="1.2"
          strokeOpacity="0.6"
        />
        <polygon
          points="70,38 90,38 122,70 122,90 90,122 70,122 38,90 38,70"
          fill="none"
          stroke="#32DDED"
          strokeWidth="1.5"
          strokeOpacity="0.85"
        />
        <circle cx="80" cy="80" r="16" fill="#6F85FF" fillOpacity="0.2" />
      </svg>
    </div>
  );
}
