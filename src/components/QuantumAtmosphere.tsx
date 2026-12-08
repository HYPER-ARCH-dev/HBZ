import React from 'react';

interface QuantumParticleSpec {
  id: number;
  left: string;
  top: string;
  size: number;
  color: string;
  duration: string;
  delay: string;
  desktopOnly?: boolean;
}

const QUANTUM_PARTICLES: QuantumParticleSpec[] = [
  { id: 1, left: '12%', top: '18%', size: 2, color: 'rgba(53, 214, 232, 0.42)', duration: '18s', delay: '-2s' },
  { id: 2, left: '28%', top: '42%', size: 1.5, color: 'rgba(100, 139, 255, 0.36)', duration: '21s', delay: '-7s', desktopOnly: true },
  { id: 3, left: '46%', top: '26%', size: 2, color: 'rgba(230, 0, 122, 0.32)', duration: '24s', delay: '-11s' },
  { id: 4, left: '68%', top: '16%', size: 1.5, color: 'rgba(53, 214, 232, 0.38)', duration: '19s', delay: '-4s' },
  { id: 5, left: '84%', top: '34%', size: 2, color: 'rgba(100, 139, 255, 0.35)', duration: '23s', delay: '-9s', desktopOnly: true },
  { id: 6, left: '19%', top: '68%', size: 1.5, color: 'rgba(230, 0, 122, 0.28)', duration: '20s', delay: '-13s', desktopOnly: true },
  { id: 7, left: '38%', top: '78%', size: 2, color: 'rgba(53, 214, 232, 0.34)', duration: '25s', delay: '-5s' },
  { id: 8, left: '58%', top: '62%', size: 1.5, color: 'rgba(100, 139, 255, 0.32)', duration: '17s', delay: '-15s', desktopOnly: true },
  { id: 9, left: '76%', top: '74%', size: 2, color: 'rgba(53, 214, 232, 0.36)', duration: '22s', delay: '-8s' },
  { id: 10, left: '91%', top: '58%', size: 1.5, color: 'rgba(230, 0, 122, 0.30)', duration: '26s', delay: '-12s', desktopOnly: true },
];

/**
 * Continuous Phase 4.5 Ambient Quantum Atmosphere
 * Extends the 3D Quantum Core's deep navy, subtle volumetric light, and geometric sanctuary lines
 * across the operational dashboard using GPU-compositor CSS only (zero RAF loop, zero battery drain).
 */
export function QuantumAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle Volumetric Energy Gradients (Deep Quantum Navy interior) */}
      <div
        className="absolute -top-44 left-1/2 -translate-x-1/2 w-[110vw] max-w-[1440px] h-[540px] opacity-85"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 28%, rgba(100, 139, 255, 0.085) 0%, rgba(53, 214, 232, 0.045) 38%, transparent 74%)',
        }}
      />
      <div
        className="absolute top-[36%] -left-32 w-[520px] h-[520px] rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(circle, rgba(230, 0, 122, 0.048) 0%, rgba(139, 92, 246, 0.025) 42%, transparent 72%)',
        }}
      />
      <div
        className="absolute bottom-[-120px] right-[-10%] w-[620px] h-[520px] rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(circle, rgba(53, 214, 232, 0.05) 0%, rgba(100, 139, 255, 0.03) 44%, transparent 74%)',
        }}
      />

      {/* Geometric Sanctuary Light Lattice (Hairline Concentric Architecture) */}
      <svg
        viewBox="0 0 1200 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full opacity-60"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="hbz-atmo-arc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#32DDED" stopOpacity="0.11" />
            <stop offset="50%" stopColor="#6F85FF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#EC00FF" stopOpacity="0.09" />
          </linearGradient>
        </defs>
        <circle cx="600" cy="450" r="340" stroke="url(#hbz-atmo-arc)" strokeWidth="0.75" strokeDasharray="3 9" />
        <circle cx="600" cy="450" r="510" stroke="rgba(148, 178, 224, 0.045)" strokeWidth="0.75" />
        <line x1="0" y1="450" x2="1200" y2="450" stroke="rgba(148, 178, 224, 0.028)" strokeWidth="0.75" />
        <line x1="600" y1="0" x2="600" y2="900" stroke="rgba(148, 178, 224, 0.028)" strokeWidth="0.75" />
      </svg>

      {/* Sparse Gentle Ambient Quantum Particles (Compositor Transform/Opacity Only) */}
      {QUANTUM_PARTICLES.map((p) => (
        <span
          key={p.id}
          className={`hbz-ambient-particle ${p.desktopOnly ? 'hidden sm:block' : 'block'}`}
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: `0 0 8px ${p.color}`,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );
}
