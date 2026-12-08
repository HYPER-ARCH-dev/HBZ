import React, { useState, useEffect, useRef } from 'react';
import { HBZIcon, HBZBrandMark, BaseNetworkIcon, HBZIconName } from './icons';
import { HBZWithLogo, OctagonalMotif } from './QuantumUI';
import { LiveEpochCountdown } from './EpochClockWidgets';
import { useWallet } from '../context/WalletContext';
import { useProtocol } from '../context/ProtocolContext';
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
    <header className="sticky top-0 z-40 bg-[#050914]/92 backdrop-blur-xl border-b border-[#1D2A40]/90 shadow-[0_8px_36px_rgba(0,0,0,0.62),inset_0_-1px_0_rgba(111,133,255,0.08)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-3 sm:gap-6 lg:gap-8 min-w-0">
          <button
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 sm:gap-2.5 text-left group shrink-0 min-h-[40px]"
          >
            <HBZBrandMark
              size="md"
              className="group-hover:scale-105 transition-transform"
            />
            <div className="leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold text-sm tracking-tight text-[#F1F5FF]">
                  Quantum
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#32DDED]">
                  HBZ
                </span>
              </div>
              <span className="text-[10px] text-[#8D9BB3] hidden sm:block mt-0.5">
                Prediction Protocol
              </span>
            </div>
          </button>

          {/* Desktop Navigation — Clean Web3 Inline Links with HBZ Icons */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-3.5 py-2 text-[13px] font-medium rounded-lg flex items-center gap-2 transition-all duration-200 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#F1F5FF] bg-[#32DDED]/[0.09] shadow-[inset_0_0_0_1px_rgba(50,221,237,0.22)]'
                      : 'text-[#B8C5D9] hover:text-[#F1F5FF] hover:bg-[#10182A]/75'
                  }`}
                >
                  <HBZIcon name={item.icon} size={15} active={isActive} />
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-2 -bottom-[13px] h-[2px] bg-gradient-to-r from-[#EC00FF] via-[#6F85FF] to-[#32DDED] rounded-full shadow-[0_0_10px_rgba(50,221,237,0.5)]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Web3 Action Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Live Epoch Quick Jump */}
          <button
            onClick={() => setActiveTab('mining')}
            title={`Epoch #${currentEpoch.toString()} · ${epochPhase.replace(/_/g, ' ')}`}
            className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E1628] border border-white/[0.08] hover:border-[#32DDED]/40 text-xs transition-colors"
          >
            <OctagonalMotif size={11} variant="cyan" />
            <span className="text-[#B8C5D9]">Epoch #{currentEpoch.toString()}</span>
            <span className="font-mono-num font-semibold text-[#F1F5FF]">
              <LiveEpochCountdown epochData={epochData} epochPhase={epochPhase} />
            </span>
          </button>

          {/* Salt Vault Button */}
          <button
            onClick={onOpenVault}
            title={
              unbackedAlert
                ? 'Unbacked commitment keys detected — Export backup'
                : 'Cryptographic Salt Vault'
            }
            className={`relative hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              unbackedAlert
                ? 'bg-[#FBBF24]/10 border-[#FBBF24]/40 text-[#FBBF24]'
                : 'bg-[#0E1628] border-white/[0.08] text-[#B8C5D9] hover:text-[#F1F5FF] hover:border-white/20'
            }`}
          >
            <HBZIcon name="vault" size={14} />
            <span className="hidden md:inline">Vault</span>
            {unbackedAlert && <OctagonalMotif size={8} variant="gold" />}
          </button>

          {/* My Protocol Position Button */}
          <button
            onClick={onOpenMyPosition}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#0E1628] border border-white/[0.08] hover:border-[#32DDED]/40 text-xs font-medium text-[#32DDED] transition-colors whitespace-nowrap shrink-0"
            title="My Protocol Position (Balance, Locked Stake & Rewards)"
          >
            <HBZIcon name="wallet" size={14} />
            <span className="hidden md:inline">Position</span>
          </button>

          {/* Network Selector Dropdown */}
          <div className="relative" ref={networkRef}>
            <button
              onClick={() => {
                setNetworkDropdownOpen(!networkDropdownOpen);
                setAccountDropdownOpen(false);
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 min-h-[38px] rounded-lg border text-xs font-medium transition-colors ${
                isWrongNetwork
                  ? 'bg-[#FB7185]/10 border-[#FB7185]/40 text-[#FB7185]'
                  : 'bg-[#0E1628] border-white/[0.08] text-[#F1F5FF] hover:border-white/20'
              }`}
            >
              {isWrongNetwork ? (
                <HBZIcon name="alert-triangle" size={16} className="text-[#FB7185]" />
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
              <HBZIcon name="chevron-down" size={14} className="text-[#8D9BB3]" />
            </button>

            {networkDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 quantum-vault-surface rounded-xl shadow-2xl overflow-hidden z-50 text-xs">
                <div className="px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between bg-[#060A14]/90">
                  <span className="text-[11px] font-semibold text-[#8D9BB3] uppercase tracking-wider">
                    Select Network
                  </span>
                  <span
                    className={`text-[10px] font-mono-num font-semibold ${
                      deploymentStatus === 'MAINNET'
                        ? 'text-[#34D399]'
                        : deploymentStatus === 'TESTNET'
                        ? 'text-[#6F85FF]'
                        : deploymentStatus === 'UNVERIFIED' || deploymentStatus === 'WRONG_NETWORK'
                        ? 'text-[#FB7185]'
                        : 'text-[#FBBF24]'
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
                            ? 'bg-[#32DDED]/10 text-[#F1F5FF]'
                            : 'text-[#B8C5D9] hover:bg-white/5 hover:text-[#F1F5FF]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <BaseNetworkIcon testnet={chain.isTestnet} />
                          <div>
                            <div className="font-medium">{chain.name}</div>
                            <div className="text-[10px] text-[#8D9BB3] font-mono-num">
                              Chain ID: {chain.id}
                            </div>
                          </div>
                        </div>
                        {selected && <OctagonalMotif size={10} variant="cyan" />}
                      </button>
                    );
                  })}
                </div>

                <div className="px-3.5 py-2.5 border-t border-white/[0.08] bg-[#0B111E] flex items-center justify-between text-[11px]">
                  <span className="text-[#8D9BB3] font-mono-num">
                    RPC: {rpcHealth.latencyMs ? `${rpcHealth.latencyMs}ms` : 'Online'}
                  </span>
                  <button
                    onClick={() => {
                      setNetworkDropdownOpen(false);
                      onOpenNetworkSettings();
                    }}
                    className="text-[#32DDED] hover:underline flex items-center gap-1 font-medium"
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
                onClick={() => {
                  setAccountDropdownOpen(!accountDropdownOpen);
                  setNetworkDropdownOpen(false);
                }}
                className="flex items-center gap-2 pl-2.5 pr-3 py-2 bg-[#0A1020] border border-[#1D2A40] hover:border-[#32DDED]/45 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <OctagonalMotif size={10} variant="emerald" />
                <span className="hidden md:inline font-mono-num text-[#B8C5D9] pr-1.5 border-r border-white/10">
                  {ethBalance} ETH
                </span>
                <span className="font-mono-num font-semibold text-[#F1F5FF]">
                  {address.slice(0, 6)}...{address.slice(-4)}
                </span>
                <HBZIcon name="chevron-down" size={14} className="text-[#8D9BB3]" />
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 quantum-vault-surface rounded-xl shadow-2xl overflow-hidden z-50 text-xs">
                  <div className="p-4 border-b border-white/[0.08] bg-[#060A14]/90 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <OctagonalMotif size={16} variant="cyan" />
                        <span className="font-mono-num font-semibold text-[#F1F5FF]">
                          {address.slice(0, 8)}...{address.slice(-6)}
                        </span>
                      </div>
                      <button
                        onClick={handleCopyAddress}
                        className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[#B8C5D9] hover:text-[#F1F5FF] transition-colors"
                        title="Copy address"
                      >
                        {copiedAddr ? (
                          <HBZIcon name="check" size={14} className="text-[#34D399]" />
                        ) : (
                          <HBZIcon name="copy" size={14} />
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-lg bg-[#0E1628] border border-white/[0.06]">
                        <span className="text-[10px] text-[#8D9BB3] block">ETH Balance</span>
                        <span className="font-mono-num font-semibold text-[#F1F5FF]">
                          {ethBalance} ETH
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#0E1628] border border-white/[0.06]">
                        <span className="text-[10px] text-[#8D9BB3] block">Token Balance</span>
                        <span className="font-mono-num font-semibold text-[#32DDED] inline-flex items-center gap-1 flex-wrap">
                          <span>{hbzBalance}</span>
                          <HBZWithLogo size="2xs" energized />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onOpenVault();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-white/5 text-[#F1F5FF] flex items-center justify-between transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <HBZIcon name="vault" size={14} className="text-[#32DDED]" />
                        <span>Cryptographic Salt Vault</span>
                      </span>
                      {unbackedAlert && (
                        <span className="text-[10px] text-[#FBBF24] font-semibold">Backup!</span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onOpenNetworkSettings();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-white/5 text-[#F1F5FF] flex items-center gap-2 transition-colors"
                    >
                      <HBZIcon name="settings" size={14} className="text-[#8D9BB3]" />
                      <span>Contract Configuration</span>
                    </button>

                    <a
                      href={`${currentChain?.blockExplorers.default.url || 'https://basescan.org'}/address/${address}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full px-3 py-2 rounded-lg hover:bg-white/5 text-[#F1F5FF] flex items-center justify-between transition-colors"
                    >
                      <span>View on BaseScan</span>
                      <HBZIcon name="external-link" size={14} className="text-[#8D9BB3]" />
                    </a>

                    <div className="pt-1 mt-1 border-t border-white/[0.08]">
                      <button
                        onClick={() => {
                          disconnectWallet();
                          setAccountDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-lg hover:bg-[#FB7185]/10 text-[#FB7185] flex items-center gap-2 font-medium transition-colors"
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
              onClick={openConnectModal}
              disabled={isConnecting}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[38px] bg-gradient-to-r from-[#32DDED] to-[#34D399] hover:brightness-110 text-[#050914] font-heading font-bold text-xs rounded-lg transition-all shadow-[0_4px_18px_-4px_rgba(50,221,237,0.38)]"
            >
              <HBZIcon name="wallet" size={14} />
              <span className="sm:hidden">{isConnecting ? '...' : 'Connect'}</span>
              <span className="hidden sm:inline">{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
            </button>
          )}

          {/* Mobile Hamburger Drawer Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-[#B8C5D9] hover:text-[#F1F5FF] rounded-lg hover:bg-white/5 transition-colors"
          >
            <HBZIcon name={mobileMenuOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer (Protocol, Docs, Salt Vault, Contract Config + All Views) */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0A1020] border-t border-white/[0.08] px-3 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[42px] text-xs font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'text-[#32DDED] bg-[#32DDED]/10'
                    : 'text-[#B8C5D9] hover:text-[#F1F5FF] hover:bg-white/5'
                }`}
              >
                <HBZIcon name={item.icon} size={16} active={isActive} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-white/[0.08] grid grid-cols-3 gap-2 text-xs">
            <button
              onClick={() => {
                onOpenMyPosition();
                setMobileMenuOpen(false);
              }}
              className="px-2.5 py-2.5 min-h-[42px] rounded-lg bg-[#0E1628] border border-[#32DDED]/30 text-[#32DDED] flex items-center justify-center gap-1.5 font-medium"
            >
              <HBZIcon name="wallet" size={14} />
              <span className="truncate">Position</span>
            </button>
            <button
              onClick={() => {
                onOpenVault();
                setMobileMenuOpen(false);
              }}
              className="px-2.5 py-2.5 min-h-[42px] rounded-lg bg-[#0E1628] border border-white/[0.08] text-[#6F85FF] flex items-center justify-center gap-1.5 font-medium"
            >
              <HBZIcon name="vault" size={14} />
              <span className="truncate">Vault</span>
            </button>
            <button
              onClick={() => {
                onOpenNetworkSettings();
                setMobileMenuOpen(false);
              }}
              className="px-2.5 py-2.5 min-h-[42px] rounded-lg bg-[#0E1628] border border-white/[0.08] text-[#F1F5FF] flex items-center justify-center gap-1.5 font-medium"
            >
              <HBZIcon name="settings" size={14} />
              <span className="truncate">Config</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
