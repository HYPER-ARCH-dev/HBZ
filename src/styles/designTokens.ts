/**
 * Quantum Heisenberg (HBZ) Institutional DeFi Design Tokens
 * Single source of truth for colors, surfaces, radii, typography, spacing, and shadows.
 */

export const HBZ_COLORS = {
  /** Primary protocol accents (Dark Mode & SVG hardware traces) */
  magenta: '#E81CFF',
  magentaDeep: '#B810CE',
  cyan: '#35D6E8',
  cyanDeep: '#0891B2',
  cobalt: '#3545FF',
  indigoSignal: '#6F85FF',

  /** WCAG AA high-contrast Light Mode inks */
  magentaInkLight: '#A21CAF',
  cyanInkLight: '#0369A1',
  cobaltInkLight: '#3730A3',

  /** Semantic status palette */
  emerald: '#34D399',
  emeraldInkLight: '#047857',
  amber: '#FBBF24',
  amberInkLight: '#B45309',
  rose: '#FB7185',
  roseInkLight: '#BE123C',
} as const;

export const HBZ_SURFACES = {
  dark: {
    canvas: '#060A14',
    canvasDeep: '#050914',
    panel: '#0B1222',
    panelElevated: '#0F172A',
    well: '#070C18',
    border: '#1D2A40',
    borderSubtle: 'rgba(255, 255, 255, 0.08)',
    textPrimary: '#F1F5FF',
    textSecondary: '#B8C5D9',
    textMuted: '#8D9BB3',
  },
  light: {
    canvas: '#F3F6FC',
    panel: '#FFFFFF',
    panelElevated: '#F8FAFC',
    well: '#F1F5F9',
    border: '#CBD5E1',
    borderSubtle: '#E2E8F0',
    textPrimary: '#0B1324',
    textSecondary: '#334155',
    textMuted: '#475569',
  },
} as const;

export const HBZ_RADII = {
  panel: 'rounded-2xl',
  inner: 'rounded-xl',
  control: 'rounded-lg',
  viewport: 'rounded-xl',
} as const;

export const HBZ_TYPOGRAPHY = {
  pageTitle: 'font-heading text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]',
  sectionTitle: 'font-heading text-base sm:text-lg font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]',
  cardTitle: 'font-heading text-sm sm:text-base font-semibold text-[#0B1324] dark:text-[#F1F5FF]',
  eyebrow: 'font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#0369A1] dark:text-[#35D6E8] font-semibold',
  body: 'text-xs sm:text-sm text-[#334155] dark:text-[#B8C5D9] leading-relaxed',
  caption: 'text-[11px] text-[#475569] dark:text-[#8D9BB3]',
  metricValue: 'font-mono-num font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]',
} as const;

export const HBZ_SPACING = {
  pageStack: 'space-y-5 sm:space-y-6',
  panelPad: 'p-4 sm:p-6',
  panelHeaderPad: 'px-4 sm:px-6 py-3.5 sm:py-4',
  chamberPad: 'p-3.5 sm:p-4',
  gridGap: 'gap-4 sm:gap-5',
  compactGap: 'gap-2.5 sm:gap-3',
} as const;

export const HBZ_SHADOWS = {
  magentaGlow: 'shadow-[0_8px_28px_-10px_rgba(232,28,255,0.58)]',
  cyanGlow: 'shadow-[0_8px_28px_-10px_rgba(53,214,232,0.55)]',
  cobaltGlow: 'shadow-[0_8px_28px_-10px_rgba(53,69,255,0.58)]',
  panelDark: 'shadow-[0_18px_42px_-20px_rgba(0,0,0,0.72)]',
} as const;

/** Unified Isometric 3D Technical Visualization Frame Presets */
export const HBZ_VIEWPORT_FRAME = {
  container:
    'relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#1D2A40] bg-[#060A14]',
  badgeBase:
    'font-mono-num text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold',
} as const;
