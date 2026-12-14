export const HBZ_BRAND_LOGO_SRC =
  '/assets/aistudio/file_000000007a6082119effe2160e6f591c_f6a95c73.png';

export interface HBZBrandMarkProps {
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'rounded' | 'circle';
  className?: string;
  alt?: string;
}

const BRAND_SIZE_CLASSES: Record<NonNullable<HBZBrandMarkProps['size']>, string> = {
  '2xs': 'w-4 h-4',
  xs: 'w-5 h-5',
  sm: 'w-8 h-8',
  md: 'w-9 h-9 sm:w-10 sm:h-10',
  lg: 'w-12 h-12',
};

/**
 * Preserves the exact original Quantum Heisenberg (HBZ) brand mark asset:
 * magenta octagonal outer frame, inner blue geometric field, and gradient sphere.
 * Framed in an obsidian medallion in Light Mode so the neon logo retains full contrast,
 * and seamlessly screen-blended in Dark Mode.
 */
export function HBZBrandMark({
  size = 'md',
  className = '',
  alt = 'HBZ Quantum Heisenberg Logo',
}: HBZBrandMarkProps) {
  const radiusClass =
    size === '2xs' || size === 'xs'
      ? 'rounded-[5px]'
      : size === 'sm'
      ? 'rounded-lg'
      : 'rounded-xl';

  return (
    <span
      className={`${BRAND_SIZE_CLASSES[size]} ${radiusClass} inline-flex items-center justify-center overflow-hidden shrink-0 bg-[#060C1E] ring-1 ring-slate-900/15 shadow-sm dark:bg-transparent dark:ring-0 dark:shadow-none dark:mix-blend-screen ${className}`.trim()}
    >
      <img
        src={HBZ_BRAND_LOGO_SRC}
        alt={alt}
        className="w-full h-full object-cover scale-[2.35] pointer-events-none select-none"
      />
    </span>
  );
}

export function BaseNetworkIcon({
  testnet = false,
  className = 'w-4 h-4 shrink-0',
}: {
  testnet?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill={testnet ? '#6F85FF' : '#0052FF'} />
      <path
        d="M12 18.5C15.5899 18.5 18.5 15.5899 18.5 12C18.5 8.41015 15.5899 5.5 12 5.5C8.579 5.5 5.776 8.143 5.519 11.5H13.5V12.5H5.519C5.776 15.857 8.579 18.5 12 18.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function EthereumNetworkIcon({
  className = 'w-4 h-4 shrink-0',
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#627EEA" />
      <path d="M12 5.2L16.3 12.2L12 14.7V5.2Z" fill="#C0CBF6" />
      <path d="M12 5.2L7.7 12.2L12 14.7V5.2Z" fill="#FFFFFF" />
      <path d="M12 15.7L16.3 13.2L12 19V15.7Z" fill="#C0CBF6" />
      <path d="M12 15.7L7.7 13.2L12 19V15.7Z" fill="#FFFFFF" />
    </svg>
  );
}

export function CoinbaseWalletMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#0052FF" />
      <circle cx="16" cy="16" r="9.8" fill="#FFFFFF" />
      <rect x="12.6" y="12.6" width="6.8" height="6.8" rx="1.6" fill="#0052FF" />
    </svg>
  );
}

export const METAMASK_LOGO_SRC =
  '/assets/aistudio/Screenshot_20261209_020944_MetaMask_22d05e99.jpg';

export function MetaMaskMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[7px] bg-black p-[3px] overflow-hidden shrink-0 ${className}`.trim()}
    >
      <img
        src={METAMASK_LOGO_SRC}
        alt="MetaMask Logo"
        className="w-full h-full object-contain pointer-events-none select-none"
      />
    </span>
  );
}

export const RABBY_LOGO_SRC =
  '/assets/aistudio/Screenshot_20261209_021514_Google_Play_Store_2a0bf82c.jpg';

export function RabbyWalletMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[7px] bg-[#7084FF] overflow-hidden shrink-0 ${className}`.trim()}
    >
      <img
        src={RABBY_LOGO_SRC}
        alt="Rabby Wallet Logo"
        className="w-full h-full object-cover scale-[1.06] pointer-events-none select-none"
      />
    </span>
  );
}

export function BrowserInjectedMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#0B1528" stroke="#35D6E8" strokeOpacity="0.38" strokeWidth="1.2" />
      <rect x="7.5" y="9" width="17" height="14" rx="2.5" stroke="#35D6E8" strokeWidth="1.6" />
      <path d="M7.5 13.2 H24.5" stroke="#35D6E8" strokeOpacity="0.55" strokeWidth="1.3" />
      <circle cx="10.4" cy="11.1" r="0.9" fill="#E81CFF" />
      <circle cx="13.2" cy="11.1" r="0.9" fill="#6F85FF" />
      <path d="M13 18.2 L15.5 20.5 L19.5 16.2" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
