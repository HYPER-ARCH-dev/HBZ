import React from 'react';
import {
  HBZIconName,
  HBZIconSize,
  HBZOctagonIconName,
  HBZ_ICON_SIZE_MAP,
} from './hbzIconTypes';
import { renderHBZOctagonIcon } from './octagonIcons';
import { renderHBZOutlineIcon } from './outlineIcons';

const OCTAGON_ICONS = new Set<HBZOctagonIconName>([
  'protocol',
  'mining',
  'oracle',
  'epoch',
  'settlement',
]);

export function isHBZOctagonIcon(name: HBZIconName): name is HBZOctagonIconName {
  return OCTAGON_ICONS.has(name as HBZOctagonIconName);
}

export interface HBZIconProps {
  name: HBZIconName;
  size?: HBZIconSize;
  color?: string;
  active?: boolean;
  disabled?: boolean;
  spin?: boolean;
  showAccent?: boolean;
  strokeWidth?: number;
  className?: string;
  label?: string;
}

export function HBZIcon({
  name,
  size = 'md',
  color,
  active = false,
  disabled = false,
  spin = false,
  showAccent = true,
  strokeWidth = 1.75,
  className = '',
  label,
}: HBZIconProps) {
  const pxSize = typeof size === 'number' ? size : HBZ_ICON_SIZE_MAP[size];

  const hasExplicitTextColor = /\btext-(?:\[[^\]]+\]|[a-z]+-\d+|white|black|current|inherit)/.test(
    className
  );

  const inlineColor = disabled
    ? '#8D9BB3'
    : color
    ? color
    : active && !hasExplicitTextColor
    ? '#32DDED'
    : undefined;

  const combinedClassName = [
    'inline-block shrink-0 transition-colors',
    disabled ? 'opacity-40 pointer-events-none' : '',
    spin ? 'animate-spin' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      width={pxSize}
      height={pxSize}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={inlineColor ? { color: inlineColor } : undefined}
      className={combinedClassName}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      {isHBZOctagonIcon(name)
        ? renderHBZOctagonIcon(name, { strokeWidth, disabled, showAccent })
        : renderHBZOutlineIcon(name, strokeWidth)}
    </svg>
  );
}
