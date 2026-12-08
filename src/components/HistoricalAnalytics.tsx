import React, { useState, useMemo } from 'react';
import { HBZIcon } from './icons';
import { OctagonalMotif } from './QuantumOrnaments';
import { QuantumPanel, QuantumChamber, QuantumMetricDisplay, QuantumStatusIndicator, HBZWithLogo } from './QuantumUI';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';
import { HistoricalEpochRecord } from '../types/protocol';
import { BASE_MAINNET, BASE_SEPOLIA } from '../contracts/config';

export function HistoricalAnalytics() {
  const { isLiveOnChain, historicalEpochs } = useProtocol();
  const { chainId, isDemoMode } = useWallet();

  const [hoveredEpochId, setHoveredEpochId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterThreshold, setFilterThreshold] = useState<'all' | 'within' | 'outside'>('all');
  const [expandedEpochId, setExpandedEpochId] = useState<number | null>(null);

  const isSepolia = chainId === 84532;
  const explorerUrl = isSepolia ? BASE_SEPOLIA.blockExplorers.default.url : BASE_MAINNET.blockExplorers.default.url;

  // Filter & Search records
  const filteredEpochs = useMemo(() => {
    return historicalEpochs.filter((ep) => {
      const matchSearch =
        !searchQuery ||
        ep.epochId.toString().includes(searchQuery.trim()) ||
        ep.winningMiner.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        ep.chainlinkRoundId.includes(searchQuery.trim());

      const matchFilter =
        filterThreshold === 'all' ||
        (filterThreshold === 'within' && ep.within2PercentThreshold) ||
        (filterThreshold === 'outside' && !ep.within2PercentThreshold);

      return matchSearch && matchFilter;
    });
  }, [historicalEpochs, searchQuery, filterThreshold]);

  // Aggregate Performance Metrics
  const metrics = useMemo(() => {
    if (historicalEpochs.length === 0) {
      return {
        hasData: false,
        accuracyRate: null as number | null,
        maeUsd: null as number | null,
        maeBps: null as number | null,
        consensusEfficiency: null as number | null,
        totalMinted: 0,
      };
    }

    const withinCount = historicalEpochs.filter((e) => e.within2PercentThreshold).length;
    const accuracyRate = (withinCount / historicalEpochs.length) * 100;

    const sumDeltaUsd = historicalEpochs.reduce((acc, e) => acc + Math.abs(e.deltaUsd), 0);
    const sumDeltaBps = historicalEpochs.reduce((acc, e) => acc + e.deltaBps, 0);
    const maeUsd = sumDeltaUsd / historicalEpochs.length;
    const maeBps = sumDeltaBps / historicalEpochs.length;

    const totalMiners = historicalEpochs.reduce((acc, e) => acc + e.minerCount, 0);
    const totalEligible = historicalEpochs.reduce((acc, e) => acc + e.eligibleMinerCount, 0);
    const consensusEfficiency = totalMiners > 0 ? (totalEligible / totalMiners) * 100 : 0;

    const totalMinted = historicalEpochs.reduce((acc, e) => acc + e.mintedHbz, 0);

    return {
      hasData: true,
      accuracyRate: Number(accuracyRate.toFixed(1)),
      maeUsd: Number(maeUsd.toFixed(2)),
      maeBps: Number(maeBps.toFixed(1)),
      consensusEfficiency: Number(consensusEfficiency.toFixed(1)),
      totalMinted,
    };
  }, [historicalEpochs]);

  // SVG Multi-Epoch Visualizer Configuration
  // Sort chronologically for chart display (oldest to newest)
  const chartData = useMemo(() => {
    return [...historicalEpochs].sort((a, b) => a.epochId - b.epochId);
  }, [historicalEpochs]);

  const chartHeight = 200;
  const chartWidth = 720;
  const paddingX = 36;
  const paddingY = 22;

  const minPrice = useMemo(() => {
    if (chartData.length === 0) return 0;
    const all = chartData.flatMap((d) => [d.toleranceLowerUsd, d.oracleSettlementPriceUsd, d.averagePredictionUsd]);
    return Math.min(...all) * 0.996;
  }, [chartData]);

  const maxPrice = useMemo(() => {
    if (chartData.length === 0) return 0;
    const all = chartData.flatMap((d) => [d.toleranceUpperUsd, d.oracleSettlementPriceUsd, d.averagePredictionUsd]);
    return Math.max(...all) * 1.004;
  }, [chartData]);

  const priceRange = maxPrice - minPrice || 1;

  const getY = (val: number) => {
    return chartHeight - paddingY - ((val - minPrice) / priceRange) * (chartHeight - paddingY * 2);
  };

  const getX = (index: number) => {
    if (chartData.length <= 1) return chartWidth / 2;
    return paddingX + (index / (chartData.length - 1)) * (chartWidth - paddingX * 2);
  };

  // Build SVG Paths
  const oracleLineD = useMemo(() => {
    if (chartData.length === 0) return '';
    return chartData.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.oracleSettlementPriceUsd).toFixed(1)}`).join(' ');
  }, [chartData, minPrice, maxPrice]);

  const predictionLineD = useMemo(() => {
    if (chartData.length === 0) return '';
    return chartData.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.averagePredictionUsd).toFixed(1)}`).join(' ');
  }, [chartData, minPrice, maxPrice]);

  // Corridor area: upper line forward, lower line backwards
  const corridorAreaD = useMemo(() => {
    if (chartData.length === 0) return '';
    const upperPoints = chartData.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.toleranceUpperUsd).toFixed(1)}`).join(' ');
    const lowerPoints = [...chartData].reverse().map((d, i) => {
      const origIndex = chartData.length - 1 - i;
      return `L ${getX(origIndex).toFixed(1)} ${getY(d.toleranceLowerUsd).toFixed(1)}`;
    }).join(' ');
    return `${upperPoints} ${lowerPoints} Z`;
  }, [chartData, minPrice, maxPrice]);

  const activeHoveredEpoch = useMemo(() => {
    if (hoveredEpochId === null) return chartData[chartData.length - 1] || null;
    return chartData.find((d) => d.epochId === hoveredEpochId) || null;
  }, [chartData, hoveredEpochId]);

  const provenanceBadge = isLiveOnChain ? 'ON-CHAIN' : isDemoMode ? 'DEMO' : 'UNAVAILABLE';

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* KPI Cards Header */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <QuantumMetricDisplay
          label="Protocol Accuracy"
          value={metrics.accuracyRate !== null ? `${metrics.accuracyRate}%` : '—'}
          provenance={metrics.hasData ? provenanceBadge : 'UNAVAILABLE'}
          valueClassName="text-[#34D399]"
          sublabel={
            metrics.accuracyRate !== null
              ? 'Within ±2.00% (200 BPS) threshold'
              : '0 settled epochs recorded'
          }
        />

        <QuantumMetricDisplay
          label="Mean Absolute Error"
          value={metrics.maeUsd !== null ? `±$${metrics.maeUsd}` : '—'}
          unit={metrics.maeBps !== null ? `(${metrics.maeBps} BPS)` : undefined}
          provenance={metrics.hasData ? provenanceBadge : 'UNAVAILABLE'}
          valueClassName="text-[#32DDED]"
          sublabel="Average spread vs Chainlink official settlement"
        />

        <QuantumMetricDisplay
          label="Consensus Efficiency"
          value={metrics.consensusEfficiency !== null ? `${metrics.consensusEfficiency}%` : '—'}
          provenance={metrics.hasData ? provenanceBadge : 'UNAVAILABLE'}
          valueClassName="text-[#6F85FF]"
          sublabel="Revealed miners who met ±2.00% threshold"
        />

        <QuantumMetricDisplay
          label="Cumulative Minted"
          value={metrics.hasData ? metrics.totalMinted.toLocaleString() : '—'}
          unit={metrics.hasData ? 'HBZ' : undefined}
          provenance={metrics.hasData ? provenanceBadge : 'UNAVAILABLE'}
          sublabel={`Actually minted across ${historicalEpochs.length} settled epochs`}
        />
      </div>

      {/* Main Interactive Divergence Chart */}
      <QuantumPanel className="p-4 sm:p-6 quantum-surface-analytics">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8C5D9]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#32DDED]">
                <OctagonalMotif size={12} variant="cyan" />
                <span>Oracle Alignment Matrix</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Settled Epoch History</span>
              <span aria-hidden="true">·</span>
              <QuantumStatusIndicator
                kind={chartData.length === 0 ? 'UNAVAILABLE' : isLiveOnChain ? 'ON-CHAIN' : 'DEMO'}
                label={chartData.length === 0 ? 'UNAVAILABLE' : isLiveOnChain ? 'ON-CHAIN ACTUAL' : 'DEMO SIMULATED'}
              />
            </div>
            <h3 className="font-heading font-bold text-base sm:text-xl text-[#F1F5FF] mt-0.5">
              Consensus Prediction vs. Chainlink Settlement Price
            </h3>
          </div>

          {/* Chart Legends */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-[#32DDED]">
              <span className="w-3 h-0.5 bg-[#32DDED] inline-block" />
              <span>Oracle Price</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#6F85FF]">
              <span className="w-3 h-0.5 bg-[#6F85FF] inline-block" />
              <span>Avg Prediction</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#32DDED]/80">
              <span className="w-3 h-2 bg-[#32DDED]/15 border border-[#32DDED]/40 inline-block rounded-xs" />
              <span>±2.00% Corridor</span>
            </div>
          </div>
        </div>

        {/* SVG Multi-Epoch Chart Canvas OR Honest Empty State */}
        {chartData.length === 0 ? (
          <div className="mt-4 py-10 px-4 rounded-xl bg-[#0A1020] border border-white/[0.06] text-center space-y-1.5">
            <p className="text-sm font-heading font-semibold text-[#F1F5FF]">
              No Settled Epochs Recorded Yet
            </p>
            <p className="text-xs text-[#8D9BB3] max-w-md mx-auto">
              {isLiveOnChain
                ? 'Historical settlement data will plot here as soon as on-chain epochs finalize via settleQuantumEpoch().'
                : 'Advance and settle an epoch in the Mining tab to inspect simulated oracle alignment vs. ±2% corridor.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 relative overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-40 sm:h-56 select-none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="corridorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#32DDED" stopOpacity="0.16" />
                  <stop offset="50%" stopColor="#3545FF" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#32DDED" stopOpacity="0.16" />
                </linearGradient>
                <linearGradient id="oracleAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#32DDED" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#32DDED" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid lines */}
              {[0.2, 0.5, 0.8].map((ratio, idx) => {
                const y = chartHeight - paddingY - ratio * (chartHeight - paddingY * 2);
                const priceLabel = (minPrice + ratio * priceRange).toFixed(0);
                return (
                  <g key={idx}>
                    <line
                      x1={paddingX}
                      y1={y}
                      x2={chartWidth - paddingX}
                      y2={y}
                      stroke="#1D2A40"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={chartWidth - paddingX + 5}
                      y={y + 3}
                      fill="#8D9BB3"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      ${priceLabel}
                    </text>
                  </g>
                );
              })}

              {/* Shaded 2.00% Tolerance Corridor */}
              {corridorAreaD && (
                <path
                  d={corridorAreaD}
                  fill="url(#corridorGrad)"
                  stroke="#32DDED"
                  strokeWidth="0.8"
                  strokeDasharray="3 3"
                  opacity="0.8"
                />
              )}

              {/* Prediction Average Line */}
              {predictionLineD && (
                <path
                  d={predictionLineD}
                  fill="none"
                  stroke="#6F85FF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Subtle Luminous Area under Oracle Curve */}
              {oracleLineD && chartData.length > 1 && (
                <path
                  d={`${oracleLineD} L ${getX(chartData.length - 1).toFixed(1)} ${(chartHeight - paddingY).toFixed(1)} L ${getX(0).toFixed(1)} ${(chartHeight - paddingY).toFixed(1)} Z`}
                  fill="url(#oracleAreaGrad)"
                />
              )}

              {/* Oracle Settlement Line */}
              {oracleLineD && (
                <path
                  d={oracleLineD}
                  fill="none"
                  stroke="#32DDED"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points & Interactive Hairline Crosshair */}
              {chartData.map((d, i) => {
                const cx = getX(i);
                const cyOracle = getY(d.oracleSettlementPriceUsd);
                const cyPred = getY(d.averagePredictionUsd);
                const isSelected = activeHoveredEpoch?.epochId === d.epochId;

                return (
                  <g
                    key={d.epochId}
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredEpochId(d.epochId)}
                    onClick={() => {
                      setHoveredEpochId(d.epochId);
                      setExpandedEpochId(expandedEpochId === d.epochId ? null : d.epochId);
                    }}
                  >
                    {isSelected && (
                      <>
                        <line
                          x1={cx}
                          y1={paddingY}
                          x2={cx}
                          y2={chartHeight - paddingY}
                          stroke="rgba(50,221,237,0.4)"
                          strokeWidth="1"
                        />
                        <line
                          x1={paddingX}
                          y1={cyOracle}
                          x2={chartWidth - paddingX}
                          y2={cyOracle}
                          stroke="rgba(50,221,237,0.25)"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                      </>
                    )}
                    <rect
                      x={cx - 18}
                      y={paddingY}
                      width={36}
                      height={chartHeight - paddingY * 2}
                      fill={isSelected ? '#32DDED' : 'transparent'}
                      fillOpacity={isSelected ? 0.08 : 0}
                      rx="4"
                    />
                    <line
                      x1={cx}
                      y1={cyOracle}
                      x2={cx}
                      y2={cyPred}
                      stroke="#FBBF24"
                      strokeWidth={isSelected ? '2' : '1'}
                      strokeDasharray={isSelected ? 'none' : '2 2'}
                    />
                    <circle
                      cx={cx}
                      cy={cyOracle}
                      r={isSelected ? 5 : 3.5}
                      fill="#32DDED"
                      stroke="#050914"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={cx}
                      cy={cyPred}
                      r={isSelected ? 4.5 : 3}
                      fill="#6F85FF"
                      stroke="#050914"
                      strokeWidth="1.5"
                    />
                    <text
                      x={cx}
                      y={chartHeight - 5}
                      fill={isSelected ? '#32DDED' : '#B8C5D9'}
                      fontSize="10"
                      textAnchor="middle"
                      fontWeight={isSelected ? 'bold' : 'normal'}
                      fontFamily="monospace"
                    >
                      #{d.epochId}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Hover Scrub Info Bar (Mobile Responsive Grid) */}
        {activeHoveredEpoch && (
          <QuantumChamber className="mt-3 p-3.5 border-[#32DDED]/30 space-y-2.5 text-xs bg-[#0A1020]/90">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#32DDED] font-mono-num">
                  Epoch #{activeHoveredEpoch.epochId}
                </span>
                <span className="text-[#8D9BB3]">·</span>
                <span className="text-[#B8C5D9]">
                  Settled {new Date(activeHoveredEpoch.settledAtTimestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <QuantumStatusIndicator
                kind={activeHoveredEpoch.isOnChain ? 'ON-CHAIN' : 'DEMO'}
                className="text-[10px]"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 sm:gap-5 text-xs">
              <div>
                <span className="text-[#8D9BB3] text-[10px] block">ORACLE SETTLEMENT</span>
                <span className="font-mono-num font-bold text-[#32DDED]">
                  ${activeHoveredEpoch.oracleSettlementPriceUsd.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="text-[#8D9BB3] text-[10px] block">CONSENSUS PREDICTION</span>
                <span className="font-mono-num font-bold text-[#6F85FF]">
                  ${activeHoveredEpoch.averagePredictionUsd.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="text-[#8D9BB3] text-[10px] block">PRECISION ERROR</span>
                <span className="font-mono-num font-bold text-[#34D399]">
                  {activeHoveredEpoch.deltaUsd > 0 ? '+' : ''}${activeHoveredEpoch.deltaUsd.toFixed(2)} ({activeHoveredEpoch.deltaBps} BPS)
                </span>
              </div>
              <div>
                <span className="text-[#8D9BB3] text-[10px] block">CORRIDOR (±2%)</span>
                <span className="font-mono-num text-[11px] text-[#B8C5D9]">
                  ${activeHoveredEpoch.toleranceLowerUsd.toFixed(0)} - ${activeHoveredEpoch.toleranceUpperUsd.toFixed(0)}
                </span>
              </div>
              <div>
                <span className="text-[#8D9BB3] text-[10px] block">MINTED REWARD</span>
                <span className="font-mono-num font-bold text-[#F1F5FF] inline-flex items-center gap-1.5">
                  <span>{activeHoveredEpoch.mintedHbz.toLocaleString()}</span>
                  <HBZWithLogo size="2xs" />
                </span>
              </div>
            </div>
          </QuantumChamber>
        )}
      </QuantumPanel>

      {/* Historical Epochs Ledger Section */}
      <div className="space-y-4">
        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <HBZIcon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#8D9BB3]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search epoch, miner (0x...), round ID"
              className="quantum-input-field w-full rounded-xl pl-9 pr-3 py-2.5 text-xs font-mono-num"
            />
          </div>

          {/* Filter Buttons (wrap cleanly on mobile) */}
          <QuantumChamber className="flex flex-wrap items-center gap-1.5 p-1 text-xs w-full sm:w-auto bg-[#0A1020]">
            <button
              onClick={() => setFilterThreshold('all')}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg font-medium transition-colors ${
                filterThreshold === 'all'
                  ? 'bg-[#32DDED]/15 text-[#32DDED] border border-[#32DDED]/40 font-semibold'
                  : 'text-[#B8C5D9] hover:text-[#F1F5FF]'
              }`}
            >
              All ({historicalEpochs.length})
            </button>
            <button
              onClick={() => setFilterThreshold('within')}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg font-medium transition-colors ${
                filterThreshold === 'within'
                  ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/40 font-semibold'
                  : 'text-[#B8C5D9] hover:text-[#F1F5FF]'
              }`}
            >
              Within 2% Band
            </button>
            <button
              onClick={() => setFilterThreshold('outside')}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg font-medium transition-colors ${
                filterThreshold === 'outside'
                  ? 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/40 font-semibold'
                  : 'text-[#B8C5D9] hover:text-[#F1F5FF]'
              }`}
            >
              Diverged &gt; 2%
            </button>
          </QuantumChamber>
        </div>

        {/* Ledger Container */}
        <QuantumPanel className="overflow-hidden quantum-card-elevated">
          {/* Mobile Compact Cards */}
          <div className="block md:hidden divide-y divide-subtle">
            {filteredEpochs.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-[#8D9BB3]">
                No settled epoch records match the current filter.
              </div>
            ) : (
              filteredEpochs.map((ep) => {
                const isExpanded = expandedEpochId === ep.epochId;
                return (
                  <div key={ep.epochId} className="p-4 space-y-2.5">
                    <div
                      onClick={() => setExpandedEpochId(isExpanded ? null : ep.epochId)}
                      className="flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num font-bold text-sm text-[#32DDED]">
                          Epoch #{ep.epochId}
                        </span>
                        <span aria-hidden="true" className="text-[#8D9BB3]">·</span>
                        <QuantumStatusIndicator
                          kind={ep.isOnChain ? 'ON-CHAIN' : 'DEMO'}
                          className="text-[10px]"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <QuantumStatusIndicator
                          kind={ep.within2PercentThreshold ? 'ON-CHAIN' : 'SLASHED'}
                          label={ep.within2PercentThreshold ? 'Within 200 BPS' : '>200 BPS'}
                          className="text-[11px]"
                        />
                        <HBZIcon
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={16}
                          className="text-[#8D9BB3]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                      <div>
                        <span className="text-[#8D9BB3] text-[10px] block font-sans">Oracle Price</span>
                        <span className="text-[#F1F5FF] font-semibold">
                          ${ep.oracleSettlementPriceUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8D9BB3] text-[10px] block font-sans">Avg Prediction</span>
                        <span className="text-[#F1F5FF]">
                          ${ep.averagePredictionUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8D9BB3] text-[10px] block font-sans">Error Delta</span>
                        <span className={ep.within2PercentThreshold ? 'text-[#34D399]' : 'text-[#FB7185]'}>
                          {ep.deltaUsd > 0 ? '+' : ''}${ep.deltaUsd.toFixed(2)} ({ep.deltaBps} BPS)
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8D9BB3] text-[10px] block font-sans">Minted Reward</span>
                        <span className="text-[#F1F5FF] font-bold inline-flex items-center gap-1">
                          <span>{ep.mintedHbz.toLocaleString()}</span>
                          <HBZWithLogo size="2xs" />
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <QuantumChamber className="mt-1 space-y-2 text-[11px] p-3">
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8D9BB3]">Round ID:</span>
                          <span className="font-mono-num text-[#32DDED] truncate">{ep.chainlinkRoundId}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8D9BB3]">Eligible Miners:</span>
                          <span className="font-mono-num text-[#F1F5FF]">
                            {ep.eligibleMinerCount} / {ep.minerCount}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8D9BB3]">Total Stake:</span>
                          <span className="font-mono-num text-[#F1F5FF] inline-flex items-center gap-1">
                            <span>{ep.totalStakedHbz.toLocaleString()}</span>
                            <HBZWithLogo size="2xs" />
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 border-t border-white/[0.06] text-[#8D9BB3]">
                          <span>Main: <strong className="text-[#34D399]">{ep.mainAllocatedHbz.toLocaleString()}</strong></span>
                          <span>Keeper: <strong className="text-[#32DDED]">{ep.keeperRewardHbz.toLocaleString()}</strong></span>
                          <span>Fairness: <strong className="text-[#FBBF24]">{ep.fairnessDistributedHbz.toLocaleString()}</strong></span>
                          <span>Slashed: <strong className="text-[#FB7185]">{ep.slashedHbz.toLocaleString()}</strong></span>
                        </div>
                      </QuantumChamber>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0A1020]/90 text-[#B8C5D9] font-semibold text-[11px]">
                  <th className="py-3.5 px-4">EPOCH</th>
                  <th className="py-3.5 px-4">ORACLE SETTLEMENT</th>
                  <th className="py-3.5 px-4">CONSENSUS PREDICTION</th>
                  <th className="py-3.5 px-4">ERROR (DELTA)</th>
                  <th className="py-3.5 px-4">CORRIDOR STATUS</th>
                  <th className="py-3.5 px-4">MINERS (ELIGIBLE / TOTAL)</th>
                  <th className="py-3.5 px-4">MINTED REWARD</th>
                  <th className="py-3.5 px-4 text-right">DETAILS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-num text-[11px]">
                {filteredEpochs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-xs text-[#8D9BB3]">
                      No settled epoch records match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredEpochs.map((ep) => {
                    const isExpanded = expandedEpochId === ep.epochId;

                    return (
                      <React.Fragment key={ep.epochId}>
                        <tr
                          onClick={() => setExpandedEpochId(isExpanded ? null : ep.epochId)}
                          className={`hover:bg-white/[0.03] transition-colors cursor-pointer ${
                            isExpanded ? 'bg-[#10182A]/90' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 font-bold text-[#32DDED]">
                            #{ep.epochId}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#F1F5FF]">
                            ${ep.oracleSettlementPriceUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-[#F1F5FF]">
                            ${ep.averagePredictionUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`font-semibold ${
                                ep.within2PercentThreshold ? 'text-[#34D399]' : 'text-[#FB7185]'
                              }`}
                            >
                              {ep.deltaUsd > 0 ? '+' : ''}${ep.deltaUsd.toFixed(2)} ({ep.deltaBps} BPS)
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <QuantumStatusIndicator
                              kind={ep.within2PercentThreshold ? 'ON-CHAIN' : 'SLASHED'}
                              label={ep.within2PercentThreshold ? 'Within 200 BPS' : '>200 BPS'}
                              className="text-[11px]"
                            />
                          </td>
                          <td className="py-3.5 px-4 text-[#B8C5D9]">
                            <span className="text-[#F1F5FF] font-semibold">{ep.eligibleMinerCount}</span> / {ep.minerCount} miners
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#F1F5FF]">
                            <span className="inline-flex items-center gap-1.5">
                              <span>{ep.mintedHbz.toLocaleString()}</span>
                              <HBZWithLogo size="2xs" />
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedEpochId(isExpanded ? null : ep.epochId);
                              }}
                              className="p-1.5 rounded-lg text-[#B8C5D9] hover:text-[#32DDED] hover:bg-white/5 transition-colors"
                            >
                              <HBZIcon name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} />
                            </button>
                          </td>
                        </tr>

                        {/* Expanded Deep Telemetry Drawer */}
                        {isExpanded && (
                          <tr className="bg-[#080E1C]/85 border-b border-subtle">
                            <td colSpan={8} className="p-4 space-y-3">
                              <QuantumChamber className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs p-3">
                                <div>
                                  <span className="text-[10px] text-[#8D9BB3] block font-sans">
                                    CHAINLINK ROUND ID
                                  </span>
                                  <span className="font-mono-num text-[#32DDED] truncate block" title={ep.chainlinkRoundId}>
                                    {ep.chainlinkRoundId}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-[#8D9BB3] block font-sans">
                                    TOP MINER (RANK 1)
                                  </span>
                                  <a
                                    href={`${explorerUrl}/address/${ep.winningMiner}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-mono-num text-[#6F85FF] hover:underline flex items-center gap-1"
                                  >
                                    <span>{ep.winningMiner.slice(0, 8)}...{ep.winningMiner.slice(-6)}</span>
                                    <HBZIcon name="external-link" size={12} />
                                  </a>
                                </div>
                                <div>
                                  <span className="text-[10px] text-[#8D9BB3] block font-sans">
                                    TOP MINER PREDICTION
                                  </span>
                                  <span className="font-mono-num font-semibold text-[#F1F5FF]">
                                    ${ep.winningMinerPredictionUsd.toFixed(2)} (Delta: ±${ep.winningMinerErrorUsd.toFixed(2)})
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-[#8D9BB3] block font-sans">
                                    TOTAL EPOCH STAKE
                                  </span>
                                  <span className="font-mono-num font-semibold text-[#F1F5FF] inline-flex items-center gap-1.5">
                                    <span>{ep.totalStakedHbz.toLocaleString()}</span>
                                    <HBZWithLogo size="2xs" />
                                  </span>
                                </div>
                              </QuantumChamber>

                              {/* Reward Accounting Breakdown */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#8D9BB3] pt-1">
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                  <span className="inline-flex items-center gap-1">
                                    <span>Main (97% cap):</span>
                                    <strong className="text-[#34D399] font-mono-num">{ep.mainAllocatedHbz.toLocaleString()}</strong>
                                    <HBZWithLogo size="2xs" textClassName="text-[#34D399]" />
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <span>Keeper (2%):</span>
                                    <strong className="text-[#32DDED] font-mono-num">{ep.keeperRewardHbz.toLocaleString()}</strong>
                                    <HBZWithLogo size="2xs" textClassName="text-[#32DDED]" />
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <span>Fairness (1%):</span>
                                    <strong className="text-[#FBBF24] font-mono-num">{ep.fairnessDistributedHbz.toLocaleString()}</strong>
                                    <HBZWithLogo size="2xs" textClassName="text-[#FBBF24]" />
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <span>Undistributed:</span>
                                    <strong className="text-[#8D9BB3] font-mono-num">{ep.undistributedHbz.toLocaleString()}</strong>
                                    <HBZWithLogo size="2xs" textClassName="text-[#8D9BB3]" />
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <span>Slashed Burned:</span>
                                    <strong className="text-[#FB7185] font-mono-num">{ep.slashedHbz.toLocaleString()}</strong>
                                    <HBZWithLogo size="2xs" textClassName="text-[#FB7185]" />
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 font-sans shrink-0">
                                  <HBZIcon name="shield-check" size={14} className="text-[#34D399]" />
                                  <span>{ep.isOnChain ? 'On-Chain Verified' : 'DEMO Simulation'}</span>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </QuantumPanel>
      </div>
    </div>
  );
}
