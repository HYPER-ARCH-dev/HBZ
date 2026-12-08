import React from 'react';
import { HBZIcon } from '../components/icons';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import { QuantumWaveBackground } from '../components/QuantumWaveBackground';
import { OnChainProofBar } from '../components/OnChainProofBar';
import {
  HBZWithLogo,
  QuantumChamber,
  QuantumMetricDisplay,
  QuantumModuleHeader,
  QuantumPanel,
  QuantumStatusIndicator,
} from '../components/QuantumUI';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';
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
    <div className="max-w-7xl mx-auto pb-10">
      <div className="space-y-6 sm:space-y-8">
        <QuantumModuleHeader
          subsystem="TOKENOMICS & INVARIANT ENGINE"
          context="Solidity Invariant Enforcement"
          provenance={protocolSource}
          title="HBZ Tokenomics & Precision Distribution Model"
          subtitle="Immutable 100M hard cap, adaptive 180-day emission decay, and on-chain accounting solvency verified per epoch."
          icon="protocol"
        />

        {/* Top Tokenomics Allocation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <QuantumMetricDisplay
            label="Maximum Supply"
            value="100,000,000"
            unit="HBZ"
            provenance="CONSTANT"
            valueClassName="text-[#F1F5FF]"
            sublabel="Absolute Hard Cap (EVM checked)"
          />
          <QuantumMetricDisplay
            label="Initial Release"
            value="4,000,000"
            unit="HBZ"
            provenance="CONSTANT"
            valueClassName="text-[#32DDED]"
            sublabel="Initial Release — 4,000,000 HBZ (Initial Owner Allocation)"
          />
          <QuantumMetricDisplay
            label="Mining Reserve"
            value="96,000,000"
            unit="HBZ"
            provenance="CONSTANT"
            valueClassName="text-[#6F85FF]"
            sublabel={`96.0% Dedicated to Prediction Mining (${formattedReserveRemaining} left)`}
          />
          <QuantumMetricDisplay
            label="Max Epoch Reward"
            value="100,000"
            unit="HBZ"
            provenance="CONSTANT"
            valueClassName="text-[#FBBF24]"
            sublabel={`Theoretical Ceiling per Round (${formattedMiningMinted} minted)`}
          />
        </div>

        {/* Live Supply & Reserve Architecture Spectrum */}
        <QuantumPanel className="p-4 sm:p-6 space-y-4 quantum-surface-protocol">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading font-bold text-base text-[#F1F5FF] flex flex-wrap items-center gap-2">
                <OctagonalMotif size={14} variant="cyan" />
                <span>Supply &amp; Reserve Architecture (100,000,000</span>
                <HBZWithLogo size="2xs" />
                <span>Hard Cap)</span>
              </h3>
              <p className="text-xs text-[#B8C5D9] mt-0.5">
                Real-time partitioning across Initial Release, Minted Mining Rewards, and Unminted Reserve
              </p>
            </div>
            <QuantumStatusIndicator kind={protocolSource} />
          </div>

          <QuantumChamber className="p-3.5 space-y-3">
            <div className="h-3 w-full rounded-full bg-[#050914] border border-white/[0.08] overflow-hidden flex">
              <div
                style={{ width: `${initialReleasePct}%` }}
                className="h-full bg-[#32DDED]"
                title="Initial Release: 4,000,000 HBZ (4.0%)"
              />
              {protocolSource !== 'UNAVAILABLE' && miningMintedPct > 0 && (
                <div
                  style={{ width: `${Math.max(0.5, miningMintedPct)}%` }}
                  className="h-full bg-[#34D399]"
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
                    ? 'h-full bg-[#6F85FF]/20'
                    : 'h-full bg-[#6F85FF]/65'
                }
                title={`Mining Reserve Remaining: ${formattedReserveRemaining} HBZ`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono-num">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#8D9BB3]">
                  <OctagonalMotif size={10} variant="cyan" />
                  <span>Initial Release</span>
                </span>
                <span className="text-[#32DDED] font-semibold inline-flex items-center gap-1">
                  <span>4,000,000</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                  <span>(4.0%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#8D9BB3]">
                  <OctagonalMotif size={10} variant="emerald" />
                  <span>Mining Minted</span>
                </span>
                <span className="text-[#34D399] font-semibold inline-flex items-center gap-1">
                  {protocolSource === 'UNAVAILABLE' ? (
                    'UNAVAILABLE'
                  ) : (
                    <>
                      <span>{formattedMiningMinted}</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#8D9BB3]">
                  <OctagonalMotif size={10} variant="cobalt" />
                  <span>Reserve Remaining</span>
                </span>
                <span className="text-[#6F85FF] font-semibold inline-flex items-center gap-1">
                  {protocolSource === 'UNAVAILABLE' ? (
                    'UNAVAILABLE'
                  ) : (
                    <>
                      <span>{formattedReserveRemaining}</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#6F85FF]" />
                    </>
                  )}
                </span>
              </div>
            </div>
          </QuantumChamber>
        </QuantumPanel>

        {/* Dynamic Minting Invariant Explanation */}
        <QuantumPanel className="p-4 sm:p-6 space-y-4 quantum-surface-protocol">
          <h3 className="font-heading font-bold text-lg text-[#F1F5FF] flex items-center gap-2">
            <OctagonalMotif size={14} variant="cyan" />
            <HBZIcon name="protocol" size={20} className="text-[#32DDED]" />
            <span>Dynamic Minting: Zero Inflation for Unallocated Rewards</span>
          </h3>
          <p className="text-xs sm:text-sm text-[#B8C5D9] leading-relaxed flex flex-wrap items-center gap-1">
            <span>
              In typical inflationary mining protocols, rewards are pre-minted regardless of participation or precision.
              In the <strong>Quantum Heisenberg</strong>
            </span>
            <HBZWithLogo size="2xs" />
            <span>protocol:</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
            <QuantumChamber className="p-3.5 space-y-1 bg-[#0A1020]/90">
              <span className="text-[#32DDED] font-semibold block">1. Precision-Scaled Reward</span>
              <p className="text-[#B8C5D9]">
                Theoretical reward <code className="text-[#F1F5FF]">K / averageRelativeError</code> only scales up when miners exhibit high aggregate precision.
              </p>
            </QuantumChamber>
            <QuantumChamber className="p-3.5 space-y-1 bg-[#0A1020]/90">
              <span className="text-[#34D399] font-semibold block">2. Exact Allocation Minting</span>
              <p className="text-[#B8C5D9]">
                Only tokens that are strictly owed to eligible and revealed miners are ever minted (<code className="text-[#F1F5FF]">_mint(address(this), actualMintAmount)</code>).
              </p>
            </QuantumChamber>
            <QuantumChamber className="p-3.5 space-y-1 bg-[#0A1020]/90">
              <span className="text-[#FBBF24] font-semibold block">3. Preserved Reserve</span>
              <p className="text-[#B8C5D9]">
                Unallocated rewards are never created, effectively extending the mining reserve lifespan and safeguarding token purchasing power.
              </p>
            </QuantumChamber>
          </div>
        </QuantumPanel>

        {/* Adaptive Emission Cycle Section */}
        <QuantumPanel className="relative overflow-hidden p-4 sm:p-6 space-y-5 sm:space-y-6 quantum-surface-protocol">
          <QuantumWaveBackground variant="tokenomics" />
          <div className="relative z-10 pb-4 border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8C5D9]">
                <span className="font-mono-num font-semibold text-[#32DDED]">ADAPTIVE EMISSION ENGINE</span>
                <span>·</span>
                <span>5-Year Reset Cycles · 180-Day Period Decay</span>
              </div>
              <h3 className="font-heading font-bold text-lg sm:text-xl text-[#F1F5FF] mt-1">
                Adaptive Emission Cycle Architecture
              </h3>
              <p className="text-xs text-[#B8C5D9] mt-0.5">
                Strict mathematical decay protects the 96,000,000 HBZ mining reserve against runaway supply shock while incentivizing sustained epoch participation.
              </p>
            </div>

            <QuantumChamber className="p-3 text-xs space-y-1 shrink-0 font-mono-num bg-[#0A1020]/90">
              <div className="flex justify-between gap-4 text-[#B8C5D9]">
                <span>Active Cycle:</span>
                <span className="text-[#32DDED] font-bold">
                  {protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : `Cycle #${emissionStatus.cycleIndex}`}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-[#B8C5D9]">
                <span>Active Period:</span>
                <span className="text-[#34D399] font-bold">
                  {protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : `Period #${emissionStatus.periodIndex}`}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-[#B8C5D9]">
                <span>Period Budget:</span>
                <span className="text-[#F1F5FF] inline-flex items-center gap-1">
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
            </QuantumChamber>
          </div>

          {/* Core Principles Grid */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <QuantumChamber className="p-4 space-y-1.5 bg-[#0A1020]/90">
              <span className="text-[#32DDED] font-semibold block text-[11px] uppercase">Initial Cycle Budget</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#F1F5FF] flex items-center gap-1.5">
                <span>2,000,000</span>
                <HBZWithLogo size="xs" energized />
              </div>
              <p className="text-[11px] text-[#B8C5D9]">
                Initial base budget allocated per 5-year cycle ({PROTOCOL_CONSTANTS.EMISSION_CYCLE_DURATION_DAYS.toLocaleString()} days).
              </p>
            </QuantumChamber>

            <QuantumChamber className="p-4 space-y-1.5 bg-[#0A1020]/90">
              <span className="text-[#6F85FF] font-semibold block text-[11px] uppercase">180-Day Period Decay</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#6F85FF]">
                10% Decay
              </div>
              <p className="text-[11px] text-[#B8C5D9]">
                Each {PROTOCOL_CONSTANTS.EMISSION_PERIOD_DAYS}-day window retains 90.00% of previous period (<code>EMISSION_RETAIN_BPS = 9,000</code>).
              </p>
            </QuantumChamber>

            <QuantumChamber className="p-4 space-y-1.5 bg-[#0A1020]/90">
              <span className="text-[#34D399] font-semibold block text-[11px] uppercase">Cycle Duration</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#34D399]">
                1,825 Days
              </div>
              <p className="text-[11px] text-[#B8C5D9]">
                Five 365-day years per cycle. Automatically resets if mining reserve remains.
              </p>
            </QuantumChamber>

            <QuantumChamber className="p-4 space-y-1.5 bg-[#0A1020]/90">
              <span className="text-[#FBBF24] font-semibold block text-[11px] uppercase">Unused Budget Invariant</span>
              <div className="text-xl font-heading font-bold font-mono-num text-[#FBBF24]">
                No Token Burn
              </div>
              <p className="text-[11px] text-[#B8C5D9]">
                Unused period budget expires without being minted or burned, staying in reserve.
              </p>
            </QuantumChamber>
          </div>

          {/* Interactive 10-Period Decay Table & Quantum Emission Envelope */}
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <h4 className="font-heading font-semibold text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Cycle #0 Emission Decay Schedule (10 × 180-Day Periods)</span>
              </h4>
              <span className="text-[11px] text-[#8D9BB3] font-mono-num">
                budget[p] = (budget[p-1] * 9000) / 10000
              </span>
            </div>

            <QuantumChamber className="p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#8D9BB3]">
                <span>10-Period Interactive Decay Envelope (hover or tap any node)</span>
                <span className="text-[#32DDED] inline-flex items-center gap-1.5">
                  <span>{inspectedPeriod.p} · {inspectedPeriod.days} · {inspectedPeriod.budget}</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                  <span>({inspectedPeriod.ratio.toFixed(1)}%)</span>
                </span>
              </div>
              <div className="relative">
                <svg viewBox="0 0 1000 76" className="w-full h-20 overflow-visible" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="hbz-emission-curve-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#32DDED" />
                      <stop offset="55%" stopColor="#3545FF" />
                      <stop offset="100%" stopColor="#EC00FF" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="68" x2="1000" y2="68" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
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
                          stroke={isInspected ? 'rgba(50,221,237,0.45)' : 'rgba(148,178,224,0.12)'}
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r={isActive || isInspected ? 6 : 3.5}
                          fill={isActive ? '#34D399' : isInspected ? '#32DDED' : '#6F85FF'}
                          stroke="#050914"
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
                        className={`flex flex-col items-center gap-0.5 py-1 rounded-md transition-colors ${
                          isInspected ? 'bg-[#32DDED]/12' : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-mono-num ${
                            isActive
                              ? 'text-[#34D399] font-bold'
                              : isInspected
                              ? 'text-[#32DDED] font-bold'
                              : 'text-[#8D9BB3]'
                          }`}
                        >
                          P{idx}
                        </span>
                        <span className="text-[9px] font-mono-num text-[#8D9BB3]/80">
                          {item.ratio.toFixed(1)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </QuantumChamber>

            <div className="overflow-x-auto rounded-xl border border-subtle">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0A1020] text-[#8D9BB3] border-b border-subtle">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Period</th>
                    <th className="py-2.5 px-3 font-semibold">Time Window</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Period Budget</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Decay Ratio</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Max Epoch Cap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle bg-[#050914] font-mono-num text-[#F1F5FF]">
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
                            ? 'bg-[#34D399]/10 text-[#34D399] font-semibold'
                            : isInspected
                            ? 'bg-[#32DDED]/10 text-[#32DDED]'
                            : 'hover:bg-white/[0.03]'
                        }
                      >
                        <td className="py-2 px-3 flex items-center gap-1.5">
                          {isCurrent && <OctagonalMotif size={10} variant="emerald" />}
                          <span>{row.p}</span>
                        </td>
                        <td className="py-2 px-3 text-[#8D9BB3]">{row.days}</td>
                        <td className="py-2 px-3 text-right">
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{row.budget}</span>
                            <HBZWithLogo size="2xs" energized />
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right text-[#8D9BB3]">{row.ratio.toFixed(1)}%</td>
                        <td className="py-2 px-3 text-right text-[#8D9BB3]">
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{row.cap}</span>
                            <HBZWithLogo size="2xs" energized textClassName="text-[#8D9BB3]" />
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
          <QuantumChamber className="p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[#F1F5FF]">
              <span className="font-heading font-semibold text-[#32DDED] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Epoch Staking &amp; Escape Hatch Parameters</span>
              </span>
              <span className="text-[#8D9BB3] font-mono-num">QuantumHeisenbergToken.sol</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="p-2.5 bg-[#050914] rounded-lg border border-subtle">
                <span className="text-[#8D9BB3] block text-[10px]">MIN_STAKE_PER_MINER</span>
                <span className="text-sm font-bold font-mono-num text-[#34D399] inline-flex items-center gap-1.5 mt-0.5">
                  <span>1,000</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                </span>
                <span className="text-[10px] text-[#8D9BB3] block mt-0.5">Accessible barrier to entry</span>
              </div>
              <div className="p-2.5 bg-[#050914] rounded-lg border border-subtle">
                <span className="text-[#8D9BB3] block text-[10px]">MAX_STAKE_PER_MINER</span>
                <span className="text-sm font-bold font-mono-num text-[#32DDED] inline-flex items-center gap-1.5 mt-0.5">
                  <span>50,000</span>
                  <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                </span>
                <span className="text-[10px] text-[#8D9BB3] block mt-0.5">Anti-whale decentralization cap</span>
              </div>
              <div className="p-2.5 bg-[#050914] rounded-lg border border-subtle">
                <span className="text-[#8D9BB3] block text-[10px]">MAX_MINERS_PER_EPOCH</span>
                <span className="text-sm font-bold font-mono-num text-[#F1F5FF] block mt-0.5">100 Miners</span>
                <span className="text-[10px] text-[#8D9BB3] block mt-0.5">Bounded EVM gas execution</span>
              </div>
              <div className="p-2.5 bg-[#050914] rounded-lg border border-subtle">
                <span className="text-[#8D9BB3] block text-[10px]">EMERGENCY_DELAY</span>
                <span className="text-sm font-bold font-mono-num text-[#FB7185] block mt-0.5">3 Days (259,200s)</span>
                <span className="text-[10px] text-[#8D9BB3] block mt-0.5">Permissionless principal escape</span>
              </div>
            </div>
          </QuantumChamber>
        </QuantumPanel>

        {/* Visual Reward Distribution Tree Diagram */}
        <QuantumPanel className="p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="pb-3 border-b border-subtle">
            <h3 className="font-heading font-bold text-lg text-[#F1F5FF] flex items-center gap-2">
              <OctagonalMotif size={14} variant="magenta" />
              <span>Mathematical Reward Distribution Architecture</span>
            </h3>
            <p className="text-xs text-[#8D9BB3] mt-0.5">
              Visual flow of deterministic reward allocations per settled epoch
            </p>
          </div>

          {/* Triple Distinction: Theoretical vs Actual Minted vs Undistributed */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <QuantumChamber className="p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8D9BB3] text-[10px] uppercase font-semibold">1. Theoretical Ceiling</span>
                <QuantumStatusIndicator kind="CONSTANT" label="FORMULA" className="text-[10px]" />
              </div>
              <div className="text-lg font-heading font-bold text-[#F1F5FF] font-mono-num flex items-center gap-1.5">
                <span>Up to 100,000</span>
                <HBZWithLogo size="2xs" energized />
              </div>
              <p className="text-[10px] text-[#8D9BB3] break-words">
                min(K / averageRelativeError, MAX_EPOCH_REWARD, PeriodRemaining)
              </p>
            </QuantumChamber>

            <QuantumChamber className="p-4 border-[#34D399]/30 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#34D399] text-[10px] uppercase font-semibold">2. Current Epoch Minted</span>
                <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
              </div>
              <div className="text-lg font-heading font-bold text-[#34D399] font-mono-num flex items-center gap-1.5">
                {protocolSource === 'UNAVAILABLE' ? (
                  'UNAVAILABLE'
                ) : epochData?.statusCalculated ? (
                  <>
                    <span>{(Number(epochData.mintedCoins) / 1e18).toLocaleString()}</span>
                    <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                  </>
                ) : (
                  <>
                    <span>0</span>
                    <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                    <span className="text-xs font-normal text-[#8D9BB3]">(Awaiting Settle)</span>
                  </>
                )}
              </div>
              <p className="text-[10px] text-[#34D399]">
                Main Allocated + Fairness Allocated + 2% Keeper
              </p>
            </QuantumChamber>

            <QuantumChamber className="p-4 border-[#32DDED]/30 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#32DDED] text-[10px] uppercase font-semibold">3. Undistributed (Saved)</span>
                <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
              </div>
              <div className="text-lg font-heading font-bold text-[#32DDED] font-mono-num flex items-center gap-1.5">
                {protocolSource === 'UNAVAILABLE' ? (
                  'UNAVAILABLE'
                ) : epochData?.statusCalculated ? (
                  <>
                    <span>{(Number(epochData.undistributedMainReward + epochData.undistributedFairnessReward) / 1e18).toLocaleString()}</span>
                    <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                  </>
                ) : (
                  <>
                    <span>0</span>
                    <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                    <span className="text-xs font-normal text-[#8D9BB3]">(Awaiting Settle)</span>
                  </>
                )}
              </div>
              <p className="text-[10px] text-[#32DDED]">
                Never minted · Preserves 96M Mining Reserve
              </p>
            </QuantumChamber>
          </div>

          {/* Tree flow container */}
          <div className="space-y-4">
            <QuantumChamber className="p-4 border-[#32DDED]/40 text-center">
              <span className="text-xs text-[#8D9BB3] uppercase tracking-wider block font-semibold">
                Theoretical Epoch Mining Reward (100% = 10,000 BPS)
              </span>
              <span className="text-lg font-heading font-bold text-[#F1F5FF] mt-0.5 inline-flex items-center justify-center gap-1.5">
                <span>Up to 100,000</span>
                <HBZWithLogo size="xs" energized />
              </span>
              <span className="text-[11px] text-[#32DDED] block">
                Calculated via: K_RELATIVE_CONSTANT / averageRelativeError (Bounded by Reserve &amp; Period Budget)
              </span>
            </QuantumChamber>

            {/* Level 1 Split: 2% Keeper + 1% Fairness + 97% Main */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4 space-y-3">
                <QuantumChamber className="p-4 border-[#34D399]/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-xs text-[#34D399]">
                      2% Keeper Reward
                    </span>
                    <span className="text-[10px] font-mono-num text-[#8D9BB3]">200 BPS</span>
                  </div>
                  <p className="text-xs text-[#8D9BB3] leading-relaxed">
                    Minted directly to <code className="text-[#34D399]">msg.sender</code> who executes{' '}
                    <code>settleQuantumEpoch()</code> inside the 1-hour snapshot window.
                  </p>
                </QuantumChamber>

                <QuantumChamber className="p-4 border-[#FBBF24]/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-xs text-[#FBBF24]">
                      1% Fairness Pool
                    </span>
                    <span className="text-[10px] font-mono-num text-[#8D9BB3]">100 BPS</span>
                  </div>
                  <p className="text-xs text-[#8D9BB3] leading-relaxed">
                    Distributed <strong>proportionally to locked stake</strong> among revealed miners outside the 2.00% tolerance bound. If none, unminted.
                  </p>
                </QuantumChamber>
              </div>

              <QuantumChamber className="md:col-span-8 p-4 border-[#32DDED]/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-xs text-[#32DDED]">
                    97% Main Reward Pool (theoreticalReward - keeper - fairness)
                  </span>
                  <span className="text-[10px] font-mono-num text-[#8D9BB3]">9,700 BPS</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 bg-[#0A1020] border border-subtle rounded-lg space-y-1.5 text-xs">
                    <div className="font-semibold text-[#F1F5FF] flex justify-between">
                      <span>Top 3 Precision Pool</span>
                      <span className="text-[#32DDED]">60% of Main</span>
                    </div>
                    <p className="text-[#8D9BB3] text-[11px]">
                      <code>TOP_THREE_POOL_BPS = 6,000</code> · 3:2:1 weights:
                    </p>
                    <ul className="text-[11px] space-y-1 text-[#F1F5FF] font-mono-num">
                      <li className="flex justify-between">
                        <span>• Rank 1:</span> <span>3/6 Share (50.0%)</span>
                      </li>
                      <li className="flex justify-between">
                        <span>• Rank 2:</span> <span>2/6 Share (33.3%)</span>
                      </li>
                      <li className="flex justify-between">
                        <span>• Rank 3:</span> <span>1/6 Share (16.7%)</span>
                      </li>
                    </ul>
                  </div>

                  <div className="p-3 bg-[#0A1020] border border-subtle rounded-lg space-y-1.5 text-xs">
                    <div className="font-semibold text-[#F1F5FF] flex justify-between">
                      <span>Rank 4–10 Pool</span>
                      <span className="text-[#6F85FF]">40% of Main</span>
                    </div>
                    <p className="text-[#8D9BB3] text-[11px]">
                      <code>OTHER_POOL_BPS = 4,000</code> · Unlocked if <code>eligibleCount &ge; 10</code>:
                    </p>
                    <ul className="text-[11px] space-y-1 text-[#8D9BB3]">
                      <li>• Rank weights 8:7:6:5:4:3:2 (total 35)</li>
                      <li>• Each share capped at Rank 3 reward</li>
                      <li>• If &lt; 10 eligible: <code>OtherPoolDeferred</code> (unminted)</li>
                    </ul>
                  </div>
                </div>
              </QuantumChamber>
            </div>
          </div>

          {/* 2% Accuracy & 10% Non-Reveal Penalty Specification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <QuantumChamber className="p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#F1F5FF]">
                <span className="font-heading font-bold text-[#34D399] flex items-center gap-1.5">
                  <HBZIcon name="shield-check" size={16} />
                  2.00% Linear Accuracy Threshold
                </span>
                <span className="font-mono-num text-[10px] text-[#8D9BB3]">ACCURACY_TOLERANCE_BPS = 200</span>
              </div>
              <div className="p-2.5 bg-[#050914] rounded font-mono-num text-[11px] text-[#34D399] overflow-x-auto">
                (delta * 10_000) &lt;= (actualPrice * 200)
              </div>
              <p className="text-[11px] text-[#8D9BB3]">
                Revealed miners within &le; 2.00% compete for Top 10 Main Pool; revealed miners &gt; 2.00% receive 1% Fairness Pool + 100% principal stake back.
              </p>
            </QuantumChamber>

            <QuantumChamber className="p-4 border-[#FB7185]/30 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#F1F5FF]">
                <span className="font-heading font-bold text-[#FB7185] flex items-center gap-1.5">
                  <HBZIcon name="alert-circle" size={16} />
                  10.00% Non-Reveal Slash &amp; Burn
                </span>
                <span className="font-mono-num text-[10px] text-[#8D9BB3]">NON_REVEAL_PENALTY_BPS = 1,000</span>
              </div>
              <div className="p-2.5 bg-[#050914] rounded font-mono-num text-[11px] text-[#FB7185] overflow-x-auto">
                penalty = mulDiv(md.stake, 1_000, 10_000); _burn(address(this), ev.slashed);
              </div>
              <p className="text-[11px] text-[#8D9BB3]">
                Committed miners who fail to call <code>revealPrediction()</code> before <code>endTime</code> lose 10% of their stake (burned on-chain); 90% remains claimable.
              </p>
            </QuantumChamber>
          </div>
        </QuantumPanel>

        {/* Protocol Solvency & Invariants Audit */}
        <QuantumPanel className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-subtle">
            <h3 className="font-heading font-bold text-base text-[#F1F5FF] flex items-center gap-2">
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs">
            <QuantumChamber className="p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8D9BB3] text-[11px]">Total Locked Stake</span>
                <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
              </div>
              <span className="font-mono-num font-bold text-sm text-[#F1F5FF] mt-0.5 inline-flex items-center gap-1.5">
                <span>{formattedLockedStake}</span>
                {formattedLockedStake !== 'UNAVAILABLE' && <HBZWithLogo size="2xs" energized />}
              </span>
              <span className="text-[10px] text-[#8D9BB3] block">Principal depositor balance</span>
            </QuantumChamber>

            <QuantumChamber className="p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8D9BB3] text-[11px]">Total Reward Liability</span>
                <QuantumStatusIndicator kind={protocolSource} className="text-[10px]" />
              </div>
              <span className="font-mono-num font-bold text-sm text-[#32DDED] mt-0.5 inline-flex items-center gap-1.5">
                <span>{formattedRewardLiability}</span>
                {formattedRewardLiability !== 'UNAVAILABLE' && (
                  <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                )}
              </span>
              <span className="text-[10px] text-[#8D9BB3] block">Unclaimed minted rewards</span>
            </QuantumChamber>

            <QuantumChamber className="p-3.5">
              <span className="text-[#8D9BB3] block text-[11px]">Solvency Formula</span>
              <span className="font-mono-num font-bold text-sm text-[#34D399] mt-0.5 block">
                balance &ge; stake + liability
              </span>
              <span className="text-[10px] text-[#34D399]">Verified inside settleQuantumEpoch()</span>
            </QuantumChamber>
          </div>

          <OnChainProofBar compact />
        </QuantumPanel>
      </div>
    </div>
  );
}
