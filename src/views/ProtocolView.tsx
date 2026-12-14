import React from 'react';
import { HBZIcon } from '../components/icons';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import { OnChainProofBar } from '../components/OnChainProofBar';
import {
  HBZWithLogo,
  QuantumModuleHeader,
  QuantumSectionHeader,
  QuantumStatusIndicator,
} from '../components/QuantumUI';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';
import { HBZTokenomicsScene3D } from '../components/HBZTokenomicsScene3D';
import {
  CommitRevealLifecycleDiagram,
  OracleFirstValidRoundDiagram,
  ProtocolArchitectureDiagram,
  RewardDistributionTreeDiagram,
} from '../components/ProtocolDiagrams';
import { PROTOCOL_CONSTANTS } from '../contracts/config';

const EMISSION_PERIODS = [
  { p: 'Period #0', days: 'Day 1 – 180', budget: '2,000,000', ratio: 100.0, cap: '100,000' },
  { p: 'Period #1', days: 'Day 181 – 360', budget: '1,800,000', ratio: 90.0, cap: '100,000' },
  { p: 'Period #2', days: 'Day 361 – 540', budget: '1,620,000', ratio: 81.0, cap: '100,000' },
  { p: 'Period #3', days: 'Day 541 – 720', budget: '1,458,000', ratio: 72.9, cap: '100,000' },
  { p: 'Period #4', days: 'Day 721 – 900', budget: '1,312,200', ratio: 65.6, cap: '100,000' },
  { p: 'Period #5', days: 'Day 901 – 1,080', budget: '1,180,980', ratio: 59.0, cap: '100,000' },
  { p: 'Period #6', days: 'Day 1,081 – 1,260', budget: '1,062,882', ratio: 53.1, cap: '100,000' },
  { p: 'Period #7', days: 'Day 1,261 – 1,440', budget: '956,593', ratio: 47.8, cap: '100,000' },
  { p: 'Period #8', days: 'Day 1,441 – 1,620', budget: '860,934', ratio: 43.0, cap: '100,000' },
  { p: 'Period #9', days: 'Day 1,621 – 1,800', budget: '774,841', ratio: 38.7, cap: '100,000' },
];

