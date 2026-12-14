import { EpochData, EpochPhase } from '../types/protocol';
import { useTheme } from '../context/ThemeContext';
import { computeEpochRemainingSeconds, useEpochNowSeconds } from '../utils/epochClock';
import { formatCountdown } from '../utils/formatters';

function computeActiveWindowProgress(
  epochData: EpochData | null,
  epochPhase: EpochPhase,
  epochDurationSeconds: number,
  remainingSeconds: number,
  offline: boolean,
  minPct = 0
): number {
  if (offline || !epochData) return 0;
  if (epochPhase === 'SETTLED') return 100;

  const commitWindowSec =
    epochData.commitEndTime > epochData.startTime
      ? Number(epochData.commitEndTime - epochData.startTime)
      : Math.max(1, Math.floor(epochDurationSeconds / 2));
  const revealWindowSec =
    epochData.endTime > epochData.commitEndTime
      ? Number(epochData.endTime - epochData.commitEndTime)
      : Math.max(1, Math.floor(epochDurationSeconds / 2));

  let pct = 100;
  if (epochPhase === 'COMMIT_PHASE') {
    pct = ((commitWindowSec - Math.min(commitWindowSec, remainingSeconds)) / Math.max(1, commitWindowSec)) * 100;
  } else if (epochPhase === 'REVEAL_PHASE') {
    pct = ((revealWindowSec - Math.min(revealWindowSec, remainingSeconds)) / Math.max(1, revealWindowSec)) * 100;
  } else if (epochPhase === 'READY_FOR_SETTLEMENT') {
    pct = (epochData.minerCount || 0) === 0 ? 100 : ((3600 - Math.min(3600, remainingSeconds)) / 3600) * 100;
  } else if (epochPhase === 'AWAITING_CANCELLATION_GRACE') {
    pct = ((3600 - Math.min(3600, remainingSeconds)) / 3600) * 100;
  }

  return Math.min(100, Math.max(minPct, pct));
}

export function LiveEpochCountdown({
  epochData,
  epochPhase,
  offline = false,
  unavailableLabel = '--:--',
  prefix = '',
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  offline?: boolean;
  unavailableLabel?: string;
  prefix?: string;
}) {
  const nowSec = useEpochNowSeconds();
  if (offline) return <>{unavailableLabel}</>;
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  return <>{prefix}{formatCountdown(remaining)}</>;
}

export function LiveWindowPercentText({
  epochData,
  epochPhase,
  epochDurationSeconds,
  offline = false,
  minPct = 0,
  suffix = '',
  offlineText = '--',
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  epochDurationSeconds: number;
  offline?: boolean;
  minPct?: number;
  suffix?: string;
  offlineText?: string;
}) {
  const nowSec = useEpochNowSeconds();
  if (offline) return <>{offlineText}</>;
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  const pct = computeActiveWindowProgress(epochData, epochPhase, epochDurationSeconds, remaining, offline, minPct);
  return <>{Math.round(pct)}%{suffix}</>;
}

export function LiveWindowProgressBar({
  epochData,
  epochPhase,
  epochDurationSeconds,
  offline = false,
  minPct = 4,
  barColor,
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  epochDurationSeconds: number;
  offline?: boolean;
  minPct?: number;
  barColor: string;
}) {
  const nowSec = useEpochNowSeconds();
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  const pct = offline
    ? 0
    : Math.max(minPct, computeActiveWindowProgress(epochData, epochPhase, epochDurationSeconds, remaining, offline, 0));

  return (
    <div
      className="h-full rounded-full transition-all duration-500"
      style={{
        width: `${pct}%`,
        backgroundColor: barColor,
      }}
    />
  );
}

export function LiveEpochGaugeRing({
  epochData,
  epochPhase,
  epochDurationSeconds,
  offline = false,
  phaseAccentHex,
  currentPhaseIdx,
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  epochDurationSeconds: number;
  offline?: boolean;
  phaseAccentHex: string;
  currentPhaseIdx: number;
}) {
  const { isDark } = useTheme();
  const nowSec = useEpochNowSeconds();
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  const activeWindowProgressPct = computeActiveWindowProgress(
    epochData,
    epochPhase,
    epochDurationSeconds,
    remaining,
    offline,
    0
  );

  const phaseProgressPct = (() => {
    if (offline) return 0;
    if (epochPhase === 'SETTLED') return 100;
    if (epochPhase === 'COMMIT_PHASE') return (activeWindowProgressPct / 100) * 33.33;
    if (epochPhase === 'REVEAL_PHASE') return 33.33 + (activeWindowProgressPct / 100) * 33.33;
    if (epochPhase === 'READY_FOR_SETTLEMENT') return 66.66 + (activeWindowProgressPct / 100) * 33.34;
    if (epochPhase === 'AWAITING_CANCELLATION_GRACE' || epochPhase === 'CANCELLABLE') return 92;
    if (epochPhase === 'CANCELLED') return 100;
    return ((currentPhaseIdx + 1) / 3) * 100;
  })();

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (phaseProgressPct / 100) * ringCircumference;

  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r="28.5"
          fill="none"
          stroke={isDark ? 'rgba(148,178,224,0.12)' : 'rgba(51,65,85,0.16)'}
          strokeWidth="1"
          strokeDasharray="16 3.9"
        />
        <g className="-rotate-90 origin-center">
          <circle
            cx="32"
            cy="32"
            r={ringRadius}
            fill="none"
            stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.12)'}
            strokeWidth="4"
          />
          <circle
            cx="32"
            cy="32"
            r={ringRadius}
            fill="none"
            stroke={phaseAccentHex}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            className="transition-all duration-500"
          />
        </g>
      </svg>
      <span className="absolute text-[10px] font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF]">
        {Math.round(offline ? 0 : phaseProgressPct)}%
      </span>
    </div>
  );
}

