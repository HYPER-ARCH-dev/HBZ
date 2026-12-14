import { useState, useMemo } from 'react';
import { HBZIcon } from '../components/icons';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import { QuantumPanel, QuantumChamber, QuantumModuleHeader, QuantumStatusIndicator, QuantumTabStrip, HBZWithLogo } from '../components/QuantumUI';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';
import { formatScaledPriceToUsd } from '../utils/crypto';
import { BASE_MAINNET, BASE_SEPOLIA } from '../contracts/config';
import { HistoricalAnalytics } from '../components/HistoricalAnalytics';

export function LeaderboardView() {
  const { isLiveOnChain, leaderboard, currentEpoch, selectedEpochId, setSelectedEpochId, selectedEpochData, epochData } = useProtocol();
  const { chainId, isDemoMode } = useWallet();

  const [activeTab, setActiveTab] = useState<'leaderboard' | 'analytics'>('leaderboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'rank' | 'error' | 'stake' | 'reward'>('rank');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const isSepolia = chainId === 84532;
  const explorerUrl = isSepolia ? BASE_SEPOLIA.blockExplorers.default.url : BASE_MAINNET.blockExplorers.default.url;

  const viewEpoch = selectedEpochData || epochData;
  const actualPriceScaled = viewEpoch?.actualPrice && viewEpoch.actualPrice > 0n ? viewEpoch.actualPrice : 0n;
  const actualPriceFormatted = actualPriceScaled > 0n ? formatScaledPriceToUsd(actualPriceScaled) : 'Pending Settlement';

  const formatDeltaAndBps = (errorScaled: bigint) => {
    const errUsd = Number(errorScaled) / 1e18;
    if (actualPriceScaled <= 0n) {
      return `±$${errUsd.toFixed(2)}`;
    }
    const baseUsd = Number(actualPriceScaled) / 1e18;
    const pct = baseUsd > 0 ? ((errUsd / baseUsd) * 100).toFixed(2) : '0.00';
    return `±$${errUsd.toFixed(2)} (${pct}%)`;
  };

  // Filter & Sort
  const filteredMiners = useMemo(() => {
    return leaderboard.filter((m) => {
      if (!searchQuery) return true;
      return m.miner.toLowerCase().includes(searchQuery.toLowerCase().trim());
    });
  }, [leaderboard, searchQuery]);

  const sortedMiners = useMemo(() => {
    return [...filteredMiners].sort((a, b) => {
      let diff = 0;
      if (sortField === 'rank') diff = a.rank - b.rank;
      else if (sortField === 'error') diff = Number(a.predictionError - b.predictionError);
      else if (sortField === 'stake') diff = Number(b.stake - a.stake);
      else if (sortField === 'reward') diff = Number(b.rewardOwed - a.rewardOwed);

      return sortAsc ? diff : -diff;
    });
  }, [filteredMiners, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedMiners.length / pageSize));
  const paginatedMiners = sortedMiners.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const top3 = useMemo(() => {
    return leaderboard.slice(0, 3);
  }, [leaderboard]);

  const toggleSort = (field: 'rank' | 'error' | 'stake' | 'reward') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const provenanceKind = isLiveOnChain ? 'ON-CHAIN' : isDemoMode ? 'DEMO' : 'UNAVAILABLE';

  return (
    <div className="relative max-w-7xl mx-auto pb-12">
      <div className="relative z-10 space-y-6">
        <QuantumModuleHeader
          subsystem="ORACLE & PRECISION INDEX"
          context={isLiveOnChain || isDemoMode ? `Epoch #${selectedEpochId.toString()}` : 'Offline'}
          provenance={provenanceKind}
          title="Mining Leaderboard & Oracle Precision"
          icon="analytics"
          rightSlot={
            <QuantumChamber className="flex items-center justify-between sm:justify-start gap-2 px-3 py-1.5 text-xs w-full sm:w-auto bg-white/95 dark:bg-[#0B1426]/90">
              <div className="flex items-center gap-2">
                <HBZIcon name="filter" size={14} className="text-[#475569] dark:text-[#8FA3C2]" />
                <span className="text-[#334155] dark:text-[#B8C7DE]">Epoch:</span>
              </div>
              <select
                aria-label="Select Epoch"
                value={Number(selectedEpochId)}
                onChange={(e) => setSelectedEpochId(BigInt(e.target.value))}
                className="bg-transparent text-[#0369A1] dark:text-[#35D6E8] font-mono-num font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] rounded px-1 cursor-pointer min-h-[38px] sm:min-h-[32px]"
              >
                {Array.from({ length: Number(currentEpoch) }, (_, i) => i + 1).map((ep) => (
                  <option key={ep} value={ep} className="bg-white text-[#0B1324] dark:bg-[#050B18] dark:text-[#F1F5FF]">
                    Epoch #{ep} {ep === Number(currentEpoch) ? '(Current)' : ''}
                  </option>
                ))}
              </select>
            </QuantumChamber>
          }
        />

      {/* View Switcher: Active Epoch vs Historical Accuracy Analytics */}
      <QuantumTabStrip<'leaderboard' | 'analytics'>
        value={activeTab}
        onChange={setActiveTab}
        fullWidthOnMobile
        options={[
          { id: 'leaderboard', label: 'Active Epoch Leaderboard', icon: 'leaderboard' },
          { id: 'analytics', label: 'Historical Accuracy · ±2% Band', icon: 'analytics' },
        ]}
      />

      {activeTab === 'analytics' ? (
        <HistoricalAnalytics />
      ) : (
        <>
          {/* Top 3 Podium Unified Hairline Matrix */}
          {top3.length === 0 ? (
            <QuantumPanel className="p-6 text-center space-y-1.5 quantum-card-elevated">
              <p className="text-sm font-heading font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                No Committed Miners in Epoch #{selectedEpochId.toString()} Yet
              </p>
              <p className="text-xs text-[#475569] dark:text-[#8FA3C2]">
                {isLiveOnChain
                  ? 'On-chain miners will appear here once predictions are committed or revealed.'
                  : 'Submit a commitment in Mining (DEMO) or settle epochs to populate ranked positions.'}
              </p>
            </QuantumPanel>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426]/90 overflow-hidden shadow-sm dark:shadow-[0_14px_34px_-24px_rgba(0,0,0,0.9)]">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#1B2945] bg-slate-50 dark:bg-[#050B18]/85 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#334155] dark:text-[#B8C7DE] font-semibold">
                  Top 3 Precision Podium · Epoch #{selectedEpochId.toString()}
                </span>
                <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8FA3C2]">
                  60% Main Pool Split (3/6 · 2/6 · 1/6)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-[#1B2945]">
                {top3.map((m, idx) => {
                  const topBar =
                    idx === 0
                      ? 'border-t-2 border-t-[#A21CAF]/75 dark:border-t-[#E81CFF]/75'
                      : idx === 1
                      ? 'border-t-2 border-t-[#0284C7]/75 dark:border-t-[#35D6E8]/75'
                      : 'border-t-2 border-t-[#4F46E5]/75 dark:border-t-[#6F85FF]/75';

                  const trophyColor =
                    idx === 0
                      ? 'text-[#A21CAF] dark:text-[#E81CFF]'
                      : idx === 1
                      ? 'text-[#0369A1] dark:text-[#35D6E8]'
                      : 'text-[#3730A3] dark:text-[#6F85FF]';
                  const label =
                    idx === 0
                      ? 'Rank 1 · 3/6 Pool'
                      : idx === 1
                      ? 'Rank 2 · 2/6 Pool'
                      : 'Rank 3 · 1/6 Pool';

                  return (
                    <div key={m.miner} className={`p-4 sm:p-5 min-w-0 ${topBar}`}>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                        <span className="flex items-center gap-1.5 font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] whitespace-nowrap">
                          <HBZIcon name="leaderboard" size={15} className={trophyColor} />
                          {label}
                        </span>
                        <QuantumStatusIndicator
                          kind={m.eligible ? 'ON-CHAIN' : m.revealed ? 'DEMO' : 'UNAVAILABLE'}
                          label={m.eligible ? 'Eligible (≤200 BPS)' : m.revealed ? 'Fairness Pool' : 'Unrevealed'}
                          className="text-[10px]"
                        />
                      </div>

                      <div className="mt-3">
                        <a
                          href={`${explorerUrl}/address/${m.miner}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono-num text-xs font-medium text-[#0369A1] dark:text-[#35D6E8] hover:underline inline-flex items-center gap-1 truncate rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                        >
                          <span className="truncate">{m.miner.slice(0, 10)}...{m.miner.slice(-8)}</span>
                          <HBZIcon name="external-link" size={12} className="text-[#475569] dark:text-[#8FA3C2] shrink-0" />
                        </a>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-[#1B2945] grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-[#475569] dark:text-[#8FA3C2] block text-[10px]">PREDICTED</span>
                          <span className="font-mono-num tabular-nums font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                            {m.revealed ? formatScaledPriceToUsd(m.prediction) : 'Hidden / Unrevealed'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] dark:text-[#8FA3C2] block text-[10px]">ALLOCATED REWARD</span>
                          <span className="font-mono-num tabular-nums font-bold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5">
                            <span>{(Number(m.rewardOwed) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] dark:text-[#8FA3C2] block text-[10px]">DELTA ERROR</span>
                          <span className="font-mono-num tabular-nums text-[#334155] dark:text-[#B8C7DE]">
                            {m.revealed ? formatDeltaAndBps(m.predictionError) : '10% Burned'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] dark:text-[#8FA3C2] block text-[10px]">STAKE LOCKED</span>
                          <span className="font-mono-num tabular-nums text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1.5">
                            <span>{(Number(m.stake) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized />
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Deterministic Ranking Rules Note Strip */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1B2945] bg-slate-50 dark:bg-[#0B1426]/80 px-4 py-3 flex items-start gap-3 text-xs text-[#334155] dark:text-[#B8C7DE]">
            <OctagonalMotif size={15} variant="cyan" className="mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <strong className="text-[#0B1324] dark:text-[#F1F5FF] block font-semibold">
                Deterministic Smart Contract Tie-Breaking Rules
              </strong>
              <p className="leading-relaxed text-[#334155] dark:text-[#B8C7DE]">
                1. Smallest absolute prediction error against settled Chainlink oracle price ·{' '}
                2. Earlier on-chain reveal timestamp (<code className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">revealedAt</code>) if error is identical (anti-gas-war) ·{' '}
                3. Lowest numerical address (<code className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">uint160(candidate) &lt; uint160(existing)</code>) on same-second ties.
              </p>
            </div>
          </div>

      {/* Search & Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <HBZIcon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#475569] dark:text-[#8FA3C2]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search wallet address (0x...)"
            className="quantum-input-field w-full rounded-xl pl-9 pr-4 py-2.5 min-h-[44px] sm:min-h-[40px] text-xs font-mono-num"
          />
        </div>

        <div className="text-xs text-[#334155] dark:text-[#B8C7DE]">
          Showing {paginatedMiners.length} of {sortedMiners.length} miners
        </div>
      </div>

      {/* Main Container */}
      <QuantumPanel className="overflow-hidden quantum-card-elevated">
        {/* Mobile View: High-Density Responsive Miner Cards */}
        <div className="block sm:hidden divide-y divide-slate-200 dark:divide-[#1B2945]">
          {paginatedMiners.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#475569] dark:text-[#8FA3C2]">
              No miners found matching your search.
            </div>
          ) : (
            paginatedMiners.map((m) => (
              <div key={m.miner} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono-num text-xs font-bold ${
                        m.rank === 1
                          ? 'text-[#A21CAF] dark:text-[#E81CFF]'
                          : m.rank === 2
                          ? 'text-[#0369A1] dark:text-[#35D6E8]'
                          : m.rank === 3
                          ? 'text-[#3730A3] dark:text-[#6F85FF]'
                          : 'text-[#0B1324] dark:text-[#F1F5FF]'
                      }`}
                    >
                      #{m.rank}
                    </span>
                    <a
                      href={`${explorerUrl}/address/${m.miner}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-num text-xs font-medium text-[#0369A1] dark:text-[#35D6E8] hover:underline flex items-center gap-1 truncate min-h-[36px] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      <span>{m.miner.slice(0, 8)}...{m.miner.slice(-6)}</span>
                      <HBZIcon name="external-link" size={12} className="text-[#475569] dark:text-[#8FA3C2]" />
                    </a>
                  </div>
                  <QuantumStatusIndicator
                    kind={!m.revealed ? 'SLASHED' : m.eligible ? 'ON-CHAIN' : 'DEMO'}
                    label={!m.revealed ? '10% Burned' : m.eligible ? (m.isTopTen ? 'Top 10 Eligible' : 'Eligible') : 'Fairness'}
                    className="text-[10px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono-num pt-1">
                  <div>
                    <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Predicted Price</span>
                    <span className="text-[#0B1324] dark:text-[#F1F5FF]">{m.revealed ? formatScaledPriceToUsd(m.prediction) : 'Unrevealed'}</span>
                  </div>
                  <div>
                    <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Delta Error</span>
                    <span className="text-[#334155] dark:text-[#B8C7DE]">{m.revealed ? formatDeltaAndBps(m.predictionError) : 'Slashed 10%'}</span>
                  </div>
                  <div>
                    <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Locked Stake</span>
                    <span className="text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1">
                      <span>{(Number(m.stake) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized />
                    </span>
                  </div>
                  <div>
                    <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Allocated Reward</span>
                    <span className="text-[#047857] dark:text-[#34D399] font-bold inline-flex items-center gap-1">
                      <span>{(Number(m.rewardOwed) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop View: Full Data Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#050B18]/85 border-b border-slate-200 dark:border-[#1B2945] text-[#334155] dark:text-[#B8C7DE] uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('rank')}
                    className="flex items-center gap-1 uppercase tracking-wider hover:text-[#0B1324] dark:hover:text-[#F1F5FF] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    <span>Rank</span>
                    <HBZIcon name="sort" size={12} />
                  </button>
                </th>
                <th className="py-3 px-4">Miner Address</th>
                <th className="py-3 px-4 font-mono-num">Predicted Price</th>
                <th className="py-3 px-4 font-mono-num">Actual Price</th>
                <th className="py-3 px-4 font-mono-num">
                  <button
                    type="button"
                    onClick={() => toggleSort('error')}
                    className="flex items-center gap-1 uppercase tracking-wider hover:text-[#0B1324] dark:hover:text-[#F1F5FF] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    <span>Delta Error</span>
                    <HBZIcon name="sort" size={12} />
                  </button>
                </th>
                <th className="py-3 px-4 font-mono-num">
                  <button
                    type="button"
                    onClick={() => toggleSort('stake')}
                    className="flex items-center gap-1.5 uppercase tracking-wider hover:text-[#0B1324] dark:hover:text-[#F1F5FF] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    <span>Stake</span>
                    <HBZWithLogo size="2xs" />
                    <HBZIcon name="sort" size={12} />
                  </button>
                </th>
                <th className="py-3 px-4 font-mono-num">
                  <button
                    type="button"
                    onClick={() => toggleSort('reward')}
                    className="flex items-center gap-1.5 uppercase tracking-wider hover:text-[#0B1324] dark:hover:text-[#F1F5FF] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    <span>Reward</span>
                    <HBZWithLogo size="2xs" />
                    <HBZIcon name="sort" size={12} />
                  </button>
                </th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1B2945]">
              {paginatedMiners.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#475569] dark:text-[#8FA3C2]">
                    No miners found matching your search.
                  </td>
                </tr>
              ) : (
                paginatedMiners.map((m) => {
                  return (
                    <tr
                      key={m.miner}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors font-mono-num"
                    >
                      <td
                        className={`py-3.5 px-4 font-bold ${
                          m.rank === 1
                            ? 'text-[#A21CAF] dark:text-[#E81CFF]'
                            : m.rank === 2
                            ? 'text-[#0369A1] dark:text-[#35D6E8]'
                            : m.rank === 3
                            ? 'text-[#3730A3] dark:text-[#6F85FF]'
                            : 'text-[#0B1324] dark:text-[#F1F5FF]'
                        }`}
                      >
                        #{m.rank}
                      </td>
                      <td className="py-3.5 px-4">
                        <a
                          href={`${explorerUrl}/address/${m.miner}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[#0369A1] dark:text-[#35D6E8] hover:underline inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                        >
                          <span>{m.miner.slice(0, 8)}...{m.miner.slice(-6)}</span>
                          <HBZIcon name="external-link" size={12} className="text-[#475569] dark:text-[#8FA3C2]" />
                        </a>
                      </td>
                      <td className="py-3.5 px-4 text-[#0B1324] dark:text-[#F1F5FF]">
                        {m.revealed ? formatScaledPriceToUsd(m.prediction) : 'Unrevealed'}
                      </td>
                      <td className="py-3.5 px-4 text-[#334155] dark:text-[#B8C7DE]">
                        {actualPriceFormatted}
                      </td>
                      <td className="py-3.5 px-4 text-[#334155] dark:text-[#B8C7DE]">
                        {m.revealed ? formatDeltaAndBps(m.predictionError) : '10% Burned'}
                      </td>
                      <td className="py-3.5 px-4 text-[#0B1324] dark:text-[#F1F5FF]">
                        <span className="inline-flex items-center gap-1">
                          <span>{(Number(m.stake) / 1e18).toLocaleString()}</span>
                          <HBZWithLogo size="2xs" energized />
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#047857] dark:text-[#34D399]">
                        <span className="inline-flex items-center gap-1">
                          <span>{(Number(m.rewardOwed) / 1e18).toLocaleString()}</span>
                          <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <QuantumStatusIndicator
                          kind={!m.revealed ? 'SLASHED' : m.eligible ? 'ON-CHAIN' : 'DEMO'}
                          label={!m.revealed ? 'Non-Reveal Slash' : m.eligible ? (m.isTopTen ? 'Top 10 Eligible' : 'Eligible') : 'Fairness'}
                          className="text-[10px]"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#050B18]/85 border-t border-slate-200 dark:border-[#1B2945] flex items-center justify-between text-xs text-[#334155] dark:text-[#B8C7DE]">
          <span className="font-mono-num">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg border border-slate-300 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] text-[#334155] dark:text-[#B8C7DE] disabled:opacity-40 hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-100 dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              <HBZIcon name="chevron-left" size={16} />
            </button>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg border border-slate-300 dark:border-[#1B2945] bg-white dark:bg-[#0B1426] text-[#334155] dark:text-[#B8C7DE] disabled:opacity-40 hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-100 dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              <HBZIcon name="chevron-right" size={16} />
            </button>
          </div>
        </div>
      </QuantumPanel>
        </>
      )}
      </div>
    </div>
  );
}
