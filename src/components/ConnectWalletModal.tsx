import React, { useState, useEffect } from 'react';
import {
  HBZIcon,
  HBZBrandMark,
  CoinbaseWalletMark,
  MetaMaskMark,
  RabbyWalletMark,
  BrowserInjectedMark,
} from './icons';
import { OctagonalMotif, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { useWallet } from '../context/WalletContext';

interface ConnectWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ConnectWalletModal({ isOpen, onClose }: ConnectWalletModalProps) {
  const { connectWallet, isConnecting, isDemoMode, toggleDemoMode, isDeployed } = useWallet();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasInjected, setHasInjected] = useState(false);
  const [detectedName, setDetectedName] = useState<string>('Browser Wallet');

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      setHasInjected(true);
      const eth = (window as any).ethereum;
      if (eth.isRabby) setDetectedName('Rabby Wallet');
      else if (eth.isCoinbaseWallet) setDetectedName('Coinbase Wallet');
      else if (eth.isMetaMask) setDetectedName('MetaMask');
      else setDetectedName('Browser Wallet (EIP-1193)');
    } else {
      setHasInjected(false);
    }
    setErrorMsg(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleWalletClick = async (walletLabel: string) => {
    setErrorMsg(null);
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      setErrorMsg(
        `No EIP-1193 wallet extension (${walletLabel}) detected in this browser. Install MetaMask, Coinbase Wallet, or Rabby, or use Sandbox Simulation Mode below.`
      );
      return;
    }

    const ok = await connectWallet();
    if (ok) {
      onClose();
    } else {
      setErrorMsg('Wallet connection request was rejected or failed. Please try again.');
    }
  };

  const handleEnableSandbox = () => {
    toggleDemoMode(true);
    onClose();
  };

  const walletOptions = [
    {
      id: 'coinbase',
      name: 'Coinbase Wallet',
      badge: 'Recommended for Base',
      color: '#0052FF',
      icon: <CoinbaseWalletMark />,
    },
    {
      id: 'metamask',
      name: 'MetaMask',
      badge: hasInjected && detectedName === 'MetaMask' ? 'Detected' : 'EVM Extension',
      color: '#F6851B',
      icon: <MetaMaskMark />,
    },
    {
      id: 'rabby',
      name: 'Rabby Wallet',
      badge: hasInjected && detectedName === 'Rabby Wallet' ? 'Detected' : 'EVM Extension',
      color: '#7084FF',
      icon: <RabbyWalletMark />,
    },
    {
      id: 'injected',
      name: hasInjected ? `Connect ${detectedName}` : 'Browser Injected (EIP-1193)',
      badge: hasInjected ? 'Active' : 'Extension',
      color: '#32DDED',
      icon: <BrowserInjectedMark />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Connect a Wallet"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl text-[#F1F5FF]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-white/[0.08] bg-[#060A14]/75">
          <div className="flex items-center gap-3 min-w-0">
            <HBZBrandMark size="sm" alt="HBZ Logo" />
            <div className="min-w-0">
              <h3 className="font-heading font-semibold text-sm sm:text-base text-[#F1F5FF]">
                Connect a Wallet
              </h3>
              <p className="text-[11px] text-[#8D9BB3] truncate font-mono-num">
                Base Network · Chain 8453 / 84532
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Connect Wallet Modal"
            className="p-2 rounded-lg text-[#8D9BB3] hover:text-[#F1F5FF] hover:bg-white/5 transition-colors shrink-0 min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <HBZIcon name="close" size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="space-y-2.5">
            {walletOptions.map((w) => (
              <button
                key={w.id}
                onClick={() => handleWalletClick(w.name)}
                disabled={isConnecting}
                className="w-full flex items-center justify-between px-3.5 py-3 min-h-[60px] rounded-xl quantum-chamber hover:border-[#32DDED]/45 hover:bg-[#10182A]/70 transition-all group text-left disabled:opacity-60"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#0A1020] border border-white/[0.08] group-hover:border-[#32DDED]/30 flex items-center justify-center shrink-0 transition-colors">
                    {w.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-semibold text-[#F1F5FF] group-hover:text-[#32DDED] transition-colors truncate">
                      {w.name}
                    </div>
                    <div className="text-[11px] text-[#8D9BB3] mt-0.5">{w.badge}</div>
                  </div>
                </div>
                <HBZIcon
                  name="arrow-right"
                  size={16}
                  className="text-[#8D9BB3] group-hover:text-[#32DDED] group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FB7185]/10 border border-[#FB7185]/30 text-xs text-[#FB7185] flex items-start gap-2">
              <HBZIcon name="alert-circle" size={16} className="mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="leading-relaxed">{errorMsg}</p>
                {!hasInjected && (
                  <a
                    href="https://www.coinbase.com/wallet"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#32DDED] hover:underline"
                  >
                    <span>Get Coinbase Wallet for Base</span>
                    <HBZIcon name="external-link" size={12} />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Sandbox Option for Non-Extension / Pre-Deployment Exploration */}
          <div className="pt-3 border-t border-white/[0.08]">
            <QuantumChamber className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <HBZIcon name="terminal" size={16} className="text-[#FBBF24] mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-[#F1F5FF] flex items-center gap-2">
                    <span>Sandbox Testbench</span>
                    {isDemoMode && (
                      <span className="font-mono-num text-[10px] font-semibold text-[#34D399]">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8D9BB3] leading-snug mt-0.5">
                    {isDeployed
                      ? 'Simulate commit-reveal without signing real transactions.'
                      : 'Contract not yet deployed. Test full protocol flows locally.'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleEnableSandbox}
                className="w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#32DDED]/30 text-[11px] font-semibold text-[#32DDED] shrink-0 transition-colors"
              >
                {isDemoMode ? 'Use Sandbox' : 'Enable'}
              </button>
            </QuantumChamber>
          </div>

          {/* Security Footer */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#8D9BB3] pt-0.5 text-center">
            <HBZIcon name="shield-check" size={14} className="text-[#34D399]" />
            <span>Non-custodial EIP-1193 connection · Local salt isolation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
