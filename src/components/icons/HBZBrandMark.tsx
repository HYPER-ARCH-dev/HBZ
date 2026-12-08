import React from 'react';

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
 * Rendered without a box/border container so the octagon stands cleanly on its own.
 */
export function HBZBrandMark({
  size = 'md',
  className = '',
  alt = 'HBZ Quantum Heisenberg Logo',
}: HBZBrandMarkProps) {
  return (
    <span
      className={`${BRAND_SIZE_CLASSES[size]} inline-flex items-center justify-center overflow-hidden shrink-0 mix-blend-screen ${className}`.trim()}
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

export function CoinbaseWalletMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#0052FF" />
      <circle cx="16" cy="16" r="9.8" fill="#FFFFFF" />
      <rect x="12.6" y="12.6" width="6.8" height="6.8" rx="1.6" fill="#0052FF" />
    </svg>
  );
}

export function MetaMaskMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Subtle dark backdrop shield for contrast */}
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#121826" />
      {/* Ears */}
      <path d="M5.5 5.2 L12.4 9.5 L7.8 13.0 L4.8 11.8 Z" fill="#E17726" />
      <path d="M26.5 5.2 L19.6 9.5 L24.2 13.0 L27.2 11.8 Z" fill="#E27625" />
      <path d="M5.5 5.2 L10.2 8.7 L7.8 11.4 Z" fill="#763E1A" />
      <path d="M26.5 5.2 L21.8 8.7 L24.2 11.4 Z" fill="#763E1A" />
      {/* Forehead & Brows */}
      <path d="M12.4 9.5 L19.6 9.5 L18.1 15.0 L13.9 15.0 Z" fill="#F5841F" />
      <path d="M7.8 13.0 L12.4 9.5 L13.9 15.0 L9.6 15.2 Z" fill="#E4761B" />
      <path d="M24.2 13.0 L19.6 9.5 L18.1 15.0 L22.4 15.2 Z" fill="#E4761B" />
      {/* Outer Cheek Tufts */}
      <path d="M4.8 11.8 L7.8 13.0 L9.6 15.2 L7.5 19.0 L4.0 16.6 Z" fill="#F6851B" />
      <path d="M27.2 11.8 L24.2 13.0 L22.4 15.2 L24.5 19.0 L28.0 16.6 Z" fill="#F6851B" />
      <path d="M4.0 16.6 L7.5 19.0 L11.7 22.5 L6.9 21.6 Z" fill="#CD6116" />
      <path d="M28.0 16.6 L24.5 19.0 L20.3 22.5 L25.1 21.6 Z" fill="#CD6116" />
      {/* Inner Cheeks */}
      <path d="M9.6 15.2 L13.9 15.0 L13.5 19.6 L7.5 19.0 Z" fill="#E4761B" />
      <path d="M22.4 15.2 L18.1 15.0 L18.5 19.6 L24.5 19.0 Z" fill="#E4761B" />
      {/* Snout & Muzzle */}
      <path d="M13.9 15.0 L18.1 15.0 L18.5 19.6 L13.5 19.6 Z" fill="#F5841F" />
      <path d="M7.5 19.0 L13.5 19.6 L14.2 24.0 L11.7 22.5 Z" fill="#D7C1B3" />
      <path d="M24.5 19.0 L18.5 19.6 L17.8 24.0 L20.3 22.5 Z" fill="#D7C1B3" />
      <path d="M13.5 19.6 L18.5 19.6 L17.8 24.0 L14.2 24.0 Z" fill="#E4C5B4" />
      <path d="M11.7 22.5 L14.2 24.0 L16.0 27.2 L17.8 24.0 L20.3 22.5 L16.0 27.6 Z" fill="#C0AC9D" />
      {/* Eyes & Nose */}
      <path d="M10.1 15.4 L13.2 16.1 L11.8 17.3 Z" fill="#161616" />
      <path d="M21.9 15.4 L18.8 16.1 L20.2 17.3 Z" fill="#161616" />
      <path d="M14.2 24.0 L17.8 24.0 L16.0 26.2 Z" fill="#161616" />
    </svg>
  );
}

export function RabbyWalletMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hbz-rabby-bg" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8C9EFF" />
          <stop offset="100%" stopColor="#6575F5" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="7" fill="url(#hbz-rabby-bg)" />
      {/* Back Ear */}
      <path
        d="M14.3 12.1 C13.2 8.4 15.0 6.2 16.9 6.7 C18.0 7.0 17.9 9.8 16.9 12.2 Z"
        fill="#E5E9FF"
      />
      {/* Rabbit Silhouette (Body + Head + Front Ear + Fluffy Tail) */}
      <path
        d="M17.2 12.1 C18.0 8.4 20.5 6.6 22.1 7.5 C23.2 8.1 21.7 10.9 19.7 12.9 C22.5 13.0 24.6 14.8 24.6 17.2 C24.6 19.0 23.1 20.2 21.3 20.4 C22.0 21.4 22.5 22.8 21.7 24.0 C21.1 24.9 19.6 25.1 17.5 25.1 L12.1 25.1 C9.8 25.1 8.4 23.7 8.4 21.6 C8.4 19.9 9.4 18.6 10.7 17.8 C9.2 17.6 8.3 16.5 8.5 15.2 C8.7 14.0 10.1 13.7 11.4 14.8 C12.5 13.1 14.6 12.1 17.2 12.1 Z"
        fill="#FFFFFF"
      />
      {/* Inner Front Ear Highlight */}
      <path
        d="M18.2 11.8 C18.9 9.5 20.4 8.3 21.3 8.7 C21.7 9.0 20.9 10.7 19.6 12.1 Z"
        fill="#BCC6FF"
      />
      {/* Eye */}
      <circle cx="21.6" cy="16.1" r="1.05" fill="#6575F5" />
    </svg>
  );
}

export function BrowserInjectedMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#0B1528" stroke="#32DDED" strokeOpacity="0.38" strokeWidth="1.2" />
      <rect x="7.5" y="9" width="17" height="14" rx="2.5" stroke="#32DDED" strokeWidth="1.6" />
      <path d="M7.5 13.2 H24.5" stroke="#32DDED" strokeOpacity="0.55" strokeWidth="1.3" />
      <circle cx="10.4" cy="11.1" r="0.9" fill="#EC00FF" />
      <circle cx="13.2" cy="11.1" r="0.9" fill="#6F85FF" />
      <path d="M13 18.2 L15.5 20.5 L19.5 16.2" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
