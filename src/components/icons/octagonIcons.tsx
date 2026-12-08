import React from 'react';
import { HBZOctagonIconName } from './hbzIconTypes';

export interface OctagonRenderProps {
  strokeWidth: number;
  disabled?: boolean;
  showAccent?: boolean;
}

/**
 * HBZ SIGNATURE OCTAGON FAMILY
 * Selectively reserved for core Quantum Heisenberg protocol identities:
 * Protocol, Mining, Oracle, Epoch, and Settlement.
 * Constructed on a strict 24x24 geometric grid with uniform octagonal symmetry
 * and restrained selective HBZ magenta (#E81CFF) nodal accents.
 */
export function renderHBZOctagonIcon(
  name: HBZOctagonIconName,
  { strokeWidth, disabled, showAccent = true }: OctagonRenderProps
): React.ReactNode {
  const accentColor = disabled ? 'currentColor' : '#E81CFF';
  const accentOpacity = disabled ? 0.45 : 0.9;

  switch (name) {
    case 'protocol':
      return (
        <>
          {/* Outer HBZ Octagon Frame */}
          <polygon
            points="8.25,2.75 15.75,2.75 21.25,8.25 21.25,15.75 15.75,21.25 8.25,21.25 2.75,15.75 2.75,8.25"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            fill="none"
          />
          {/* Inner Quantum Convergence Orbit & Spherical Core */}
          <path
            d="M7.5 12C7.5 9.51 9.51 7.5 12 7.5C14.49 7.5 16.5 9.51 16.5 12C16.5 14.49 14.49 16.5 12 16.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="12"
            cy="12"
            r="2"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {showAccent && (
            <circle cx="8.5" cy="15.5" r="1.1" fill={accentColor} fillOpacity={accentOpacity} />
          )}
        </>
      );

    case 'mining':
      return (
        <>
          {/* Chamfered Octagonal Chamber */}
          <path
            d="M8.5 3H15.5L21 8.5V15.5L15.5 21H8.5L3 15.5V8.5L8.5 3Z"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            fill="none"
          />
          {/* Precision Prediction Crosshairs & Core Node */}
          <path
            d="M12 6.5V9M12 15V17.5M6.5 12H9M15 12H17.5"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <polygon
            points="12,9.25 14.75,12 12,14.75 9.25,12"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            fill="none"
          />
          {showAccent && (
            <circle cx="12" cy="12" r="1" fill={accentColor} fillOpacity={accentOpacity} />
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
