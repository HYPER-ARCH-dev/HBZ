import { useState, useEffect } from 'react';
import { HBZIcon } from './icons';
import { generateBrandedQrDataUrl } from '../utils/qrWithLogo';
import { HBZWithLogo, OctagonalMotif, QuantumChamber } from './QuantumUI';
import { useWallet } from '../context/WalletContext';

interface ReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReceiveModal({ isOpen, onClose }: ReceiveModalProps) {
  const { address, isConnected, isDemoMode, demoAddress, openConnectModal } = useWallet();
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const activeAddr = address || (isDemoMode ? demoAddress : null);

  useEffect(() => {
    if (!isOpen || !activeAddr) {
      setQrDataUrl(null);
      return;
    }

    let cancelled = false;
    generateBrandedQrDataUrl(activeAddr, {
      size: 560,
      margin: 2,
      darkColor: '#050914',
      lightColor: '#FFFFFF',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeAddr]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = () => {
    if (!activeAddr) return;
    navigator.clipboard.writeText(activeAddr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Receive HBZ"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-sm max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl p-5 text-[#0B1324] dark:text-[#F1F5FF] space-y-4 text-center">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1B2945]">
          <div className="flex items-center gap-2.5">
            <OctagonalMotif size={15} variant="cyan" />
            <HBZIcon name="qr-code" size={20} className="text-[#0369A1] dark:text-[#35D6E8] shrink-0" />
            <div className="text-left">
              <h3 className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1.5">
                <span>Receive</span>
                <HBZWithLogo size="2xs" textClassName="font-heading font-bold text-[#0369A1] dark:text-[#35D6E8]" />
              </h3>
              <p className="text-[11px] text-[#475569] dark:text-[#8FA3C2]">
                {isConnected ? 'Base Network Address' : isDemoMode ? 'Sandbox Simulation Address' : 'Wallet Required'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Receive HBZ Modal"
            className="p-2 rounded-lg text-[#475569] dark:text-[#8FA3C2] hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-100 dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center"
          >
            <HBZIcon name="close" size={18} />
          </button>
        </div>

        {!activeAddr ? (
          <div className="py-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-[#35D6E8]/10 border border-sky-200 dark:border-[#35D6E8]/30 flex items-center justify-center mx-auto">
              <HBZIcon name="wallet" size={22} className="text-[#0369A1] dark:text-[#35D6E8]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-heading font-semibold text-[#0B1324] dark:text-[#F1F5FF]">No Wallet Connected</p>
              <p className="text-xs text-[#475569] dark:text-[#8FA3C2] leading-relaxed">
                Connect your Base wallet to view your verified deposit address and scannable QR code.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                openConnectModal();
              }}
              className="w-full py-3 min-h-[44px] bg-[#0284C7] hover:bg-[#0369A1] text-white dark:bg-[#35D6E8] dark:hover:bg-[#4BE0F0] dark:text-[#050B18] font-heading font-bold text-xs rounded-xl transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              Connect Wallet
            </button>
          </div>
        ) : (
          <>
            {isDemoMode && !isConnected && (
              <div className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-[#FBBF24]/10 border border-amber-300 dark:border-[#FBBF24]/30 text-[11px] text-[#B45309] dark:text-[#FBBF24] font-medium">
                Sandbox Demo Address — Do not send real Base mainnet assets here.
              </div>
            )}

            {/* Real Scannable QR Code */}
            <div className="p-2.5 bg-white rounded-2xl w-fit mx-auto shadow-lg border border-slate-200 dark:border-transparent">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${activeAddr}`}
                  referrerPolicy="no-referrer"
                  className="w-52 h-52 sm:w-56 sm:h-56 rounded-lg block"
                />
              ) : (
                <div className="w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center text-xs text-[#050B18]">
                  Generating QR...
                </div>
              )}
            </div>

            {/* Address Display */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2] block">
                Your Active Wallet Address
              </span>
              <QuantumChamber className="p-2.5 font-mono-num text-xs text-[#0369A1] dark:text-[#35D6E8] break-all select-all">
                {activeAddr}
              </QuantumChamber>
            </div>

            {/* Copy Button */}
            <button
              type="button"
              onClick={handleCopy}
              className="w-full py-3 min-h-[44px] bg-[#0284C7] hover:bg-[#0369A1] text-white dark:bg-[#35D6E8] dark:hover:bg-[#4BE0F0] dark:text-[#050B18] font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              {copied ? (
                <>
                  <HBZIcon name="check" size={16} className="text-white dark:text-[#050B18]" />
                  <span>Address Copied!</span>
                </>
              ) : (
                <>
                  <HBZIcon name="copy" size={16} />
                  <span>Copy Wallet Address</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
