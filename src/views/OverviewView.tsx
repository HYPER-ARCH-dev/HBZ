import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { BaseNetworkIcon, EthereumNetworkIcon, HBZIcon } from '../components/icons';
import heroReactorImg from '../assets/images/hbz_overview_hero_reactor_1796823233897.jpg';
import { OnChainProofBar } from '../components/OnChainProofBar';
import { HBZWithLogo } from '../components/QuantumUI';
import { LiveEpochCountdown, LiveWindowPercentText } from '../components/EpochClockWidgets';
import { PROTOCOL_CONSTANTS } from '../contracts/config';
import { useProtocol } from '../context/ProtocolContext';
import { useTheme } from '../context/ThemeContext';
import { useWallet } from '../context/WalletContext';
import { formatTokenAmount as formatTokenAmountCanonical } from '../utils/formatters';

interface OverviewViewProps {
  onNavigateToMining: () => void;
  onNavigateToProtocol: () => void;
  onNavigateToLeaderboard?: () => void;
  onNavigateToRewards?: () => void;
  onOpenNetworkSettings?: () => void;
}

type HeroReactorFocus = 'all' | 'core' | 'commit' | 'oracle' | 'settlement';

export function OverviewView({
  onNavigateToMining,
  onNavigateToProtocol,
  onNavigateToLeaderboard,
  onNavigateToRewards,
  onOpenNetworkSettings,
}: OverviewViewProps) {
  const {
    isLiveOnChain,
    totalSupply,
    epochDurationSeconds,
    currentEpoch,
    epochData,
    epochPhase,
    totalLockedStake,
    totalMiningMinted,
    miningReserveRemaining,
    historicalEpochs,
    liveSpotData,
    chainlinkData,
    userMinerData,
    userClaimableReward,
    userClaimableStake,
  } = useProtocol();

  const { isDark } = useTheme();
  const {
    chainId,
    selectedReadChainId,
    isConnected,
    isDeployed,
    isDemoMode,
    hbzBalance,
    openConnectModal,
  } = useWallet();

  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [reactorFocus, setReactorFocus] = useState<HeroReactorFocus>('all');
  const [selectedEpochId, setSelectedEpochId] = useState<number | null>(null);
  const [hoveredCorridorEpochId, setHoveredCorridorEpochId] = useState<number | null>(null);
  const [signalProbeActive, setSignalProbeActive] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const signalProbeXRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, []);

  const oracleFeedAvailable =
    chainlinkData?.status === 'verified' ||
    chainlinkData?.status === 'delayed' ||
    (liveSpotData?.status === 'live' && liveSpotData.price > 0);

  // Responsive Canvas Waveform Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = Math.max(1, canvas.parentElement?.clientWidth || 300);
    let height = 64;

    const applyCanvasScale = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, canvas.parentElement?.clientWidth || 300);
      height = 64;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    applyCanvasScale();
    let visible = true;
    let t = 0;

    const render = () => {
      t += 0.024;
      ctx.clearRect(0, 0, width, height);

      // Minimalist graticule lines
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 6; gx++) {
        const tickX = (width / 6) * gx;
        ctx.beginPath();
        ctx.moveTo(tickX, 4);
        ctx.lineTo(tickX, height - 4);
        ctx.stroke();
      }

      // Neutral center baseline
      ctx.beginPath();
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.1)';
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      if (!oracleFeedAvailable && !isLiveOnChain && !isDemoMode) {
        ctx.beginPath();
        ctx.strokeStyle = isDark ? 'rgba(141, 155, 179, 0.35)' : 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.moveTo(8, height / 2);
        ctx.lineTo(width - 8, height / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const isReveal = epochPhase === 'REVEAL_PHASE';
        const isSettling = epochPhase === 'READY_FOR_SETTLEMENT' || epochPhase === 'SETTLED';

        // Primary waveform trace (single crisp accent cyan)
        ctx.beginPath();
        ctx.strokeStyle = isDark ? '#35D6E8' : '#0284C7';
        ctx.lineWidth = 1.6;
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const amp = isSettling ? 9 : 14;
          const y =
            height / 2 +
            (Math.sin(x * 0.038 + t * (isSettling ? 0.7 : 1.1)) * amp +
              Math.cos(x * 0.076 - t * 0.8) * (isSettling ? 2 : 4)) *
              env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Subtle secondary wave
        ctx.beginPath();
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(15, 23, 42, 0.15)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const amp = isSettling ? 6 : 10;
          const y =
            height / 2 +
            (Math.sin(x * 0.03 - t * (isReveal ? 1.0 : 0.8)) * amp +
              Math.cos(x * 0.06 + t * 0.6) * 3) *
              env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Interactive probe marker
        const probeX = signalProbeXRef.current;
        if (probeX !== null && probeX >= 0 && probeX <= width) {
          const env = Math.sin((probeX / width) * Math.PI);
          const amp = isSettling ? 9 : 14;
          const probeY =
            height / 2 +
            (Math.sin(probeX * 0.038 + t * (isSettling ? 0.7 : 1.1)) * amp +
              Math.cos(probeX * 0.076 - t * 0.8) * (isSettling ? 2 : 4)) *
              env;

          ctx.beginPath();
          ctx.strokeStyle = isDark ? 'rgba(53, 214, 232, 0.5)' : 'rgba(2, 132, 199, 0.5)';
          ctx.setLineDash([2, 2]);
          ctx.moveTo(probeX, 2);
          ctx.lineTo(probeX, height - 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.fillStyle = isDark ? '#35D6E8' : '#0284C7';
          ctx.arc(probeX, probeY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion && visible && !document.hidden) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const handleResize = () => {
      applyCanvasScale();
      if (reducedMotion) render();
    };

    window.addEventListener('resize', handleResize);
    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [reducedMotion, epochData?.minerCount, epochPhase, oracleFeedAvailable, isLiveOnChain, isDemoMode, isDark]);

  const activeChainId = chainId ?? selectedReadChainId;
  const isAvailable = isLiveOnChain || isDemoMode;
  const formatTokenAmount = (wei: bigint) =>
    formatTokenAmountCanonical(wei, 18, 0, isAvailable);

  const chainlinkUsd = chainlinkData?.priceUsd ?? null;
  const spotUsd =
    liveSpotData && liveSpotData.status === 'live' && liveSpotData.price > 0
      ? liveSpotData.price
      : null;
  const referencePrice = chainlinkUsd ?? spotUsd;

  const corridorLower =
    referencePrice !== null && referencePrice > 0
      ? (referencePrice * 0.98).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;
  const corridorUpper =
    referencePrice !== null && referencePrice > 0
      ? (referencePrice * 1.02).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;

  const oracleSpreadPct =
    chainlinkUsd !== null && spotUsd !== null && chainlinkUsd > 0
      ? ((spotUsd - chainlinkUsd) / chainlinkUsd) * 100
      : 0;

  const reserveRatioPct =
    !isAvailable
      ? 0
      : Math.min(100, Math.max(0, ((Number(miningReserveRemaining) / 1e18) / 96_000_000) * 100));

  const minerCountReal = !isAvailable ? 0 : epochData?.minerCount || 0;
  const totalClaimableAmount = userClaimableReward + userClaimableStake;

  const recentSettlements = historicalEpochs.slice(0, 5);
  const inspectedEpoch =
    recentSettlements.find((ep) => ep.epochId === selectedEpochId) ??
    recentSettlements[0] ??
    null;

  const corridorEpochs = historicalEpochs.slice(0, 8).slice().reverse();
  const hoveredCorridorEpoch =
    hoveredCorridorEpochId !== null
      ? corridorEpochs.find((ep) => ep.epochId === hoveredCorridorEpochId) ?? null
      : null;

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-12">
      {/* ========================================================================
          1. TERMINAL HEADER: CLEAN, UNBOXED, INSTITUTIONAL ACTIONS
         ======================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 pb-2">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#475569] dark:text-[#8FA3C2]">
            <span className="flex items-center gap-1.5 font-medium text-[#0B1324] dark:text-[#F1F5FF]">
              <BaseNetworkIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Base L2</span>
            </span>
            <span className="text-slate-300 dark:text-[#1B2945]" aria-hidden="true">/</span>
            <span className="flex items-center gap-1.5">
              <EthereumNetworkIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Chainlink ETH/USD</span>
            </span>
            <span className="text-slate-300 dark:text-[#1B2945]" aria-hidden="true">·</span>
            <span className="font-semibold text-[#334155] dark:text-[#B8C7DE]">
              Epoch #{currentEpoch.toString()}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold font-heading tracking-tight text-[#0B1324] dark:text-[#F1F5FF]">
            HBZ Terminal Overview
          </h1>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateToMining}
            className="min-h-[44px] sm:min-h-[40px] px-5 py-2 rounded-lg bg-[#0284C7] dark:bg-[#35D6E8] hover:brightness-105 text-white dark:text-[#050B18] text-xs font-semibold tracking-wide transition-all duration-200 active:scale-[0.98] shadow-sm dark:shadow-[0_4px_18px_-4px_rgba(53,214,232,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] dark:focus-visible:ring-[#35D6E8] whitespace-nowrap shrink-0"
          >
            Mine Epoch #{currentEpoch.toString()}
          </button>

          {!isConnected && (
            <button
              type="button"
              onClick={openConnectModal}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] hover:bg-slate-100 dark:hover:bg-[#101B33] text-xs font-medium text-[#0B1324] dark:text-[#F1F5FF] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap shrink-0"
            >
              Connect Wallet
            </button>
          )}

          {totalClaimableAmount > 0n && onNavigateToRewards && (
            <button
              type="button"
              onClick={onNavigateToRewards}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg border border-[#0284C7] dark:border-[#35D6E8]/60 text-[#0284C7] dark:text-[#35D6E8] text-xs font-medium hover:bg-[#0284C7]/5 dark:hover:bg-[#35D6E8]/10 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap shrink-0"
            >
              Claim Rewards
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateToProtocol}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0B1324] dark:text-[#8FA3C2] dark:hover:text-[#F1F5FF] hover:bg-slate-100/80 dark:hover:bg-white/[0.04] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap shrink-0"
          >
            Tokenomics
          </button>
        </div>
      </div>

      {/* ========================================================================
          2. HIGH-IMPACT METRIC BAND (UNBOXED HAIRLINE GRID, NO REPETITIVE CARDS)
         ======================================================================== */}
      <div className="border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-[#1B2945] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.08)] dark:shadow-[0_18px_40px_-18px_rgba(2,6,16,0.75)]">
        {/* Metric 1: ETH/USD Oracle */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
            ETH/USD Oracle
          </span>
          <div className="text-2xl sm:text-3xl font-mono tabular-nums font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]">
            {referencePrice !== null
              ? `$${referencePrice.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : 'Unavailable'}
          </div>
          <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#8FA3C2]/80 truncate">
            {corridorLower && corridorUpper ? `±2% $${corridorLower}–$${corridorUpper}` : 'Chainlink V3'}
          </span>
        </div>

        {/* Metric 2: Epoch Window */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
              Epoch #{currentEpoch.toString()}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#8FA3C2]">
              <LiveWindowPercentText
                epochData={epochData}
                epochPhase={epochPhase}
                epochDurationSeconds={epochDurationSeconds}
                offline={!isAvailable}
                offlineText="--"
              />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-mono tabular-nums font-bold tracking-tight text-[#0284C7] dark:text-[#35D6E8]">
            <LiveEpochCountdown
              epochData={epochData}
              epochPhase={epochPhase}
              offline={!isAvailable}
            />
          </div>
          <span className="text-xs font-mono text-[#475569] dark:text-[#B8C7DE] truncate">
            {epochPhase.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Metric 3: Mining Reserve */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
            Mining Reserve
          </span>
          <div className="text-2xl sm:text-3xl font-mono tabular-nums font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]">
            {formatTokenAmount(miningReserveRemaining)}
          </div>
          <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#8FA3C2]/80">
            {reserveRatioPct.toFixed(1)}% of 96M Vault
          </span>
        </div>

        {/* Metric 4: Total Minted */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
            Total Minted
          </span>
          <div className="text-2xl sm:text-3xl font-mono tabular-nums font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]">
            {formatTokenAmount(totalSupply)}
          </div>
          <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#8FA3C2]/80">
            100,000,000 Hard Cap
          </span>
        </div>

        {/* Metric 5: Locked Stake */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5 sm:col-span-2 lg:col-span-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
            Locked Stake
          </span>
          <div className="text-2xl sm:text-3xl font-mono tabular-nums font-bold tracking-tight text-[#0B1324] dark:text-[#F1F5FF]">
            {formatTokenAmount(totalLockedStake)}
          </div>
          <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#8FA3C2]/80">
            {minerCountReal} Active Miners
          </span>
        </div>
      </div>

      {/* ========================================================================
          3. USER PROTOCOL POSITION (STREAMLINED STRIP WITH HAIRLINE DIVIDER)
         ======================================================================== */}
      <div className="border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] rounded-xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 flex-1 text-xs">
            {/* Position Item 1: Balance */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
                HBZ Balance
              </span>
              <span className="text-base sm:text-lg font-mono tabular-nums font-bold text-[#0B1324] dark:text-[#F1F5FF] block">
                {isConnected || isDemoMode ? hbzBalance : '--'}
              </span>
            </div>

            {/* Position Item 2: Locked Stake */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
                Epoch Stake
              </span>
              <span className="text-base sm:text-lg font-mono tabular-nums font-bold text-[#0284C7] dark:text-[#35D6E8] block">
                {userMinerData?.committed
                  ? (Number(userMinerData.stake) / 1e18).toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })
                  : '0'}
              </span>
            </div>

            {/* Position Item 3: Round Status */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
                Round Status
              </span>
              <span className="text-base sm:text-lg font-mono font-bold text-[#0B1324] dark:text-[#F1F5FF] block">
                {userMinerData?.revealed
                  ? 'Revealed'
                  : userMinerData?.committed
                  ? epochPhase === 'REVEAL_PHASE'
                    ? 'Pending Reveal'
                    : 'Committed'
                  : 'Idle'}
              </span>
            </div>

            {/* Position Item 4: Claimable */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
                Claimable Total
              </span>
              <span className="text-base sm:text-lg font-mono tabular-nums font-bold text-[#0B1324] dark:text-[#F1F5FF] block">
                {(Number(totalClaimableAmount) / 1e18).toLocaleString('en-US', {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-slate-200 dark:border-[#1B2945]">
            {userMinerData?.committed &&
            !userMinerData?.revealed &&
            epochPhase === 'REVEAL_PHASE' ? (
              <button
                type="button"
                onClick={onNavigateToMining}
                className="w-full md:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg bg-[#0284C7] dark:bg-[#35D6E8] hover:brightness-105 text-white dark:text-[#050B18] text-xs font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap"
              >
                Reveal Prediction
              </button>
            ) : totalClaimableAmount > 0n && onNavigateToRewards ? (
              <button
                type="button"
                onClick={onNavigateToRewards}
                className="w-full md:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg bg-[#0284C7] dark:bg-[#35D6E8] hover:brightness-105 text-white dark:text-[#050B18] text-xs font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap"
              >
                Claim Rewards
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateToMining}
                className="w-full md:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-[#1B2945] hover:bg-slate-100 dark:hover:bg-[#101B33] text-xs font-medium text-[#0B1324] dark:text-[#F1F5FF] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap"
              >
                Enter Round
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================
          4. WORKSTATION CORE: ORACLE CORRIDOR (LEFT) + 3D REACTOR (RIGHT)
         ======================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Oracle Telemetry & Participation Wave */}
        <div className="lg:col-span-7 space-y-6">
          {/* Oracle Deviation Corridor Panel */}
          <div className="border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1B2945]">
              <div className="space-y-0.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
                  Oracle Corridor
                </span>
                <span className="text-xs text-[#334155] dark:text-[#B8C7DE] font-mono">
                  Chainlink Snapshot ±2.00% Tolerance Band
                </span>
              </div>
              <div className="text-right font-mono tabular-nums text-xs">
                <span className="text-[#64748B] dark:text-[#8FA3C2] block">Spread</span>
                <span className="font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  {oracleSpreadPct >= 0 ? '+' : ''}{oracleSpreadPct.toFixed(2)}%
                </span>
              </div>
            </div>

            {/* Numeric Snapshot Row */}
            <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
              <div>
                <span className="text-[10px] text-[#64748B] dark:text-[#8FA3C2] uppercase block">Chainlink</span>
                <span className="font-bold text-[#0B1324] dark:text-[#F1F5FF] text-sm">
                  {chainlinkUsd !== null ? `$${chainlinkUsd.toFixed(2)}` : '--'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] dark:text-[#8FA3C2] uppercase block">Spot Price</span>
                <span className="font-bold text-[#0B1324] dark:text-[#F1F5FF] text-sm">
                  {spotUsd !== null ? `$${spotUsd.toFixed(2)}` : '--'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] dark:text-[#8FA3C2] uppercase block">Corridor</span>
                <span className="font-bold text-[#0284C7] dark:text-[#35D6E8] text-sm">
                  {corridorLower && corridorUpper ? `$${corridorLower}–${corridorUpper}` : '--'}
                </span>
              </div>
            </div>

            {/* Trajectory SVG */}
            {(() => {
              const bpsToY = (bps: number) => {
                const clamped = Math.max(-260, Math.min(260, bps));
                return 32 - (clamped / 200) * 18;
              };
              const liveSpreadBps = oracleSpreadPct * 100;
              const liveY = bpsToY(liveSpreadBps);

              const points = corridorEpochs.map((ep, idx) => {
                const denom = Math.max(1, ep.oracleSettlementPriceUsd);
                const signedBps = ((ep.averagePredictionUsd - ep.oracleSettlementPriceUsd) / denom) * 10000;
                const x =
                  corridorEpochs.length === 1
                    ? 180
                    : 36 + (idx / Math.max(1, corridorEpochs.length - 1)) * 268;
                return { ep, x, y: bpsToY(signedBps) };
              });

              const allLinePoints =
                points.length > 0
                  ? [...points.map((p) => ({ x: p.x, y: p.y })), { x: 324, y: liveY }]
                  : [
                      { x: 36, y: 32 },
                      { x: 180, y: 32 },
                      { x: 324, y: liveY },
                    ];

              const smoothPathD = allLinePoints.reduce((acc, pt, i, arr) => {
                if (i === 0) return `M ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                const prev = arr[i - 1];
                const midX = ((prev.x + pt.x) / 2).toFixed(1);
                return `${acc} C ${midX},${prev.y.toFixed(1)} ${midX},${pt.y.toFixed(1)} ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }, '');

              return (
                <div className="pt-2">
                  <svg
                    viewBox="0 0 340 68"
                    className="w-full h-[68px] overflow-visible"
                    role="img"
                    aria-label="Oracle Tolerance Corridor Chart"
                  >
                    {/* Tolerance bounds: y=14 (+2%), y=32 (0%), y=50 (-2%) */}
                    <line x1="28" y1="14" x2="332" y2="14" stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'} strokeDasharray="3 3" strokeWidth="1" />
                    <line x1="28" y1="32" x2="332" y2="32" stroke={isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)'} strokeWidth="1" />
                    <line x1="28" y1="50" x2="332" y2="50" stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'} strokeDasharray="3 3" strokeWidth="1" />

                    <text x="24" y="17" textAnchor="end" fill={isDark ? '#8D9BB3' : '#64748B'} fontSize="8" fontFamily="monospace">+2%</text>
                    <text x="24" y="35" textAnchor="end" fill={isDark ? '#8D9BB3' : '#64748B'} fontSize="8" fontFamily="monospace">0%</text>
                    <text x="24" y="53" textAnchor="end" fill={isDark ? '#8D9BB3' : '#64748B'} fontSize="8" fontFamily="monospace">-2%</text>

                    {/* Smooth Trajectory Curve */}
                    <path
                      d={smoothPathD}
                      fill="none"
                      stroke={isDark ? '#35D6E8' : '#0284C7'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {/* Epoch Data Points */}
                    {points.map(({ ep, x, y }) => {
                      const isSelected = inspectedEpoch?.epochId === ep.epochId;
                      const isHovered = hoveredCorridorEpochId === ep.epochId;
                      return (
                        <g
                          key={ep.epochId}
                          className="cursor-pointer"
                          onClick={() => setSelectedEpochId(ep.epochId)}
                          onMouseEnter={() => setHoveredCorridorEpochId(ep.epochId)}
                          onMouseLeave={() => setHoveredCorridorEpochId(null)}
                        >
                          <circle cx={x} cy={y} r="8" fill="transparent" />
                          <circle
                            cx={x}
                            cy={y}
                            r={isSelected || isHovered ? 4 : 2.5}
                            fill={isDark ? '#F1F5FF' : '#0B1324'}
                            stroke={isDark ? '#35D6E8' : '#0284C7'}
                            strokeWidth="1.5"
                          />
                        </g>
                      );
                    })}

                    {/* Live Node */}
                    <circle
                      cx="324"
                      cy={liveY}
                      r="3.5"
                      fill={isDark ? '#35D6E8' : '#0284C7'}
                    />
                  </svg>

                  {hoveredCorridorEpoch && (
                    <div className="text-[11px] font-mono text-[#475569] dark:text-[#8FA3C2] mt-2">
                      Epoch #{hoveredCorridorEpoch.epochId} · Settlement ${hoveredCorridorEpoch.oracleSettlementPriceUsd.toFixed(2)} · Deviation {hoveredCorridorEpoch.deltaBps} BPS
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Real-time Waveform Canvas */}
          <div className="border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
                Participation Waveform
              </span>
              <span className="font-mono text-[#334155] dark:text-[#B8C7DE]">
                {minerCountReal} Active Miners
              </span>
            </div>

            <div
              className="relative h-16 w-full rounded-lg bg-slate-50 dark:bg-[#050B18] border border-slate-200 dark:border-[#1B2945] overflow-hidden cursor-crosshair"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                signalProbeXRef.current = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                if (!signalProbeActive) setSignalProbeActive(true);
              }}
              onPointerLeave={() => {
                signalProbeXRef.current = null;
                setSignalProbeActive(false);
              }}
            >
              <canvas ref={canvasRef} className="w-full h-full block" />
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): 3D Reactor Hardware & Core Rules */}
        <div className="lg:col-span-5 flex flex-col justify-between border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] rounded-xl overflow-hidden">
          {/* Reactor Visual Stage */}
          <div className="relative aspect-[4/3] w-full bg-[#050B18] overflow-hidden">
            <img
              src={heroReactorImg}
              alt="HBZ Quantum Architecture Reactor"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center select-none contrast-[1.05]"
            />

            {/* Precision corner reticles */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-10">
              <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#0284C7]/45 dark:border-[#35D6E8]/45" />
              <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#E81CFF]/40 dark:border-[#E81CFF]/45" />
              <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#E81CFF]/40 dark:border-[#E81CFF]/45" />
              <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#0284C7]/45 dark:border-[#35D6E8]/45" />
            </div>

            {/* Minimalist Focal Buttons */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-[#050B18]/88 backdrop-blur-md p-1 rounded-lg border border-[#1B2945] text-[10px] font-mono">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'core', label: 'Core' },
                  { id: 'commit', label: 'Commit' },
                  { id: 'oracle', label: 'Oracle' },
                  { id: 'settlement', label: 'Settle' },
                ] as Array<{ id: HeroReactorFocus; label: string }>
              ).map((f) => {
                const active = reactorFocus === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReactorFocus(f.id)}
                    className={`min-h-[30px] px-2.5 py-1 rounded transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                      active
                        ? 'bg-[#35D6E8] text-[#050B18] font-bold shadow-[0_0_10px_rgba(53,214,232,0.35)]'
                        : 'text-[#8FA3C2] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minimalist Protocol Constants Strip */}
          <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-[#1B2945] space-y-3 text-xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
              Epoch Distribution Model
            </span>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 font-mono tabular-nums text-[#334155] dark:text-[#B8C7DE]">
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#8FA3C2]">Top 3 Miners</span>
                <span className="font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  {PROTOCOL_CONSTANTS.TOP_THREE_POOL_BPS / 100}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#8FA3C2]">Ranks 4–10</span>
                <span className="font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  {PROTOCOL_CONSTANTS.OTHER_POOL_BPS / 100}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#8FA3C2]">Keeper Settlement</span>
                <span className="font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  {PROTOCOL_CONSTANTS.KEEPER_REWARD_BPS / 100}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#8FA3C2]">Fairness Pool</span>
                <span className="font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  {PROTOCOL_CONSTANTS.FAIRNESS_REWARD_BPS / 100}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================
          5. SETTLEMENT SEQUENCE (HIGH-DENSITY DATA TABLE, ZERO PILL BADGES)
         ======================================================================== */}
      <div className="border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1B2945] flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] font-semibold">
            Settlement Sequence
          </span>
          {onNavigateToLeaderboard && (
            <button
              type="button"
              onClick={onNavigateToLeaderboard}
              className="min-h-[34px] px-2.5 py-1 rounded-md text-xs font-mono text-[#0284C7] dark:text-[#35D6E8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] transition-colors"
            >
              Full Ledger →
            </button>
          )}
        </div>

        {recentSettlements.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-[#64748B] dark:text-[#8FA3C2]">
            No settled epochs recorded yet. Rounds populate automatically upon settlement.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1B2945] text-[#64748B] dark:text-[#8FA3C2] font-mono text-[11px]">
                  <th className="py-3 px-5 font-medium">Epoch</th>
                  <th className="py-3 px-4 font-medium">Oracle Price</th>
                  <th className="py-3 px-4 font-medium">Consensus</th>
                  <th className="py-3 px-4 font-medium">Deviation</th>
                  <th className="py-3 px-4 font-medium">Minted Reward</th>
                  <th className="py-3 px-5 font-medium text-right">Tolerance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#1B2945]/80 font-mono tabular-nums">
                {recentSettlements.map((ep) => {
                  const isSelected = inspectedEpoch?.epochId === ep.epochId;
                  return (
                    <tr
                      key={ep.epochId}
                      onClick={() => setSelectedEpochId(ep.epochId)}
                      className={`cursor-pointer transition-colors duration-200 ${
                        isSelected
                          ? 'bg-sky-50/70 dark:bg-[#35D6E8]/[0.08]'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="py-3 px-5 font-semibold text-[#0284C7] dark:text-[#35D6E8]">
                        #{ep.epochId}
                      </td>
                      <td className="py-3 px-4 text-[#0B1324] dark:text-[#F1F5FF]">
                        ${ep.oracleSettlementPriceUsd.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-[#475569] dark:text-[#8FA3C2]">
                        ${ep.averagePredictionUsd.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-[#0B1324] dark:text-[#F1F5FF]">
                        {ep.deltaBps} BPS
                      </td>
                      <td className="py-3 px-4 text-[#0B1324] dark:text-[#F1F5FF]">
                        {ep.mintedHbz.toLocaleString()} HBZ
                      </td>
                      <td className="py-3 px-5 text-right font-medium text-[#0B1324] dark:text-[#F1F5FF]">
                        {ep.within2PercentThreshold ? '±2% Verified' : 'Outside Band'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================
          6. ON-CHAIN PROOF REGISTRY
         ======================================================================== */}
      <OnChainProofBar onOpenNetworkConfig={onOpenNetworkSettings} compact />
    </div>
  );
}
