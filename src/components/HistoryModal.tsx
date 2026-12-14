import React from 'react';
import { HBZIcon } from './icons';
import { HBZWithLogo, OctagonalMotif, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { useWallet } from '../context/WalletContext';
import { useProtocol } from '../context/ProtocolContext';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HistoryModal({ isOpen, onClose }: HistoryModalProps) {
  const { address, chainId, selectedReadChainId, isDemoMode } = useWallet();
  const { isLiveOnChain, userRewardHistory } = useProtocol();

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeChainId = chainId ?? selectedReadChainId;
  const networkLabel = isDemoMode && !isLiveOnChain
    ? 'Sandbox Demo'
    : activeChainId === 84532
    ? 'Base Sepolia (84532)'
    : activeChainId === 8453
    ? 'Base Mainnet (8453)'
    : `Unsupported (${activeChainId})`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Transaction and Epoch History"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl p-4 sm:p-5 text-[#0B1324] dark:text-[#F1F5FF] space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1B2945]">
          <div className="flex items-center gap-2.5">
            <OctagonalMotif size={15} variant="cyan" />
            <HBZIcon name="history" size={20} className="text-[#0369A1] dark:text-[#35D6E8] shrink-0" />
            <div>
              <h3 className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">Transaction &amp; Epoch History</h3>
              <p className="text-[11px] text-[#475569] dark:text-[#8FA3C2]">On-Chain Events &amp; Mining Activity</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Transaction History Modal"
            className="p-2 rounded-lg text-[#475569] hover:text-[#0B1324] hover:bg-slate-100 dark:text-[#8FA3C2] dark:hover:text-[#F1F5FF] dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center shrink-0"
          >
            <HBZIcon name="close" size={18} />
          </button>
        </div>

        {/* History List */}
        <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          {userRewardHistory && userRewardHistory.length > 0 ? (
            userRewardHistory.map((item, idx) => {
              const stakeNum = Number(item.stake) / 1e18;
              const rewardNum = Number(item.reward) / 1e18;
              const itemKind = item.claimed ? 'ON-CHAIN' : item.slashed ? 'SLASHED' : 'ACTIVE';
              const itemLabel = item.claimed ? 'CLAIMED' : item.slashed ? 'SLASHED' : 'ACTIVE STAKE';
              return (
                <QuantumChamber
                  key={idx}
                  className="p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-semibold text-[#0369A1] dark:text-[#35D6E8]">
                        Epoch #{item.epochId.toString()}
                      </span>
                      <QuantumStatusIndicator kind={itemKind} label={itemLabel} className="text-[10px]" />
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#8FA3C2] font-mono-num flex flex-wrap items-center gap-1.5">
                      <span>Stake: {stakeNum.toLocaleString()}</span>
                      <HBZWithLogo size="2xs" textClassName="text-[10px] font-semibold text-[#334155] dark:text-[#B8C7DE]" />
                      {rewardNum > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#047857] dark:text-[#34D399]">Reward: +{rewardNum.toLocaleString()}</span>
                          <HBZWithLogo size="2xs" textClassName="text-[10px] font-semibold text-[#047857] dark:text-[#34D399]" />
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] text-[#475569] dark:text-[#8FA3C2] font-mono-num shrink-0">{networkLabel}</span>
                </QuantumChamber>
              );
            })
          ) : (
            <div className="text-center py-10 space-y-2">
              <HBZIcon name="history" size={24} className="text-[#475569]/60 dark:text-[#8FA3C2]/60 mx-auto" />
              <p className="text-xs text-[#475569] dark:text-[#8FA3C2]">No settled epoch history found for this wallet in the recent scan window.</p>
              {isDemoMode && (
                <p className="text-[10px] text-[#0369A1] dark:text-[#35D6E8]">Participate in Prediction Mining to populate your history.</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-slate-200 dark:border-[#1B2945] flex items-center justify-between text-[11px] text-[#475569] dark:text-[#8FA3C2]">
          <span>Connected: {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : 'Not Connected'}</span>
          <span className="text-[#0369A1] dark:text-[#35D6E8] font-mono-num">{networkLabel}</span>
        </div>
      </div>
    </div>
  );
}
