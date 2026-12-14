import React from 'react';
import { HBZOutlineIconName } from './hbzIconTypes';

/**
 * HBZ PRECISION OUTLINE FAMILY
 * Uniform geometric stroke iconography (24x24 grid, clean lineweight, zero clutter).
 * Used for Overview, Rewards, Analytics, Wallet, History, Leaderboard, Settings,
 * Documentation, and all UI utility actions across the dApp.
 */
export function renderHBZOutlineIcon(
  name: HBZOutlineIconName,
  strokeWidth: number,
  active = false,
  uid = 'hbz'
): React.ReactNode {
  const activePaint = active ? `url(#hbz-cyan-${uid})` : 'currentColor';

  switch (name) {
    case 'overview':
      return (
        <>
          {/* Modern DeFi Sculpted Squircle Bento Hub (Diagonal Primary + Soft Secondary Depth) */}
          <rect
            x="3"
            y="3"
            width="8.25"
            height="8.25"
            rx="2.6"
            fill={activePaint}
            fillOpacity={active ? 0.96 : 0.88}
          />
          <rect
            x="12.75"
            y="3"
            width="8.25"
            height="8.25"
            rx="2.6"
            fill={activePaint}
            fillOpacity={active ? 0.42 : 0.34}
            stroke={activePaint}
            strokeWidth={1.15}
            strokeOpacity={0.78}
          />
          <rect
            x="3"
            y="12.75"
            width="8.25"
            height="8.25"
            rx="2.6"
            fill={activePaint}
            fillOpacity={active ? 0.42 : 0.34}
            stroke={activePaint}
            strokeWidth={1.15}
            strokeOpacity={0.78}
          />
          <rect
            x="12.75"
            y="12.75"
            width="8.25"
            height="8.25"
            rx="2.6"
            fill={active ? `url(#hbz-prism-${uid})` : 'currentColor'}
            fillOpacity={active ? 0.95 : 0.88}
          />
        </>
      );

    case 'rewards':
      return (
        <>
          <defs>
            <mask id={`hbz-rewards-mask-${uid}`}>
              <rect width="24" height="24" fill="white" />
              {/* Crisp 4-Point DeFi Yield Spark Cutout */}
              <path
                d="M12 5.9L13.15 8.85L16.1 10L13.15 11.15L12 14.1L10.85 11.15L7.9 10L10.85 8.85L12 5.9Z"
                fill="black"
              />
            </mask>
          </defs>
          {/* Tapered Yield Ribbons */}
          <path
            d="M8.5 14.2L7 21.15L12 18.85L17 21.15L15.5 14.2Z"
            fill={activePaint}
            fillOpacity={active ? 0.42 : 0.34}
            stroke={activePaint}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          {/* Sculpted DeFi Seal Medallion with Transparent Spark Cutout */}
          <path
            d="M12 2.5L14.2 3.6L16.65 3.9L17.65 6.15L19.4 7.85L18.9 10.25L19.4 12.65L17.65 14.35L16.65 16.6L14.2 16.9L12 18L9.8 16.9L7.35 16.6L6.35 14.35L4.6 12.65L5.1 10.25L4.6 7.85L6.35 6.15L7.35 3.9L9.8 3.6L12 2.5Z"
            fill={activePaint}
            fillOpacity={active ? 0.98 : 0.9}
            mask={`url(#hbz-rewards-mask-${uid})`}
          />
        </>
      );

    case 'analytics':
      return (
        <>
          {/* Modern DeFi Sculpted Pill Signal Bars + Baseline */}
          <rect
            x="4.25"
            y="11"
            width="4.25"
            height="6.25"
            rx="2"
            fill={activePaint}
            fillOpacity={active ? 0.56 : 0.48}
          />
          <rect
            x="9.85"
            y="4"
            width="4.25"
            height="13.25"
            rx="2"
            fill={activePaint}
            fillOpacity={active ? 0.98 : 0.92}
          />
          <rect
            x="15.5"
            y="7.75"
            width="4.25"
            height="9.5"
            rx="2"
            fill={active ? `url(#hbz-prism-${uid})` : 'currentColor'}
            fillOpacity={active ? 0.9 : 0.72}
          />
          <rect
            x="3.25"
            y="18.75"
            width="17.5"
            height="2.1"
            rx="1.05"
            fill={activePaint}
            fillOpacity={active ? 0.92 : 0.78}
          />
        </>
      );

    case 'wallet':
      return (
        <>
          <path
            d="M4.5 7C4.5 5.62 5.62 4.5 7 4.5H17.5C18.33 4.5 19 5.17 19 6V7.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <rect
            x="3.5"
            y="7.5"
            width="17"
            height="12"
            rx="2"
            stroke="currentColor"
            strokeWidth={strokeWidth}
          />
          <path
            d="M15.5 12H20.5V15H15.5C14.67 15 14 14.33 14 13.5C14 12.67 14.67 12 15.5 12Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
          />
        </>
      );

    case 'history':
      return (
        <>
          <path
            d="M4.25 12C4.25 7.72 7.72 4.25 12 4.25C16.28 4.25 19.75 7.72 19.75 12C19.75 16.28 16.28 19.75 12 19.75C9.3 19.75 6.92 18.37 5.53 16.28"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M4 8V12H8"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 8.25V12.25L14.75 13.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'leaderboard':
      return (
        <>
          <path
            d="M7.5 4.5H16.5V9.5C16.5 12 14.48 14 12 14C9.52 14 7.5 12 7.5 9.5V4.5Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M7.5 6H4.75V8.5C4.75 9.88 5.87 11 7.25 11H7.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 6H19.25V8.5C19.25 9.88 18.13 11 16.75 11H16.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 14V18.5M8.5 19.5H15.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'settings':
      return (
        <>
          <path d="M4 7H10M14 7H20" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="12" cy="7" r="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path d="M4 12H6M10 12H20" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="8" cy="12" r="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path d="M4 17H14M18 17H20" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="16" cy="17" r="2" stroke="currentColor" strokeWidth={strokeWidth} />
        </>
      );

    case 'documentation':
      return (
        <>
          <defs>
            <mask id={`hbz-docs-mask-${uid}`}>
              <rect width="24" height="24" fill="white" />
              <rect x="7.75" y="11" width="7.75" height="1.8" rx="0.9" fill="black" />
              <rect x="7.75" y="14.75" width="5.25" height="1.8" rx="0.9" fill="black" />
            </mask>
          </defs>
          {/* Modern Sculpted Protocol Spec Sheet */}
          <path
            d="M6.5 3.25H14L19.25 8.5V18.5C19.25 19.74 18.24 20.75 17 20.75H6.5C5.26 20.75 4.25 19.74 4.25 18.5V5.5C4.25 4.26 5.26 3.25 6.5 3.25Z"
            fill={activePaint}
            fillOpacity={active ? 0.95 : 0.85}
            mask={`url(#hbz-docs-mask-${uid})`}
          />
          <path
            d="M14 3.25V7.25C14 7.94 14.56 8.5 15.25 8.5H19.25Z"
            fill={active ? `url(#hbz-prism-${uid})` : 'currentColor'}
            fillOpacity={active ? 0.9 : 0.45}
          />
        </>
      );

    case 'vault':
      return (
        <>
          <circle cx="8.25" cy="14.25" r="3.75" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M11.1 11.6L18.5 4.5M16 7L18.25 9.25M18.5 4.5L20.5 6.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'lock':
      return (
        <>
          <rect x="4.75" y="10.5" width="14.5" height="9.75" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M8 10.5V7.5C8 5.29 9.79 3.5 12 3.5C14.21 3.5 16 5.29 16 7.5V10.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <circle cx="12" cy="15.25" r="1.2" fill="currentColor" />
        </>
      );

    case 'unlock':
      return (
        <>
          <rect x="4.75" y="10.5" width="14.5" height="9.75" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M8 10.5V7.5C8 5.29 9.79 3.5 12 3.5C13.86 3.5 15.42 4.77 15.87 6.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <circle cx="12" cy="15.25" r="1.2" fill="currentColor" />
        </>
      );

    case 'clock':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M12 7.5V12L15 13.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'database':
      return (
        <>
          <ellipse cx="12" cy="6.25" rx="7.5" ry="2.75" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M4.5 6.25V12C4.5 13.52 7.86 14.75 12 14.75C16.14 14.75 19.5 13.52 19.5 12V6.25"
            stroke="currentColor"
            strokeWidth={strokeWidth}
          />
          <path
            d="M4.5 12V17.75C4.5 19.27 7.86 20.5 12 20.5C16.14 20.5 19.5 19.27 19.5 17.75V12"
            stroke="currentColor"
            strokeWidth={strokeWidth}
          />
        </>
      );

    case 'activity':
      return (
        <path
          d="M3.25 12H6.75L9.5 5.5L14.25 18.5L17.25 12H20.75"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'coins':
      return (
        <>
          <circle cx="9.25" cy="9.25" r="5" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M17.25 10.75C18.73 11.71 19.75 13.36 19.75 15.25C19.75 18.01 17.51 20.25 14.75 20.25C12.86 20.25 11.21 19.23 10.25 17.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path d="M9.25 7.25V11.25" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'trending-up':
      return (
        <>
          <path
            d="M3.75 16.5L9.5 10.75L13.5 14.75L20.25 8"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.75 8H20.25V12.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'trending-down':
      return (
        <>
          <path
            d="M3.75 7.5L9.5 13.25L13.5 9.25L20.25 16"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.75 16H20.25V11.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'check':
      return (
        <path
          d="M5.25 12.75L9.75 17.25L18.75 7.25"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'check-circle':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M8.5 12.25L11 14.75L15.75 9.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'alert-circle':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} />
          <path d="M12 8.25V12.75" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="12" cy="15.75" r="0.9" fill="currentColor" />
        </>
      );

    case 'alert-triangle':
      return (
        <>
          <path
            d="M10.45 4.6L3.45 17.1C2.82 18.23 3.63 19.6 4.92 19.6H19.08C20.37 19.6 21.18 18.23 20.55 17.1L13.55 4.6C12.87 3.4 11.13 3.4 10.45 4.6Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path d="M12 9.25V13.25" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="12" cy="16.25" r="0.9" fill="currentColor" />
        </>
      );

    case 'close':
      return (
        <path
          d="M6.25 6.25L17.75 17.75M17.75 6.25L6.25 17.75"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      );

    case 'x-circle':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M9.25 9.25L14.75 14.75M14.75 9.25L9.25 14.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'loader':
      return (
        <>
          <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth={strokeWidth} strokeOpacity="0.2" />
          <path
            d="M12 3.75C16.56 3.75 20.25 7.44 20.25 12"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'menu':
      return (
        <path
          d="M4.5 7H19.5M4.5 12H19.5M4.5 17H19.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      );

    case 'chevron-down':
      return (
        <path
          d="M6.75 9.5L12 14.75L17.25 9.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'chevron-up':
      return (
        <path
          d="M6.75 14.5L12 9.25L17.25 14.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'chevron-left':
      return (
        <path
          d="M14.5 6.75L9.25 12L14.5 17.25"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'chevron-right':
      return (
        <path
          d="M9.5 6.75L14.75 12L9.5 17.25"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'arrow-right':
      return (
        <>
          <path d="M5 12H18.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <path
            d="M13.5 7L18.75 12L13.5 17"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'sort':
      return (
        <>
          <path
            d="M8.5 6.5V17.5M8.5 6.5L5.75 9.25M8.5 6.5L11.25 9.25"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 17.5V6.5M15.5 17.5L12.75 14.75M15.5 17.5L18.25 14.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'copy':
      return (
        <>
          <rect x="8.75" y="8.75" width="11" height="11" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M6 15.25H5.75C4.65 15.25 3.75 14.35 3.75 13.25V5.75C3.75 4.65 4.65 3.75 5.75 3.75H13.25C14.35 3.75 15.25 4.65 15.25 5.75V6"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'external-link':
      return (
        <>
          <path
            d="M14.5 4.5H19.5V9.5M19.25 4.75L11.5 12.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 5.5H6.5C5.4 5.5 4.5 6.4 4.5 7.5V17.5C4.5 18.6 5.4 19.5 6.5 19.5H16.5C17.6 19.5 18.5 18.6 18.5 17.5V12.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'search':
      return (
        <>
          <circle cx="10.75" cy="10.75" r="6.25" stroke="currentColor" strokeWidth={strokeWidth} />
          <path d="M15.5 15.5L19.75 19.75" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'filter':
      return (
        <path
          d="M4 5.5H20L14 12.75V18.25L10 19.75V12.75L4 5.5Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );

    case 'refresh':
      return (
        <>
          <path
            d="M19.25 12C19.25 16.01 16.01 19.25 12 19.25C9.24 19.25 6.84 17.71 5.61 15.45"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M4.75 12C4.75 7.99 7.99 4.75 12 4.75C14.76 4.75 17.16 6.29 18.39 8.55"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M15.25 8.75H19V5M8.75 15.25H5V19"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'download':
      return (
        <>
          <path d="M12 4.5V15.25M7.75 11.25L12 15.5L16.25 11.25" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.75 16.5V18.25C4.75 19.08 5.42 19.75 6.25 19.75H17.75C18.58 19.75 19.25 19.08 19.25 18.25V16.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'upload':
      return (
        <>
          <path d="M12 15.5V4.75M7.75 8.75L12 4.5L16.25 8.75" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.75 16.5V18.25C4.75 19.08 5.42 19.75 6.25 19.75H17.75C18.58 19.75 19.25 19.08 19.25 18.25V16.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'qr-code':
      return (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth={strokeWidth} />
          <rect x="14" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth={strokeWidth} />
          <rect x="4" y="14" width="6" height="6" rx="1" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M14.5 14.5H16.5M19.5 14.5V16.5M14.5 19.5H19.5V19.5M16.5 17H17.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'terminal':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M7.5 9.25L10.5 12L7.5 14.75M12.5 14.75H16.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'eye':
      return (
        <>
          <path
            d="M3 12C5.25 7.8 8.35 6 12 6C15.65 6 18.75 7.8 21 12C18.75 16.2 15.65 18 12 18C8.35 18 5.25 16.2 3 12Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth={strokeWidth} />
        </>
      );

    case 'eye-off':
      return (
        <>
          <path
            d="M9.8 6.32C10.51 6.11 11.24 6 12 6C15.65 6 18.75 7.8 21 12C20.06 13.75 18.92 15.13 17.6 16.12M6.4 7.88C5.08 8.87 3.94 10.25 3 12C5.25 16.2 8.35 18 12 18C12.95 18 13.87 17.85 14.74 17.56"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M4.25 4.25L19.75 19.75" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'file-text':
      return (
        <>
          <path
            d="M6.5 3.75H14L18.25 8V19.25C18.25 19.8 17.8 20.25 17.25 20.25H6.5C5.95 20.25 5.5 19.8 5.5 19.25V4.75C5.5 4.2 5.95 3.75 6.5 3.75Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path d="M14 3.75V8H18.25M8.75 12H15M8.75 15.5H13" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'log-out':
      return (
        <>
          <path
            d="M10.5 4.5H6.5C5.4 4.5 4.5 5.4 4.5 6.5V17.5C4.5 18.6 5.4 19.5 6.5 19.5H10.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M14.75 8.5L19.25 12L14.75 15.5M9.5 12H19"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case 'radio':
      return (
        <>
          <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <path
            d="M8.1 8.1C6.95 9.25 6.3 10.6 6.3 12C6.3 13.4 6.95 14.75 8.1 15.9M15.9 8.1C17.05 9.25 17.7 10.6 17.7 12C17.7 13.4 17.05 14.75 15.9 15.9"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M5.5 5.5C3.85 7.25 3 9.5 3 12C3 14.5 3.85 16.75 5.5 18.5M18.5 5.5C20.15 7.25 21 9.5 21 12C21 14.5 20.15 16.75 18.5 18.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      );

    case 'info':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} />
          <path d="M12 11.25V16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <circle cx="12" cy="8.25" r="0.9" fill="currentColor" />
        </>
      );

    case 'code':
      return (
        <>
          <path d="M8.25 8L4.25 12L8.25 16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.75 8L19.75 12L15.75 16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.5 6.5L10.5 17.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      );

    case 'shield':
      return (
        <path
          d="M12 3.5L19 6.5V11.5C19 15.8 16.05 19.35 12 20.5C7.95 19.35 5 15.8 5 11.5V6.5L12 3.5Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );

    case 'shield-check':
      return (
        <>
          <path
            d="M12 3.5L19 6.5V11.5C19 15.8 16.05 19.35 12 20.5C7.95 19.35 5 15.8 5 11.5V6.5L12 3.5Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M9 12.25L11 14.25L15.25 9.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
  }
}
