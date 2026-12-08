/**
 * Canonical formatting utilities for Quantum Heisenberg (HBZ)
 * Single authoritative source to prevent duplicate helper implementations.
 */

/**
 * Formats duration in seconds to MM:SS string
 */
export function formatCountdown(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Formats token wei amount to human-readable string with comma separators
 */
export function formatTokenAmount(
  wei: bigint,
  decimals = 18,
  maxFractionDigits = 0,
  isAvailable = true
): string {
  if (!isAvailable) return 'UNAVAILABLE';
  const divisor = 10n ** BigInt(decimals);
  const whole = wei / divisor;
  const remainder = wei % divisor;

  if (maxFractionDigits === 0 || remainder === 0n) {
    return Number(whole).toLocaleString('en-US');
  }

  const tokenFloat = Number(wei) / 10 ** decimals;
  return tokenFloat.toLocaleString('en-US', {
    maximumFractionDigits: maxFractionDigits,
  });
}

/**
 * Formats token wei amount with "HBZ" unit suffix or custom placeholder
 */
export function formatTokenText(
  wei: bigint,
  isAvailable = true,
  decimals = 18,
  maxFractionDigits = 0
): string {
  if (!isAvailable) return 'UNAVAILABLE';
  const formatted = formatTokenAmount(wei, decimals, maxFractionDigits, true);
  return `${formatted} HBZ`;
}
