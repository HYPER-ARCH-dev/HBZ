import React, { useState, useEffect } from 'react';
import { HBZBrandMark, HBZIcon } from './icons';
import { HBZWithLogo, OctagonalMotif, QuantumChamber } from './QuantumUI';
import { useWallet } from '../context/WalletContext';

interface SendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SendModal({ isOpen, onClose }: SendModalProps) {
  const { isConnected, isWrongNetwork, contractVerified, hbzBalance, transferHbz, isDemoMode } = useWallet();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSending) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSending, onClose]);

  if (!isOpen) return null;

  const canBroadcastLive = !isDemoMode && isConnected && !isWrongNetwork && contractVerified;
  const canSend = isDemoMode || canBroadcastLive;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!canSend) {
      setErrorMsg(
        !isConnected
          ? 'Connect your Base wallet first or switch to Sandbox Mode.'
          : isWrongNetwork
          ? 'Unsupported network. Switch to Base Mainnet (8453) or Base Sepolia (84532).'
          : 'HBZ contract is not deployed or verified on this network yet.'
      );
      return;
    }

    const trimmedTo = recipient.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(trimmedTo)) {
      setErrorMsg('Invalid recipient address format (must be 0x followed by 40 hex characters).');
      return;
    }

    const cleanAmount = amount.trim().replace(/,/g, '');
    if (!/^\d+(\.\d{1,18})?$/.test(cleanAmount)) {
      setErrorMsg('Enter a valid positive amount with up to 18 decimal places.');
      return;
    }

    const numAmount = parseFloat(cleanAmount);
    const numericBalance = parseFloat(hbzBalance.replace(/,/g, '')) || 0;
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('Please enter a valid transfer amount greater than 0.');
      return;
    }
    if (numAmount > numericBalance) {
      setErrorMsg('Transfer amount exceeds available HBZ balance.');
      return;
    }

    try {
      setIsSending(true);
      const success = await transferHbz(trimmedTo as `0x${string}`, cleanAmount);
      if (success) {
        setSuccessMsg(
          isDemoMode
            ? `[DEMO] Simulated transfer of ${cleanAmount} HBZ to ${trimmedTo.slice(0, 6)}...${trimmedTo.slice(-4)}`
            : `Successfully transferred ${cleanAmount} HBZ to ${trimmedTo.slice(0, 6)}...${trimmedTo.slice(-4)}`
        );
        setRecipient('');
        setAmount('');
        setTimeout(() => {
          setSuccessMsg(null);
          onClose();
        }, 2200);
      } else {
        setErrorMsg('Transfer transaction failed or was rejected.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Transfer execution failed.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send HBZ Tokens"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-md quantum-vault-surface rounded-2xl p-5 text-[#F1F5FF] space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <OctagonalMotif size={15} variant="cyan" />
            <HBZIcon name="arrow-right" size={20} className="text-[#32DDED] shrink-0" />
            <div>
              <h3 className="font-heading font-bold text-sm text-[#F1F5FF] inline-flex items-center gap-1.5">
                <span>Send</span>
                <HBZWithLogo size="2xs" textClassName="font-heading font-bold text-[#32DDED]" />
                <span>Tokens</span>
              </h3>
              <p className="text-[11px] text-[#8D9BB3]">ERC-20 transfer() on Base Network</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSending}
            aria-label="Close Send HBZ Modal"
            className="p-1.5 rounded-lg text-[#8D9BB3] hover:text-[#F1F5FF] hover:bg-white/5 transition-colors disabled:opacity-40"
          >
            <HBZIcon name="close" size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSend} className="space-y-3.5">
          <QuantumChamber className="p-3 space-y-1.5">
            <label className="block text-[11px] text-[#8D9BB3]">Recipient Address</label>
            <input
              type="text"
              required
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="0x..."
              className="w-full quantum-input-field rounded-xl px-3 py-2.5 text-xs font-mono-num"
            />
          </QuantumChamber>

          <QuantumChamber className="p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#8D9BB3] gap-2">
              <span className="inline-flex items-center gap-1">
                <span>Amount (</span>
                <HBZWithLogo size="2xs" textClassName="font-mono-num font-semibold text-[#F1F5FF]" />
                <span>)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span>Available:</span>
                <strong className="text-[#32DDED] font-mono-num inline-flex items-center gap-1">
                  <span>{hbzBalance}</span>
                  <HBZWithLogo size="2xs" energized textClassName="font-mono-num font-semibold text-[#32DDED]" />
                </strong>
              </span>
            </div>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="0.000001"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full quantum-input-field rounded-xl px-3 py-2.5 text-xs font-mono-num pr-16"
              />
              <button
                type="button"
                onClick={() => setAmount(hbzBalance.replace(/,/g, ''))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] font-mono-num text-[#32DDED]"
              >
                MAX
              </button>
            </div>
          </QuantumChamber>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-[#FB7185]/15 border border-[#FB7185]/30 text-xs text-[#FB7185]">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-2.5 rounded-xl bg-[#34D399]/15 border border-[#34D399]/30 text-xs text-[#34D399]">
              {successMsg}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSending}
              className="w-full py-3 min-h-[44px] bg-gradient-to-r from-[#32DDED] to-[#6F85FF] hover:opacity-95 text-[#050914] font-heading font-bold text-xs rounded-xl transition-opacity disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isSending ? (
                'Broadcasting Transfer...'
              ) : (
                <>
                  <span>Confirm &amp; Send</span>
                  <HBZBrandMark size="2xs" />
                  <span>HBZ</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
