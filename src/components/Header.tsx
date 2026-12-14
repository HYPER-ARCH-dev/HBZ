import { useState, useEffect, useRef } from 'react';
import { HBZIcon, HBZBrandMark, BaseNetworkIcon, HBZIconName } from './icons';
import { HBZWithLogo, OctagonalMotif } from './QuantumUI';
import { LiveEpochCountdown } from './EpochClockWidgets';
import { useWallet } from '../context/WalletContext';
import { useProtocol } from '../context/ProtocolContext';
import { useTheme } from '../context/ThemeContext';
import { BASE_MAINNET, SUPPORTED_CHAINS } from '../contracts/config';
import { hasUnbackedCommitments } from '../utils/crypto';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenVault: () => void;
  onOpenNetworkSettings: () => void;
  onOpenMyPosition: () => void;
}


export function Header({
  activeTab,
  setActiveTab,
  onOpenVault,
  onOpenNetworkSettings,
  onOpenMyPosition,
}: HeaderProps) {
  const {
    address,
    isConnected,
    isConnecting,
    isWrongNetwork,
    chainId,
    selectedReadChainId,
    ethBalance,
    hbzBalance,
    deploymentStatus,
    rpcHealth,
    openConnectModal,
    disconnectWallet,
    switchNetwork,
    isDemoMode,
  } = useWallet();

  const { epochPhase, currentEpoch, epochData } = useProtocol();
  const { isDark, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [networkDropdownOpen, setNetworkDropdownOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [unbackedAlert, setUnbackedAlert] = useState(false);

  const networkRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUnbackedAlert(hasUnbackedCommitments());
    const interval = setInterval(() => {
      setUnbackedAlert(hasUnbackedCommitments());
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (networkRef.current && !networkRef.current.contains(event.target as Node)) {
        setNetworkDropdownOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeChainId = chainId ?? selectedReadChainId;
  const currentChain =
    SUPPORTED_CHAINS.find((c) => c.id === activeChainId) || (isDemoMode ? BASE_MAINNET : null);

  const navItems: Array<{ id: string; label: string; icon: HBZIconName }> = [
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'mining', label: 'Mining', icon: 'mining' },
    { id: 'leaderboard', label: 'Analytics', icon: 'analytics' },
    { id: 'rewards', label: 'Rewards', icon: 'rewards' },
    { id: 'protocol', label: 'Protocol', icon: 'protocol' },
    { id: 'docs', label: 'Docs', icon: 'documentation' },
  ];


  const handleCopyAddress = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 1800);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/92 dark:bg-[#050B18]/92 backdrop-blur-xl border-b border-slate-200/90 dark:border-[#1B2945]/90 shadow-[0_6px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_36px_rgba(2,5,14,0.68),inset_0_-1px_0_rgba(53,214,232,0.08)] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-4 xl:gap-7 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 text-left group shrink-0 min-h-[42px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
          >
            <HBZBrandMark
              size="md"
              className="group-hover:scale-105 transition-transform duration-200"
            />
            <div className="leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold text-sm tracking-tight text-[#0B1324] dark:text-[#F1F5FF]">
                  Quantum
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#0369A1] dark:text-[#35D6E8]">
                  HBZ
                </span>
                {isDemoMode && (
                  <span className="hidden sm:inline-block ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono-num font-medium text-[#64748B] dark:text-[#8FA3C2] bg-slate-100 dark:bg-[#0B1426] border border-slate-200 dark:border-[#1B2945] uppercase tracking-wider">
                    Simulation
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[#475569] dark:text-[#8FA3C2] hidden sm:block mt-0.5">
                Prediction Protocol
              </span>
            </div>
          </button>

          {/* Desktop Navigation — HBZ Institutional Floating Glass Capsule */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1 p-1 rounded-[14px] hbz-nav-shell"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`hbz-nav-item relative px-2.5 xl:px-3 py-1.5 min-h-[34px] text-[12px] xl:text-[12.5px] rounded-[10px] flex items-center gap-1.5 transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]/75 ${
                    isActive
                      ? 'hbz-nav-pill-active text-[#35D6E8] font-semibold'
                      : 'text-[#8FA3C2] hover:text-[#D5E3F7] hover:bg-white/[0.04] font-medium'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2.5 top-0 h-[2px] rounded-full hbz-nav-indicator"
                    />
                  )}
                  <HBZIcon
                    name={item.icon}
                    size={16}
                    active={isActive}
                    showAccent={isActive}
                    strokeWidth={1.85}
                    className={
                      isActive
                        ? 'text-[#35D6E8] drop-shadow-[0_0_6px_rgba(53,214,232,0.48)]'
                        : 'text-[#8FA3C2]'
                    }
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Web3 Action Bar */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Live Epoch Quick Jump */}
          <button
            type="button"
            onClick={() => setActiveTab('mining')}
            title={`Epoch #${currentEpoch.toString()} · ${epochPhase.replace(/_/g, ' ')}`}
            className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 min-h-[38px] rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/[0.06] text-xs transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
          >
            <OctagonalMotif size={11} variant="cyan" />
            <span className="text-[#334155] dark:text-[#B8C7DE]">Epoch #{currentEpoch.toString()}</span>
            <span className="font-mono-num font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
              <LiveEpochCountdown epochData={epochData} epochPhase={epochPhase} />
            </span>
          </button>

          {/* Theme Switcher Button (Light / Dark) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={isDark ? 'Light Mode' : 'Dark Mode'}
            className="flex items-center justify-center min-h-[40px] min-w-[40px] p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/[0.06] text-xs font-medium text-[#0B1324] dark:text-[#F1F5FF] transition-all duration-200 active:scale-[0.97] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
          >
            {isDark ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#FBBF24]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#3730A3]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>

          {/* Salt Vault Button */}
          <button
            type="button"
            onClick={onOpenVault}
            title={
              unbackedAlert
                ? 'Unbacked commitment keys detected — Export backup'
                : 'Cryptographic Salt Vault'
            }
            className={`relative hidden md:flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
              unbackedAlert
                ? 'text-[#B45309] dark:text-[#FBBF24] hover:bg-amber-50 dark:hover:bg-[#FBBF24]/10'
                : 'text-[#334155] dark:text-[#B8C7DE] hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-200/70 dark:hover:bg-white/[0.06]'
            }`}
          >
            <HBZIcon name="vault" size={14} />
            <span>Vault</span>
            {unbackedAlert && <OctagonalMotif size={8} variant="gold" />}
          </button>

          {/* My Protocol Position Button */}
          <button
            type="button"
            onClick={onOpenMyPosition}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/[0.06] text-xs font-semibold text-[#0369A1] dark:text-[#35D6E8] transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            title="My Protocol Position (Balance, Locked Stake & Rewards)"
          >
            <HBZIcon name="wallet" size={14} />
            <span>Position</span>
          </button>

          {/* Network Selector Dropdown */}
          <div className="relative" ref={networkRef}>
            <button
              type="button"
              onClick={() => {
                setNetworkDropdownOpen(!networkDropdownOpen);
                setAccountDropdownOpen(false);
              }}
              aria-expanded={networkDropdownOpen}
              className={`flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] sm:min-h-[38px] rounded-lg text-xs font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                isWrongNetwork
                  ? 'bg-rose-50 dark:bg-[#FB7185]/10 text-[#BE123C] dark:text-[#FB7185]'
                  : 'hover:bg-slate-200/70 dark:hover:bg-white/[0.06] text-[#0B1324] dark:text-[#F1F5FF]'
              }`}
            >
              {isWrongNetwork ? (
                <HBZIcon name="alert-triangle" size={16} className="text-[#BE123C] dark:text-[#FB7185]" />
              ) : (
                <BaseNetworkIcon testnet={currentChain?.isTestnet} />
              )}
              <span className="hidden sm:inline">
                {isWrongNetwork
                  ? 'Wrong Network'
                  : currentChain?.id === 84532
                  ? 'Base Sepolia'
                  : 'Base'}
              </span>
              <HBZIcon name="chevron-down" size={14} className="text-[#475569] dark:text-[#8FA3C2]" />
            </button>

            {networkDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 quantum-vault-surface rounded-xl shadow-2xl overflow-hidden z-50 text-xs">
                <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#050B18]/90">
                  <span className="text-[11px] font-semibold text-[#475569] dark:text-[#8FA3C2] uppercase tracking-wider">
                    Select Network
                  </span>
                  <span
                    className={`text-[10px] font-mono-num font-semibold ${
                      deploymentStatus === 'MAINNET'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : deploymentStatus === 'TESTNET'
                        ? 'text-[#3730A3] dark:text-[#6F85FF]'
                        : deploymentStatus === 'UNVERIFIED' || deploymentStatus === 'WRONG_NETWORK'
                        ? 'text-[#BE123C] dark:text-[#FB7185]'
                        : 'text-[#B45309] dark:text-[#FBBF24]'
                    }`}
                  >
                    {deploymentStatus === 'NOT_DEPLOYED'
                      ? 'DEMO SANDBOX'
                      : deploymentStatus}
                  </span>
                </div>

                <div className="p-1.5 space-y-1">
                  {SUPPORTED_CHAINS.map((chain) => {
                    const selected = activeChainId === chain.id;
                    return (
                      <button
                        key={chain.id}
                        onClick={() => {
                          switchNetwork(chain.id);
                          setNetworkDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between transition-colors ${
                          selected
                            ? 'bg-sky-50 dark:bg-[#35D6E8]/10 text-[#0B1324] dark:text-[#F1F5FF] font-semibold'
                            : 'text-[#334155] dark:text-[#B8C5D9] hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#0B1324] dark:hover:text-[#F1F5FF]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <BaseNetworkIcon testnet={chain.isTestnet} />
                          <div>
                            <div className="font-medium">{chain.name}</div>
                            <div className="text-[10px] text-[#475569] dark:text-[#8D9BB3] font-mono-num">
                              Chain ID: {chain.id}
                            </div>
                          </div>
                        </div>
                        {selected && <OctagonalMotif size={10} variant="cyan" />}
                      </button>
                    );
                  })}
                </div>

                <div className="px-3.5 py-2.5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B1426] flex items-center justify-between text-[11px]">
                  <span className="text-[#475569] dark:text-[#8FA3C2] font-mono-num">
                    RPC: {rpcHealth.latencyMs ? `${rpcHealth.latencyMs}ms` : 'Online'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNetworkDropdownOpen(false);
                      onOpenNetworkSettings();
                    }}
                    className="text-[#0369A1] dark:text-[#35D6E8] hover:underline flex items-center gap-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] rounded"
                  >
                    <HBZIcon name="settings" size={12} />
                    <span>Contract Config</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Wallet Connection Button / Account Popover */}
          {isConnected && address ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountDropdownOpen(!accountDropdownOpen);
                  setNetworkDropdownOpen(false);
                }}
                aria-expanded={accountDropdownOpen}
                className="flex items-center gap-2 pl-2.5 pr-3 py-2 min-h-[40px] sm:min-h-[38px] bg-slate-100 dark:bg-[#0B1426] border border-slate-200 dark:border-[#1B2945] hover:border-[#0284C7]/50 dark:hover:border-[#35D6E8]/45 rounded-lg text-xs transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                <OctagonalMotif size={10} variant="emerald" />
                <span className="hidden md:inline font-mono-num text-[#334155] dark:text-[#B8C7DE] pr-1.5 border-r border-slate-300 dark:border-white/10">
                  {ethBalance} ETH
                </span>
                <span className="font-mono-num font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                  {address.slice(0, 6)}...{address.slice(-4)}
                </span>
                <HBZIcon name="chevron-down" size={14} className="text-[#475569] dark:text-[#8FA3C2]" />
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 quantum-vault-surface rounded-xl shadow-2xl overflow-hidden z-50 text-xs">
                  <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#050B18]/90 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <OctagonalMotif size={16} variant="cyan" />
                        <span className="font-mono-num font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                          {address.slice(0, 8)}...{address.slice(-6)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAddress}
                        className="p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md bg-white hover:bg-slate-100 dark:bg-[#0B1426] dark:hover:bg-[#101B33] border border-slate-200 dark:border-[#1B2945] text-[#334155] dark:text-[#B8C7DE] hover:text-[#0B1324] dark:hover:text-[#F1F5FF] transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                        title="Copy address"
                      >
                        {copiedAddr ? (
                          <HBZIcon name="check" size={14} className="text-[#047857] dark:text-[#34D399]" />
                        ) : (
                          <HBZIcon name="copy" size={14} />
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-lg bg-white dark:bg-[#0B1426] border border-slate-200 dark:border-[#1B2945]">
                        <span className="text-[10px] text-[#475569] dark:text-[#8FA3C2] block">ETH Balance</span>
                        <span className="font-mono-num font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
                          {ethBalance} ETH
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white dark:bg-[#0B1426] border border-slate-200 dark:border-[#1B2945]">
                        <span className="text-[10px] text-[#475569] dark:text-[#8FA3C2] block">Token Balance</span>
                        <span className="font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8] inline-flex items-center gap-1 flex-wrap">
                          <span>{hbzBalance}</span>
                          <HBZWithLogo size="2xs" energized />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onOpenVault();
                      }}
                      className="w-full px-3 py-2 min-h-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-[#0B1324] dark:text-[#F1F5FF] flex items-center justify-between transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      <span className="flex items-center gap-2">
                        <HBZIcon name="vault" size={14} className="text-[#0369A1] dark:text-[#35D6E8]" />
                        <span>Cryptographic Salt Vault</span>
                      </span>
                      {unbackedAlert && (
                        <span className="text-[10px] text-[#B45309] dark:text-[#FBBF24] font-semibold">Backup!</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onOpenNetworkSettings();
                      }}
                      className="w-full px-3 py-2 min-h-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      <HBZIcon name="settings" size={14} className="text-[#475569] dark:text-[#8FA3C2]" />
                      <span>Contract Configuration</span>
                    </button>

                    <a
                      href={`${currentChain?.blockExplorers.default.url || 'https://basescan.org'}/address/${address}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full px-3 py-2 min-h-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-[#0B1324] dark:text-[#F1F5FF] flex items-center justify-between transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      <span>View on BaseScan</span>
                      <HBZIcon name="external-link" size={14} className="text-[#475569] dark:text-[#8FA3C2]" />
                    </a>

                    <div className="pt-1 mt-1 border-t border-slate-200 dark:border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => {
                          disconnectWallet();
                          setAccountDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 min-h-[38px] rounded-lg hover:bg-rose-50 dark:hover:bg-[#FB7185]/10 text-[#BE123C] dark:text-[#FB7185] flex items-center gap-2 font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB7185]"
                      >
                        <HBZIcon name="log-out" size={14} />
                        <span>Disconnect</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={openConnectModal}
              disabled={isConnecting}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-[38px] bg-gradient-to-r from-[#0284C7] to-[#059669] dark:from-[#35D6E8] dark:to-[#34D399] hover:brightness-110 disabled:opacity-75 text-white dark:text-[#050B18] font-heading font-bold text-xs rounded-lg transition-all duration-200 active:scale-[0.98] shadow-[0_4px_14px_-4px_rgba(2,132,199,0.45)] dark:shadow-[0_4px_18px_-4px_rgba(53,214,232,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              {isConnecting ? (
                <HBZIcon name="loader" size={14} spin />
              ) : (
                <HBZIcon name="wallet" size={14} />
              )}
              <span className="sm:hidden">{isConnecting ? '...' : 'Connect'}</span>
              <span className="hidden sm:inline">{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
            </button>
          )}

          {/* Mobile Hamburger Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center text-[#334155] dark:text-[#B8C7DE] hover:text-[#0B1324] dark:hover:text-[#F1F5FF] rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
          >
            <HBZIcon name={mobileMenuOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer (Protocol, Docs, Salt Vault, Contract Config + All Views) */}
      {mobileMenuOpen && (
        <div className="lg:hidden px-3 pt-2 pb-3">
          <div className="hbz-nav-shell rounded-[20px] p-2.5 overflow-hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`hbz-nav-item relative flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] text-xs rounded-[14px] transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap ${
                      isActive
                        ? 'hbz-nav-pill-active text-[#35D6E8] font-semibold'
                        : 'text-[#8FA5C4] hover:text-[#D5E3F7] hover:bg-white/[0.04] font-medium'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-4 top-[1px] h-[2px] rounded-full hbz-nav-indicator"
                      />
                    )}
                    <HBZIcon
                      name={item.icon}
                      size={16}
                      active={isActive}
                      showAccent={isActive}
                      strokeWidth={1.8}
                      className={
                        isActive
                          ? 'text-[#35D6E8] drop-shadow-[0_0_6px_rgba(53,214,232,0.45)]'
                          : 'text-[#8FA5C4]'
                      }
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 mt-2 border-t border-white/[0.08] grid grid-cols-3 gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  onOpenMyPosition();
                  setMobileMenuOpen(false);
                }}
                className="px-2.5 py-2 min-h-[44px] rounded-[12px] bg-[#0B1426]/95 hover:bg-[#101B33] border border-[#35D6E8]/30 text-[#35D6E8] flex items-center justify-center gap-1.5 font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                <HBZIcon name="wallet" size={14} />
                <span className="truncate">Position</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenVault();
                  setMobileMenuOpen(false);
                }}
                className="px-2.5 py-2 min-h-[44px] rounded-[12px] bg-[#0B1426]/95 hover:bg-[#101B33] border border-[#1B2945] text-[#8FA3C2] hover:text-[#F1F5FF] flex items-center justify-center gap-1.5 font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                <HBZIcon name="vault" size={14} />
                <span className="truncate">Vault</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenNetworkSettings();
                  setMobileMenuOpen(false);
                }}
                className="px-2.5 py-2 min-h-[44px] rounded-[12px] bg-[#0B1426]/95 hover:bg-[#101B33] border border-[#1B2945] text-[#D5E3F7] hover:text-[#35D6E8] flex items-center justify-center gap-1.5 font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                <HBZIcon name="settings" size={14} />
                <span className="truncate">Config</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
