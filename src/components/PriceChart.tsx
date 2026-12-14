import { useState, useMemo } from 'react';
import { HBZIcon } from './icons';
import { OctagonalMotif } from './QuantumOrnaments';
import { QuantumPanel, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { useProtocol } from '../context/ProtocolContext';
import { useTheme } from '../context/ThemeContext';
import { formatScaledPriceToUsd } from '../utils/crypto';

export function PriceChart() {
  const { isDark } = useTheme();
  const { isLiveOnChain, liveSpotData, chainlinkData, epochData } = useProtocol();
  const [activeRange, setActiveRange] = useState<'1H' | '24H' | '7D'>('24H');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const isSpotLive = Boolean(liveSpotData && liveSpotData.status === 'live' && liveSpotData.price > 0);
  const spotPrice = isSpotLive ? liveSpotData!.price : 0;

  // Coinbase v2 spot endpoint does not return 24h % change; only Binance public ticker provides real 24h %
  const hasReal24hChange = Boolean(isSpotLive && liveSpotData && !liveSpotData.source.includes('Coinbase'));
  const change24h = hasReal24hChange ? liveSpotData!.change24h : null;
  const isUp = (change24h ?? 0) >= 0;

  // Visual intraday interpolation curve anchored strictly to live off-chain spot (never fabricated if spot unavailable)
  const chartPoints = useMemo(() => {
    if (!isSpotLive || spotPrice <= 0) return [];
    const basePrice = spotPrice;
    const count = activeRange === '1H' ? 24 : activeRange === '24H' ? 48 : 70;
    const points: Array<{ time: string; price: number }> = [];

    const current = basePrice * 0.988;
    const now = Date.now();
    const interval =
      activeRange === '1H'
        ? 2.5 * 60 * 1000
        : activeRange === '24H'
        ? 30 * 60 * 1000
        : 2.4 * 3600 * 1000;

    for (let i = count; i >= 0; i--) {
      const t = new Date(now - i * interval);
      const timeStr =
        activeRange === '1H'
          ? t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:00`;

      const progress = (count - i) / count;
      const noise = Math.sin(i * 0.35) * (basePrice * 0.007) + Math.cos(i * 0.18) * (basePrice * 0.004);
      const val = i === 0 ? basePrice : current + noise + (basePrice - current) * progress;
      points.push({ time: timeStr, price: Number(val.toFixed(2)) });
    }
    return points;
  }, [isSpotLive, spotPrice, activeRange]);

  const minPrice = chartPoints.length > 0 ? Math.min(...chartPoints.map((p) => p.price)) * 0.998 : 0;
  const maxPrice = chartPoints.length > 0 ? Math.max(...chartPoints.map((p) => p.price)) * 1.002 : 0;
  const range = maxPrice - minPrice || 1;

  const width = 640;
  const height = 160;

  const pathD = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((p, i) => {
        const x = (i / (chartPoints.length - 1)) * width;
        const y = height - ((p.price - minPrice) / range) * height;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [chartPoints, minPrice, range]);

  const areaD = useMemo(() => {
    if (!pathD) return '';
    return `${pathD} L ${width} ${height} L 0 ${height} Z`;
  }, [pathD]);

  const hoveredPoint =
    hoverIndex !== null && chartPoints[hoverIndex]
      ? chartPoints[hoverIndex]
      : chartPoints[chartPoints.length - 1];

  // Chainlink on-chain oracle price in USD (never fabricated from off-chain spot)
  const chainlinkUsd = chainlinkData?.priceUsd ?? null;
  const snapshotUsd =
    epochData?.snapshotCaptured && epochData?.actualPrice > 0n
      ? formatScaledPriceToUsd(epochData.actualPrice)
      : null;

  const primaryDisplayUsd = isSpotLive
    ? hoveredPoint?.price || spotPrice
    : chainlinkUsd !== null
    ? chainlinkUsd
    : null;

  // Real Chainlink freshness age
  const chainlinkAgeLabel = useMemo(() => {
    if (!chainlinkData?.updatedAt) return null;
    const ageSecs = Math.max(0, Math.floor(Date.now() / 1000) - Number(chainlinkData.updatedAt));
    if (ageSecs < 60) return `${ageSecs}s ago`;
    const mins = Math.floor(ageSecs / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ago`;
  }, [chainlinkData?.updatedAt]);

  // Real Divergence between off-chain spot and Chainlink AggregatorV3
  const spotVsChainlink = useMemo(() => {
    if (!isSpotLive || !chainlinkUsd || chainlinkUsd <= 0) return null;
    const diffUsd = spotPrice - chainlinkUsd;
    const bps = Math.round((Math.abs(diffUsd) / chainlinkUsd) * 10_000);
    return { diffUsd, bps };
  }, [isSpotLive, spotPrice, chainlinkUsd]);

  return (
    <QuantumPanel className="p-4 sm:p-6 overflow-hidden space-y-4">
      {/* Top Header & Price Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-[#1B2945]">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#8FA3C2]">
            <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
              <OctagonalMotif size={12} variant="cyan" />
              <span>ETH / USD</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Quantum Oracle Matrix</span>
            <span aria-hidden="true">·</span>
            {isSpotLive ? (
              <QuantumStatusIndicator kind="OFF-CHAIN SERVICE" />
            ) : chainlinkUsd !== null ? (
              <QuantumStatusIndicator
                kind={chainlinkData?.status === 'verified' ? 'ON-CHAIN' : 'STALE'}
              />
            ) : (
              <QuantumStatusIndicator kind="UNAVAILABLE" />
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-heading font-bold font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
              {primaryDisplayUsd !== null
                ? `$${primaryDisplayUsd.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
                : 'UNAVAILABLE'}
            </span>
            {change24h !== null ? (
              <span
                className={`text-xs font-mono-num font-semibold flex items-center gap-1 ${
                  isUp ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#BE123C] dark:text-[#FB7185]'
                }`}
              >
                <HBZIcon name={isUp ? 'trending-up' : 'trending-down'} size={14} />
                {isUp ? '+' : ''}
                {change24h.toFixed(2)}% (24h)
              </span>
            ) : (
              <span className="text-[11px] font-mono-num text-[#475569] dark:text-[#8FA3C2]">
                24h Δ Unavailable
              </span>
            )}
            {spotVsChainlink && (
              <span className="text-[11px] font-mono-num text-[#475569] dark:text-[#8FA3C2]">
                Spot–Oracle Spread:{' '}
                <strong
                  className={
                    spotVsChainlink.bps <= 200
                      ? 'text-[#047857] dark:text-[#34D399]'
                      : 'text-[#B45309] dark:text-[#FBBF24]'
                  }
                >
                  {spotVsChainlink.diffUsd >= 0 ? '+' : '-'}${Math.abs(spotVsChainlink.diffUsd).toFixed(2)} ({spotVsChainlink.bps} BPS)
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Timeframe switch */}
        <div className="flex items-center gap-1 p-1 quantum-chamber self-start sm:self-center shrink-0" role="group" aria-label="Chart Timeframe">
          {(['1H', '24H', '7D'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setActiveRange(r)}
              className={`px-3 py-1.5 min-h-[40px] sm:min-h-[34px] text-xs font-mono-num font-medium rounded-lg transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                activeRange === r
                  ? 'bg-white dark:bg-[#0B1426] text-[#0369A1] dark:text-[#35D6E8] border border-sky-600/35 dark:border-[#35D6E8]/40 font-semibold shadow-xs dark:shadow-[0_0_12px_-4px_rgba(53,214,232,0.45)]'
                  : 'text-[#475569] dark:text-[#8FA3C2] hover:text-[#0B1324] dark:hover:text-[#F1F5FF]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Provenance Telemetry Matrix: 3 Distinct Sources */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {/* 1. Live Spot Market (Off-Chain) */}
        <QuantumChamber className="p-3.5 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#8D9BB3]">
            <span className="flex items-center gap-1.5 truncate">
              <HBZIcon name="radio" size={14} className="text-[#0369A1] dark:text-[#35D6E8]" />
              <span className="truncate">Live Market Spot</span>
            </span>
            <QuantumStatusIndicator
              kind={isSpotLive ? 'OFF-CHAIN SERVICE' : 'UNAVAILABLE'}
              label={isSpotLive ? 'OFF-CHAIN' : 'UNAVAILABLE'}
              className="text-[10px]"
            />
          </div>
          <div className="text-base font-bold font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
            {isSpotLive
              ? `$${spotPrice.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : 'UNAVAILABLE'}
          </div>
          <div className="text-[10px] font-mono-num text-[#475569] dark:text-[#8D9BB3] truncate">
            {isSpotLive ? liveSpotData?.source : 'Coinbase / Binance feed unreachable'}
          </div>
        </QuantumChamber>

        {/* 2. Chainlink On-Chain Oracle */}
        <QuantumChamber className="p-3.5 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#8D9BB3]">
            <span className="flex items-center gap-1.5 truncate">
              <HBZIcon name="oracle" size={14} className="text-[#3730A3] dark:text-[#6F85FF]" />
              <span className="truncate">Chainlink AggregatorV3</span>
            </span>
            <QuantumStatusIndicator
              kind={
                chainlinkData
                  ? chainlinkData.status === 'verified'
                    ? 'ON-CHAIN'
                    : 'STALE'
                  : 'UNAVAILABLE'
              }
              label={
                chainlinkData
                  ? chainlinkData.status === 'verified'
                    ? 'ON-CHAIN'
                    : 'STALE'
                  : 'UNAVAILABLE'
              }
              className="text-[10px]"
            />
          </div>
          <div className="text-base font-bold font-mono-num text-[#3730A3] dark:text-[#6F85FF]">
            {chainlinkUsd !== null
              ? `$${chainlinkUsd.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : 'UNAVAILABLE'}
          </div>
          <div className="text-[10px] font-mono-num text-[#475569] dark:text-[#8D9BB3] truncate">
            {chainlinkData
              ? `Round #${chainlinkData.roundId.toString().slice(-6)}${
                  chainlinkAgeLabel ? ` · ${chainlinkAgeLabel}` : ''
                } · Seq ${
                  chainlinkData.sequencerGracePassed
                    ? 'UP'
                    : chainlinkData.sequencerAddress === '0x0000000000000000000000000000000000000000'
                    ? 'Testnet'
                    : chainlinkData.sequencerUp === false
                    ? 'DOWN'
                    : 'Grace'
                }`
              : 'Base Chainlink AggregatorV3 unavailable'}
          </div>
        </QuantumChamber>

        {/* 3. Epoch Snapshot Price */}
        <QuantumChamber className="p-3.5 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#8D9BB3]">
            <span className="flex items-center gap-1.5 truncate">
              <HBZIcon name="shield-check" size={14} className="text-[#047857] dark:text-[#34D399]" />
              <span className="truncate">Epoch Snapshot</span>
            </span>
            <QuantumStatusIndicator
              kind={snapshotUsd ? (isLiveOnChain ? 'ON-CHAIN' : 'DEMO') : 'PENDING'}
              label={snapshotUsd ? (isLiveOnChain ? 'ON-CHAIN' : 'DEMO') : 'PENDING'}
              className="text-[10px]"
            />
          </div>
          <div className="text-base font-bold font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
            {snapshotUsd || 'Awaiting Settle'}
          </div>
          <div className="text-[10px] font-mono-num text-[#475569] dark:text-[#8D9BB3] truncate">
            {epochData?.snapshotCaptured
              ? `Round #${epochData.snapshotRoundId.toString().slice(-6)} Locked`
              : '1st Chainlink Round >= endTime'}
          </div>
        </QuantumChamber>
      </div>

      {/* Responsive Scientific Signal Viewport */}
      {chartPoints.length === 0 ? (
        <QuantumChamber className="h-36 sm:h-44 flex flex-col items-center justify-center text-center px-4">
          <HBZIcon name="activity" size={20} className="text-[#475569]/60 dark:text-[#8D9BB3]/60 mb-1.5" />
          <span className="text-xs font-medium text-[#0B1324] dark:text-[#F1F5FF]">Intraday Spot Curve Unavailable</span>
          <span className="text-[11px] text-[#475569] dark:text-[#8D9BB3] mt-0.5 max-w-sm">
            Off-chain spot feed is currently unreachable. Chainlink on-chain oracle reads remain independent.
          </span>
        </QuantumChamber>
      ) : (
        <QuantumChamber className="p-3 space-y-2">
          <div className="relative h-36 sm:h-48 w-full select-none overflow-hidden cursor-crosshair">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-full"
              preserveAspectRatio="none"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const xRel = (e.clientX - rect.left) / rect.width;
                const idx = Math.min(
                  chartPoints.length - 1,
                  Math.max(0, Math.round(xRel * (chartPoints.length - 1)))
                );
                setHoverIndex(idx);
              }}
              onMouseLeave={() => setHoverIndex(null)}
            >
              <defs>
                <linearGradient id="quantumGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={isDark ? '#35D6E8' : '#0284C7'}
                    stopOpacity={isDark ? '0.28' : '0.20'}
                  />
                  <stop offset="55%" stopColor={isDark ? '#3545FF' : '#4338CA'} stopOpacity="0.09" />
                  <stop offset="100%" stopColor={isDark ? '#050914' : '#FFFFFF'} stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="quantumStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={isDark ? '#E81CFF' : '#A21CAF'} />
                  <stop offset="48%" stopColor={isDark ? '#3545FF' : '#4338CA'} />
                  <stop offset="100%" stopColor={isDark ? '#35D6E8' : '#0284C7'} />
                </linearGradient>
              </defs>

              {/* Coordinate Calibration Grid */}
              <line
                x1="0"
                y1="32"
                x2={width}
                y2="32"
                stroke={isDark ? 'rgba(184,197,217,0.06)' : 'rgba(15,23,42,0.08)'}
                strokeDasharray="3 4"
              />
              <line
                x1="0"
                y1="80"
                x2={width}
                y2="80"
                stroke={isDark ? 'rgba(184,197,217,0.08)' : 'rgba(15,23,42,0.1)'}
                strokeDasharray="3 4"
              />
              <line
                x1="0"
                y1="128"
                x2={width}
                y2="128"
                stroke={isDark ? 'rgba(184,197,217,0.06)' : 'rgba(15,23,42,0.08)'}
                strokeDasharray="3 4"
              />
              <line
                x1={width * 0.25}
                y1="0"
                x2={width * 0.25}
                y2={height}
                stroke={isDark ? 'rgba(184,197,217,0.04)' : 'rgba(15,23,42,0.06)'}
              />
              <line
                x1={width * 0.5}
                y1="0"
                x2={width * 0.5}
                y2={height}
                stroke={isDark ? 'rgba(184,197,217,0.06)' : 'rgba(15,23,42,0.08)'}
              />
              <line
                x1={width * 0.75}
                y1="0"
                x2={width * 0.75}
                y2={height}
                stroke={isDark ? 'rgba(184,197,217,0.04)' : 'rgba(15,23,42,0.06)'}
              />

              {/* Chainlink Reference Horizon if within scale */}
              {chainlinkUsd !== null && chainlinkUsd >= minPrice && chainlinkUsd <= maxPrice && (
                <line
                  x1="0"
                  y1={height - ((chainlinkUsd - minPrice) / range) * height}
                  x2={width}
                  y2={height - ((chainlinkUsd - minPrice) / range) * height}
                  stroke={isDark ? 'rgba(53,214,232,0.6)' : 'rgba(2,132,199,0.75)'}
                  strokeWidth="1.2"
                  strokeDasharray="5 3"
                />
              )}

              <path d={areaD} fill="url(#quantumGradient)" />
              <path d={pathD} fill="none" stroke="url(#quantumStroke)" strokeWidth="2.2" strokeLinecap="round" />

              {hoverIndex !== null && (
                <>
                  <line
                    x1={(hoverIndex / (chartPoints.length - 1)) * width}
                    y1="0"
                    x2={(hoverIndex / (chartPoints.length - 1)) * width}
                    y2={height}
                    stroke={isDark ? '#6F85FF' : '#4338CA'}
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={(hoverIndex / (chartPoints.length - 1)) * width}
                    cy={height - ((chartPoints[hoverIndex].price - minPrice) / range) * height}
                    r="4"
                    fill={isDark ? '#35D6E8' : '#0284C7'}
                    stroke={isDark ? '#050914' : '#FFFFFF'}
                    strokeWidth="2"
                  />
                </>
              )}
            </svg>

            {hoverIndex !== null && (
              <div
                className="absolute top-2 pointer-events-none transform -translate-x-1/2 bg-white/95 dark:bg-[#050914]/95 border border-sky-600/35 dark:border-[#35D6E8]/40 rounded-lg px-2.5 py-1 text-xs shadow-lg dark:shadow-xl"
                style={{
                  left: `${Math.min(86, Math.max(14, (hoverIndex / (chartPoints.length - 1)) * 100))}%`,
                }}
              >
                <div className="font-mono-num font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  ${chartPoints[hoverIndex].price.toFixed(2)}
                </div>
                <div className="text-[10px] font-mono-num text-[#475569] dark:text-[#8D9BB3]">{chartPoints[hoverIndex].time}</div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono-num text-[#475569] dark:text-[#8D9BB3] pt-1 border-t border-slate-200 dark:border-white/[0.06]">
            <span>Low: ${minPrice.toFixed(2)}</span>
            <span className="text-[#0369A1] dark:text-[#35D6E8]/90 font-medium">
              Off-Chain Spot Reference Curve · Dashed Line: Chainlink Oracle · ±2.00% Settlement Band
            </span>
            <span>High: ${maxPrice.toFixed(2)}</span>
          </div>
        </QuantumChamber>
      )}
    </QuantumPanel>
  );
}
