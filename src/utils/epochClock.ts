import { useSyncExternalStore } from 'react';
import { PROTOCOL_CONSTANTS } from '../contracts/config';
import { EpochData, EpochPhase } from '../types/protocol';

const listeners = new Set<() => void>();
let currentNowSec = Math.floor(Date.now() / 1000);
let intervalId: number | null = null;
let visibilityBound = false;

function emitTick() {
  const next = Math.floor(Date.now() / 1000);
  if (next !== currentNowSec) {
    currentNowSec = next;
    listeners.forEach((cb) => cb());
  }
}

function handleVisibilityChange() {
  if (typeof document === 'undefined') return;
  if (document.hidden) {
    document.documentElement.classList.add('hbz-tab-hidden');
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  } else {
    document.documentElement.classList.remove('hbz-tab-hidden');
    emitTick();
    ensureClockRunning();
  }
}

function ensureClockRunning() {
  if (typeof window === 'undefined') return;
  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (document.hidden) {
      document.documentElement.classList.add('hbz-tab-hidden');
    }
  }
  if (listeners.size === 0) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  if (intervalId === null) {
    currentNowSec = Math.floor(Date.now() / 1000);
    intervalId = window.setInterval(emitTick, 1000);
  }
}

function subscribeEpochClock(callback: () => void): () => void {
  listeners.add(callback);
  ensureClockRunning();
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && intervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getEpochClockSnapshot(): number {
  return currentNowSec;
}

function getEpochClockServerSnapshot(): number {
  return currentNowSec;
}

/**
 * Isolated 1-second epoch clock hook using useSyncExternalStore.
 * Only components that explicitly subscribe re-render each second; pauses when tab is hidden.
 */
export function useEpochNowSeconds(): number {
  return useSyncExternalStore(
    subscribeEpochClock,
    getEpochClockSnapshot,
    getEpochClockServerSnapshot
  );
}

export function computeEpochRemainingSeconds(
  epochData: EpochData | null,
  epochPhase: EpochPhase,
  nowSec: number
): number {
  if (!epochData) return 0;
  const currentSec = BigInt(nowSec);
  if (epochPhase === 'COMMIT_PHASE') {
    return epochData.commitEndTime > currentSec ? Number(epochData.commitEndTime - currentSec) : 0;
  }
  if (epochPhase === 'REVEAL_PHASE') {
    return epochData.endTime > currentSec ? Number(epochData.endTime - currentSec) : 0;
  }
  if (epochPhase === 'READY_FOR_SETTLEMENT' && epochData.minerCount > 0) {
    const deadline = epochData.endTime + BigInt(PROTOCOL_CONSTANTS.SNAPSHOT_WINDOW_SECONDS);
    return deadline > currentSec ? Number(deadline - currentSec) : 0;
  }
  if (epochPhase === 'AWAITING_CANCELLATION_GRACE') {
    const graceEnd = epochData.endTime + BigInt(PROTOCOL_CONSTANTS.ORACLE_FAILURE_GRACE_SECONDS);
    return graceEnd > currentSec ? Number(graceEnd - currentSec) : 0;
  }
  return 0;
}

export function usePhaseRemainingSeconds(
  epochData: EpochData | null,
  epochPhase: EpochPhase
): number {
  const nowSec = useEpochNowSeconds();
  return computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
}
