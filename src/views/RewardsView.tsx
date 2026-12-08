import React from 'react';
import { HBZIcon } from '../components/icons';
import { OctagonalMotif } from '../components/QuantumOrnaments';
import {
  HBZWithLogo,
  QuantumModuleHeader,
  QuantumPanel,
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

  const { isConnected, isDemoMode, openConnectModal } = useWallet();
  const [manualEpochId, setManualEpochId] = React.useState<string>('');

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
        <div className="rounded-2xl border border-[#1D2A40] bg-[#060B17]/95 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.08] bg-[#091021]/90 flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#9FB0C8] font-semibold">
              Escrow &amp; Settlement Balances
            </span>
            <QuantumStatusIndicator kind={protocolSource} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
            {[
              {
                label: 'Claimable Mining Reward',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedClaimableReward,
                valueClass: 'text-[#34D399]',
                sublabel: 'Dynamically minted protocol rewards',
              },
              {
                label: 'Returned Principal Stake',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedClaimableStake,
                valueClass: 'text-[#32DDED]',
                sublabel: '100% Unslashed returnable deposit',
              },
              {
                label: 'Total Claimable Payout',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedTotalPayout,
                valueClass: 'text-[#F1F5FF]',
                sublabel: 'Stake + Mining Reward combined',
              },
              {
                label: 'Total Claimed (Historical)',
                value: protocolSource === 'UNAVAILABLE' ? 'UNAVAILABLE' : formattedTotalClaimed,
                valueClass: 'text-[#B8C5D9]',
                sublabel: 'Transferred directly to wallet',
              },
            ].map((cell) => (
              <div key={cell.label} className="p-4 sm:p-5 flex flex-col justify-between gap-2">
                <span className="text-[11px] font-medium text-[#8D9BB3] uppercase tracking-[0.06em]">
                  {cell.label}
                </span>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className={`font-mono-num tabular-nums font-bold text-xl sm:text-2xl leading-none ${cell.valueClass}`}>
                    {cell.value}
                  </span>
                  {protocolSource !== 'UNAVAILABLE' && (
                    <HBZWithLogo size="xs" energized textClassName="text-[#8D9BB3]" />
                  )}
                </div>
                <span className="text-[11px] text-[#8D9BB3] leading-snug">{cell.sublabel}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main Claim Action Console & Precision Settlement Sequence */}
        <QuantumPanel active={hasClaimable} className="p-4 sm:p-6 space-y-5 quantum-surface-rewards">
          <div className="rounded-xl border border-white/[0.08] bg-[#050914]/70 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] overflow-hidden text-[11px] font-mono-num">
            {[
              {
                step: '01. Principal Lock',
                state: 'Escrowed On-Chain',
                textTone: 'text-[#32DDED]',
                topTone: 'border-t-2 border-t-[#32DDED]/60',
              },
              {
                step: '02. Reveal Proof',
                state: '0% Slash Protection',
                textTone: 'text-[#6F85FF]',
                topTone: 'border-t-2 border-t-[#6F85FF]/60',
              },
              {
                step: '03. Oracle Settle',
                state: 'Top-10 + 1% Fairness',
                textTone: 'text-[#EC00FF]',
                topTone: 'border-t-2 border-t-[#EC00FF]/60',
              },
              {
                step: '04. Claim Payout',
                state: hasClaimable ? `${formattedTotalPayout} Ready` : 'No Pending Claim',
                textTone: hasClaimable ? 'text-[#34D399]' : 'text-[#8D9BB3]',
                topTone: hasClaimable ? 'border-t-2 border-t-[#34D399]/70' : 'border-t-2 border-t-transparent',
                hasHbz: hasClaimable,
              },
            ].map((node) => (
              <div key={node.step} className={`p-3 ${node.topTone}`}>
                <span className="block text-[10px] text-[#8D9BB3]">{node.step}</span>
                <span className={`font-semibold mt-0.5 flex items-center gap-1 truncate ${node.textTone}`}>
                  <span className="truncate">{node.state}</span>
                  {'hasHbz' in node && node.hasHbz && <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />}
                </span>
              </div>
            ))}
          </div>

          {/* Quantum Settlement Allocation Spectrum */}
          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-heading font-semibold text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Epoch Reward Settlement Flow (10,000 BPS)</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#8D9BB3]">
                Top-3 60% · Rank 4–10 40% · Fairness 1% · Keeper 2%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#050914] border border-white/[0.08] overflow-hidden flex">
              <div
                style={{ width: '58.2%' }}
                className="h-full bg-[#32DDED]"
                title="Top-3 Precision Pool (58.2% of total theoretical reward)"
              />
              <div
                style={{ width: '38.8%' }}
                className="h-full bg-[#6F85FF]"
                title="Rank 4–10 Pool (38.8% of total theoretical reward when >=10 eligible)"
              />
              <div
                style={{ width: '1%' }}
                className="h-full bg-[#FBBF24]"
                title="1% Fairness Pool"
              />
              <div
                style={{ width: '2%' }}
                className="h-full bg-[#34D399]"
                title="2% Keeper Reward"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num">
              <div className="flex items-center justify-between gap-2 text-[#8D9BB3]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="cyan" />
                  <span>Top-3 Main</span>
                </span>
                <span className="text-[#32DDED] font-semibold">58.2%</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#8D9BB3]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="cobalt" />
                  <span>Rank 4–10</span>
                </span>
                <span className="text-[#6F85FF] font-semibold">38.8%</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#8D9BB3]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="gold" />
                  <span>Fairness</span>
                </span>
                <span className="text-[#FBBF24] font-semibold">1.0%</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#8D9BB3]">
                <span className="inline-flex items-center gap-1.5">
                  <OctagonalMotif size={10} variant="emerald" />
                  <span>Keeper</span>
                </span>
                <span className="text-[#34D399] font-semibold">2.0%</span>
              </div>
            </div>

            {protocolSource !== 'UNAVAILABLE' && hasClaimable && (
              <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono-num">
                  <span className="text-[#8D9BB3]">Pending Payout Composition</span>
                  <span className="text-[#F1F5FF]">
                    Principal {stakeSharePct.toFixed(1)}% · Reward {rewardSharePct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#050914] overflow-hidden flex">
                  <div style={{ width: `${stakeSharePct}%` }} className="h-full bg-[#32DDED]" />
                  <div style={{ width: `${rewardSharePct}%` }} className="h-full bg-[#34D399]" />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h3 className="font-heading font-bold text-base text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={14} variant="emerald" />
                <HBZIcon name="coins" size={20} className="text-[#32DDED]" />
                <span>Claim Mining Reward &amp; Returned Stake</span>
              </h3>
              <p className="text-xs text-[#8D9BB3] leading-relaxed">
                Calling <code className="text-[#32DDED]">claimMiningReward(epochId)</code> transfers your remaining principal stake plus any Top 10 Main Pool or 1% Fairness Pool reward.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              {!isConnected && !isDemoMode ? (
                <button
                  onClick={openConnectModal}
                  className="w-full sm:w-auto px-5 py-3 min-h-[44px] bg-[#32DDED] hover:brightness-110 text-[#050914] font-heading font-bold text-xs rounded-xl transition-all"
                >
                  Connect Wallet to Claim
                </button>
              ) : hasClaimable ? (
                <button
                  onClick={() => {
                    const pending = userRewardHistory.find((h) => !h.claimed);
                    if (pending) handleClaimSingle(pending.epochId);
                  }}
                  className="w-full sm:w-auto px-6 py-3 min-h-[44px] bg-gradient-to-r from-[#34D399] to-[#32DDED] hover:brightness-110 text-[#050914] font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_8px_24px_-8px_rgba(52,211,153,0.55)]"
                >
                  <HBZIcon name="rewards" size={16} />
                  <span className="inline-flex items-center gap-1.5">
                    <span>Claim Mining Reward ({formattedTotalPayout}</span>
                    <HBZWithLogo size="2xs" textClassName="text-[#050914] font-bold" />
                    <span>)</span>
                  </span>
                </button>
              ) : (
                <button
                  disabled
                  className="w-full sm:w-auto px-5 py-3 min-h-[44px] bg-white/5 border border-white/[0.08] text-[#8D9BB3] font-heading font-semibold text-xs rounded-xl cursor-not-allowed"
                >
                  Nothing to Claim in Recent Epochs
                </button>
              )}

              {(isConnected || isDemoMode) && (isLiveOnChain || isDemoMode) && (
                <div className="flex items-center justify-between sm:justify-start gap-2 quantum-chamber px-3 py-2 rounded-xl w-full sm:w-auto">
                  <input
                    type="number"
                    min="1"
                    max={currentEpoch.toString()}
                    value={manualEpochId}
                    onChange={(e) => setManualEpochId(e.target.value)}
                    placeholder="Epoch ID"
                    className="w-24 bg-transparent text-xs font-mono-num text-[#F1F5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={
                      !manualEpochId ||
                      !/^\d+$/.test(manualEpochId.trim()) ||
                      BigInt(manualEpochId.trim()) < 1n ||
                      BigInt(manualEpochId.trim()) > currentEpoch
                    }
                    onClick={() => handleClaimSingle(BigInt(manualEpochId.trim()))}
                    className="px-3 py-1.5 min-h-[34px] rounded-lg bg-[#10182A] hover:bg-[#1A2540] border border-white/10 text-[11px] font-semibold text-[#32DDED] disabled:opacity-40 shrink-0"
                  >
                    Claim Epoch
                  </button>
                </div>
              )}
            </div>
          </div>
        </QuantumPanel>

        {/* Reveal Safety & Non-Reveal Slash Explainer */}
        <QuantumPanel className="p-4 sm:p-5 border-[#34D399]/25">
          <div className="flex items-start gap-3 text-xs text-[#8D9BB3]">
            <HBZIcon name="shield-check" size={20} className="text-[#34D399] mt-0.5 shrink-0" />
            <div className="space-y-1">
              <strong className="text-[#34D399] block font-semibold">
                Contract Stake Protection &amp; Non-Reveal Burn Rules
              </strong>
              <p className="leading-relaxed">
                <strong>Revealed Miners:</strong> 0% slashing even if outside ±2.00% tolerance — 100% principal stake is returned plus a proportional share of the 1% Fairness Pool.{' '}
                <strong className="text-[#FB7185]">Unrevealed Miners:</strong> Failing to call <code>revealPrediction()</code> before <code>endTime</code> triggers a <strong>10% penalty (<code>NON_REVEAL_PENALTY_BPS = 1,000</code>)</strong> burned on-chain; the remaining 90% stake is claimable after settlement. Cancelled epochs refund 100%.
              </p>
            </div>
          </div>
        </QuantumPanel>

        {/* Epoch Reward History Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-base text-[#F1F5FF] flex items-center gap-2">
              <OctagonalMotif size={13} variant="cyan" />
              <span>Epoch Reward &amp; Claim Ledger</span>
            </h3>
            <QuantumStatusIndicator kind={protocolSource} />
          </div>

          <QuantumPanel className="overflow-hidden">
            {/* Mobile View: High-Density Reward Cards */}
            <div className="block sm:hidden divide-y divide-subtle">
              {userRewardHistory.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-[#8D9BB3]">
                  No settled mining history for this account yet. Participate in an epoch to earn rewards.
                </div>
              ) : (
                userRewardHistory.map((item) => {
                  const itemPayout = item.stake + item.reward;
                  return (
                    <div key={item.epochId.toString()} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading font-semibold text-xs text-[#F1F5FF]">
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
                          <span className="text-[#8D9BB3] text-[10px] block">Returned Stake</span>
                          <span className="text-[#F1F5FF] inline-flex items-center gap-1">
                            <span>{(Number(item.stake) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized />
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8D9BB3] text-[10px] block">Mining Reward</span>
                          <span className="text-[#34D399] font-bold inline-flex items-center gap-1">
                            <span>{(Number(item.reward) / 1e18).toLocaleString()}</span>
                            <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                          </span>
                        </div>
                        <div className="col-span-2 pt-2 border-t border-subtle flex items-center justify-between">
                          <div>
                            <span className="text-[#8D9BB3] text-[10px] block">Total Payout</span>
                            <span className="text-[#32DDED] font-bold inline-flex items-center gap-1">
                              <span>{(Number(itemPayout) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
                            </span>
                          </div>
                          {!item.claimed && (
                            <button
                              onClick={() => handleClaimSingle(item.epochId)}
                              className="px-3 py-1.5 min-h-[36px] bg-[#34D399] hover:brightness-110 text-[#050914] font-bold text-xs rounded-lg transition-all"
                            >
                              Claim Payout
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
                  <tr className="bg-[#0A1020] border-b border-subtle text-[#8D9BB3] uppercase tracking-wider text-[10px]">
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
                      <td colSpan={6} className="py-8 text-center text-xs text-[#8D9BB3]">
                        No settled mining history for this account yet. Participate in an epoch to earn rewards.
                      </td>
                    </tr>
                  ) : (
                    userRewardHistory.map((item) => {
                      const itemPayout = item.stake + item.reward;
                      return (
                        <tr key={item.epochId.toString()} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[#F1F5FF]">
                            Epoch #{item.epochId.toString()}
                          </td>
                          <td className="py-3.5 px-4 text-[#F1F5FF]">
                            <span className="inline-flex items-center gap-1">
                              <span>{(Number(item.stake) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized />
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#34D399]">
                            <span className="inline-flex items-center gap-1">
                              <span>{(Number(item.reward) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-[#34D399]" />
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#32DDED]">
                            <span className="inline-flex items-center gap-1">
                              <span>{(Number(itemPayout) / 1e18).toLocaleString()}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-[#32DDED]" />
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
                                onClick={() => handleClaimSingle(item.epochId)}
                                className="px-3 py-1.5 bg-[#34D399] hover:brightness-110 text-[#050914] font-bold text-xs rounded-lg transition-all"
                              >
                                Claim
                              </button>
                            ) : (
                              <span className="text-[#8D9BB3] text-xs">Settled</span>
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
