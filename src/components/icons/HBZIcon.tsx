import { useId } from 'react';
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
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const pxSize = typeof size === 'number' ? size : HBZ_ICON_SIZE_MAP[size];

  const hasExplicitTextColor = /\btext-(?:\[[^\]]+\]|[a-z]+-\d+|white|black|current|inherit)/.test(
    className
  );

  const inlineColor = disabled
    ? '#8D9BB3'
    : color
    ? color
    : active && !hasExplicitTextColor
    ? '#35D6E8'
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
      <defs>
        <linearGradient id={`hbz-cyan-${uid}`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86F4FF" />
          <stop offset="52%" stopColor="#35D6E8" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id={`hbz-prism-${uid}`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E81CFF" />
          <stop offset="48%" stopColor="#6F85FF" />
          <stop offset="100%" stopColor="#35D6E8" />
        </linearGradient>
      </defs>
      {isHBZOctagonIcon(name)
        ? renderHBZOctagonIcon(name, { strokeWidth, disabled, showAccent, active, uid })
        : renderHBZOutlineIcon(name, strokeWidth, active, uid)}
    </svg>
  );
}