export function ProtocolView() {
  const {
    isLiveOnChain,
    totalMiningMinted,
    miningReserveRemaining,
    totalLockedStake,
    totalRewardLiability,
    isSolvent,
    epochData,
    emissionStatus,
  } = useProtocol();
  const { isDemoMode } = useWallet();
  const [hoveredPeriod, setHoveredPeriod] = React.useState<number | null>(null);

  const protocolSource: 'ON-CHAIN' | 'DEMO' | 'UNAVAILABLE' = isLiveOnChain
    ? 'ON-CHAIN'
    : isDemoMode
    ? 'DEMO'
    : 'UNAVAILABLE';

  const formattedMiningMinted =
    protocolSource === 'UNAVAILABLE'
      ? 'UNAVAILABLE'
      : (Number(totalMiningMinted) / 1e18).toLocaleString('en-US', {
          maximumFractionDigits: 0,
        });

  const formattedReserveRemaining =
    protocolSource === 'UNAVAILABLE'
      ? 'UNAVAILABLE'
      : (Number(miningReserveRemaining) / 1e18).toLocaleString('en-US', {
          maximumFractionDigits: 0,
        });

  const formattedLockedStake =
    protocolSource === 'UNAVAILABLE'
      ? 'UNAVAILABLE'
      : (Number(totalLockedStake) / 1e18).toLocaleString('en-US', {
          maximumFractionDigits: 0,
        });

  const formattedRewardLiability =
    protocolSource === 'UNAVAILABLE'
      ? 'UNAVAILABLE'
      : (Number(totalRewardLiability) / 1e18).toLocaleString('en-US', {
          maximumFractionDigits: 0,
        });

  const maxSupplyTokens = Number(PROTOCOL_CONSTANTS.MAX_SUPPLY / 10n ** 18n);
  const initialReleaseTokens = Number(PROTOCOL_CONSTANTS.INITIAL_RELEASE / 10n ** 18n);
  const miningMintedTokens =
    protocolSource === 'UNAVAILABLE' ? 0 : Number(totalMiningMinted / 10n ** 18n);
  const reserveRemainingTokens =
    protocolSource === 'UNAVAILABLE' ? 0 : Number(miningReserveRemaining / 10n ** 18n);

  const initialReleasePct = (initialReleaseTokens / maxSupplyTokens) * 100;
  const miningMintedPct =
    protocolSource === 'UNAVAILABLE' ? 0 : Math.min(96, (miningMintedTokens / maxSupplyTokens) * 100);
  const reserveRemainingPct =
    protocolSource === 'UNAVAILABLE'
      ? 96
      : Math.max(0, Math.min(96, (reserveRemainingTokens / maxSupplyTokens) * 100));

  const inspectedPeriodIdx =
    hoveredPeriod !== null
      ? hoveredPeriod
      : protocolSource !== 'UNAVAILABLE'
      ? Math.min(9, Math.max(0, emissionStatus.periodIndex))
      : 0;
  const inspectedPeriod = EMISSION_PERIODS[inspectedPeriodIdx];

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="space-y-10 sm:space-y-12">
        {/* 1. CINEMATIC TOKENOMICS HERO — VISUALLY DOMINANT */}
        <section className="space-y-4" aria-label="HBZ Tokenomics Hero">
          <QuantumModuleHeader
            subsystem="TOKENOMICS & INVARIANT ENGINE"
            context="Solidity Invariant Enforcement"
            provenance={protocolSource}
            title="HBZ Tokenomics & Precision Distribution Model"
            subtitle="Immutable 100M hard cap, adaptive 180-day emission decay, and on-chain accounting solvency verified per epoch."
            icon="protocol"
          />

          <HBZTokenomicsScene3D
            protocolSource={protocolSource}
            activeCycleIndex={emissionStatus.cycleIndex}
            activePeriodIndex={emissionStatus.periodIndex}
            formattedMiningMinted={formattedMiningMinted}
            formattedReserveRemaining={formattedReserveRemaining}
            reserveFillRatio={protocolSource === 'UNAVAILABLE' ? 1 : reserveRemainingPct / 96}
            selectedPeriod={inspectedPeriodIdx}
            onSelectPeriod={(idx) => setHoveredPeriod(idx)}
          />
        </section>

        {/* 2. COMPACT REAL-TIME SUPPLY STATISTICS — MINIMAL UNBOXED UI */}
        <section className="space-y-5 pt-2" aria-label="Compact Supply Telemetry">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-5 gap-x-4 sm:gap-6">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#8FA3C2] block">
                Maximum Supply
              </span>
              <div className="text-xl sm:text-[26px] font-heading font-bold font-mono-num tracking-tight text-[#0B1324] dark:text-[#F1F5FF] flex items-baseline gap-1.5 flex-wrap">
                <span>100,000,000</span>
                <HBZWithLogo size="2xs" energized />
              </div>
              <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2] block">
                Immutable Hard Cap · Constant
              </span>
            </div>

            <div className="space-y-1 pl-3 sm:pl-5 border-l border-subtle">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#8FA3C2] block">
                Initial Release (4.0%)
              </span>
              <div className="text-xl sm:text-[26px] font-heading font-bold font-mono-num tracking-tight text-[#A21CAF] dark:text-[#E81CFF] flex items-baseline gap-1.5 flex-wrap">
                <span>4,000,000</span>
                <HBZWithLogo size="2xs" energized />
              </div>
              <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2] block">
                Initial Owner Allocation · Constant
              </span>
            </div>

            <div className="space-y-1 pt-4 lg:pt-0 border-t lg:border-t-0 lg:pl-5 lg:border-l border-subtle">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#8FA3C2] block">
                Mining Reserve (96.0%)
              </span>
              <div className="text-xl sm:text-[26px] font-heading font-bold font-mono-num tracking-tight text-[#0369A1] dark:text-[#35D6E8] flex items-baseline gap-1.5 flex-wrap">
                <span>96,000,000</span>
                <HBZWithLogo size="2xs" energized />
              </div>
              <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2] block">
                {formattedReserveRemaining} left · {formattedMiningMinted} minted
              </span>
            </div>

            <div className="space-y-1 pt-4 lg:pt-0 border-t lg:border-t-0 pl-3 sm:pl-5 border-l border-subtle">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#8FA3C2] block">
                Max Epoch Reward
              </span>
              <div className="text-xl sm:text-[26px] font-heading font-bold font-mono-num tracking-tight text-[#B45309] dark:text-[#FBBF24] flex items-baseline gap-1.5 flex-wrap">
                <span>100,000</span>
                <HBZWithLogo size="2xs" energized />
              </div>
              <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2] block">
                Theoretical Ceiling per Epoch
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#334155] dark:text-[#B8C5D9]">
                Live Supply Partitioning across Initial Release, Minted Rewards, and Reserve
              </span>
              <QuantumStatusIndicator kind={protocolSource} />
            </div>

            <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.06] overflow-hidden flex">
              <div
                style={{ width: `${initialReleasePct}%` }}
                className="h-full bg-[#C026D3] dark:bg-[#E81CFF]"
                title="Initial Release: 4,000,000 HBZ (4.0%)"
              />
              {protocolSource !== 'UNAVAILABLE' && miningMintedPct > 0 && (
                <div
                  style={{ width: `${Math.max(0.5, miningMintedPct)}%` }}
                  className="h-full bg-[#059669] dark:bg-[#34D399]"
                  title={`Mining Minted: ${formattedMiningMinted} HBZ`}
                />
              )}
              <div
                style={{
                  width:
                    protocolSource === 'UNAVAILABLE'
                      ? '96%'
                      : `${Math.max(0, reserveRemainingPct)}%`,
                }}
                className={
                  protocolSource === 'UNAVAILABLE'
                    ? 'h-full bg-[#0284C7]/30 dark:bg-[#35D6E8]/25'
                    : 'h-full bg-[#0284C7]/80 dark:bg-[#35D6E8]/75'
                }
                title={`Mining Reserve Remaining: ${formattedReserveRemaining} HBZ`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] font-mono-num text-[#475569] dark:text-[#8D9BB3]">
              <span className="inline-flex items-center gap-1.5">
                <OctagonalMotif size={10} variant="magenta" />
                <span>Initial Release: 4,000,000 HBZ (4.0%)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <OctagonalMotif size={10} variant="emerald" />
                <span>Mining Minted: {formattedMiningMinted === 'UNAVAILABLE' ? 'UNAVAILABLE' : `${formattedMiningMinted} HBZ`}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <OctagonalMotif size={10} variant="cyan" />
                <span>Reserve Remaining: {formattedReserveRemaining === 'UNAVAILABLE' ? 'UNAVAILABLE' : `${formattedReserveRemaining} HBZ`}</span>
              </span>
            </div>
          </div>
        </section>

        {/* 3. DYNAMIC MINTING INVARIANT EXPLANATION */}
        <section className="pt-8 border-t border-subtle space-y-4" aria-label="Dynamic Minting">
          <QuantumSectionHeader
            title="Dynamic Minting: Zero Inflation for Unallocated Rewards"
            icon="protocol"
            motif="cyan"
            bordered={false}
          />
          <p className="text-xs sm:text-sm text-[#334155] dark:text-[#B8C5D9] leading-relaxed max-w-4xl">
            In typical inflationary mining protocols, rewards are pre-minted regardless of participation or precision. In the{' '}
            <strong className="text-[#0B1324] dark:text-[#F1F5FF] whitespace-nowrap">
              Quantum Heisenberg <HBZWithLogo size="2xs" className="ml-0.5" />
            </strong>{' '}
            protocol:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 pt-1 text-xs">
            <div className="space-y-1">
              <span className="text-[#0369A1] dark:text-[#35D6E8] font-semibold block">1. Precision-Scaled Reward</span>
              <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
                Theoretical reward <code className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">K / averageRelativeError</code> only scales up when miners exhibit high aggregate precision.
              </p>
            </div>
            <div className="space-y-1 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-subtle md:pl-5">
              <span className="text-[#047857] dark:text-[#34D399] font-semibold block">2. Exact Allocation Minting</span>
              <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
                Only tokens that are strictly owed to eligible and revealed miners are ever minted (<code className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">_mint(address(this), actualMintAmount)</code>).
              </p>
            </div>
            <div className="space-y-1 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-subtle md:pl-5">
              <span className="text-[#B45309] dark:text-[#FBBF24] font-semibold block">3. Preserved Reserve</span>
              <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
                Unallocated rewards are never created, effectively extending the mining reserve lifespan and safeguarding token purchasing power.
              </p>
            </div>
          </div>
        </section>

        {/* 4. EMISSION DECAY ARCHITECTURE */}
        <section className="pt-8 border-t border-subtle space-y-6" aria-label="Adaptive Emission Cycle">
          <div className="pb-4 border-b border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#334155] dark:text-[#B8C5D9]">
                <span className="font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8]">ADAPTIVE EMISSION ENGINE</span>
                <span>·</span>
                <span>5-Year Reset Cycles · 180-Day Period Decay</span>
              </div>
              <h3 className="font-heading font-bold text-lg sm:text-xl text-[#0B1324] dark:text-[#F1F5FF] mt-1">
                Adaptive Emission Cycle Architecture
              </h3>
              <p className="text-xs text-[#334155] dark:text-[#B8C5D9] mt-0.5 max-w-3xl">
                Strict mathematical decay protects the 96,000,000 HBZ mining reserve against runaway supply shock while incentivizing sustained epoch participation.
              </p>
            </div>

            <div className="text-xs space-y-1 shrink-0 font-mono-num md:pl-5 md:border-l border-subtle">
              <div className="flex justify-between gap-6 text-[#334155] dark:text-[#B8C5D9]">
                <span>Active Cycle:</span>
                <span className="text-[#0369A1] dark:text-[#35D6E8] font-bold">
                  {protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : `Cycle #${emissionStatus.cycleIndex}`}
                </span>
              </div>
              <div className="flex justify-between gap-6 text-[#334155] dark:text-[#B8C5D9]">
                <span>Active Period:</span>
                <span className="text-[#047857] dark:text-[#34D399] font-bold">
                  {protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : `Period #${emissionStatus.periodIndex}`}
                </span>
              </div>
              <div className="flex justify-between gap-6 text-[#334155] dark:text-[#B8C5D9]">
                <span>Period Budget:</span>
                <span className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold inline-flex items-center gap-1">
                  {protocolSource === 'UNAVAILABLE' ? (
                    'UNAVAILABLE'
                  ) : (
                    <>
                      <span>{(Number(emissionStatus.periodBudget) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized />
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Core Principles Grid */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 text-xs pt-1">
            <div className="space-y-1.5">
              <span className="text-[#0369A1] dark:text-[#35D6E8] font-semibold block text-[11px] uppercase">Initial Cycle Budget</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-1.5">
                <span>2,000,000</span>
                <HBZWithLogo size="xs" energized />
              </div>
              <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9]">
                Initial base budget allocated per 5-year cycle ({PROTOCOL_CONSTANTS.EMISSION_CYCLE_DURATION_DAYS.toLocaleString()} days).
              </p>
            </div>

            <div className="space-y-1.5 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-subtle sm:pl-4">
              <span className="text-[#3730A3] dark:text-[#6F85FF] font-semibold block text-[11px] uppercase">180-Day Period Decay</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#3730A3] dark:text-[#6F85FF]">
                10% Decay
              </div>
              <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9]">
                Each {PROTOCOL_CONSTANTS.EMISSION_PERIOD_DAYS}-day window retains 90.00% of previous period (<code>EMISSION_RETAIN_BPS = 9,000</code>).
              </p>
            </div>

            <div className="space-y-1.5 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-subtle lg:pl-4">
              <span className="text-[#047857] dark:text-[#34D399] font-semibold block text-[11px] uppercase">Cycle Duration</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#047857] dark:text-[#34D399]">
                1,825 Days
              </div>
              <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9]">
                Five 365-day years per cycle. Automatically resets if mining reserve remains.
              </p>
            </div>

            <div className="space-y-1.5 pt-3 lg:pt-0 border-t lg:border-t-0 sm:border-l border-subtle sm:pl-4">
              <span className="text-[#B45309] dark:text-[#FBBF24] font-semibold block text-[11px] uppercase">Unused Budget Invariant</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#B45309] dark:text-[#FBBF24]">
                No Token Burn
              </div>
              <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9]">
                Unused period budget expires without being minted or burned, staying in reserve.
              </p>
            </div>
          </div>

          {/* Interactive 10-Period Decay Table & Quantum Emission Envelope */}
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <h4 className="font-heading font-semibold text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Cycle #0 Emission Decay Schedule (10 × 180-Day Periods)</span>
              </h4>
              <span className="text-[11px] text-[#475569] dark:text-[#8D9BB3] font-mono-num">
                budget[p] = (budget[p-1] * 9000) / 10000
              </span>
            </div>

            <div className="pt-2 space-y-3 border-t border-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#475569] dark:text-[#8D9BB3]">
                <span>10-Period Interactive Decay Envelope (hover or tap any node)</span>
                <span className="text-[#0369A1] dark:text-[#35D6E8] font-semibold inline-flex items-center gap-1.5">
                  <span>{inspectedPeriod.p} · {inspectedPeriod.days} · {inspectedPeriod.budget}</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                  <span>({inspectedPeriod.ratio.toFixed(1)}%)</span>
                </span>
              </div>
              <div className="relative">
                <svg viewBox="0 0 1000 76" className="w-full h-20 overflow-visible" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="hbz-emission-curve-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#35D6E8" />
                      <stop offset="55%" stopColor="#6F85FF" />
                      <stop offset="100%" stopColor="#E81CFF" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="68" x2="1000" y2="68" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
                  <path
                    d={EMISSION_PERIODS.map((item, idx) => {
                      const x = 50 + idx * 100;
                      const y = 66 - (item.ratio / 100) * 58;
                      return `${idx === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`;
                    }).join(' ')}
                    fill="none"
                    stroke="url(#hbz-emission-curve-grad)"
                    strokeWidth="2.2"
                  />
                  {EMISSION_PERIODS.map((item, idx) => {
                    const x = 50 + idx * 100;
                    const y = 66 - (item.ratio / 100) * 58;
                    const isActive = protocolSource !== 'UNAVAILABLE' && emissionStatus.periodIndex === idx;
                    const isInspected = inspectedPeriodIdx === idx;
                    return (
                      <g
                        key={item.p}
                        onMouseEnter={() => setHoveredPeriod(idx)}
                        onMouseLeave={() => setHoveredPeriod(null)}
                        className="cursor-pointer"
                      >
                        <line
                          x1={x}
                          y1={y}
                          x2={x}
                          y2={68}
                          stroke={isInspected ? 'rgba(53,214,232,0.60)' : 'rgba(100,116,139,0.22)'}
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r={isActive || isInspected ? 6 : 3.5}
                          fill={isActive ? '#34D399' : isInspected ? '#35D6E8' : '#6F85FF'}
                          stroke="white"
                          strokeWidth="1.5"
                        />
                      </g>
                    );
                  })}
                </svg>

                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 items-end pt-1">
                  {EMISSION_PERIODS.map((item, idx) => {
                    const isActive = protocolSource !== 'UNAVAILABLE' && emissionStatus.periodIndex === idx;
                    const isInspected = inspectedPeriodIdx === idx;
                    return (
                      <button
                        key={item.p}
                        type="button"
                        onMouseEnter={() => setHoveredPeriod(idx)}
                        onFocus={() => setHoveredPeriod(idx)}
                        onClick={() => setHoveredPeriod((prev) => (prev === idx ? null : idx))}
                        className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[42px] sm:min-h-[38px] rounded-lg border transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                          isInspected
                            ? 'bg-sky-50 border-sky-300 dark:bg-[#35D6E8]/12 dark:border-[#35D6E8]/45'
                            : 'border-transparent hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-mono-num ${
                            isActive
                              ? 'text-[#047857] dark:text-[#34D399] font-bold'
                              : isInspected
                              ? 'text-[#0369A1] dark:text-[#35D6E8] font-bold'
                              : 'text-[#475569] dark:text-[#8FA3C2]'
                          }`}
                        >
                          P{idx}
                        </span>
                        <span className="text-[9px] font-mono-num text-[#475569] dark:text-[#8FA3C2]/80">
                          {item.ratio.toFixed(1)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-subtle">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-[#0B1426] text-[#475569] dark:text-[#8FA3C2] border-b border-subtle">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Period</th>
                    <th className="py-2.5 px-3 font-semibold">Time Window</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Period Budget</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Decay Ratio</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Max Epoch Cap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle bg-white dark:bg-[#050B18] font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                  {EMISSION_PERIODS.map((row, idx) => {
                    const isCurrent = protocolSource !== 'UNAVAILABLE' && emissionStatus.periodIndex === idx;
                    const isInspected = hoveredPeriod === idx;
                    return (
                      <tr
                        key={row.p}
                        onMouseEnter={() => setHoveredPeriod(idx)}
                        onMouseLeave={() => setHoveredPeriod(null)}
                        className={
                          isCurrent
                            ? 'bg-emerald-50 dark:bg-[#34D399]/10 text-[#047857] dark:text-[#34D399] font-semibold'
                            : isInspected
                            ? 'bg-sky-50 dark:bg-[#35D6E8]/10 text-[#0369A1] dark:text-[#35D6E8]'
                            : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                        }
                      >
                        <td className="py-2 px-3 flex items-center gap-1.5">
                          {isCurrent && <OctagonalMotif size={10} variant="emerald" />}
                          <span>{row.p}</span>
                        </td>
                        <td className="py-2 px-3 text-[#475569] dark:text-[#8D9BB3]">{row.days}</td>
                        <td className="py-2 px-3 text-right">
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{row.budget}</span>
                            <HBZWithLogo size="2xs" energized />
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right text-[#475569] dark:text-[#8D9BB3]">{row.ratio.toFixed(1)}%</td>
                        <td className="py-2 px-3 text-right text-[#475569] dark:text-[#8D9BB3]">
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{row.cap}</span>
                            <HBZWithLogo size="2xs" energized textClassName="text-[#475569] dark:text-[#8D9BB3]" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Staking & Safety Parameters Grid */}
          <div className="relative z-10 pt-4 border-t border-subtle space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[#0B1324] dark:text-[#F1F5FF]">
              <span className="font-heading font-semibold text-[#0369A1] dark:text-[#35D6E8] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Epoch Staking &amp; Escape Hatch Parameters</span>
              </span>
              <span className="text-[#475569] dark:text-[#8D9BB3] font-mono-num">QuantumHeisenbergToken.sol</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              <div>
                <span className="text-[#475569] dark:text-[#8D9BB3] block text-[10px]">MIN_STAKE_PER_MINER</span>
                <span className="text-sm font-bold font-mono-num text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5 mt-0.5">
                  <span>1,000</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                </span>
                <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block mt-0.5">Accessible barrier to entry</span>
              </div>
              <div className="pt-2.5 sm:pt-0 border-t sm:border-t-0 sm:border-l border-subtle sm:pl-4">
                <span className="text-[#475569] dark:text-[#8D9BB3] block text-[10px]">MAX_STAKE_PER_MINER</span>
                <span className="text-sm font-bold font-mono-num text-[#0369A1] dark:text-[#35D6E8] inline-flex items-center gap-1.5 mt-0.5">
                  <span>50,000</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                </span>
                <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block mt-0.5">Anti-whale decentralization cap</span>
              </div>
              <div className="pt-2.5 lg:pt-0 border-t lg:border-t-0 lg:border-l border-subtle lg:pl-4">
                <span className="text-[#475569] dark:text-[#8D9BB3] block text-[10px]">MAX_MINERS_PER_EPOCH</span>
                <span className="text-sm font-bold font-mono-num text-[#0B1324] dark:text-[#F1F5FF] block mt-0.5">100 Miners</span>
                <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block mt-0.5">Bounded EVM gas execution</span>
              </div>
              <div className="pt-2.5 lg:pt-0 border-t lg:border-t-0 sm:border-l border-subtle sm:pl-4">
                <span className="text-[#475569] dark:text-[#8D9BB3] block text-[10px]">EMERGENCY_DELAY</span>
                <span className="text-sm font-bold font-mono-num text-[#BE123C] dark:text-[#FB7185] block mt-0.5">3 Days (259,200s)</span>
                <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block mt-0.5">Permissionless principal escape</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. TECHNICAL EXPLANATION & PROTOCOL MECHANICS */}
        <section className="pt-8 border-t border-subtle space-y-8" aria-label="Technical Protocol Architecture">
          <div className="pb-4 border-b border-subtle">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#8D9BB3]">
              <span className="font-semibold text-[#0369A1] dark:text-[#35D6E8]">
                On-Chain Protocol Architecture
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">QuantumHeisenbergToken.sol</span>
            </div>
            <h3 className="font-heading font-bold text-lg sm:text-xl text-[#0B1324] dark:text-[#F1F5FF] mt-1 flex items-center gap-2">
              <OctagonalMotif size={14} variant="magenta" />
              <span>Protocol Mechanics &amp; Execution Flow</span>
            </h3>
            <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#B8C5D9] mt-0.5 max-w-3xl">
              End-to-end coordination across commit-reveal phasing, Chainlink First Valid Round oracle settlement, and deterministic epoch reward distribution.
            </p>
          </div>

          {/* 3D Visual Artwork Modules */}
          <div className="space-y-10">
            <section className="space-y-3" aria-label="Protocol Architecture">
              <div className="space-y-1">
                <h4 className="font-heading font-bold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                  <OctagonalMotif size={13} variant="cyan" />
                  <span>01. Protocol Architecture</span>
                </h4>
                <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#B8C5D9] max-w-3xl">
                  Interconnected on-chain coordination between Miner clients, the central HBZ Core contract, Chainlink ETH/USD &amp; Base Sequencer oracles, permissionless keeper settlement, and solvency-checked reserve accounting.
                </p>
              </div>
              <ProtocolArchitectureDiagram />
            </section>

            <section
              className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-white/[0.08]"
              aria-label="Commit-Reveal Lifecycle"
            >
              <div className="space-y-1">
                <h4 className="font-heading font-bold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                  <OctagonalMotif size={13} variant="magenta" />
                  <span>02. Commit–Reveal Lifecycle</span>
                </h4>
                <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#B8C5D9] max-w-3xl">
                  Front-running-resistant epoch cycle splitting prediction duration into equal Commit and Reveal halves, followed by a 1-hour oracle settlement window and permissionless 6-hour / 3-day principal safety hatches.
                </p>
              </div>
              <CommitRevealLifecycleDiagram />
            </section>

            <section
              className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-white/[0.08]"
              aria-label="Oracle First Valid Round"
            >
              <div className="space-y-1">
                <h4 className="font-heading font-bold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                  <OctagonalMotif size={13} variant="emerald" />
                  <span>03. Oracle First Valid Round</span>
                </h4>
                <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#B8C5D9] max-w-3xl">
                  Deterministic snapshot selection guarantees settlement timing cannot alter price truth: the contract locks the first sequential Chainlink round published at or after epoch.endTime inside the 1-hour window.
                </p>
              </div>
              <OracleFirstValidRoundDiagram />
            </section>

            <section
              className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-white/[0.08]"
              aria-label="Mathematical Reward Distribution"
            >
              <div className="space-y-1">
                <h4 className="font-heading font-bold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                  <OctagonalMotif size={13} variant="gold" />
                  <span>04. Reward Distribution Architecture</span>
                </h4>
                <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#B8C5D9] max-w-3xl">
                  Accuracy-bounded epoch rewards split strictly across 2% Keeper Bounty, 1% Fairness Pool, and 97% Main Pool (Top 3 sharing 60% in 3:2:1 ratios and Ranks 4–10 sharing 40% when 10+ miners qualify).
                </p>
              </div>
              <RewardDistributionTreeDiagram />
            </section>
          </div>

          {/* Triple Distinction: Theoretical vs Actual Minted vs Undistributed */}
          <div className="pt-4 border-t border-subtle space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Live On-Chain Settlement Accounting Status
              </span>
              <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475569] dark:text-[#8D9BB3] text-[10px] uppercase font-semibold">1. Theoretical Ceiling</span>
                  <QuantumStatusIndicator kind="CONSTANT" label="FORMULA" className="text-[10px]" />
                </div>
                <div className="text-lg font-heading font-bold text-[#0B1324] dark:text-[#F1F5FF] font-mono-num flex items-center gap-1.5">
                  <span>Up to 100,000</span>
                  <HBZWithLogo size="2xs" energized />
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#8D9BB3] break-words">
                  min(K / averageRelativeError, MAX_EPOCH_REWARD, PeriodRemaining)
                </p>
              </div>

              <div className="space-y-1 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-subtle sm:pl-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#047857] dark:text-[#34D399] text-[10px] uppercase font-semibold">2. Current Epoch Minted</span>
                  <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
                </div>
                <div className="text-lg font-heading font-bold text-[#047857] dark:text-[#34D399] font-mono-num flex items-center gap-1.5">
                  {protocolSource === 'UNAVAILABLE' ? (
                    'UNAVAILABLE'
                  ) : epochData?.statusCalculated ? (
                    <>
                      <span>{(Number(epochData.mintedCoins) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                    </>
                  ) : (
                    <>
                      <span>0</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                      <span className="text-xs font-normal text-[#475569] dark:text-[#8D9BB3]">(Awaiting Settle)</span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-[#047857] dark:text-[#34D399]">
                  Main Allocated + Fairness Allocated + 2% Keeper
                </p>
              </div>

              <div className="space-y-1 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-subtle sm:pl-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#0369A1] dark:text-[#35D6E8] text-[10px] uppercase font-semibold">3. Undistributed (Saved)</span>
                  <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
                </div>
                <div className="text-lg font-heading font-bold text-[#0369A1] dark:text-[#35D6E8] font-mono-num flex items-center gap-1.5">
                  {protocolSource === 'UNAVAILABLE' ? (
                    'UNAVAILABLE'
                  ) : epochData?.statusCalculated ? (
                    <>
                      <span>{(Number(epochData.undistributedMainReward + epochData.undistributedFairnessReward) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                    </>
                  ) : (
                    <>
                      <span>0</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                      <span className="text-xs font-normal text-[#475569] dark:text-[#8D9BB3]">(Awaiting Settle)</span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-[#0369A1] dark:text-[#35D6E8]">
                  Never minted · Preserves 96M Mining Reserve
                </p>
              </div>
            </div>
          </div>

          {/* 2% Accuracy & 10% Non-Reveal Penalty Specification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-subtle text-xs">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#0B1324] dark:text-[#F1F5FF]">
                <span className="font-heading font-bold text-[#047857] dark:text-[#34D399] flex items-center gap-1.5">
                  <HBZIcon name="shield-check" size={16} />
                  2.00% Linear Accuracy Threshold
                </span>
                <span className="font-mono-num text-[10px] text-[#475569] dark:text-[#8D9BB3]">ACCURACY_TOLERANCE_BPS = 200</span>
              </div>
              <div className="font-mono-num text-[11px] text-[#047857] dark:text-[#34D399] overflow-x-auto">
                (delta * 10_000) &lt;= (actualPrice * 200)
              </div>
              <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
                Revealed miners within &le; 2.00% compete for Top 10 Main Pool; revealed miners &gt; 2.00% receive 1% Fairness Pool + 100% principal stake back.
              </p>
            </div>

            <div className="space-y-2 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-subtle md:pl-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#0B1324] dark:text-[#F1F5FF]">
                <span className="font-heading font-bold text-[#BE123C] dark:text-[#FB7185] flex items-center gap-1.5">
                  <HBZIcon name="alert-circle" size={16} />
                  10.00% Non-Reveal Slash &amp; Burn
                </span>
                <span className="font-mono-num text-[10px] text-[#475569] dark:text-[#8D9BB3]">NON_REVEAL_PENALTY_BPS = 1,000</span>
              </div>
              <div className="font-mono-num text-[11px] text-[#BE123C] dark:text-[#FB7185] overflow-x-auto">
                penalty = mulDiv(md.stake, 1_000, 10_000); _burn(address(this), ev.slashed);
              </div>
              <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
                Committed miners who fail to call <code>revealPrediction()</code> before <code>endTime</code> lose 10% of their stake (burned on-chain); 90% remains claimable.
              </p>
            </div>
          </div>
        </section>

        {/* Protocol Solvency & Invariants Audit */}
        <section className="pt-8 border-t border-subtle space-y-5" aria-label="Protocol Solvency">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-subtle">
            <h3 className="font-heading font-bold text-base text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
              <OctagonalMotif size={14} variant="emerald" />
              <HBZIcon name="shield-check" size={20} className="text-[#34D399]" />
              <span>Smart Contract Solvency &amp; Invariant Checks</span>
            </h3>
            <QuantumStatusIndicator
              kind={protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : isSolvent ? 'ON-CHAIN' : 'DOWN'}
              label={`accountingIsSolvent() = ${
                protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : isSolvent ? 'TRUE' : 'FALSE'
              }`}
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#475569] dark:text-[#8D9BB3] text-[11px]">Total Locked Stake</span>
                <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
              </div>
              <span className="font-mono-num font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1.5">
                <span>{formattedLockedStake}</span>
                {formattedLockedStake !== 'UNAVAILABLE' && <HBZWithLogo size="2xs" energized />}
              </span>
              <span className="text-[11px] text-[#475569] dark:text-[#8D9BB3] block">Principal depositor balance</span>
            </div>

            <div className="space-y-1 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-subtle sm:pl-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#475569] dark:text-[#8D9BB3] text-[11px]">Total Reward Liability</span>
                <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
              </div>
              <span className="font-mono-num font-bold text-sm text-[#0369A1] dark:text-[#35D6E8] inline-flex items-center gap-1.5">
                <span>{formattedRewardLiability}</span>
                {formattedRewardLiability !== 'UNAVAILABLE' && (
                  <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                )}
              </span>
              <span className="text-[11px] text-[#475569] dark:text-[#8D9BB3] block">Unclaimed minted rewards</span>
            </div>

            <div className="space-y-1 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-subtle sm:pl-5">
              <span className="text-[#475569] dark:text-[#8D9BB3] block text-[11px]">Solvency Formula</span>
              <span className="font-mono-num font-bold text-sm text-[#047857] dark:text-[#34D399] block">
                balance &ge; stake + liability
              </span>
              <span className="text-[11px] text-[#047857] dark:text-[#34D399]">Verified inside settleQuantumEpoch()</span>
            </div>
          </div>

          <OnChainProofBar compact />
        </section>
      </div>
    </div>
  );
}
