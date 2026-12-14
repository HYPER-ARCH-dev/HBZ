import React from 'react';
import { HBZOctagonIconName } from './hbzIconTypes';

export interface OctagonRenderProps {
  strokeWidth: number;
  disabled?: boolean;
  showAccent?: boolean;
  active?: boolean;
  uid?: string;
}

/**
 * HBZ SIGNATURE OCTAGON FAMILY
 * Selectively reserved for core Quantum Heisenberg protocol identities:
 * Protocol, Mining, Oracle, Epoch, and Settlement.
 * Styled with modern institutional DeFi sculpted depth and luminous HBZ accents.
 */
export function renderHBZOctagonIcon(
  name: HBZOctagonIconName,
  { strokeWidth, disabled, showAccent = true, active = false, uid = 'hbz' }: OctagonRenderProps
): React.ReactNode {
  const accentColor = disabled ? 'currentColor' : '#E81CFF';
  const accentOpacity = disabled ? 0.45 : 0.95;
  const activePaint = active && !disabled ? `url(#hbz-cyan-${uid})` : 'currentColor';

  switch (name) {
    case 'protocol':
      return (
        <>
          {/* Sculpted Octagonal Protocol Shell */}
          <polygon
            points="8.25,2.75 15.75,2.75 21.25,8.25 21.25,15.75 15.75,21.25 8.25,21.25 2.75,15.75 2.75,8.25"
            fill={activePaint}
            fillOpacity={active ? 0.22 : 0.14}
            stroke={activePaint}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Interlocked Quantum Rings */}
          <path
            d="M8 10.5C8.8 8.3 10.5 7.25 12 7.25C14.62 7.25 16.75 9.38 16.75 12C16.75 13.5 15.7 15.2 13.5 16"
            stroke={activePaint}
            strokeWidth={strokeWidth * 1.05}
            strokeLinecap="round"
            fill="none"
          />
          {/* Faceted Quantum Core */}
          <polygon
            points="12,8.5 15.5,12 12,15.5 8.5,12"
            fill={activePaint}
            fillOpacity={active ? 0.95 : 0.85}
          />
          {showAccent && (
            <circle cx="8" cy="14.75" r="1.4" fill={accentColor} fillOpacity={accentOpacity} />
          )}
        </>
      );

    case 'mining':
      return (
        <>
          {/* Modern Sculpted DeFi Mining Pickaxe Blade */}
          <path
            d="M6.25 6.85C9.45 3.85 14.35 3.65 18.25 6.45C19.85 7.6 20.85 9.25 21.15 11.15C21.28 11.95 20.42 12.45 19.72 11.95C17.85 10.6 15.75 9.75 13.6 9.55C11.45 9.35 9.3 9.95 7.35 11.25C6.65 11.72 5.75 11.15 5.9 10.32C6.02 9.1 6.12 7.95 6.25 6.85Z"
            fill={activePaint}
            fillOpacity={active ? 0.96 : 0.88}
            stroke={activePaint}
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
          {/* Sleek Forged Pickaxe Handle */}
          <path
            d="M14.35 9.65L4.85 19.15"
            stroke={activePaint}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* Collar Mount Accent */}
          <path
            d="M12.2 7.6L16.4 11.8"
            stroke={active && showAccent && !disabled ? `url(#hbz-prism-${uid})` : 'currentColor'}
            strokeWidth={2.1}
            strokeLinecap="round"
          />
          {/* Quantum Yield Spark Node */}
          {showAccent && (
            <path
              d="M18.25 14.25L18.95 16.05L20.75 16.75L18.95 17.45L18.25 19.25L17.55 17.45L15.75 16.75L17.55 16.05L18.25 14.25Z"
              fill={active ? accentColor : 'currentColor'}
              fillOpacity={active ? accentOpacity : 0.55}
            />
          )}
        </>
      );

    case 'oracle':
      return (
        <>
          {/* Octagonal Oracle Boundary */}
          <polygon
            points="8.25,3 15.75,3 21,8.25 21,15.75 15.75,21 8.25,21 3,15.75 3,8.25"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            fill="none"
          />
          {/* Aggregator Feed Signal & Tolerance Corridor */}
          <path
            d="M6.75 12.75L9.5 10L12.25 13.75L15.25 9.25L17.25 11.25"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {showAccent && (
            <circle cx="15.25" cy="9.25" r="1.15" fill={accentColor} fillOpacity={accentOpacity} />
          )}
        </>
      );

    case 'epoch':
      return (
        <>
          {/* Open Chamfered Octagon Cycle */}
          <path
            d="M15.25 3.25H15.75L21 8.5V15.5L15.75 20.75H8.25L3 15.5V8.5L8.25 3.25H11.75"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Commit -> Reveal -> Settle Vector Hand */}
          <path
            d="M12 7.5V12L15.25 14"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {showAccent && (
            <circle cx="12" cy="12" r="1.1" fill={accentColor} fillOpacity={accentOpacity} />
          )}
        </>
      );

    case 'settlement':
      return (
        <>
          {/* Octagonal Finality Seal */}
          <polygon
            points="8.5,2.75 15.5,2.75 21.25,8.5 21.25,15.5 15.5,21.25 8.5,21.25 2.75,15.5 2.75,8.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            fill="none"
          />
          {/* Atomic Verification Vector */}
          <path
            d="M8.75 12.25L11 14.5L15.75 9.25"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {showAccent && (
            <circle cx="15.75" cy="9.25" r="1.05" fill={accentColor} fillOpacity={accentOpacity} />
          )}
        </>
      );
  }
}
