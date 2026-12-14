import { useTheme } from '../context/ThemeContext';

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
  { id: 1, left: '14%', top: '18%', size: 1.5, color: 'rgba(53, 214, 232, 0.28)', duration: '18s', delay: '-2s' },
  { id: 2, left: '46%', top: '26%', size: 1.5, color: 'rgba(255, 255, 255, 0.18)', duration: '24s', delay: '-11s' },
  { id: 3, left: '68%', top: '16%', size: 1.5, color: 'rgba(53, 214, 232, 0.24)', duration: '19s', delay: '-4s' },
  { id: 4, left: '38%', top: '78%', size: 1.5, color: 'rgba(53, 214, 232, 0.22)', duration: '25s', delay: '-5s' },
  { id: 5, left: '76%', top: '74%', size: 1.5, color: 'rgba(255, 255, 255, 0.20)', duration: '22s', delay: '-8s' },
];

/**
 * Continuous Ambient Quantum Atmosphere
 * Pure calm monochrome background depth with single accent cyan.
 */
export function QuantumAtmosphere() {
  const { isDark } = useTheme();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle Volumetric Depth Gradients */}
      <div
        className="absolute -top-44 left-1/2 -translate-x-1/2 w-[110vw] max-w-[1440px] h-[500px] opacity-70"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 68% 58% at 50% 20%, rgba(53, 214, 232, 0.04) 0%, transparent 70%)'
            : 'radial-gradient(ellipse 68% 58% at 50% 20%, rgba(2, 132, 199, 0.035) 0%, transparent 70%)',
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
            <stop offset="0%" stopColor={isDark ? '#35D6E8' : '#0284C7'} stopOpacity={isDark ? '0.08' : '0.1'} />
            <stop offset="100%" stopColor={isDark ? '#35D6E8' : '#0284C7'} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <circle cx="600" cy="450" r="340" stroke="url(#hbz-atmo-arc)" strokeWidth="0.75" strokeDasharray="3 9" />
        <circle cx="600" cy="450" r="510" stroke={isDark ? 'rgba(148, 178, 224, 0.045)' : 'rgba(30, 58, 138, 0.06)'} strokeWidth="0.75" />
        <line x1="0" y1="450" x2="1200" y2="450" stroke={isDark ? 'rgba(148, 178, 224, 0.028)' : 'rgba(30, 58, 138, 0.04)'} strokeWidth="0.75" />
        <line x1="600" y1="0" x2="600" y2="900" stroke={isDark ? 'rgba(148, 178, 224, 0.028)' : 'rgba(30, 58, 138, 0.04)'} strokeWidth="0.75" />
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
