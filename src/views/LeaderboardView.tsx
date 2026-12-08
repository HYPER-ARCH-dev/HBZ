import React, { useState, useMemo } from 'react';
import { HBZIcon } from '../components/icons';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import { QuantumPanel, QuantumChamber, QuantumModuleHeader, QuantumStatusIndicator, HBZWithLogo } from '../components/QuantumUI';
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
            <QuantumChamber className="flex items-center justify-between sm:justify-start gap-2 px-3 py-2 text-xs w-full sm:w-auto bg-[#0A1020]/90">
              <div className="flex items-center gap-2">
                <HBZIcon name="filter" size={14} className="text-[#8D9BB3]" />
                <span className="text-[#B8C5D9]">Epoch:</span>
              </div>
              <select
                value={Number(selectedEpochId)}
                onChange={(e) => setSelectedEpochId(BigInt(e.target.value))}
                className="bg-transparent text-[#32DDED] font-mono-num font-bold focus:outline-none cursor-pointer min-h-[28px]"
              >
                {Array.from({ length: Number(currentEpoch) }, (_, i) => i + 1).map((ep) => (
                  <option key={ep} value={ep} className="bg-[#0A1020] text-[#F1F5FF]">
                    Epoch #{ep} {ep === Number(currentEpoch) ? '(Current)' : ''}
                  </option>
                ))}
              </select>
            </QuantumChamber>
          }
        />

      {/* View Switcher: Active Epoch vs Historical Accuracy Analytics */}
      <div className="grid grid-cols-1 sm:inline-flex sm:w-fit w-full gap-1.5 sm:gap-2 p-1.5 quantum-chamber rounded-xl bg-[#0A1020]/90 border border-white/[0.08]">
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`relative px-3.5 sm:px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg transition-all flex items-center justify-center sm:justify-start gap-2 ${
            activeTab === 'leaderboard'
              ? 'bg-[#10182A] text-[#32DDED] border border-[#32DDED]/40 shadow-[0_0_16px_-6px_rgba(50,221,237,0.4)]'
              : 'text-[#B8C5D9] hover:text-[#F1F5FF]'
          }`}
        >
          <HBZIcon name="leaderboard" size={14} active={activeTab === 'leaderboard'} />
          <span>Active Epoch Leaderboard</span>
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`relative px-3.5 sm:px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg transition-all flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 ${
            activeTab === 'analytics'
              ? 'bg-[#10182A] text-[#32DDED] border border-[#32DDED]/40 shadow-[0_0_16px_-6px_rgba(50,221,237,0.4)]'
              : 'text-[#B8C5D9] hover:text-[#F1F5FF]'
          }`}
        >
          <HBZIcon name="analytics" size={14} active={activeTab === 'analytics'} />
          <span>Historical Accuracy &amp; Oracle Precision</span>
          <span className="text-[10px] text-[#34D399] font-mono-num font-semibold shrink-0">
            · ±2% Band
          </span>
        </button>
      </div>

      {activeTab === 'analytics' ? (
        <HistoricalAnalytics />
      ) : (
        <>
          {/* Top 3 Podium Unified Hairline Matrix */}
          {top3.length === 0 ? (
            <QuantumPanel className="p-6 text-center space-y-1.5 quantum-card-elevated">
              <p className="text-sm font-heading font-semibold text-[#F1F5FF]">
                No Committed Miners in Epoch #{selectedEpochId.toString()} Yet
              </p>
              <p className="text-xs text-[#8D9BB3]">
                {isLiveOnChain
                  ? 'On-chain miners will appear here once predictions are committed or revealed.'
                  : 'Submit a commitment in Mining (DEMO) or settle epochs to populate ranked positions.'}
              </p>
            </QuantumPanel>
          ) : (
            <div className="rounded-2xl border border-[#1D2A40] bg-[#060B17]/95 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/[0.08] bg-[#091021]/90 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#9FB0C8] font-semibold">
                  Top 3 Precision Podium · Epoch #{selectedEpochId.toString()}
                </span>
                <span className="font-mono-num text-[11px] text-[#8D9BB3]">
                  60% Main Pool Split (3/6 · 2/6 · 1/6)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
                {top3.map((m, idx) => {
                  const topBar =
                    idx === 0
                      ? 'border-t-2 border-t-[#EC00FF]/75'
                      : idx === 1
                      ? 'border-t-2 border-t-[#32DDED]/75'
                      : 'border-t-2 border-t-[#6F85FF]/75';

                  const trophyColor =
                    idx === 0 ? 'text-[#EC00FF]' : idx === 1 ? 'text-[#32DDED]' : 'text-[#6F85FF]';
                  const label =
                    idx === 0
                      ? 'Rank 1 · 3/6 Pool'
                      : idx === 1
                      ? 'Rank 2 · 2/6 Pool'
                      : 'Rank 3 · 1/6 Pool';

                  return (
                    <div key={m.miner} className={`p-4 sm:p-5 min-w-0 ${topBar}`}>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                        <span className="flex items-center gap-1.5 font-mono-num font-bold text-[#F1F5FF] whitespace-nowrap">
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
                          className="font-mono-num text-xs text-[#32DDED] hover:underline flex items-center gap-1 truncate"
                        >
                          <span className="truncate">{m.miner.slice(0, 10)}...{m.miner.slice(-8)}</span>
                          <HBZIcon name="external-link" size={12} className="text-[#8D9BB3] shrink-0" />
                        </a>
                      </div>

                      <div className="mt-3 pt-3 border-t border-white/[0.08] grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-[#8D9BB3] block text-[10px]">PREDICTED</span>
                          <span className="font-mono-num tabular-nums font-semibold text-[#F1F5FF]">
                            {m.revealed ? formatScaledPriceToUsd(m.prediction) : 'Hidden / Unrevealed'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8D9BB3] block text-[10px]">ALLOCATED REWARD</span>
                          <span className="font-mono-num tabular-nums font-bold text-[#34D399] inline-flex items-center gap-1.5">
                            <span>{(Number(m.rewardOwed) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8D9BB3] block text-[10px]">DELTA ERROR</span>
                          <span className="font-mono-num tabular-nums text-[#B8C5D9]">
                            {m.revealed ? formatDeltaAndBps(m.predictionError) : '10% Burned'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8D9BB3] block text-[10px]">STAKE LOCKED</span>
                          <span className="font-mono-num tabular-nums text-[#F1F5FF] inline-flex items-center gap-1.5">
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
          <div className="rounded-xl border border-[#1D2A40] bg-[#060B17]/80 px-4 py-3 flex items-start gap-3 text-xs text-[#B8C5D9]">
            <OctagonalMotif size={15} variant="cyan" className="mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <strong className="text-[#F1F5FF] block font-semibold">
                Deterministic Smart Contract Tie-Breaking Rules
              </strong>
              <p className="leading-relaxed text-[#B8C5D9]">
                1. Smallest absolute prediction error against settled Chainlink oracle price ·{' '}
                2. Earlier on-chain reveal timestamp (<code className="text-[#32DDED]">revealedAt</code>) if error is identical (anti-gas-war) ·{' '}
                3. Lowest numerical address (<code className="text-[#32DDED]">uint160(candidate) &lt; uint160(existing)</code>) on same-second ties.
              </p>
            </div>
          </div>

      {/* Search & Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <HBZIcon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#8D9BB3]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search wallet address (0x...)"
            className="quantum-input-field w-full rounded-xl pl-9 pr-4 py-2.5 text-xs font-mono-num"
          />
        </div>

        <div className="text-xs text-[#B8C5D9]">
          Showing {paginatedMiners.length} of {sortedMiners.length} miners
        </div>
      </div>

      {/* Main Container */}
      <QuantumPanel className="overflow-hidden quantum-card-elevated">
        {/* Mobile View: High-Density Responsive Miner Cards */}
        <div className="block sm:hidden divide-y divide-white/[0.06]">
          {paginatedMiners.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8D9BB3]">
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
                          ? 'text-[#EC00FF]'
                          : m.rank === 2
                          ? 'text-[#32DDED]'
                          : m.rank === 3
                          ? 'text-[#6F85FF]'
                          : 'text-[#F1F5FF]'
                      }`}
                    >
                      #{m.rank}
                    </span>
                    <a
                      href={`${explorerUrl}/address/${m.miner}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-num text-xs text-[#32DDED] hover:underline flex items-center gap-1 truncate"
                    >
                      <span>{m.miner.slice(0, 8)}...{m.miner.slice(-6)}</span>
                      <HBZIcon name="external-link" size={12} className="text-[#8D9BB3]" />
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
                    <span className="text-[#8D9BB3] text-[10px] block">Predicted Price</span>
                    <span className="text-[#F1F5FF]">{m.revealed ? formatScaledPriceToUsd(m.prediction) : 'Unrevealed'}</span>
                  </div>
                  <div>
                    <span className="text-[#8D9BB3] text-[10px] block">Delta Error</span>
                    <span className="text-[#B8C5D9]">{m.revealed ? formatDeltaAndBps(m.predictionError) : 'Slashed 10%'}</span>
                  </div>
                  <div>
                    <span className="text-[#8D9BB3] text-[10px] block">Locked Stake</span>
                    <span className="text-[#F1F5FF] inline-flex items-center gap-1">
                      <span>{(Number(m.stake) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized />
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8D9BB3] text-[10px] block">Allocated Reward</span>
                    <span className="text-[#34D399] font-bold inline-flex items-center gap-1">
                      <span>{(Number(m.rewardOwed) / 1e18).toLocaleString()}</span>
                      <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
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
              <tr className="bg-[#0A1020]/90 border-b border-white/[0.08] text-[#B8C5D9] uppercase tracking-wider text-[10px]">
                <th
                  onClick={() => toggleSort('rank')}
                  className="py-3.5 px-4 cursor-pointer hover:text-[#F1F5FF]"
                >
                  <div className="flex items-center gap-1">
                    <span>Rank</span>
                    <HBZIcon name="sort" size={12} />
                  </div>
                </th>
                <th className="py-3.5 px-4">Miner Address</th>
                <th className="py-3.5 px-4 font-mono-num">Predicted Price</th>
                <th className="py-3.5 px-4 font-mono-num">Actual Price</th>
                <th
                  onClick={() => toggleSort('error')}
                  className="py-3.5 px-4 cursor-pointer hover:text-[#F1F5FF] font-mono-num"
                >
                  <div className="flex items-center gap-1">
                    <span>Delta Error</span>
                    <HBZIcon name="sort" size={12} />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('stake')}
                  className="py-3.5 px-4 cursor-pointer hover:text-[#F1F5FF] font-mono-num"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Stake</span>
                    <HBZWithLogo size="2xs" />
                    <HBZIcon name="sort" size={12} />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('reward')}
                  className="py-3.5 px-4 cursor-pointer hover:text-[#F1F5FF] font-mono-num"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Reward</span>
                    <HBZWithLogo size="2xs" />
                    <HBZIcon name="sort" size={12} />
                  </div>
                </th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {paginatedMiners.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#8D9BB3]">
                    No miners found matching your search.
                  </td>
                </tr>
              ) : (
                paginatedMiners.map((m) => {
                  return (
                    <tr
                      key={m.miner}
                      className="hover:bg-white/[0.03] transition-colors font-mono-num"
                    >
                      <td
                        className={`py-3.5 px-4 font-bold ${
                          m.rank === 1
                            ? 'text-[#EC00FF]'
                            : m.rank === 2
                            ? 'text-[#32DDED]'
                            : m.rank === 3
                            ? 'text-[#6F85FF]'
                            : 'text-[#F1F5FF]'
                        }`}
                      >
                        #{m.rank}
                      </td>
                      <td className="py-3.5 px-4">
                        <a
                          href={`${explorerUrl}/address/${m.miner}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#32DDED] hover:underline flex items-center gap-1"
                        >
                          <span>{m.miner.slice(0, 8)}...{m.miner.slice(-6)}</span>
                          <HBZIcon name="external-link" size={12} className="text-[#8D9BB3]" />
                        </a>
                      </td>
                      <td className="py-3.5 px-4 text-[#F1F5FF]">
                        {m.revealed ? formatScaledPriceToUsd(m.prediction) : 'Unrevealed'}
                      </td>
                      <td className="py-3.5 px-4 text-[#B8C5D9]">
                        {actualPriceFormatted}
                      </td>
                      <td className="py-3.5 px-4 text-[#B8C5D9]">
                        {m.revealed ? formatDeltaAndBps(m.predictionError) : '10% Burned'}
                      </td>
                      <td className="py-3.5 px-4 text-[#F1F5FF]">
                        <span className="inline-flex items-center gap-1">
                          <span>{(Number(m.stake) / 1e18).toLocaleString()}</span>
                          <HBZWithLogo size="2xs" energized />
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#34D399]">
                        <span className="inline-flex items-center gap-1">
                          <span>{(Number(m.rewardOwed) / 1e18).toLocaleString()}</span>
                          <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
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
        <div className="p-4 bg-[#0A1020]/90 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#B8C5D9]">
          <span className="font-mono-num">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-white/[0.08] bg-[#10182A] text-[#B8C5D9] disabled:opacity-40 hover:text-[#F1F5FF] hover:bg-white/5 transition-colors"
            >
              <HBZIcon name="chevron-left" size={16} />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-white/[0.08] bg-[#10182A] text-[#B8C5D9] disabled:opacity-40 hover:text-[#F1F5FF] hover:bg-white/5 transition-colors"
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
