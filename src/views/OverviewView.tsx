import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { HBZIcon } from '../components/icons';
import { HBZ_BRAND_LOGO_SRC } from '../components/icons/HBZBrandMark';
import {
  QuantumCoreScene,
  QuantumInspectionFocus,
  QuantumProtocolVisualState,
} from '../components/QuantumCoreScene';
import { OnChainProofBar } from '../components/OnChainProofBar';
import { HBZWithLogo, QuantumStatusIndicator } from '../components/QuantumUI';
import {
  LiveEpochCountdown,
  LiveEpochGaugeRing,
  LiveEpochStepBars,
  LiveRoundEngineRing,
  LiveWindowPercentText,
  LiveWindowProgressBar,
} from '../components/EpochClockWidgets';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';
import {
  formatTokenAmount as formatTokenAmountCanonical,
  formatTokenText as formatTokenTextCanonical,
} from '../utils/formatters';

interface OverviewViewProps {
  onNavigateToMining: () => void;
  onNavigateToProtocol: () => void;
  onNavigateToLeaderboard?: () => void;
  onNavigateToRewards?: () => void;
  onOpenNetworkSettings?: () => void;
}

export function OverviewView({
  onNavigateToMining,
  onNavigateToProtocol,
  onNavigateToLeaderboard,
  onNavigateToRewards,
  onOpenNetworkSettings,
}: OverviewViewProps) {
  const {
    isLiveOnChain,
    onChainError,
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

  const {
    chainId,
    selectedReadChainId,
    isConnected,
    isDeployed,
    isDemoMode,
    hbzBalance,
    openConnectModal,
  } = useWallet();

  const commandModuleRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef<number>(0.08);
  const signalProbeXRef = useRef<number | null>(null);
  const protocolStateRef = useRef<QuantumProtocolVisualState>({
    epochPhase,
    minerCount: epochData?.minerCount || 0,
    isLiveOnChain,
  });

  type ControlModuleId = 'command' | 'telemetry' | 'oracle' | 'epoch' | 'settlement' | 'analytics';
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [inspectionFocus, setInspectionFocus] = useState<QuantumInspectionFocus>(null);
  const [activeModule, setActiveModule] = useState<ControlModuleId | null>(null);
  const [signalProbeActive, setSignalProbeActive] = useState<boolean>(false);
  const [selectedEpochId, setSelectedEpochId] = useState<number | null>(null);

  const oracleFeedAvailable =
    chainlinkData?.status === 'verified' ||
    chainlinkData?.status === 'delayed' ||
    (liveSpotData?.status === 'live' && liveSpotData.price > 0);

  // Sync live protocol state into ref for zero-rerender 3D WebGL shader feedback
  useEffect(() => {
    protocolStateRef.current = {
      epochPhase,
      minerCount: epochData?.minerCount || 0,
      isLiveOnChain,
      oracleAvailable: oracleFeedAvailable,
      isDemoMode,
    };
  }, [epochPhase, epochData?.minerCount, isLiveOnChain, oracleFeedAvailable, isDemoMode]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, []);

  // Sync scroll position smoothly into 3D Reactor scrollProgressRef (zero React rerenders)
  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) return;
    const syncScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = 0.06 + ratio * 0.86;
    };
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    return () => window.removeEventListener('scroll', syncScroll);
  }, [reducedMotion]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Dual-harmonic Quantum Interferometer & Probability Wave Visualization (HiDPI + ResizeObserver)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = Math.max(1, canvas.parentElement?.clientWidth || 300);
    let height = 76;
    const applyCanvasScale = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, canvas.parentElement?.clientWidth || 300);
      height = 76;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applyCanvasScale();
    let visible = true;

    const minerCount = epochData?.minerCount || 0;
    const activeNodes = Math.max(4, Math.min(10, Math.round(minerCount / 3) + 4));

    let t = 0;
    const render = () => {
      t += 0.022;
      ctx.clearRect(0, 0, width, height);

      // Subtle spatial calibration graticule
      ctx.strokeStyle = 'rgba(148, 178, 224, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 8; gx++) {
        const tickX = (width / 8) * gx;
        ctx.beginPath();
        ctx.moveTo(tickX, 6);
        ctx.lineTo(tickX, height - 6);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(148, 178, 224, 0.04)';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.26);
      ctx.lineTo(width, height * 0.26);
      ctx.moveTo(0, height * 0.74);
      ctx.lineTo(width, height * 0.74);
      ctx.stroke();

      // Baseline axis
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1;
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      if (!oracleFeedAvailable && !isLiveOnChain && !isDemoMode) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(141, 155, 179, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.moveTo(12, height / 2);
        ctx.lineTo(width - 12, height / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const isReveal = epochPhase === 'REVEAL_PHASE';
        const isSettling = epochPhase === 'READY_FOR_SETTLEMENT' || epochPhase === 'SETTLED';
        const isWarning = epochPhase === 'AWAITING_CANCELLATION_GRACE' || epochPhase === 'CANCELLABLE';
        const primaryColor = isSettling
          ? 'rgba(52, 211, 153, 0.88)'
          : isWarning
          ? 'rgba(251, 191, 36, 0.88)'
          : 'rgba(50, 221, 237, 0.9)';
        const secondaryAlpha = isReveal ? 0.62 : isSettling ? 0.24 : 0.38;

        const grad = ctx.createLinearGradient(0, 8, 0, height - 4);
        grad.addColorStop(
          0,
          isSettling
            ? 'rgba(52, 211, 153, 0.16)'
            : isReveal
            ? 'rgba(236, 0, 255, 0.14)'
            : 'rgba(50, 221, 237, 0.14)'
        );
        grad.addColorStop(1, 'rgba(5, 9, 20, 0)');

        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const ampB = isSettling ? 10 : 14;
          const y =
            height / 2 +
            (Math.sin(x * 0.036 + t * (isSettling ? 0.65 : 1.0)) * ampB +
              Math.cos(x * 0.072 - t * 0.75) * (isSettling ? 2.2 : 4.5)) *
              env;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Secondary harmonic trace (HBZ Magenta #EC00FF)
        ctx.beginPath();
        ctx.strokeStyle = `rgba(236, 0, 255, ${secondaryAlpha})`;
        ctx.lineWidth = isReveal ? 1.4 : 1.1;
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const ampA = isSettling ? 7.5 : 11.5;
          const y =
            height / 2 +
            (Math.sin(x * 0.028 - t * (isReveal ? 1.1 : 0.85)) * ampA +
              Math.cos(x * 0.056 + t * 0.65) * 3.8) *
              env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Primary resonance trace
        ctx.beginPath();
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 1.75;
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const ampB = isSettling ? 10 : 14;
          const y =
            height / 2 +
            (Math.sin(x * 0.036 + t * (isSettling ? 0.65 : 1.0)) * ampB +
              Math.cos(x * 0.072 - t * 0.75) * (isSettling ? 2.2 : 4.5)) *
              env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Miner Participation Nodes
        for (let n = 1; n <= activeNodes; n++) {
          const x = (width / (activeNodes + 1)) * n;
          const env = Math.sin((x / width) * Math.PI);
          const ampB = isSettling ? 10 : 14;
          const y =
            height / 2 +
            (Math.sin(x * 0.036 + t * (isSettling ? 0.65 : 1.0)) * ampB +
              Math.cos(x * 0.072 - t * 0.75) * (isSettling ? 2.2 : 4.5)) *
              env;
          ctx.beginPath();
          ctx.fillStyle = isSettling
            ? 'rgba(52, 211, 153, 0.94)'
            : n % 2 === 0 && isReveal
            ? 'rgba(236, 0, 255, 0.9)'
            : 'rgba(50, 221, 237, 0.94)';
          ctx.arc(x, y, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Interactive Pointer Crosshair Probe
        const probeX = signalProbeXRef.current;
        if (probeX !== null && probeX >= 0 && probeX <= width) {
          const env = Math.sin((probeX / width) * Math.PI);
          const ampB = isSettling ? 10 : 14;
          const probeY =
            height / 2 +
            (Math.sin(probeX * 0.036 + t * (isSettling ? 0.65 : 1.0)) * ampB +
              Math.cos(probeX * 0.072 - t * 0.75) * (isSettling ? 2.2 : 4.5)) *
              env;

          ctx.beginPath();
          ctx.strokeStyle = 'rgba(50, 221, 237, 0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.moveTo(probeX, 4);
          ctx.lineTo(probeX, height - 4);
          ctx.moveTo(0, probeY);
          ctx.lineTo(width, probeY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.fillStyle = '#32DDED';
          ctx.strokeStyle = '#050914';
          ctx.lineWidth = 1.5;
          ctx.arc(probeX, probeY, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      if (!reducedMotion && visible && !document.hidden) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const obs = new IntersectionObserver(
      (entries) => {
        const nowVis = entries[0]?.isIntersecting ?? true;
        if (nowVis && !visible && !reducedMotion && !document.hidden) {
          visible = true;
          animationFrameId = requestAnimationFrame(render);
        } else {
          visible = nowVis;
        }
      },
      { threshold: 0.05 }
    );
    obs.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(animationFrameId);
      } else if (visible && !reducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    render();

    const handleResize = () => {
      applyCanvasScale();
      if (reducedMotion) render();
    };
    const resizeObs =
      typeof ResizeObserver !== 'undefined' && canvas.parentElement
        ? new ResizeObserver(handleResize)
        : null;
    if (resizeObs && canvas.parentElement) {
      resizeObs.observe(canvas.parentElement);
    }
    window.addEventListener('resize', handleResize);
    return () => {
      obs.disconnect();
      resizeObs?.disconnect();
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [reducedMotion, epochData?.minerCount, epochPhase, oracleFeedAvailable, isLiveOnChain, isDemoMode]);

  const protocolSource: 'ON-CHAIN' | 'DEMO' | 'UNAVAILABLE' = isLiveOnChain
    ? 'ON-CHAIN'
    : isDemoMode
    ? 'DEMO'
    : 'UNAVAILABLE';

  const sourceTextColor = (
    src: 'ON-CHAIN' | 'STALE' | 'OFF-CHAIN SERVICE' | 'DEMO' | 'UNAVAILABLE'
  ) => {
    if (src === 'ON-CHAIN') return 'text-[#34D399]';
    if (src === 'STALE') return 'text-[#FBBF24]';
    if (src === 'OFF-CHAIN SERVICE') return 'text-[#32DDED]';
    if (src === 'DEMO') return 'text-[#FBBF24]';
    return 'text-[#8D9BB3]';
  };

  const isAvailable = protocolSource !== 'UNAVAILABLE';
  const formatTokenAmount = (wei: bigint) =>
    formatTokenAmountCanonical(wei, 18, 0, isAvailable);

  const formatTokenText = (wei: bigint) =>
    formatTokenTextCanonical(wei, isAvailable, 18, 0);

  const phaseOrder = ['COMMIT_PHASE', 'REVEAL_PHASE', 'READY_FOR_SETTLEMENT'];
  const currentPhaseIdx = Math.max(0, phaseOrder.indexOf(epochPhase));

  const phaseAccentHex =
    protocolSource === 'UNAVAILABLE'
      ? '#8D9BB3'
      : epochPhase === 'COMMIT_PHASE'
      ? '#32DDED'
      : epochPhase === 'REVEAL_PHASE'
      ? '#EC00FF'
      : epochPhase === 'READY_FOR_SETTLEMENT' || epochPhase === 'SETTLED'
      ? '#34D399'
      : epochPhase === 'CANCELLED'
      ? '#FB7185'
      : '#FBBF24';

  const chainlinkUsd = chainlinkData?.priceUsd ?? null;
  const chainlinkIsStale = chainlinkData?.status === 'delayed';
  const spotUsd =
    liveSpotData && liveSpotData.status === 'live' && liveSpotData.price > 0
      ? liveSpotData.price
      : null;
  const corridorReference = chainlinkUsd ?? spotUsd;
  const corridorSource: 'ON-CHAIN' | 'STALE' | 'OFF-CHAIN SERVICE' | 'UNAVAILABLE' =
    chainlinkData?.status === 'verified'
      ? 'ON-CHAIN'
      : chainlinkData?.status === 'delayed'
      ? 'STALE'
      : spotUsd !== null
      ? 'OFF-CHAIN SERVICE'
      : 'UNAVAILABLE';
  const corridorLower =
    corridorReference !== null && corridorReference > 0
      ? (corridorReference * 0.98).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;
  const corridorUpper =
    corridorReference !== null && corridorReference > 0
      ? (corridorReference * 1.02).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;

  const oracleSpreadPct =
    chainlinkUsd !== null && spotUsd !== null && chainlinkUsd > 0
      ? ((spotUsd - chainlinkUsd) / chainlinkUsd) * 100
      : 0;
  const oracleMarkerLeft = Math.min(92, Math.max(8, ((oracleSpreadPct + 2) / 4) * 100));

  const chainlinkUpdatedAgeLabel = (() => {
    if (!chainlinkData?.updatedAt) return null;
    const ageSec = Math.max(0, Math.floor((Date.now() - chainlinkData.updatedAt) / 1000));
    if (ageSec < 60) return `${ageSec}s ago`;
    const ageMin = Math.floor(ageSec / 60);
    if (ageMin < 60) return `${ageMin}m ago`;
    return `${Math.floor(ageMin / 60)}h ago`;
  })();

  const activeChainId = chainId ?? selectedReadChainId;
  const reserveRatioPct =
    protocolSource === 'UNAVAILABLE'
      ? 0
      : Math.min(100, Math.max(0, ((Number(miningReserveRemaining) / 1e18) / 96_000_000) * 100));
  const reserveCellsActive = Math.round((reserveRatioPct / 100) * 10);

  const totalMintedCapPct =
    protocolSource === 'UNAVAILABLE'
      ? 0
      : Math.min(100, Math.max(0, ((Number(totalSupply) / 1e18) / 100_000_000) * 100));

  const minerCountReal = protocolSource === 'UNAVAILABLE' ? 0 : epochData?.minerCount || 0;
  const minerUtilizationPct = Math.min(100, Math.max(0, minerCountReal));
  const heroOraclePrice = chainlinkUsd ?? spotUsd;
  const totalClaimableAmount = userClaimableReward + userClaimableStake;

  const oracleSpreadUsd =
    chainlinkUsd !== null && spotUsd !== null ? spotUsd - chainlinkUsd : null;

  const recentSettlements = historicalEpochs.slice(0, 5);
  const inspectedEpoch =
    recentSettlements.find((ep) => ep.epochId === selectedEpochId) ??
    recentSettlements[0] ??
    null;

  const accuracySparkEpochs = historicalEpochs.slice(0, 8).slice().reverse();
  const withinThresholdCount = historicalEpochs.filter((e) => e.within2PercentThreshold).length;
  const withinRate =
    historicalEpochs.length > 0 ? (withinThresholdCount / historicalEpochs.length) * 100 : 0;

  const jumpToOperations = () => {
    commandModuleRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="space-y-6 sm:space-y-7 max-w-7xl mx-auto pb-12">
      {/* ========================================================================
          TIER 1: ARCHITECTURAL HERO & 3D QUANTUM CORE INSTRUMENT VIEWPORT
         ======================================================================== */}
      <section className="relative rounded-2xl border border-[#1D2A40] bg-[#060B17] overflow-hidden shadow-[0_24px_72px_-28px_rgba(2,6,18,0.95)]">
        {/* Precision top hairline reflection */}
        <div
          aria-hidden="true"
          className="absolute inset-x-[10%] top-0 h-px bg-gradient-to-r from-transparent via-[#32DDED]/55 to-transparent pointer-events-none z-20"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Column: Protocol Proposition, Primary Controls & Live Anchor Strip */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 relative z-10 bg-[#060B17]">
            {/* Top Unboxed Protocol Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num text-[#8D9BB3]">
                <OctagonalMotif size={12} variant="cyan" />
                <span className="text-[#B8C5D9] font-medium">Base L2</span>
                <span className="text-white/20" aria-hidden="true">/</span>
                <span className="text-[#8D9BB3]">Chainlink ETH/USD</span>
                <span className="text-white/20" aria-hidden="true">·</span>
                <span className={`font-semibold ${sourceTextColor(protocolSource)}`}>
                  {protocolSource}
                </span>
                <span className="text-white/20 hidden sm:inline" aria-hidden="true">·</span>
                <span className={`hidden sm:inline ${!isDeployed ? 'text-[#FBBF24]' : 'text-[#8D9BB3]'}`}>
                  {!isDeployed
                    ? isDemoMode
                      ? 'Sandbox Mode'
                      : 'Awaiting Deploy'
                    : `Chain ${activeChainId}`}
                </span>
              </div>

              <button
                type="button"
                onClick={jumpToOperations}
                className="text-xs font-medium text-[#8D9BB3] hover:text-[#32DDED] inline-flex items-center gap-1.5 transition-colors min-h-[36px] px-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32DDED]/60 whitespace-nowrap shrink-0"
              >
                <span>Live Telemetry</span>
                <HBZIcon name="chevron-down" size={14} />
              </button>
            </div>

            {/* Editorial Headline & Mechanism Summary */}
            <div className="space-y-5 max-w-xl">
              <h1
                className="font-heading font-bold text-[#F1F5FF] leading-[1.06] tracking-[-0.03em]"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.45rem)', textWrap: 'balance' }}
              >
                Decentralized ETH/USD Prediction Mining
              </h1>

              <p className="text-sm sm:text-[15.5px] text-[#B8C5D9] leading-[1.65] max-w-[58ch]">
                Sealed commit-reveal rounds every{' '}
                <span className="text-[#F1F5FF] font-semibold font-mono-num">
                  {Math.round(epochDurationSeconds / 60)}m
                </span>{' '}
                settled against deterministic Chainlink snapshots. Stake{' '}
                <span className="text-[#F1F5FF] font-semibold font-mono-num inline-flex items-baseline gap-1">
                  <span>1,000–50,000</span>
                  <HBZWithLogo size="2xs" energized />
                </span>
                , submit encrypted price forecasts, and earn precision-ranked epoch rewards.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onNavigateToMining}
                  className="group min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#32DDED] to-[#34D399] hover:brightness-105 text-[#050914] font-heading font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32DDED] whitespace-nowrap shrink-0"
                >
                  <span>Launch Prediction Mining</span>
                  <span className="transition-transform duration-150 group-hover:translate-x-0.5">
                    <HBZIcon name="arrow-right" size={16} />
                  </span>
                </button>

                {!isConnected && (
                  <button
                    type="button"
                    onClick={openConnectModal}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0B1222] hover:bg-[#111B33] border border-[#1D2A40] hover:border-[#32DDED]/45 text-xs sm:text-sm font-semibold text-[#F1F5FF] flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32DDED]/60 whitespace-nowrap shrink-0"
                  >
                    <HBZIcon name="wallet" size={16} className="text-[#32DDED]" />
                    <span>Connect Wallet</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onNavigateToProtocol}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-white/[0.04] border border-white/[0.09] text-xs font-medium text-[#B8C5D9] hover:text-[#F1F5FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32DDED]/60 whitespace-nowrap shrink-0"
                >
                  Tokenomics &amp; Rules
                </button>
              </div>
            </div>

            {/* Bottom Hairline-Divided Live Proof Matrix */}
            <div className="pt-6 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-0 sm:divide-x divide-white/[0.08]">
              <div className="sm:pr-5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8D9BB3]">
                  <span>ETH/USD Oracle</span>
                  <span className={`font-mono-num text-[10px] font-semibold ${sourceTextColor(corridorSource)}`}>
                    {corridorSource}
                  </span>
                </div>
                <div className="font-heading font-bold text-xl sm:text-[22px] font-mono-num text-[#F1F5FF] mt-1.5 tracking-tight">
                  {heroOraclePrice !== null
                    ? `$${heroOraclePrice.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                    : 'UNAVAILABLE'}
                </div>
                <div className="text-[11px] font-mono-num text-[#8D9BB3] mt-0.5">
                  {corridorLower && corridorUpper ? `±2% Band $${corridorLower}–$${corridorUpper}` : 'Awaiting feed'}
                </div>
              </div>

              <div className="sm:px-5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8D9BB3]">
                  <span>
                    {protocolSource === 'UNAVAILABLE' ? 'Epoch Window' : `Epoch #${currentEpoch.toString()}`}
                  </span>
                  <span className="font-mono-num text-[10px] font-semibold" style={{ color: phaseAccentHex }}>
                    {epochPhase.replace(/_/g, ' ')}
                  </span>
                </div>
                <div
                  className="font-heading font-bold text-xl sm:text-[22px] font-mono-num mt-1.5 tracking-tight"
                  style={{ color: phaseAccentHex }}
                >
                  <LiveEpochCountdown
                    epochData={epochData}
                    epochPhase={epochPhase}
                    offline={protocolSource === 'UNAVAILABLE'}
                  />
                </div>
                <div className="mt-2 h-[3px] w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <LiveWindowProgressBar
                    epochData={epochData}
                    epochPhase={epochPhase}
                    epochDurationSeconds={epochDurationSeconds}
                    offline={protocolSource === 'UNAVAILABLE'}
                    barColor={phaseAccentHex}
                  />
                </div>
              </div>

              <div className="sm:pl-5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8D9BB3]">
                  <span>Epoch Collateral</span>
                  <span className="font-mono-num text-[10px] text-[#32DDED]">
                    {minerCountReal}/100 Miners
                  </span>
                </div>
                <div className="font-heading font-bold text-xl sm:text-[22px] font-mono-num text-[#F1F5FF] mt-1.5 inline-flex items-baseline gap-1.5 tracking-tight">
                  <span>{formatTokenAmount(totalLockedStake)}</span>
                  {protocolSource !== 'UNAVAILABLE' && <HBZWithLogo size="xs" energized />}
                </div>
                <div className="text-[11px] font-mono-num text-[#8D9BB3] mt-0.5">
                  {minerUtilizationPct}% slot capacity
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive 3D Quantum Core Reactor Chamber */}
          <div className="lg:col-span-5 relative min-h-[360px] sm:min-h-[420px] lg:min-h-[540px] border-t lg:border-t-0 lg:border-l border-[#1D2A40] bg-[#050914] overflow-hidden">
            {/* Precision Architectural Viewfinder Corner Reticles */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-20">
              <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#6F85FF]/35" />
              <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#6F85FF]/35" />
              <span className="absolute bottom-14 left-0 w-3 h-3 border-b border-l border-[#6F85FF]/20" />
              <span className="absolute bottom-14 right-0 w-3 h-3 border-b border-r border-[#6F85FF]/20" />
            </div>

            <div className="absolute inset-0">
              <QuantumCoreScene
                scrollProgressRef={scrollProgressRef}
                protocolStateRef={protocolStateRef}
                inspectionFocus={inspectionFocus}
                onInspectionSelect={reducedMotion ? undefined : setInspectionFocus}
              />
            </div>

            {/* Soft edge vignette blending the 3D scene seamlessly into the chamber */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background:
                  'radial-gradient(circle at 50% 46%, transparent 44%, rgba(5, 9, 20, 0.58) 100%)',
              }}
            />

            {/* Centered Authentic HBZ Brand Core Emblem with Symmetrical Octagonal Circuit Harness */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10 pb-5">
              <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(50,221,237,0.12) 0%, rgba(53,69,255,0.16) 46%, transparent 74%)',
                  }}
                />

                {/* Symmetrical 8-Fold Microchip Circuit Containment & Radial Conduits */}
                <svg
                  viewBox="0 0 160 160"
                  className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="hbz-overview-core-grad" x1="12" y1="80" x2="148" y2="80" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#EC00FF" />
                      <stop offset="50%" stopColor="#3545FF" />
                      <stop offset="100%" stopColor="#32DDED" />
                    </linearGradient>
                    <linearGradient id="hbz-overview-vert-grad" x1="80" y1="12" x2="80" y2="148" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#32DDED" />
                      <stop offset="50%" stopColor="#6F85FF" />
                      <stop offset="100%" stopColor="#EC00FF" />
                    </linearGradient>
                  </defs>

                  {/* Outer segmented orbital calibration octagon */}
                  <g className="hbz-core-oct-orbit-rev">
                    <polygon
                      points="46,12 114,12 148,46 148,114 114,148 46,148 12,114 12,46"
                      stroke="#6F85FF"
                      strokeWidth="0.75"
                      strokeOpacity="0.32"
                      strokeDasharray="10 8"
                    />
                  </g>

                  {/* Inner collector octagonal bus framing the core cleanly without crossing the mark */}
                  <g className="hbz-core-oct-orbit">
                    <polygon
                      points="61,34 99,34 126,61 126,99 99,126 61,126 34,99 34,61"
                      stroke="url(#hbz-overview-core-grad)"
                      strokeWidth="1.05"
                      strokeOpacity="0.65"
                      className="hbz-logo-oct-surge"
                    />
                  </g>

                  {/* Symmetrical 4-axis + 4-diagonal 45-degree chamfered conduits (outer r=72 -> bus r=46) */}
                  <g strokeOpacity="0.38" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 34 80 L 18 80 L 10 72" stroke="#EC00FF" />
                    <path d="M 126 80 L 142 80 L 150 88" stroke="#32DDED" />
                    <path d="M 80 34 L 80 18 L 88 10" stroke="#32DDED" />
                    <path d="M 80 126 L 80 142 L 72 150" stroke="#EC00FF" />
                    <path d="M 47 47 L 31 31" stroke="#6F85FF" />
                    <path d="M 113 47 L 129 31" stroke="#EC00FF" />
                    <path d="M 113 113 L 129 129" stroke="#32DDED" />
                    <path d="M 47 113 L 31 129" stroke="#6F85FF" />
                  </g>

                  {/* Synchronized electric current pulses radiating smoothly from inner bus to terminals */}
                  <path
                    pathLength={100}
                    d="M 34 80 L 18 80 L 10 72"
                    stroke="url(#hbz-overview-core-grad)"
                    strokeWidth="1.45"
                    strokeDasharray="24 106"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-logo-feed"
                  />
                  <path
                    pathLength={100}
                    d="M 126 80 L 142 80 L 150 88"
                    stroke="url(#hbz-overview-core-grad)"
                    strokeWidth="1.45"
                    strokeDasharray="24 106"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-logo-feed"
                    style={{ animationDelay: '0.18s' }}
                  />
                  <path
                    pathLength={100}
                    d="M 80 34 L 80 18 L 88 10"
                    stroke="url(#hbz-overview-vert-grad)"
                    strokeWidth="1.35"
                    strokeDasharray="24 106"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-logo-feed"
                    style={{ animationDelay: '0.36s' }}
                  />
                  <path
                    pathLength={100}
                    d="M 80 126 L 80 142 L 72 150"
                    stroke="url(#hbz-overview-vert-grad)"
                    strokeWidth="1.35"
                    strokeDasharray="24 106"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hbz-logo-feed"
                    style={{ animationDelay: '0.54s' }}
                  />

                  {/* Precision terminal vias */}
                  <circle cx="10" cy="72" r="1.6" fill="#EC00FF" />
                  <circle cx="150" cy="88" r="1.6" fill="#32DDED" />
                  <circle cx="88" cy="10" r="1.6" fill="#32DDED" />
                  <circle cx="72" cy="150" r="1.6" fill="#EC00FF" />
                  <circle cx="31" cy="31" r="1.3" fill="#6F85FF" />
                  <circle cx="129" cy="31" r="1.3" fill="#EC00FF" />
                  <circle cx="129" cy="129" r="1.3" fill="#32DDED" />
                  <circle cx="31" cy="129" r="1.3" fill="#6F85FF" />
                </svg>

                {/* Central Core Emblem with Subtle Ignition Glow */}
                <div className="relative w-26 h-26 sm:w-32 sm:h-32 flex items-center justify-center hbz-logo-core-ignite">
                  <img
                    src={HBZ_BRAND_LOGO_SRC}
                    alt="Quantum Heisenberg HBZ Core"
                    className="w-full h-full object-contain mix-blend-screen select-none opacity-95"
                    style={{
                      maskImage:
                        'radial-gradient(circle closest-side, rgba(0,0,0,1) 48%, rgba(0,0,0,0.85) 62%, rgba(0,0,0,0) 78%)',
                      WebkitMaskImage:
                        'radial-gradient(circle closest-side, rgba(0,0,0,1) 48%, rgba(0,0,0,0.85) 62%, rgba(0,0,0,0) 78%)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Clean Segmented Camera Inspection Dock (Zero backdrop-filter over WebGL) */}
            {!reducedMotion && (
              <div className="absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4 bg-gradient-to-t from-[#050914] via-[#050914]/92 to-transparent">
                {inspectionFocus && (
                  <p className="mb-2.5 text-[11px] font-mono-num text-[#B8C5D9] leading-snug bg-[#0A1020]/94 border border-white/[0.1] rounded-lg px-3 py-2">
                    {inspectionFocus === 'core'
                      ? `Core · Round #${currentEpoch.toString()} (${epochPhase.replace(/_/g, ' ')}) · ${minerCountReal}/100 miners.`
                      : inspectionFocus === 'oracle'
                      ? chainlinkUsd !== null
                        ? `Oracle · Chainlink ETH/USD $${chainlinkUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })} · ±2% corridor $${corridorLower}–$${corridorUpper}.`
                        : 'Oracle · Awaiting verified Chainlink snapshot confirmation.'
                      : `Sanctuary · Reserve ${formatTokenText(miningReserveRemaining)} · Collateral ${formatTokenText(totalLockedStake)}.`}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-num text-[#8D9BB3] hidden sm:inline">
                    Reactor Camera Focus
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0A1020]/94 border border-white/[0.08] ml-auto">
                    {(
                      [
                        { id: 'core', label: 'Core' },
                        { id: 'oracle', label: 'Oracle' },
                        { id: 'sanctuary', label: 'Sanctuary' },
                      ] as Array<{ id: Exclude<QuantumInspectionFocus, null>; label: string }>
                    ).map((target) => {
                      const active = inspectionFocus === target.id;
                      return (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => setInspectionFocus(active ? null : target.id)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-mono-num transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32DDED]/60 ${
                            active
                              ? 'bg-[#32DDED]/15 text-[#32DDED] font-semibold'
                              : 'text-[#8D9BB3] hover:text-[#F1F5FF] hover:bg-white/[0.04]'
                          }`}
                        >
                          {target.label}
                        </button>
                      );
                    })}
                    {inspectionFocus && (
                      <button
                        type="button"
                        onClick={() => setInspectionFocus(null)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-mono-num text-[#F1F5FF] hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================
          TIER 2: ACCOUNT COMMAND BAR (YOUR PROTOCOL POSITION & DIRECT ACTION)
         ======================================================================== */}
      <motion.section
        ref={commandModuleRef}
        onMouseEnter={() => setActiveModule('command')}
        initial={reducedMotion ? false : { opacity: 0.94, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className={`quantum-panel rounded-2xl overflow-hidden scroll-mt-20 ${
          activeModule === 'command' ? 'quantum-panel-active' : ''
        }`}
      >
        <div className="px-5 sm:px-6 py-3.5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#090F1E]/85">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-heading font-semibold text-sm text-[#F1F5FF] inline-flex items-center gap-2">
              <OctagonalMotif size={13} variant="cyan" />
              <span>Your Protocol Position</span>
            </span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-num text-[11px] text-[#6F85FF]">
              {isConnected ? 'Wallet Connected' : isDemoMode ? 'Sandbox Account' : 'Read-Only View'}
            </span>
            <span className="text-white/20 hidden sm:inline" aria-hidden="true">·</span>
            <span className="font-mono-num text-[11px] text-[#8D9BB3] hidden sm:inline">
              Epoch #{currentEpoch.toString()} · Phase {currentPhaseIdx + 1} of 3
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isConnected && !isDemoMode ? (
              <button
                type="button"
                onClick={openConnectModal}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-[#32DDED] hover:brightness-110 text-[#050914] font-heading font-bold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <HBZIcon name="wallet" size={14} />
                <span>Connect Wallet</span>
              </button>
            ) : totalClaimableAmount > 0n && onNavigateToRewards ? (
              <button
                type="button"
                onClick={onNavigateToRewards}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#32DDED] hover:brightness-110 text-[#050914] font-heading font-bold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <HBZIcon name="rewards" size={14} />
                <span className="inline-flex items-center gap-1">
                  <span>Claim Rewards</span>
                  <HBZWithLogo size="2xs" textClassName="text-[#050914] font-bold" />
                </span>
              </button>
            ) : userMinerData?.committed &&
              !userMinerData?.revealed &&
              epochPhase === 'REVEAL_PHASE' ? (
              <button
                type="button"
                onClick={onNavigateToMining}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-[#FBBF24] hover:brightness-110 text-[#050914] font-heading font-bold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <HBZIcon name="unlock" size={14} />
                <span>Reveal Prediction Now</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateToMining}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#17223B] border border-[#32DDED]/40 text-[#32DDED] font-heading font-semibold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <HBZIcon name="mining" size={14} />
                <span>
                  {epochPhase === 'READY_FOR_SETTLEMENT'
                    ? `Settle Epoch #${currentEpoch.toString()}`
                    : `Mine Epoch #${currentEpoch.toString()}`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* 4-Column Clean Hairline Telemetry Strip (Zero Decorative Underlines) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 text-xs">
          {/* Cell 1: HBZ Balance */}
          <div className="p-4 sm:p-5 border-r border-b lg:border-b-0 border-white/[0.07] flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-[#8D9BB3]">
              <span className="inline-flex items-center gap-1">
                <HBZWithLogo size="2xs" textClassName="text-[#8D9BB3] font-medium" />
                <span>Balance</span>
              </span>
              <span className="font-mono-num text-[10px] text-[#6F85FF]">
                {isConnected ? 'Wallet' : isDemoMode ? 'Sandbox' : 'Offline'}
              </span>
            </div>
            <div className="font-mono-num font-bold text-base sm:text-lg text-[#F1F5FF] inline-flex items-center gap-1.5 truncate">
              {isConnected || isDemoMode ? (
                <>
                  <span className="truncate">{hbzBalance}</span>
                  <HBZWithLogo size="2xs" energized />
                </>
              ) : (
                <span className="text-[#8D9BB3] font-medium text-sm">Not Connected</span>
              )}
            </div>
          </div>

          {/* Cell 2: Epoch Stake */}
          <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-white/[0.07] flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-[#8D9BB3]">
              <span>Epoch #{currentEpoch.toString()} Stake</span>
              <span className="font-mono-num text-[10px] text-[#32DDED]">
                {userMinerData?.committed ? 'Locked' : 'Idle'}
              </span>
            </div>
            <div className="font-mono-num font-bold text-base sm:text-lg text-[#32DDED] inline-flex items-center gap-1.5 truncate">
              {protocolSource === 'UNAVAILABLE' ? (
                <span className="text-[#8D9BB3] text-sm">UNAVAILABLE</span>
              ) : userMinerData?.committed ? (
                <>
                  <span>
                    {(Number(userMinerData.stake) / 1e18).toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })}
                  </span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                </>
              ) : (
                <>
                  <span>0</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                </>
              )}
            </div>
          </div>

          {/* Cell 3: Miner Status */}
          <div className="p-4 sm:p-5 border-r border-white/[0.07] flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-[#8D9BB3]">
              <span>Round Status</span>
              <span className="font-mono-num text-[10px] text-[#8D9BB3]">
                Phase {currentPhaseIdx + 1}/3
              </span>
            </div>
            <div
              className={`font-mono-num font-bold text-base sm:text-lg truncate ${
                userMinerData?.revealed
                  ? 'text-[#34D399]'
                  : userMinerData?.committed
                  ? epochPhase === 'REVEAL_PHASE'
                    ? 'text-[#FBBF24]'
                    : 'text-[#32DDED]'
                  : 'text-[#B8C5D9]'
              }`}
            >
              {userMinerData?.revealed
                ? 'Revealed'
                : userMinerData?.committed
                ? epochPhase === 'REVEAL_PHASE'
                  ? 'Reveal Pending'
                  : 'Committed'
                : 'No Active Entry'}
            </div>
          </div>

          {/* Cell 4: Claimable Total */}
          <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-[#8D9BB3]">
              <span>Claimable Total</span>
              <span
                className={`font-mono-num text-[10px] ${
                  totalClaimableAmount > 0n ? 'text-[#34D399]' : 'text-[#8D9BB3]'
                }`}
              >
                {totalClaimableAmount > 0n ? 'Ready' : 'Settled'}
              </span>
            </div>
            <div className="font-mono-num font-bold text-base sm:text-lg text-[#34D399] inline-flex items-center gap-1.5 truncate">
              {protocolSource === 'UNAVAILABLE' ? (
                <span className="text-[#8D9BB3] text-sm">UNAVAILABLE</span>
              ) : (
                <>
                  <span>
                    {(Number(totalClaimableAmount) / 1e18).toLocaleString('en-US', {
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                </>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* ========================================================================
          TIER 3: UNIFIED PROTOCOL SUPPLY & RESERVOIR TELEMETRY MATRIX
          Single structural chassis with hairline cell dividers (replaces 4 cloned cards)
         ======================================================================== */}
      <motion.section
        onMouseEnter={() => setActiveModule('telemetry')}
        initial={reducedMotion ? false : { opacity: 0.94, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className={`quantum-panel rounded-2xl overflow-hidden ${
          activeModule === 'telemetry' ? 'quantum-panel-active' : ''
        }`}
      >
        <div className="px-5 sm:px-6 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#090F1E]/65">
          <div className="flex items-center gap-2 text-xs">
            <OctagonalMotif size={13} variant="cobalt" />
            <h2 className="font-heading font-semibold text-sm text-[#F1F5FF]">
              Protocol Supply &amp; Reservoir Telemetry
            </h2>
            <span className="text-white/20 hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-[11px] font-mono-num text-[#8D9BB3] hidden sm:inline">
              100M Max Cap · 96M Mining Reservoir
            </span>
          </div>
          <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-white/[0.07]">
          {/* Cell 1: Mining Reserve */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 sm:border-r lg:border-r-0 sm:border-b lg:border-b-0 border-white/[0.07]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium text-[#B8C5D9]">
                <HBZIcon name="protocol" size={15} className="text-[#32DDED]" />
                <span>Mining Reserve</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#32DDED] font-semibold">
                {reserveRatioPct.toFixed(1)}%
              </span>
            </div>

            <div>
              <div className="font-heading font-bold text-2xl tracking-tight font-mono-num text-[#F1F5FF] inline-flex items-baseline gap-1.5 flex-wrap">
                <span>{formatTokenAmount(miningReserveRemaining)}</span>
                {protocolSource !== 'UNAVAILABLE' && <HBZWithLogo size="xs" energized />}
              </div>

              <div
                className="mt-3.5 p-1.5 rounded-lg bg-[#050914] border border-white/[0.07] relative overflow-hidden"
                aria-label={`Mining reserve capacity ${reserveRatioPct.toFixed(1)}%`}
              >
                <div className="grid grid-cols-10 gap-1 relative z-10">
                  {Array.from({ length: 10 }, (_, idx) => {
                    const active = idx < reserveCellsActive;
                    return (
                      <div
                        key={idx}
                        className={`h-2 rounded-xs transition-colors duration-300 ${
                          active
                            ? idx > 6
                              ? 'bg-gradient-to-t from-[#2499B8] to-[#32DDED]'
                              : 'bg-gradient-to-t from-[#3545FF] to-[#6F85FF]'
                            : 'bg-white/[0.05]'
                        }`}
                      />
                    );
                  })}
                </div>
                {reserveCellsActive > 0 && !reducedMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/12 to-transparent hbz-reservoir-flow"
                  />
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8D9BB3] mt-2">
                <span>96,000,000 Cap</span>
                <span>Available</span>
              </div>
            </div>
          </div>

          {/* Cell 2: Total Minted */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 sm:border-b lg:border-b-0 border-white/[0.07]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium text-[#B8C5D9]">
                <HBZIcon name="coins" size={15} className="text-[#EC00FF]" />
                <span>Total Minted</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#EC00FF] font-semibold">
                {totalMintedCapPct.toFixed(2)}%
              </span>
            </div>

            <div>
              <div className="font-heading font-bold text-2xl tracking-tight font-mono-num text-[#F1F5FF] inline-flex items-baseline gap-1.5 flex-wrap">
                <span>{formatTokenAmount(totalSupply)}</span>
                {protocolSource !== 'UNAVAILABLE' && <HBZWithLogo size="xs" energized />}
              </div>

              <div className="mt-3.5 space-y-1.5">
                <div className="p-1 rounded-lg bg-[#050914] border border-white/[0.07]">
                  <div className="h-2 w-full rounded-xs bg-white/[0.05] overflow-hidden flex gap-px">
                    <div
                      className="h-full bg-[#6F85FF] transition-all duration-500"
                      style={{ width: protocolSource === 'UNAVAILABLE' ? '0%' : '4%' }}
                      title="Initial Release (4M)"
                    />
                    <div
                      className="h-full bg-gradient-to-r from-[#EC00FF] via-[#3545FF] to-[#32DDED] transition-all duration-500"
                      style={{
                        width:
                          protocolSource === 'UNAVAILABLE'
                            ? '0%'
                            : `${Math.min(96, (Number(totalMiningMinted) / 1e18 / 100_000_000) * 100)}%`,
                      }}
                      title="Prediction Minted"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono-num text-[#8D9BB3]/80">
                  <span>0M</span>
                  <span>50M</span>
                  <span>100M Max</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#8D9BB3] mt-1 font-mono-num">
                <span className="inline-flex items-center gap-1">
                  <span>
                    {(Number(totalMiningMinted) / 1e18).toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })}
                  </span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#8D9BB3]" />
                  <span>mined</span>
                </span>
              </div>
            </div>
          </div>

          {/* Cell 3: Current Epoch */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-3 sm:border-r lg:border-r-0 border-white/[0.07]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium text-[#B8C5D9]">
                <HBZIcon name="epoch" size={15} className="text-[#6F85FF]" />
                <span>Current Epoch</span>
              </span>
              <span className="font-mono-num text-[11px]" style={{ color: phaseAccentHex }}>
                <LiveWindowPercentText
                  epochData={epochData}
                  epochPhase={epochPhase}
                  epochDurationSeconds={epochDurationSeconds}
                  offline={protocolSource === 'UNAVAILABLE'}
                  suffix=" window"
                  offlineText="--"
                />
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-heading font-bold text-2xl tracking-tight font-mono-num text-[#F1F5FF]">
                  {protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : `#${currentEpoch.toString()}`}
                </div>
                <div className="font-mono-num text-sm font-bold mt-1" style={{ color: phaseAccentHex }}>
                  <LiveEpochCountdown
                    epochData={epochData}
                    epochPhase={epochPhase}
                    offline={protocolSource === 'UNAVAILABLE'}
                  />
                </div>
              </div>

              <LiveEpochGaugeRing
                epochData={epochData}
                epochPhase={epochPhase}
                epochDurationSeconds={epochDurationSeconds}
                offline={protocolSource === 'UNAVAILABLE'}
                phaseAccentHex={phaseAccentHex}
                currentPhaseIdx={currentPhaseIdx}
              />
            </div>

            <div className="text-[11px] font-mono-num text-[#8D9BB3] truncate">
              Phase: <strong className="text-[#F1F5FF]">{epochPhase.replace(/_/g, ' ')}</strong>
            </div>
          </div>

          {/* Cell 4: Total Locked Stake */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium text-[#B8C5D9]">
                <HBZIcon name="mining" size={15} className="text-[#34D399]" />
                <span>Total Locked Stake</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#34D399] font-semibold">
                {minerUtilizationPct}%
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-heading font-bold text-2xl tracking-tight font-mono-num text-[#F1F5FF] inline-flex items-baseline gap-1.5 flex-wrap">
                  <span>{formatTokenAmount(totalLockedStake)}</span>
                  {protocolSource !== 'UNAVAILABLE' && <HBZWithLogo size="xs" energized />}
                </div>
                <div className="text-[11px] font-mono-num text-[#8D9BB3] mt-1">
                  {minerCountReal} / 100 Miner Slots
                </div>
              </div>
              <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
                <polygon
                  points="28,4 45,11 52,28 45,45 28,52 11,45 4,28 11,11"
                  fill="none"
                  stroke="rgba(50,221,237,0.28)"
                  strokeWidth="1.2"
                />
                <line x1="28" y1="4" x2="28" y2="52" stroke="rgba(148,178,224,0.12)" strokeWidth="0.8" />
                <line x1="4" y1="28" x2="52" y2="28" stroke="rgba(148,178,224,0.12)" strokeWidth="0.8" />
                <polygon
                  points="28,11 40,16 45,28 40,40 28,45 16,40 11,28 16,16"
                  fill={minerUtilizationPct > 0 ? 'rgba(52,211,153,0.16)' : 'rgba(255,255,255,0.03)'}
                  stroke={minerUtilizationPct > 0 ? '#34D399' : 'rgba(255,255,255,0.16)'}
                  strokeWidth="1.25"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={3 + (minerUtilizationPct / 100) * 5.5}
                  fill="#32DDED"
                  opacity={minerUtilizationPct > 0 ? 0.88 : 0.25}
                />
              </svg>
            </div>

            <div className="text-[11px] text-[#8D9BB3] flex items-center justify-between">
              <span>Active collateral</span>
              <button
                type="button"
                onClick={onNavigateToProtocol}
                className="text-[#32DDED] hover:underline font-medium min-h-[28px] px-1 inline-flex items-center gap-1"
              >
                <span>Tokenomics</span>
                <HBZIcon name="arrow-right" size={12} />
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ========================================================================
          TIER 4: DUAL QUANT MODULES — ORACLE ACCURACY CORRIDOR & EPOCH PHASE ENGINE
         ======================================================================== */}
      <motion.section
        initial={reducedMotion ? false : { opacity: 0.94, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.06 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6"
      >
        {/* Oracle Accuracy Corridor */}
        <div
          onMouseEnter={() => setActiveModule('oracle')}
          className={`lg:col-span-6 quantum-panel rounded-2xl overflow-hidden flex flex-col ${
            activeModule === 'oracle' ? 'quantum-panel-active' : ''
          }`}
        >
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <OctagonalMotif size={13} variant="cobalt" />
              <HBZIcon name="oracle" size={19} className="text-[#6F85FF]" />
              <h2 className="font-heading font-bold text-base text-[#F1F5FF]">
                Oracle Accuracy Corridor
              </h2>
            </div>
            <QuantumStatusIndicator kind={corridorSource} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] border-b border-white/[0.08] text-xs">
            <div className="p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[#8D9BB3]">
                <span>Chainlink AggregatorV3</span>
                <span
                  className={`font-mono-num text-[11px] font-semibold ${
                    chainlinkData?.status === 'verified'
                      ? 'text-[#34D399]'
                      : chainlinkIsStale
                      ? 'text-[#FBBF24]'
                      : 'text-[#8D9BB3]'
                  }`}
                >
                  {chainlinkData?.status === 'verified'
                    ? `ON-CHAIN${chainlinkUpdatedAgeLabel ? ` · ${chainlinkUpdatedAgeLabel}` : ''}`
                    : chainlinkIsStale
                    ? `STALE${chainlinkUpdatedAgeLabel ? ` · ${chainlinkUpdatedAgeLabel}` : ''}`
                    : 'UNAVAILABLE'}
                </span>
              </div>
              <div className="font-heading font-bold text-2xl font-mono-num text-[#F1F5FF]">
                {chainlinkUsd !== null
                  ? `$${chainlinkUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                  : 'UNAVAILABLE'}
              </div>
              <div className="font-mono-num text-[11px] text-[#8D9BB3]">
                Round #{chainlinkData ? chainlinkData.roundId.toString().slice(-6) : '---'} · Settlement Truth
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[#8D9BB3]">
                <span>Spot Market Reference</span>
                <span
                  className={`font-mono-num text-[11px] font-semibold ${
                    spotUsd !== null ? 'text-[#32DDED]' : 'text-[#8D9BB3]'
                  }`}
                >
                  {spotUsd !== null ? 'LIVE FEED' : 'UNAVAILABLE'}
                </span>
              </div>
              <div className="font-heading font-bold text-2xl font-mono-num text-[#F1F5FF]">
                {spotUsd !== null
                  ? `$${spotUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                  : 'UNAVAILABLE'}
              </div>
              <div className="font-mono-num text-[11px] text-[#8D9BB3] truncate">
                {liveSpotData?.source || 'Coinbase / Binance REST'}
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-[#050914]/55 space-y-3.5 flex-1 flex flex-col justify-between text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-[#8D9BB3]">
                ±2.00% Settlement Band
                {oracleSpreadUsd !== null && (
                  <span className="ml-2 font-mono-num text-[#6F85FF]">
                    · Spread {oracleSpreadUsd >= 0 ? '+' : ''}${oracleSpreadUsd.toFixed(2)} ({oracleSpreadPct >= 0 ? '+' : ''}
                    {oracleSpreadPct.toFixed(2)}%)
                  </span>
                )}
              </span>
              <span className="font-mono-num font-semibold text-[#F1F5FF]">
                {corridorLower && corridorUpper ? `$${corridorLower} – $${corridorUpper}` : 'UNAVAILABLE'}
              </span>
            </div>

            <svg viewBox="0 0 360 48" className="w-full h-12 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="hbz-oracle-wave-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(236,0,255,0.45)" />
                  <stop offset="28%" stopColor="#6F85FF" />
                  <stop offset="50%" stopColor="#32DDED" />
                  <stop offset="72%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="rgba(236,0,255,0.45)" />
                </linearGradient>
                <linearGradient id="hbz-oracle-wave-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#32DDED" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#32DDED" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="10" x2="360" y2="10" stroke="rgba(148,178,224,0.06)" strokeWidth="1" />
              <line x1="0" y1="24" x2="360" y2="24" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
              <line x1="43" y1="4" x2="43" y2="30" stroke="rgba(255,255,255,0.09)" strokeDasharray="2 2" strokeWidth="1" />
              <line x1="112" y1="4" x2="112" y2="30" stroke="rgba(148,178,224,0.06)" strokeWidth="1" />
              <line x1="180" y1="2" x2="180" y2="30" stroke="rgba(111,133,255,0.38)" strokeWidth="1" />
              <line x1="248" y1="4" x2="248" y2="30" stroke="rgba(148,178,224,0.06)" strokeWidth="1" />
              <line x1="317" y1="4" x2="317" y2="30" stroke="rgba(255,255,255,0.09)" strokeDasharray="2 2" strokeWidth="1" />

              {corridorReference !== null ? (
                <>
                  <path
                    d="M0,24 C45,24 75,32 110,20 C145,8 165,8 180,8 C195,8 215,8 250,20 C285,32 315,24 360,24 L360,34 L0,34 Z"
                    fill="url(#hbz-oracle-wave-fill)"
                  />
                  <path
                    d="M0,24 C45,24 75,32 110,20 C145,8 165,8 180,8 C195,8 215,8 250,20 C285,32 315,24 360,24"
                    fill="none"
                    stroke={chainlinkIsStale ? '#FBBF24' : 'url(#hbz-oracle-wave-grad)'}
                    strokeWidth="1.9"
                  />
                  <circle
                    cx={Math.round((oracleMarkerLeft / 100) * 360)}
                    cy={14}
                    r="4"
                    fill={chainlinkIsStale ? '#FBBF24' : '#32DDED'}
                    stroke="#050914"
                    strokeWidth="1.5"
                  />
                </>
              ) : (
                <line
                  x1="12"
                  y1="24"
                  x2="348"
                  y2="24"
                  stroke="rgba(141,155,179,0.35)"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
              )}
              <text x="43" y="44" textAnchor="middle" fill="rgba(141,155,179,0.78)" fontSize="8" fontFamily="monospace">-2.0%</text>
              <text x="112" y="44" textAnchor="middle" fill="rgba(141,155,179,0.55)" fontSize="8" fontFamily="monospace">-1.0%</text>
              <text x="180" y="44" textAnchor="middle" fill="rgba(184,197,217,0.9)" fontSize="8" fontFamily="monospace">ANCHOR</text>
              <text x="248" y="44" textAnchor="middle" fill="rgba(141,155,179,0.55)" fontSize="8" fontFamily="monospace">+1.0%</text>
              <text x="317" y="44" textAnchor="middle" fill="rgba(141,155,179,0.78)" fontSize="8" fontFamily="monospace">+2.0%</text>
            </svg>

            <div className="relative h-2 rounded-full bg-[#050914] border border-white/10 overflow-hidden">
              <div
                className="absolute inset-y-0 left-[12%] right-[12%]"
                style={{
                  background:
                    corridorReference === null
                      ? 'rgba(141,155,179,0.12)'
                      : 'linear-gradient(90deg, rgba(236,0,255,0.22), rgba(50,221,237,0.42), rgba(52,211,153,0.42), rgba(236,0,255,0.22))',
                }}
              />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/40" />
              {corridorReference !== null && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#32DDED] shadow-[0_0_10px_#32DDED]"
                  style={{ left: `${oracleMarkerLeft}%` }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Epoch Phase Control Center & Signal Waveform */}
        <div
          onMouseEnter={() => setActiveModule('epoch')}
          className={`lg:col-span-6 quantum-panel rounded-2xl overflow-hidden flex flex-col ${
            activeModule === 'epoch' ? 'quantum-panel-active' : ''
          }`}
        >
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5 min-w-0">
              <OctagonalMotif size={13} variant="cyan" />
              <HBZIcon name="epoch" size={19} className="text-[#32DDED] shrink-0" />
              <h2 className="font-heading font-bold text-base text-[#F1F5FF] truncate">
                Epoch #{currentEpoch.toString()} Round Engine
              </h2>
            </div>
            <span className="font-mono-num text-sm font-bold shrink-0 ml-2" style={{ color: phaseAccentHex }}>
              <LiveEpochCountdown
                epochData={epochData}
                epochPhase={epochPhase}
                offline={protocolSource === 'UNAVAILABLE'}
              />
            </span>
          </div>

          <div className="p-4 sm:p-5 border-b border-white/[0.08] space-y-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <LiveRoundEngineRing
                  epochData={epochData}
                  epochPhase={epochPhase}
                  epochDurationSeconds={epochDurationSeconds}
                  offline={protocolSource === 'UNAVAILABLE'}
                  phaseAccentHex={phaseAccentHex}
                />
                <div className="min-w-0">
                  <span className="text-[#8D9BB3] text-[11px] block">Current Phase</span>
                  <span className="font-mono-num font-bold text-xs block truncate" style={{ color: phaseAccentHex }}>
                    {epochPhase.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="text-right font-mono-num shrink-0">
                <span className="text-[10px] text-[#8D9BB3] block">Window Elapsed</span>
                <span className="text-xs font-bold text-[#F1F5FF]">
                  <LiveWindowPercentText
                    epochData={epochData}
                    epochPhase={epochPhase}
                    epochDurationSeconds={epochDurationSeconds}
                    offline={protocolSource === 'UNAVAILABLE'}
                    offlineText="OFFLINE"
                  />
                </span>
              </div>
            </div>

            <LiveEpochStepBars
              epochData={epochData}
              epochPhase={epochPhase}
              epochDurationSeconds={epochDurationSeconds}
              offline={protocolSource === 'UNAVAILABLE'}
              currentPhaseIdx={currentPhaseIdx}
            />
          </div>

          <div className="grid grid-cols-2 divide-x divide-white/[0.08] border-b border-white/[0.08] text-xs">
            <div className="p-4 sm:px-5">
              <span className="text-[#8D9BB3] text-[11px] block">Active Miners</span>
              <span className="font-heading font-bold text-lg font-mono-num text-[#F1F5FF] mt-0.5 block">
                {minerCountReal} / 100
              </span>
            </div>
            <div className="p-4 sm:px-5">
              <span className="text-[#8D9BB3] text-[11px] block">Your Entry</span>
              <span
                className={`font-heading font-bold text-lg font-mono-num mt-0.5 block ${
                  userMinerData?.revealed
                    ? 'text-[#34D399]'
                    : userMinerData?.committed
                    ? 'text-[#32DDED]'
                    : 'text-[#8D9BB3]'
                }`}
              >
                {userMinerData?.revealed
                  ? 'Revealed'
                  : userMinerData?.committed
                  ? 'Committed'
                  : 'Idle'}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-[#050914]/55 space-y-2.5 text-xs flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[#8D9BB3]">Epoch Participation Waveform</span>
              <span className="font-mono-num text-[#32DDED]">
                {!oracleFeedAvailable && protocolSource === 'UNAVAILABLE'
                  ? 'Feed Offline'
                  : epochPhase === 'REVEAL_PHASE'
                  ? 'Reveal Window'
                  : epochPhase === 'READY_FOR_SETTLEMENT' || epochPhase === 'SETTLED'
                  ? 'Settlement Ready'
                  : 'Commit Window'}
              </span>
            </div>
            <div
              className="relative h-[76px] w-full rounded-xl bg-[#050914] border border-white/[0.07] overflow-hidden px-2 py-1 cursor-crosshair"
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
              {signalProbeActive && (
                <div className="pointer-events-none absolute top-1.5 right-2 px-2 py-0.5 rounded bg-[#050914]/92 border border-[#32DDED]/30 text-[10px] font-mono-num text-[#B8C5D9]">
                  Epoch #{currentEpoch.toString()} · {minerCountReal}/100 Miners ·{' '}
                  <LiveEpochCountdown epochData={epochData} epochPhase={epochPhase} />
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* ========================================================================
          TIER 5: INTERACTIVE SETTLEMENT LEDGER & HISTORICAL ACCURACY INDEX
         ======================================================================== */}
      <motion.section
        onMouseEnter={() => setActiveModule('settlement')}
        initial={reducedMotion ? false : { opacity: 0.94, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.06 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="hbz-below-fold-section grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6"
      >
        {/* Interactive Settlement Ledger */}
        <div
          className={`lg:col-span-8 quantum-panel rounded-2xl overflow-hidden flex flex-col ${
            activeModule === 'settlement' ? 'quantum-panel-active' : ''
          }`}
        >
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5 min-w-0">
              <OctagonalMotif size={13} variant="emerald" />
              <HBZIcon name="settlement" size={19} className="text-[#34D399] shrink-0" />
              <h2 className="font-heading font-bold text-base text-[#F1F5FF] truncate">
                Recent Settlement Sequence
              </h2>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {recentSettlements.length > 0 && (
                <span className="hidden sm:inline text-[11px] font-mono-num text-[#8D9BB3]">
                  Select row to inspect
                </span>
              )}
              <QuantumStatusIndicator kind={protocolSource} />
            </div>
          </div>

          {onChainError && !isDemoMode ? (
            <div className="px-5 py-6 text-center text-xs text-[#FB7185]">
              Settlement history unavailable: {onChainError}
            </div>
          ) : recentSettlements.length === 0 ? (
            <div className="px-5 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8D9BB3] flex-1">
              <div className="flex items-center gap-4 min-w-0">
                <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(50,221,237,0.22)" strokeWidth="1" strokeDasharray="3 3" />
                  <polygon points="24,8 37,16 37,32 24,40 11,32 11,16" fill="rgba(52,211,153,0.06)" stroke="rgba(52,211,153,0.45)" strokeWidth="1.2" />
                  <circle cx="24" cy="24" r="3" fill="#34D399" opacity="0.85" />
                </svg>
                <div className="space-y-1 min-w-0">
                  <p className="text-[#F1F5FF] font-heading font-semibold text-sm">
                    Awaiting First Epoch Settlement
                  </p>
                  <p className="leading-relaxed">
                    Settled rounds from <code className="text-[#32DDED]">settleQuantumEpoch()</code> will populate here with Chainlink round proofs and BPS deviation metrics.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onNavigateToMining}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#17223B] border border-[#32DDED]/35 text-xs font-semibold text-[#32DDED] flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
              >
                <span>Open Mining</span>
                <HBZIcon name="arrow-right" size={14} />
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div>
                {/* Mobile tappable settlement cards */}
                <div className="sm:hidden divide-y divide-white/[0.06] text-xs font-mono-num">
                  {recentSettlements.map((ep) => {
                    const isSelected = inspectedEpoch?.epochId === ep.epochId;
                    return (
                      <button
                        key={ep.epochId}
                        type="button"
                        onClick={() => setSelectedEpochId(ep.epochId)}
                        className={`w-full text-left px-4 py-3.5 space-y-1.5 transition-colors ${
                          isSelected ? 'bg-[#32DDED]/[0.06]' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#32DDED]">Epoch #{ep.epochId}</span>
                          <span className={ep.within2PercentThreshold ? 'text-[#34D399] font-semibold' : 'text-[#FBBF24] font-semibold'}>
                            {ep.deltaUsd > 0 ? '+' : ''}${ep.deltaUsd.toFixed(2)} ({ep.deltaBps} BPS)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#8D9BB3]">
                          <span>Oracle ${ep.oracleSettlementPriceUsd.toFixed(2)} · Pred ${ep.averagePredictionUsd.toFixed(2)}</span>
                          <span className="text-[#F1F5FF] inline-flex items-center gap-1">
                            <span>{ep.mintedHbz.toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Desktop interactive settlement table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="text-[#8D9BB3] text-[11px] border-b border-white/[0.08]">
                        <th className="py-3 px-5 font-medium">Epoch</th>
                        <th className="py-3 px-4 font-medium">Oracle Price</th>
                        <th className="py-3 px-4 font-medium">Consensus</th>
                        <th className="py-3 px-4 font-medium">Deviation (BPS)</th>
                        <th className="py-3 px-5 font-medium text-right">Minted Reward</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] font-mono-num">
                      {recentSettlements.map((ep) => {
                        const isSelected = inspectedEpoch?.epochId === ep.epochId;
                        return (
                          <tr
                            key={ep.epochId}
                            onClick={() => setSelectedEpochId(ep.epochId)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#32DDED]/[0.07]'
                                : 'hover:bg-white/[0.025]'
                            }`}
                          >
                            <td className="py-3 px-5 font-semibold text-[#32DDED]">
                              #{ep.epochId}
                            </td>
                            <td className="py-3 px-4 text-[#F1F5FF]">
                              ${ep.oracleSettlementPriceUsd.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-[#B8C5D9]">
                              ${ep.averagePredictionUsd.toFixed(2)}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={
                                  ep.within2PercentThreshold
                                    ? 'text-[#34D399] font-medium'
                                    : 'text-[#FBBF24] font-medium'
                                }
                              >
                                {ep.deltaUsd > 0 ? '+' : ''}${ep.deltaUsd.toFixed(2)} ({ep.deltaBps} BPS)
                              </span>
                            </td>
                            <td className="py-3 px-5 text-right text-[#F1F5FF]">
                              <span className="inline-flex items-center justify-end gap-1.5">
                                <span>{ep.mintedHbz.toLocaleString()}</span>
                                <HBZWithLogo size="2xs" energized />
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Selected Epoch Breakdown Inspector Strip */}
              {inspectedEpoch && (
                <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#050914]/60 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono-num">
                  <div className="flex flex-wrap items-center gap-2 text-[#B8C5D9]">
                    <span className="text-[#32DDED] font-semibold">
                      Epoch #{inspectedEpoch.epochId} Detail
                    </span>
                    <span className="text-white/20" aria-hidden="true">·</span>
                    <span>
                      Spread ${Math.abs(inspectedEpoch.deltaUsd).toFixed(2)}
                    </span>
                    <span className="text-white/20" aria-hidden="true">·</span>
                    <span
                      className={
                        inspectedEpoch.within2PercentThreshold
                          ? 'text-[#34D399] font-semibold'
                          : 'text-[#FBBF24] font-semibold'
                      }
                    >
                      {inspectedEpoch.within2PercentThreshold
                        ? 'Within ±2.00% Threshold'
                        : 'Outside ±2.00% Threshold'}
                    </span>
                  </div>
                  {onNavigateToLeaderboard && (
                    <button
                      type="button"
                      onClick={onNavigateToLeaderboard}
                      className="text-[#32DDED] hover:underline font-medium inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>Inspect Full Ledger</span>
                      <HBZIcon name="arrow-right" size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Analytics & Accuracy Index with Real BPS Deviation Micro-Chart */}
        <div
          onMouseEnter={() => setActiveModule('analytics')}
          className={`lg:col-span-4 quantum-panel rounded-2xl overflow-hidden flex flex-col justify-between ${
            activeModule === 'analytics' ? 'quantum-panel-active' : ''
          }`}
        >
          <div>
            <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <OctagonalMotif size={13} variant="cyan" />
                <HBZIcon name="analytics" size={19} className="text-[#32DDED]" />
                <h2 className="font-heading font-bold text-base text-[#F1F5FF]">
                  Accuracy Index
                </h2>
              </div>
              <span className="font-mono-num text-[11px] text-[#8D9BB3]">
                200 BPS Target
              </span>
            </div>

            {(() => {
              const arcLen = Math.PI * 36;
              const arcDash = (withinRate / 100) * arcLen;
              return (
                <div className="px-5 sm:px-6 py-4 flex items-center gap-4 border-b border-white/[0.08]">
                  <div className="relative w-24 h-14 shrink-0 flex items-end justify-center">
                    <svg viewBox="0 0 88 48" className="w-full h-full" aria-hidden="true">
                      <path
                        d="M 8 44 A 36 36 0 0 1 80 44"
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 8 44 A 36 36 0 0 1 80 44"
                        fill="none"
                        stroke={withinRate > 0 ? '#34D399' : '#6F85FF'}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={`${arcDash} ${arcLen}`}
                      />
                    </svg>
                    <span className="absolute bottom-0 font-mono-num text-xs font-bold text-[#F1F5FF]">
                      {withinRate.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-[#8D9BB3] leading-relaxed">
                    Multi-epoch consensus deviation vs Chainlink snapshots across settled rounds.
                  </p>
                </div>
              );
            })()}

            <div className="grid grid-cols-2 divide-x divide-white/[0.08] border-b border-white/[0.08] text-xs font-mono-num">
              <div className="px-5 py-3.5">
                <span className="text-[11px] text-[#8D9BB3] block">Settled Rounds</span>
                <span className="text-base font-bold text-[#F1F5FF] mt-0.5 block">
                  {historicalEpochs.length}
                </span>
              </div>
              <div className="px-5 py-3.5">
                <span className="text-[11px] text-[#8D9BB3] block">Within ±2% Band</span>
                <span className="text-base font-bold text-[#34D399] mt-0.5 block">
                  {withinRate.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Real Recent BPS Deviation Micro-Bars */}
            {accuracySparkEpochs.length > 0 && (
              <div className="px-5 py-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8D9BB3]">
                  <span>Recent BPS Deviation</span>
                  <span>Max 400 BPS scale</span>
                </div>
                <div className="relative h-12 flex items-end gap-1.5 pt-2">
                  {/* 200 BPS threshold guide at 50% height */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-1/2 border-t border-dashed border-[#34D399]/35 pointer-events-none"
                  />
                  {accuracySparkEpochs.map((ep) => {
                    const heightPct = Math.min(100, Math.max(12, (ep.deltaBps / 400) * 100));
                    const isSelected = inspectedEpoch?.epochId === ep.epochId;
                    return (
                      <button
                        key={ep.epochId}
                        type="button"
                        onClick={() => setSelectedEpochId(ep.epochId)}
                        title={`Epoch #${ep.epochId}: ${ep.deltaBps} BPS`}
                        className={`flex-1 rounded-t-xs transition-all focus-visible:outline-none ${
                          ep.within2PercentThreshold
                            ? isSelected
                              ? 'bg-[#34D399]'
                              : 'bg-[#34D399]/55 hover:bg-[#34D399]/85'
                            : isSelected
                            ? 'bg-[#FBBF24]'
                            : 'bg-[#FBBF24]/55 hover:bg-[#FBBF24]/85'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {onNavigateToLeaderboard && (
            <div className="p-4 sm:px-5 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={onNavigateToLeaderboard}
                className="w-full min-h-[42px] py-2 px-4 rounded-xl bg-[#0F172A] hover:bg-[#17223B] border border-[#32DDED]/35 text-xs font-semibold text-[#32DDED] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>View Historical Analytics</span>
                <HBZIcon name="arrow-right" size={14} />
              </button>
            </div>
          )}
        </div>
      </motion.section>

      {/* Verifiable On-Chain Contract & Oracle Proof Strip */}
      <OnChainProofBar onOpenNetworkConfig={onOpenNetworkSettings} />
    </div>
  );
}

