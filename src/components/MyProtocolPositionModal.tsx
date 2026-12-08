import React from 'react';
import { HBZBrandMark, HBZIcon } from './icons';
import { HBZWithLogo, OctagonalMotif, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { useWallet } from '../context/WalletContext';
import { useProtocol } from '../context/ProtocolContext';

interface MyProtocolPositionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSend: () => void;
  onOpenReceive: () => void;
  onOpenHistory: () => void;
}

export function MyProtocolPositionModal({
  isOpen,
  onClose,
  onOpenSend,
  onOpenReceive,
  onOpenHistory,
}: MyProtocolPositionModalProps) {
  const { hbzBalance, isConnected, isDemoMode, claimTestnetAirdrop } = useWallet();
  const { isLiveOnChain, currentEpoch, userMinerData, userClaimableReward, userClaimableStake } = useProtocol();

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isUnavailable = !isLiveOnChain && !isDemoMode;
  const availableNum = parseFloat(hbzBalance.replace(/,/g, '')) || 0;
  const lockedStakeNum = userMinerData?.stake ? Number(userMinerData.stake) / 1e18 : 0;
  const claimableNum = Number(userClaimableReward + userClaimableStake) / 1e18;
  const totalTracked = availableNum + lockedStakeNum + claimableNum;

  const availPct = totalTracked > 0 ? (availableNum / totalTracked) * 100 : 0;
  const lockedPct = totalTracked > 0 ? (lockedStakeNum / totalTracked) * 100 : 0;
  const claimablePct = totalTracked > 0 ? (claimableNum / totalTracked) * 100 : 0;

  const formattedLocked = isUnavailable
    ? 'UNAVAILABLE'
    : `${lockedStakeNum.toLocaleString('en-US', { maximumFractionDigits: 2 })} `;
  const formattedClaimable = isUnavailable
    ? 'UNAVAILABLE'
    : `${claimableNum.toLocaleString('en-US', { maximumFractionDigits: 2 })} `;

  const epochPosture = isUnavailable
    ? { kind: 'UNAVAILABLE', label: 'OFFLINE' }
    : userMinerData?.revealed
    ? userMinerData.eligible
      ? { kind: 'ON-CHAIN', label: 'REVEALED · ELIGIBLE' }
      : { kind: 'DEMO', label: 'REVEALED · FAIRNESS POOL' }
    : userMinerData?.committed
    ? { kind: 'PENDING', label: 'COMMITTED · PENDING REVEAL' }
    : { kind: 'UNAVAILABLE', label: 'NO ACTIVE EPOCH STAKE' };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Protocol Position"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-md quantum-vault-surface rounded-2xl p-5 sm:p-6 text-[#F1F5FF] space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 min-w-0">
            <OctagonalMotif size={15} variant="cyan" />
            <HBZIcon name="vault" size={20} className="text-[#32DDED] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-heading font-bold text-sm sm:text-base text-[#F1F5FF] tracking-tight">
                MY PROTOCOL POSITION
              </h3>
              <p className="text-[11px] text-[#8D9BB3] truncate">
                Quantum Participant Matrix · Epoch #{currentEpoch.toString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <QuantumStatusIndicator
              kind={isConnected ? 'CONNECTED' : isDemoMode ? 'DEMO' : 'UNAVAILABLE'}
              label={isConnected ? 'CONNECTED' : isDemoMode ? 'DEMO MODE' : 'NOT CONNECTED'}
              className="text-[10px]"
            />
            <button
              onClick={onClose}
              aria-label="Close My Protocol Position"
              className="p-1.5 rounded-lg text-[#8D9BB3] hover:text-[#F1F5FF] hover:bg-white/5 transition-colors"
            >
              <HBZIcon name="close" size={18} />
            </button>
          </div>
        </div>

        {/* Available HBZ Balance Section */}
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8D9BB3] inline-flex items-center gap-1.5">
              <span>AVAILABLE</span>
              <HBZBrandMark size="2xs" />
              <span>HBZ BALANCE</span>
            </span>
            <div className="text-2xl sm:text-3xl font-heading font-extrabold text-[#F1F5FF] tracking-tight font-mono-num">
              {isConnected || isDemoMode ? (
                <span className="inline-flex items-baseline gap-2 flex-wrap">
                  <span>{hbzBalance}</span>
                  <HBZWithLogo
                    size="xs"
                    textClassName="text-[#32DDED] text-lg sm:text-xl font-heading font-bold"
                  />
                </span>
              ) : (
                <span className="text-lg text-[#8D9BB3]">Wallet Not Connected</span>
              )}
            </div>
            <p className="text-[11px] text-[#8D9BB3]">
              Wallet balance · {isConnected ? 'Base Network' : isDemoMode ? 'Sandbox Simulation' : 'Connect EIP-1193 Wallet'}
            </p>
          </div>
          {isDemoMode && (
            <button
              onClick={claimTestnetAirdrop}
              className="px-3 py-2 bg-[#32DDED]/15 hover:bg-[#32DDED]/25 border border-[#32DDED]/30 rounded-xl text-xs font-heading font-bold text-[#32DDED] transition-colors shrink-0 flex items-center gap-1.5"
              title="Sandbox DEMO Faucet (+100,000 simulated HBZ)"
            >
              <HBZIcon name="coins" size={14} />
              <span>+100k Sandbox</span>
            </button>
          )}
        </div>

        <div className="quantum-horizon-divider" />

        {/* Locked Stake & Claimable Rewards Grid */}
        <div className="grid grid-cols-2 gap-3">
          <QuantumChamber className="p-3.5 space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-medium text-[#8D9BB3] block">
              LOCKED STAKE
            </span>
            <div className="text-base sm:text-lg font-heading font-bold text-[#32DDED] font-mono-num flex items-baseline gap-1.5 flex-wrap">
              <span>{formattedLocked.trim()}</span>
              {!isUnavailable && (
                <HBZWithLogo size="2xs" textClassName="text-xs text-[#8D9BB3] font-semibold" />
              )}
            </div>
          </QuantumChamber>

          <QuantumChamber className="p-3.5 space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-medium text-[#8D9BB3] block">
              CLAIMABLE PAYOUT
            </span>
            <div className="text-base sm:text-lg font-heading font-bold text-[#EC00FF] font-mono-num flex items-baseline gap-1.5 flex-wrap">
              <span>{formattedClaimable.trim()}</span>
              {!isUnavailable && (
                <HBZWithLogo size="2xs" textClassName="text-xs text-[#8D9BB3] font-semibold" />
              )}
            </div>
          </QuantumChamber>
        </div>

        {/* Participant Telemetry Spectrum */}
        <QuantumChamber className="p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[#8D9BB3] font-semibold">
              Epoch Participation Posture
            </span>
            <QuantumStatusIndicator
              kind={epochPosture.kind}
              label={epochPosture.label}
              className="text-[10px]"
            />
          </div>

          {!isUnavailable && totalTracked > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
              <div className="h-2 w-full rounded-full bg-[#050914] border border-white/[0.06] overflow-hidden flex">
                {availPct > 0 && (
                  <div style={{ width: `${availPct}%` }} className="h-full bg-[#34D399]" title="Available Wallet Balance" />
                )}
                {lockedPct > 0 && (
                  <div style={{ width: `${lockedPct}%` }} className="h-full bg-[#32DDED]" title="Epoch Locked Stake" />
                )}
                {claimablePct > 0 && (
                  <div style={{ width: `${claimablePct}%` }} className="h-full bg-[#EC00FF]" title="Claimable Payout" />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num text-[#8D9BB3]">
                <span>Avail {availPct.toFixed(0)}%</span>
                <span>Locked {lockedPct.toFixed(0)}%</span>
                <span>Claimable {claimablePct.toFixed(0)}%</span>
              </div>
            </div>
          )}
        </QuantumChamber>

        {/* Action Buttons: Send, Receive, History */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <button
            onClick={() => {
              onClose();
              onOpenSend();
            }}
            className="py-3 px-2 quantum-chamber hover:border-[#32DDED]/40 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors group"
          >
            <HBZIcon name="arrow-right" size={18} className="text-[#32DDED] group-hover:scale-110 transition-transform" />
            <span className="font-heading font-medium text-xs text-[#F1F5FF]">Send</span>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenReceive();
            }}
            className="py-3 px-2 quantum-chamber hover:border-[#32DDED]/40 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors group"
          >
            <HBZIcon name="qr-code" size={18} className="text-[#32DDED] group-hover:scale-110 transition-transform" />
            <span className="font-heading font-medium text-xs text-[#F1F5FF]">Receive</span>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
            className="py-3 px-2 quantum-chamber hover:border-[#32DDED]/40 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors group"
          >
            <HBZIcon name="history" size={18} className="text-[#32DDED] group-hover:scale-110 transition-transform" />
            <span className="font-heading font-medium text-xs text-[#F1F5FF]">History</span>
          </button>
        </div>

        {/* Footer Note */}
        <div className="text-center pt-1">
          <p className="text-[10px] text-[#8D9BB3]">
            {isConnected
              ? 'Live balances & stake positions synchronized with Base main contract.'
              : 'Quantum Heisenberg institutional DeFi protocol position view.'}
          </p>
        </div>
      </div>
    </div>
  );
}
