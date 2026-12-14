import { useState, useEffect, useMemo } from 'react';
import {
  HBZIcon,
  HBZBrandMark,
  CoinbaseWalletMark,
  MetaMaskMark,
  RabbyWalletMark,
  BrowserInjectedMark,
} from './icons';
import { QuantumChamber } from './QuantumUI';
import { useWallet, type WalletOptionId } from '../context/WalletContext';

interface ConnectWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ConnectWalletModal({ isOpen, onClose }: ConnectWalletModalProps) {
  const { connectWallet, detectedWallets, isConnecting, isDemoMode, toggleDemoMode, isDeployed } =
    useWallet();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<WalletOptionId | null>(null);
  const [missingWallet, setMissingWallet] = useState<{
    id: WalletOptionId;
    name: string;
    deepLink: string;
    installUrl: string;
  } | null>(null);

  const hasAnyInjected = detectedWallets.length > 0;
  const primaryDetectedName = detectedWallets[0]?.name || 'Browser Wallet';

  const dappLinks = useMemo(() => {
    const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://base.org';
    const hostAndPath =
      typeof window !== 'undefined'
        ? `${window.location.host}${window.location.pathname}${window.location.search}`
        : '';
    return {
      coinbase: {
        deepLink: `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(currentUrl)}`,
        installUrl: 'https://www.coinbase.com/wallet',
      },
      metamask: {
        deepLink: `https://metamask.app.link/dapp/${hostAndPath}`,
        installUrl: 'https://metamask.io/download/',
      },
      rabby: {
        deepLink: 'https://rabby.io/',
        installUrl: 'https://rabby.io/',
      },
      injected: {
        deepLink: 'https://www.coinbase.com/wallet',
        installUrl: 'https://www.coinbase.com/wallet',
      },
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setMissingWallet(null);
      setConnectingId(null);
    }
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

  const isWalletDetected = (id: WalletOptionId) => {
    if (id === 'injected') return hasAnyInjected;
    return detectedWallets.some((w) => w.id === id);
  };

  const handleWalletClick = async (id: WalletOptionId, walletLabel: string) => {
    setErrorMsg(null);
    setMissingWallet(null);

    const specificDetected = isWalletDetected(id);
    if (!specificDetected) {
      const links = dappLinks[id];
      setMissingWallet({
        id,
        name: walletLabel,
        deepLink: links.deepLink,
        installUrl: links.installUrl,
      });
      setErrorMsg(
        `${walletLabel} provider not detected in this browser. Open via the ${walletLabel} app/extension link below or switch to Sandbox mode.`
      );
      return;
    }

    setConnectingId(id);
    try {
      const ok = await connectWallet(id);
      if (ok) {
        onClose();
      } else {
        setErrorMsg(`Connection to ${walletLabel} was rejected or timed out. Approve the prompt in your wallet and retry.`);
      }
    } finally {
      setConnectingId(null);
    }
  };

  const handleEnableSandbox = () => {
    toggleDemoMode(true);
    onClose();
  };

  const walletOptions: Array<{
    id: WalletOptionId;
    name: string;
    badge: string;
    detected: boolean;
    icon: React.ReactNode;
  }> = [
    {
      id: 'coinbase',
      name: 'Coinbase Wallet',
      badge: isWalletDetected('coinbase') ? 'Detected · Ready' : 'Base Smart / Mobile',
      detected: isWalletDetected('coinbase'),
      icon: <CoinbaseWalletMark />,
    },
    {
      id: 'metamask',
      name: 'MetaMask',
      badge: isWalletDetected('metamask') ? 'Detected · Ready' : 'Extension / Mobile App',
      detected: isWalletDetected('metamask'),
      icon: <MetaMaskMark />,
    },
    {
      id: 'rabby',
      name: 'Rabby Wallet',
      badge: isWalletDetected('rabby') ? 'Detected · Ready' : 'Browser Extension',
      detected: isWalletDetected('rabby'),
      icon: <RabbyWalletMark />,
    },
    {
      id: 'injected',
      name: hasAnyInjected ? `Connect ${primaryDetectedName}` : 'Browser Injected (EIP-1193)',
      badge: hasAnyInjected ? 'Active Provider' : 'Any Web3 Browser',
      detected: hasAnyInjected,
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
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl text-[#0B1324] dark:text-[#F1F5FF]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-[#1B2945] bg-slate-50/95 dark:bg-[#050B18]/85">
          <div className="flex items-center gap-3 min-w-0">
            <HBZBrandMark size="sm" alt="HBZ Logo" />
            <div className="min-w-0">
              <h3 className="font-heading font-semibold text-sm sm:text-base text-[#0B1324] dark:text-[#F1F5FF]">
                Connect a Wallet
              </h3>
              <p className="text-[11px] text-[#475569] dark:text-[#8FA3C2] truncate font-mono-num">
                Base Network · Chain 8453 / 84532
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Connect Wallet Modal"
            className="p-2 rounded-lg text-[#475569] hover:text-[#0B1324] hover:bg-slate-200/70 dark:text-[#8FA3C2] dark:hover:text-[#F1F5FF] dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] shrink-0 min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center"
          >
            <HBZIcon name="close" size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="space-y-2.5">
            {walletOptions.map((w) => {
              const isRowConnecting = isConnecting && connectingId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleWalletClick(w.id, w.name)}
                  disabled={isConnecting}
                  className={`w-full flex items-center justify-between px-3.5 py-3 min-h-[60px] rounded-xl quantum-chamber hover:border-[#0284C7]/50 dark:hover:border-[#35D6E8]/45 hover:bg-slate-100/80 dark:hover:bg-[#101B33]/80 transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] group text-left disabled:opacity-65 ${
                    isRowConnecting ? 'border-[#0284C7]/60 dark:border-[#35D6E8]/55' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#050B18] border border-slate-200 dark:border-[#1B2945] group-hover:border-[#0284C7]/40 dark:group-hover:border-[#35D6E8]/35 flex items-center justify-center shrink-0 transition-colors">
                      {w.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-semibold text-[#0B1324] dark:text-[#F1F5FF] group-hover:text-[#0369A1] dark:group-hover:text-[#35D6E8] transition-colors truncate">
                        {isRowConnecting ? `Connecting ${w.name}...` : w.name}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          w.detected
                            ? 'text-[#047857] dark:text-[#34D399] font-medium'
                            : 'text-[#475569] dark:text-[#8FA3C2]'
                        }`}
                      >
                        {isRowConnecting ? 'Awaiting wallet confirmation' : w.badge}
                      </div>
                    </div>
                  </div>
                  {isRowConnecting ? (
                    <HBZIcon name="loader" size={16} spin className="text-[#0369A1] dark:text-[#35D6E8] shrink-0" />
                  ) : (
                    <HBZIcon
                      name="arrow-right"
                      size={16}
                      className="text-[#475569] dark:text-[#8FA3C2] group-hover:text-[#0369A1] dark:group-hover:text-[#35D6E8] group-hover:translate-x-0.5 transition-all duration-200 shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-[#FB7185]/10 border border-rose-300 dark:border-[#FB7185]/30 text-xs text-[#BE123C] dark:text-[#FB7185] flex items-start gap-2">
              <HBZIcon name="alert-circle" size={16} className="mt-0.5 shrink-0" />
              <div className="space-y-2 min-w-0">
                <p className="leading-relaxed">{errorMsg}</p>
                {missingWallet && (
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    <a
                      href={missingWallet.deepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0369A1] dark:text-[#35D6E8] hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      <span>Open in {missingWallet.name}</span>
                      <HBZIcon name="external-link" size={12} />
                    </a>
                    {missingWallet.installUrl !== missingWallet.deepLink && (
                      <a
                        href={missingWallet.installUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#475569] dark:text-[#8FA3C2] hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                      >
                        <span>Install Extension</span>
                        <HBZIcon name="external-link" size={12} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sandbox Option for Non-Extension / Pre-Deployment Exploration */}
          <div className="pt-3 border-t border-slate-200 dark:border-[#1B2945]">
            <QuantumChamber className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <HBZIcon name="terminal" size={16} className="text-[#B45309] dark:text-[#FBBF24] mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                    <span>Sandbox Testbench</span>
                    {isDemoMode && (
                      <span className="font-mono-num text-[10px] font-semibold text-[#047857] dark:text-[#34D399]">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#8FA3C2] leading-snug mt-0.5">
                    {isDeployed
                      ? 'Simulate commit-reveal without signing real transactions.'
                      : 'Contract not yet deployed. Test full protocol flows locally.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleEnableSandbox}
                className="w-full sm:w-auto px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-600/35 text-[#0369A1] dark:bg-[#050B18] dark:hover:bg-[#101B33] dark:border-[#35D6E8]/35 text-[11px] font-semibold dark:text-[#35D6E8] shrink-0 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                {isDemoMode ? 'Use Sandbox' : 'Enable'}
              </button>
            </QuantumChamber>
          </div>

          {/* Security Footer */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#475569] dark:text-[#8FA3C2] pt-0.5 text-center">
            <HBZIcon name="shield-check" size={14} className="text-[#047857] dark:text-[#34D399]" />
            <span>Non-custodial EIP-1193 connection · Local salt isolation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
