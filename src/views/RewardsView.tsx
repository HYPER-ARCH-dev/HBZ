import React from 'react';
import { HBZIcon } from '../components/icons';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import {
  HBZWithLogo,
  QuantumModuleHeader,
  QuantumPanel,
  QuantumSectionHeader,
  QuantumStatusIndicator,
} from '../components/QuantumUI';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';

export function RewardsView() {
  const {
    isLiveOnChain,
    userClaimableReward,
    userClaimableStake,
    userRewardHistory,
    claimMiningReward,
    currentEpoch,
  } = useProtocol();

  const { isConnected, isDemoMode, openConnectModal, txStatus } = useWallet();
  const [manualEpochId, setManualEpochId] = React.useState<string>('');
  const isTxPending = txStatus?.state === 'pending';

  const totalPayout = userClaimableReward + userClaimableStake;
  const hasClaimable = totalPayout > 0n;

  const formattedClaimableReward = (Number(userClaimableReward) / 1e18).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });

  const formattedClaimableStake = (Number(userClaimableStake) / 1e18).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });

  const formattedTotalPayout = (Number(totalPayout) / 1e18).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });

  const totalClaimed = userRewardHistory
    .filter((h) => h.claimed)
    .reduce((acc, curr) => acc + curr.reward, 0n);

  const formattedTotalClaimed = (Number(totalClaimed) / 1e18).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });

  const handleClaimSingle = async (epochId: bigint) => {
    await claimMiningReward(epochId);
  };

  const protocolSource: 'ON-CHAIN' | 'DEMO' | 'UNAVAILABLE' = isLiveOnChain
    ? 'ON-CHAIN'
    : isDemoMode
    ? 'DEMO'
    : 'UNAVAILABLE';

  const stakeSharePct =
    totalPayout > 0n
      ? Math.max(0, Math.min(100, Number((userClaimableStake * 10000n) / totalPayout) / 100))
      : 0;
  const rewardSharePct = totalPayout > 0n ? Math.max(0, 100 - stakeSharePct) : 0;

  return (
    <div className="relative max-w-7xl mx-auto pb-10">
      <div className="relative z-10 space-y-5 sm:space-y-6">
        <QuantumModuleHeader
          subsystem="SETTLEMENT & REWARD LEDGER"
          context="Base Network"
          provenance={protocolSource}
          title="Mining Rewards & Payout Ledger"
          subtitle="Deterministic escrow settlement returning principal stake and precision-weighted HBZ mining rewards."
          icon="rewards"
        />

        {/* Unified 4-Column Hairline Telemetry Chassis */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#0B1426]/90 overflow-hidden shadow-sm dark:shadow-[0_14px_34px_-24px_rgba(0,0,0,0.9)]">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#1B2945] bg-slate-50 dark:bg-[#050B18]/85 flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#334155] dark:text-[#B8C7DE] font-semibold">
              Escrow &amp; Settlement Balances
            </span>
            <QuantumStatusIndicator kind={protocolSource} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#1B2945]">
            {[
              {
                label: 'Claimable Mining Reward',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedClaimableReward,
                valueClass: 'text-[#047857] dark:text-[#34D399]',
                sublabel: 'Dynamically minted protocol rewards',
              },
              {
                label: 'Returned Principal Stake',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedClaimableStake,
                valueClass: 'text-[#0369A1] dark:text-[#35D6E8]',
                sublabel: '100% Unslashed returnable deposit',
              },
              {
                label: 'Total Claimable Payout',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedTotalPayout,
                valueClass: 'text-[#0B1324] dark:text-[#F1F5FF]',
                sublabel: 'Stake + Mining Reward combined',
              },
              {
                label: 'Total Claimed (Historical)',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedTotalClaimed,
                valueClass: 'text-[#334155] dark:text-[#B8C7DE]',
                sublabel: 'Transferred directly to wallet',
              },
            ].map((cell) => (
              <div key={cell.label} className="p-4 sm:p-5 flex flex-col justify-between gap-2">
                <span className="text-[11px] font-medium text-[#475569] dark:text-[#8FA3C2] uppercase tracking-[0.06em]">
                  {cell.label}
                </span>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className={`font-mono-num tabular-nums font-bold text-xl sm:text-2xl leading-none ${cell.valueClass}`}>
                    {cell.value}
                  </span>
                  {protocolSource !== 'UNAVAILABLE' && (
                    <HBZWithLogo size="xs" energized textClassName="text-[#475569] dark:text-[#8FA3C2]" />
                  )}
                </div>
                <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2] leading-snug">{cell.sublabel}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main Claim Action Console & Precision Settlement Sequence */}
        <QuantumPanel active={hasClaimable} className="p-4 sm:p-6 space-y-5 quantum-surface-rewards">
          <div className="rounded-xl border border-slate-200 dark:border-[#1B2945] bg-slate-50/90 dark:bg-[#050B18]/85 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#1B2945] overflow-hidden text-[11px] font-mono-num">
            {[
              {
                step: '01. Principal Lock',
                state: 'Escrowed On-Chain',
                textTone: 'text-[#0369A1] dark:text-[#35D6E8]',
                topTone: 'border-t-2 border-t-[#0284C7]/70 dark:border-t-[#35D6E8]/60',
              },
              {
                step: '02. Reveal Proof',
                state: '0% Slash Protection',
                textTone: 'text-[#3730A3] dark:text-[#6F85FF]',
                topTone: 'border-t-2 border-t-[#4F46E5]/70 dark:border-t-[#6F85FF]/60',
              },
              {
                step: '03. Oracle Settle',
                state: 'Top-10 + 1% Fairness',
                textTone: 'text-[#A21CAF] dark:text-[#E81CFF]',
                topTone: 'border-t-2 border-t-[#A21CAF]/70 dark:border-t-[#E81CFF]/60',
              },
              {
                step: '04. Claim Payout',
                state: hasClaimable ? `${formattedTotalPayout} Ready` : 'No Pending Claim',
                textTone: hasClaimable ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#475569] dark:text-[#8FA3C2]',
                topTone: hasClaimable ? 'border-t-2 border-t-[#059669]/75 dark:border-t-[#34D399]/70' : 'border-t-2 border-t-transparent',
                hasHbz: hasClaimable,
              },
            ].map((node) => (
              <div key={node.step} className={`p-3 ${node.topTone}`}>
                <span className="block text-[10px] text-[#475569] dark:text-[#8FA3C2]">{node.step}</span>
                <span className={`font-semibold mt-0.5 flex items-center gap-1 truncate ${node.textTone}`}>
                  <span className="truncate">{node.state}</span>
                  {'hasHbz' in node && node.hasHbz && <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />}
                </span>
              </div>
            ))}
          </div>

          {/* Quantum Settlement Allocation Spectrum */}
          <div className="pt-4 border-t border-slate-200 dark:border-[#1B2945] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-heading font-semibold text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Epoch Reward Settlement Flow (10,000 BPS)</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8FA3C2]">
                Top-3 60% · Rank 4–10 40% · Fairness 1% · Keeper 2%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#050B18] border border-slate-300 dark:border-[#1B2945] overflow-hidden flex">
              <div
                style={{ width: '58.2%' }}
                className="h-full bg-[#0284C7] dark:bg-[#35D6E8]"
                title="Top-3 Precision Pool (58.2% of total theoretical reward)"
              />
              <div
                style={{ width: '38.8%' }}
                className="h-full bg-[#4F46E5] dark:bg-[#6F85FF]"
                title="Rank 4–10 Pool (38.8% of total theoretical reward when >=10 eligible)"
              />
              <div
                style={{ width: '1%' }}
                className="h-full bg-[#D97706] dark:bg-[#FBBF24]"
                title="1% Fairness Pool"
              />
              <div
                style={{ width: '2%' }}
                className="h-full bg-[#059669] dark:bg-[#34D399]"
                title="2% Keeper Reward"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num">
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-[#8FA3C2]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="cyan" />
                  <span>Top-3 Main</span>
                </span>
                <span className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">58.2%</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-[#8FA3C2]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="cobalt" />
                  <span>Rank 4–10</span>
                </span>
                <span className="text-[#3730A3] dark:text-[#6F85FF] font-semibold">38.8%</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-[#8FA3C2]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="gold" />
                  <span>Fairness</span>
                </span>
                <span className="text-[#B45309] dark:text-[#FBBF24] font-semibold">1.0%</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-[#8FA3C2]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="emerald" />
                  <span>Keeper</span>
                </span>
                <span className="text-[#047857] dark:text-[#34D399] font-semibold">2.0%</span>
              </div>
            </div>

            {protocolSource !== 'UNAVAILABLE' && hasClaimable && (
              <div className="pt-2 border-t border-slate-200 dark:border-[#1B2945] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono-num">
                  <span className="text-[#475569] dark:text-[#8FA3C2]">Pending Payout Composition</span>
                  <span className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">
                    Principal {stakeSharePct.toFixed(1)}% · Reward {rewardSharePct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#050B18] overflow-hidden flex">
                  <div style={{ width: `${stakeSharePct}%` }} className="h-full bg-[#0284C7] dark:bg-[#35D6E8]" />
                  <div style={{ width: `${rewardSharePct}%` }} className="h-full bg-[#059669] dark:bg-[#34D399]" />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-[#1B2945] flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h3 className="font-heading font-bold text-base text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={14} variant="emerald" />
                <HBZIcon name="coins" size={20} className="text-[#0369A1] dark:text-[#35D6E8]" />
                <span>Claim Mining Reward &amp; Returned Stake</span>
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#8FA3C2] leading-relaxed">
                Calling <code className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">claimMiningReward(epochId)</code> transfers your remaining principal stake plus any Top 10 Main Pool or 1% Fairness Pool reward.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              {!isConnected && !isDemoMode ? (
                <button
                  type="button"
                  onClick={openConnectModal}
                  className="w-full sm:w-auto px-5 py-3 min-h-[44px] bg-[#0284C7] dark:bg-[#35D6E8] hover:brightness-110 text-white dark:text-[#050B18] font-heading font-bold text-xs rounded-xl transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                >
                  Connect Wallet to Claim
                </button>
              ) : hasClaimable ? (
                <button
                  type="button"
                  disabled={isTxPending}
                  onClick={() => {
                    const pending = userRewardHistory.find((h) => !h.claimed);
                    if (pending) handleClaimSingle(pending.epochId);
                  }}
                  className="w-full sm:w-auto px-6 py-3 min-h-[44px] bg-gradient-to-r from-[#059669] to-[#0284C7] dark:from-[#34D399] dark:to-[#35D6E8] hover:brightness-110 disabled:opacity-65 disabled:cursor-wait text-white dark:text-[#050B18] font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] shadow-md dark:shadow-[0_8px_24px_-8px_rgba(52,211,153,0.5)]"
                >
                  {isTxPending ? (
                    <HBZIcon name="loader" size={16} spin />
                  ) : (
                    <HBZIcon name="rewards" size={16} />
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    {isTxPending ? (
                      <span>Submitting Claim...</span>
                    ) : (
                      <>
                        <span>Claim Mining Reward ({formattedTotalPayout}</span>
                        <HBZWithLogo size="2xs" textClassName="text-white dark:text-[#050B18] font-bold" />
                        <span>)</span>
                      </>
                    )}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full sm:w-auto px-5 py-3 min-h-[44px] bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-[#1B2945] text-[#475569] dark:text-[#8FA3C2] font-heading font-semibold text-xs rounded-xl cursor-not-allowed"
                >
                  Nothing to Claim in Recent Epochs
                </button>
              )}

              {(isConnected || isDemoMode) && (isLiveOnChain || isDemoMode) && (
                <div className="flex items-center justify-between sm:justify-start gap-2 quantum-chamber px-3 py-1.5 rounded-xl w-full sm:w-auto">
                  <input
                    type="number"
                    min="1"
                    max={currentEpoch.toString()}
                    value={manualEpochId}
                    onChange={(e) => setManualEpochId(e.target.value)}
                    placeholder="Epoch ID"
                    aria-label="Manual Epoch ID to Claim"
                    className="w-24 bg-transparent text-xs font-mono-num text-[#0B1324] dark:text-[#F1F5FF] placeholder:text-[#64748B] dark:placeholder:text-[#8FA3C2] focus:outline-none min-h-[36px]"
                  />
                  <button
                    type="button"
                    disabled={
                      isTxPending ||
                      !manualEpochId ||
                      !/^\d+$/.test(manualEpochId.trim()) ||
                      BigInt(manualEpochId.trim()) < 1n ||
                      BigInt(manualEpochId.trim()) > currentEpoch
                    }
                    onClick={() => handleClaimSingle(BigInt(manualEpochId.trim()))}
                    className="px-3.5 py-1.5 min-h-[40px] sm:min-h-[36px] rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-[#0B1426] dark:hover:bg-[#101B33] border border-sky-600/35 dark:border-[#1B2945] text-[11px] font-semibold text-[#0369A1] dark:text-[#35D6E8] disabled:opacity-40 shrink-0 inline-flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    {isTxPending && <HBZIcon name="loader" size={12} spin />}
                    <span>{isTxPending ? 'Pending...' : 'Claim Epoch'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </QuantumPanel>

        {/* Reveal Safety & Non-Reveal Slash Explainer */}
        <QuantumPanel className="p-4 sm:p-5 border-emerald-600/30 dark:border-[#34D399]/25">
          <div className="flex items-start gap-3 text-xs text-[#334155] dark:text-[#8FA3C2]">
            <HBZIcon name="shield-check" size={20} className="text-[#047857] dark:text-[#34D399] mt-0.5 shrink-0" />
            <div className="space-y-1">
              <strong className="text-[#047857] dark:text-[#34D399] block font-semibold">
                Contract Stake Protection &amp; Non-Reveal Burn Rules
              </strong>
              <p className="leading-relaxed">
                <strong className="text-[#0B1324] dark:text-[#F1F5FF]">Revealed Miners:</strong> 0% slashing even if outside ±2.00% tolerance — 100% principal stake is returned plus a proportional share of the 1% Fairness Pool.{' '}
                <strong className="text-[#BE123C] dark:text-[#FB7185]">Unrevealed Miners:</strong> Failing to call <code className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">revealPrediction()</code> before <code className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">endTime</code> triggers a <strong className="text-[#0B1324] dark:text-[#F1F5FF]">10% penalty (<code>NON_REVEAL_PENALTY_BPS = 1,000</code>)</strong> burned on-chain; the remaining 90% stake is claimable after settlement. Cancelled epochs refund 100%.
              </p>
            </div>
          </div>
        </QuantumPanel>

        {/* Epoch Reward History Table */}
        <div className="space-y-3">
          <QuantumSectionHeader
            title="Epoch Reward & Claim Ledger"
            motif="cyan"
            bordered={false}
            rightSlot={<QuantumStatusIndicator kind={protocolSource} />}
          />

          <QuantumPanel className="overflow-hidden">
            {/* Mobile View: High-Density Reward Cards */}
            <div className="block sm:hidden divide-y divide-subtle">
              {userRewardHistory.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-[#475569] dark:text-[#8FA3C2]">
                  No settled mining history for this account yet. Participate in an epoch to earn rewards.
                </div>
              ) : (
                userRewardHistory.map((item) => {
                  const itemPayout = item.stake + item.reward;
                  return (
                    <div key={item.epochId.toString()} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading font-semibold text-xs text-[#0B1324] dark:text-[#F1F5FF]">
                          Epoch #{item.epochId.toString()}
                        </span>
                        <QuantumStatusIndicator
                          kind={item.claimed ? 'ON-CHAIN' : 'PENDING'}
                          label={item.claimed ? 'CLAIMED' : 'READY TO CLAIM'}
                          className="text-[10px]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-mono-num pt-1">
                        <div>
                          <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Returned Stake</span>
                          <span className="text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1">
                            <span>{(Number(item.stake) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized />
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Mining Reward</span>
                          <span className="text-[#047857] dark:text-[#34D399] font-bold inline-flex items-center gap-1">
                            <span>{(Number(item.reward) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                          </span>
                        </div>
                        <div className="col-span-2 pt-2 border-t border-subtle flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[#475569] dark:text-[#8FA3C2] text-[10px] block">Total Payout</span>
                            <span className="text-[#0369A1] dark:text-[#35D6E8] font-bold inline-flex items-center gap-1">
                              <span>{(Number(itemPayout) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                            </span>
                          </div>
                          {!item.claimed && (
                            <button
                              type="button"
                              disabled={isTxPending}
                              onClick={() => handleClaimSingle(item.epochId)}
                              className="px-3.5 py-2 min-h-[44px] bg-[#059669] dark:bg-[#34D399] hover:brightness-110 disabled:opacity-60 text-white dark:text-[#050B18] font-bold text-xs rounded-lg inline-flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                            >
                              {isTxPending && <HBZIcon name="loader" size={12} spin />}
                              <span>{isTxPending ? 'Claiming...' : 'Claim Payout'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop View: Full Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#050B18]/85 border-b border-subtle text-[#475569] dark:text-[#8FA3C2] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Epoch</th>
                    <th className="py-3 px-4 font-mono-num">Locked Stake</th>
                    <th className="py-3 px-4 font-mono-num">Mining Reward</th>
                    <th className="py-3 px-4 font-mono-num">Total Payout</th>
                    <th className="py-3 px-4">Claim Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle font-mono-num">
                  {userRewardHistory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#475569] dark:text-[#8FA3C2]">
                        No settled mining history for this account yet. Participate in an epoch to earn rewards.
                      </td>
                    </tr>
                  ) : (
                    userRewardHistory.map((item) => {
                      const itemPayout = item.stake + item.reward;
                      return (
                        <tr key={item.epochId.toString()} className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                            Epoch #{item.epochId.toString()}
                          </td>
                          <td className="py-3.5 px-4 text-[#0B1324] dark:text-[#F1F5FF]">
                            <span className="inline-flex items-center gap-1">
                              <span>{(Number(item.stake) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized />
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#047857] dark:text-[#34D399]">
                            <span className="inline-flex items-center gap-1">
                              <span>{(Number(item.reward) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-[#047857] dark:text-[#34D399]" />
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#0369A1] dark:text-[#35D6E8]">
                            <span className="inline-flex items-center gap-1">
                              <span>{(Number(itemPayout) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-[#0369A1] dark:text-[#35D6E8]" />
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <QuantumStatusIndicator
                              kind={item.claimed ? 'ON-CHAIN' : 'PENDING'}
                              label={item.claimed ? 'CLAIMED' : 'READY TO CLAIM'}
                              className="text-[10px]"
                            />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {!item.claimed ? (
                              <button
                                type="button"
                                disabled={isTxPending}
                                onClick={() => handleClaimSingle(item.epochId)}
                                className="px-3 py-1.5 min-h-[36px] bg-[#059669] dark:bg-[#34D399] hover:brightness-110 disabled:opacity-60 text-white dark:text-[#050B18] font-bold text-xs rounded-lg inline-flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                              >
                                {isTxPending && <HBZIcon name="loader" size={12} spin />}
                                <span>{isTxPending ? 'Pending' : 'Claim'}</span>
                              </button>
                            ) : (
                              <span className="text-[#475569] dark:text-[#8FA3C2] text-xs">Settled</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </QuantumPanel>
        </div>
      </div>
    </div>
  );
}
