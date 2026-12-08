export type HBZOctagonIconName =
  | 'protocol'
  | 'mining'
  | 'oracle'
  | 'epoch'
  | 'settlement';

export type HBZOutlineIconName =
  | 'overview'
  | 'rewards'
  | 'analytics'
  | 'wallet'
  | 'history'
  | 'leaderboard'
  | 'settings'
  | 'documentation'
  | 'vault'
  | 'lock'
  | 'unlock'
  | 'clock'
  | 'database'
  | 'activity'
  | 'coins'
  | 'trending-up'
  | 'trending-down'
  | 'check'
  | 'check-circle'
  | 'alert-circle'
  | 'alert-triangle'
  | 'close'
  | 'x-circle'
  | 'loader'
  | 'menu'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'arrow-right'
  | 'sort'
  | 'copy'
  | 'external-link'
  | 'search'
  | 'filter'
  | 'refresh'
  | 'download'
  | 'upload'
  | 'qr-code'
  | 'terminal'
  | 'eye'
  | 'eye-off'
  | 'file-text'
  | 'log-out'
  | 'radio'
  | 'info'
  | 'code'
  | 'shield'
  | 'shield-check';

export type HBZIconName = HBZOctagonIconName | HBZOutlineIconName;

export type HBZIconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

export const HBZ_ICON_SIZE_MAP: Record<Exclude<HBZIconSize, number>, number> = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
};