export function LiveRoundEngineRing({
  epochData,
  epochPhase,
  epochDurationSeconds,
  offline = false,
  phaseAccentHex,
  dotRadius = 4,
  dotOpacity = 0.85,
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  epochDurationSeconds: number;
  offline?: boolean;
  phaseAccentHex: string;
  dotRadius?: number;
  dotOpacity?: number;
}) {
  const { isDark } = useTheme();
  const nowSec = useEpochNowSeconds();
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  const activeWindowProgressPct = computeActiveWindowProgress(
    epochData,
    epochPhase,
    epochDurationSeconds,
    remaining,
    offline,
    0
  );

  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle
        cx="22"
        cy="22"
        r="18"
        fill="none"
        stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.12)'}
        strokeWidth="3"
      />
      <g className="-rotate-90 origin-center">
        <circle
          cx="22"
          cy="22"
          r="18"
          fill="none"
          stroke={phaseAccentHex}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={113.1}
          strokeDashoffset={113.1 - ((offline ? 0 : activeWindowProgressPct) / 100) * 113.1}
          className="transition-all duration-500"
        />
      </g>
      <circle cx="22" cy="22" r={dotRadius} fill={phaseAccentHex} opacity={dotOpacity} />
    </svg>
  );
}

export function LiveEpochStepBars({
  epochData,
  epochPhase,
  epochDurationSeconds,
  offline = false,
  currentPhaseIdx,
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  epochDurationSeconds: number;
  offline?: boolean;
  currentPhaseIdx: number;
}) {
  const nowSec = useEpochNowSeconds();
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  const activeWindowProgressPct = computeActiveWindowProgress(
    epochData,
    epochPhase,
    epochDurationSeconds,
    remaining,
    offline,
    0
  );

  const steps = [
    { id: 'COMMIT_PHASE', label: '01. Commit', desc: 'Hash Lock' },
    { id: 'REVEAL_PHASE', label: '02. Reveal', desc: 'Salt Proof' },
    { id: 'READY_FOR_SETTLEMENT', label: '03. Settle', desc: 'Oracle Snapshot' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {steps.map((step, idx) => {
        const isActive = epochPhase === step.id;
        const isDone = epochPhase === 'SETTLED' || currentPhaseIdx > idx;
        const fillWidth = isDone
          ? '100%'
          : isActive
          ? `${Math.max(6, Math.round(activeWindowProgressPct))}%`
          : '0%';
        return (
          <div key={step.id} className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isDone
                    ? 'bg-[#059669] dark:bg-[#34D399]'
                    : isActive
                    ? step.id === 'REVEAL_PHASE'
                      ? 'bg-gradient-to-r from-[#C026D3] to-[#3545FF] dark:from-[#E81CFF] dark:to-[#3545FF]'
                      : step.id === 'READY_FOR_SETTLEMENT'
                      ? 'bg-gradient-to-r from-[#059669] to-[#0284C7] dark:from-[#34D399] dark:to-[#35D6E8]'
                      : 'bg-gradient-to-r from-[#3730A3] to-[#0284C7] dark:from-[#6F85FF] dark:to-[#35D6E8]'
                    : ''
                }`}
                style={{ width: fillWidth }}
              />
            </div>
            <span
              className={`block font-mono-num text-[11px] ${
                isActive
                  ? 'text-[#0B1324] dark:text-[#F1F5FF] font-semibold'
                  : isDone
                  ? 'text-[#047857] dark:text-[#34D399] font-medium'
                  : 'text-[#475569] dark:text-[#8D9BB3]'
              }`}
            >
              {step.label}
            </span>
            <span className="block text-[10px] text-[#475569] dark:text-[#8D9BB3]/80 font-mono-num">
              {step.desc}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function LiveMiningSegmentTrack({
  epochData,
  epochPhase,
  epochDurationSeconds,
  phases,
  currentPhaseIndex,
}: {
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  epochDurationSeconds: number;
  phases: Array<{ id: string }>;
  currentPhaseIndex: number;
}) {
  const nowSec = useEpochNowSeconds();
  const remaining = computeEpochRemainingSeconds(epochData, epochPhase, nowSec);
  const activeWindowProgressPct = computeActiveWindowProgress(
    epochData,
    epochPhase,
    epochDurationSeconds,
    remaining,
    false,
    4
  );

  const getSegmentFill = (idx: number) => {
    if (epochPhase === 'SETTLED') return 100;
    if (currentPhaseIndex > idx) return 100;
    if (currentPhaseIndex === idx) return activeWindowProgressPct;
    return 0;
  };

  return (
    <div className="grid grid-cols-3 gap-1.5">
      {phases.map((p, idx) => {
        const fill = getSegmentFill(idx);
        const isDone = fill >= 100 && (currentPhaseIndex > idx || epochPhase === 'SETTLED');
        const barColor = isDone
          ? 'bg-[#059669] dark:bg-[#34D399]'
          : p.id === 'COMMIT_PHASE'
          ? 'bg-gradient-to-r from-[#C026D3] to-[#9333EA] dark:from-[#E81CFF] dark:to-[#BD00CC]'
          : p.id === 'REVEAL_PHASE'
          ? 'bg-gradient-to-r from-[#3545FF] to-[#4F46E5] dark:from-[#3545FF] dark:to-[#6F85FF]'
          : 'bg-gradient-to-r from-[#0284C7] to-[#059669] dark:from-[#35D6E8] dark:to-[#34D399]';
        return (
          <div
            key={p.id}
            className="h-1.5 bg-slate-200 dark:bg-[#050914] rounded-full overflow-hidden border border-slate-300/70 dark:border-white/[0.06]"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${fill}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}
