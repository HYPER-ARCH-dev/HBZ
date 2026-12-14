import { Suspense, lazy, useCallback, useLayoutEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { WalletProvider, useWallet } from './context/WalletContext';
import { ProtocolProvider, useProtocol } from './context/ProtocolContext';
import { Header } from './components/Header';
import { TransactionModal } from './components/TransactionModal';
import { VaultBackupModal } from './components/VaultBackupModal';
import { NetworkConfigModal } from './components/NetworkConfigModal';
import { ConnectWalletModal } from './components/ConnectWalletModal';
import { OverviewView } from './views/OverviewView';
import { HBZIcon, HBZIconName } from './components/icons';
import { SendModal } from './components/SendModal';
import { ReceiveModal } from './components/ReceiveModal';
import { HistoryModal } from './components/HistoryModal';
import { MyProtocolPositionModal } from './components/MyProtocolPositionModal';
import { QuantumAtmosphere } from './components/QuantumAtmosphere';
import { QuantumNavigationTransition, SharedQuantumSvgDefs } from './components/QuantumUI';
import { QuantumArchitecturalFooter } from './components/QuantumArchitecturalFooter';
import { ErrorBoundary } from './components/ErrorBoundary';

const PredictionMiningView = lazy(() =>
  import('./views/PredictionMiningView').then((m) => ({ default: m.PredictionMiningView }))
);
const LeaderboardView = lazy(() =>
  import('./views/LeaderboardView').then((m) => ({ default: m.LeaderboardView }))
);
const RewardsView = lazy(() =>
  import('./views/RewardsView').then((m) => ({ default: m.RewardsView }))
);
const ProtocolView = lazy(() =>
  import('./views/ProtocolView').then((m) => ({ default: m.ProtocolView }))
);
const DocumentationView = lazy(() =>
  import('./views/DocumentationView').then((m) => ({ default: m.DocumentationView }))
);

function ModuleSuspenseFallback() {
  return (
    <div className="max-w-7xl mx-auto space-y-5 py-2" aria-busy="true">
      <div className="h-28 rounded-2xl border border-slate-200 dark:border-[#1B2945] bg-white/80 dark:bg-[#0B1426]/75" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-72 rounded-2xl border border-slate-200 dark:border-[#1B2945] bg-white/70 dark:bg-[#0B1426]/65" />
        <div className="lg:col-span-5 h-72 rounded-2xl border border-slate-200 dark:border-[#1B2945] bg-white/70 dark:bg-[#0B1426]/65" />
      </div>
    </div>
  );
}

function AppContent() {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [vaultOpen, setVaultOpen] = useState<boolean>(false);
  const [networkModalOpen, setNetworkModalOpen] = useState<boolean>(false);
  const [sendModalOpen, setSendModalOpen] = useState<boolean>(false);
  const [receiveModalOpen, setReceiveModalOpen] = useState<boolean>(false);
  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [myPositionModalOpen, setMyPositionModalOpen] = useState<boolean>(false);

  const resetViewportScroll = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const navigateToTab = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      resetViewportScroll();
    },
    [resetViewportScroll]
  );

  useLayoutEffect(() => {
    resetViewportScroll();
  }, [activeTab, resetViewportScroll]);

  const {
    isConnectModalOpen,
    closeConnectModal,
    deploymentStatus,
    rpcHealth,
    contractVerificationError,
    isWrongNetwork,
    isDemoMode,
    switchNetwork,
    selectedReadChainId,
    reverifyContract,
  } = useWallet();
  const { onChainError, refreshOnChainState } = useProtocol();

  const liveErrorBanner = !isDemoMode ? (contractVerificationError || onChainError || (isWrongNetwork ? 'Wallet connected to an unsupported network. Switch to Base Mainnet (8453) or Base Sepolia (84532).' : null)) : null;

  return (
    <div className="relative min-h-screen bg-[#F3F6FC] dark:bg-[#050B18] text-[#0B1324] dark:text-[#F1F5FF] flex flex-col bg-quantum-grid transition-colors duration-200">
      {/* Phase 4.5 Continuous Interior Quantum Atmosphere */}
      <QuantumAtmosphere />
      <SharedQuantumSvgDefs />

      {/* Web3 dApp Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        onOpenVault={() => setVaultOpen(true)}
        onOpenNetworkSettings={() => setNetworkModalOpen(true)}
        onOpenMyPosition={() => setMyPositionModalOpen(true)}
      />

      {/* Explicit LIVE Mode Error Banner — Never Silently Falls Back to Demo */}
      {liveErrorBanner && (
        <div className="relative z-10 bg-rose-50 dark:bg-[#FB7185]/10 border-b border-rose-200 dark:border-[#FB7185]/30 px-4 sm:px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-[#BE123C] dark:text-[#FB7185]">
              <HBZIcon name="alert-triangle" size={16} className="mt-0.5 sm:mt-0 shrink-0" />
              <span>{liveErrorBanner}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isWrongNetwork && (
                <button
                  type="button"
                  onClick={() => switchNetwork(selectedReadChainId)}
                  className="min-h-[36px] sm:min-h-[32px] px-3 py-1 rounded-lg bg-[#BE123C] hover:bg-[#9F1239] dark:bg-[#FB7185] dark:hover:bg-[#FDA4AF] text-white dark:text-[#050B18] font-semibold text-[11px] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB7185]"
                >
                  Switch to Base
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await reverifyContract();
                  await refreshOnChainState();
                }}
                className="min-h-[36px] sm:min-h-[32px] px-3 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#0B1426] dark:hover:bg-[#101B33] border border-slate-300 dark:border-[#1B2945] text-[#0B1324] dark:text-[#F1F5FF] text-[11px] font-medium flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                <HBZIcon name="refresh" size={12} />
                <span>Retry RPC</span>
              </button>
              <button
                type="button"
                onClick={() => setNetworkModalOpen(true)}
                className="min-h-[36px] sm:min-h-[32px] px-3 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#0B1426] dark:hover:bg-[#101B33] border border-slate-300 dark:border-[#1B2945] text-[#0369A1] dark:text-[#35D6E8] font-medium text-[11px] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                Contract Config
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-24 sm:pb-24 md:pb-10 min-w-0">
        <QuantumNavigationTransition moduleKey={activeTab}>
          <ErrorBoundary resetKey={activeTab} fallbackTitle="Failed to load module view">
            <Suspense fallback={<ModuleSuspenseFallback />}>
              {activeTab === 'overview' && (
                <OverviewView
                  onNavigateToMining={() => navigateToTab('mining')}
                  onNavigateToProtocol={() => navigateToTab('protocol')}
                  onNavigateToLeaderboard={() => navigateToTab('leaderboard')}
                  onNavigateToRewards={() => navigateToTab('rewards')}
                  onOpenNetworkSettings={() => setNetworkModalOpen(true)}
                />
              )}
              {activeTab === 'mining' && (
                <PredictionMiningView
                  onOpenVault={() => setVaultOpen(true)}
                  onNavigateToRewards={() => navigateToTab('rewards')}
                />
              )}
              {activeTab === 'leaderboard' && <LeaderboardView />}
              {activeTab === 'rewards' && <RewardsView />}
              {activeTab === 'protocol' && <ProtocolView />}
              {activeTab === 'docs' && <DocumentationView />}
            </Suspense>
          </ErrorBoundary>
        </QuantumNavigationTransition>
      </main>

      {/* Global Interactive Modals */}
      <ConnectWalletModal isOpen={isConnectModalOpen} onClose={closeConnectModal} />
      <TransactionModal />
      <VaultBackupModal isOpen={vaultOpen} onClose={() => setVaultOpen(false)} />
      <NetworkConfigModal isOpen={networkModalOpen} onClose={() => setNetworkModalOpen(false)} />
      <SendModal isOpen={sendModalOpen} onClose={() => setSendModalOpen(false)} />
      <ReceiveModal isOpen={receiveModalOpen} onClose={() => setReceiveModalOpen(false)} />
      <HistoryModal isOpen={historyModalOpen} onClose={() => setHistoryModalOpen(false)} />
      <MyProtocolPositionModal
        isOpen={myPositionModalOpen}
        onClose={() => setMyPositionModalOpen(false)}
        onOpenSend={() => setSendModalOpen(true)}
        onOpenReceive={() => setReceiveModalOpen(true)}
        onOpenHistory={() => setHistoryModalOpen(true)}
      />

      {/* Phase 5.8: Premium Quantum Architectural Footer & Spatial Reactor Integration */}
      <QuantumArchitecturalFooter
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        setVaultOpen={setVaultOpen}
        setNetworkModalOpen={setNetworkModalOpen}
        deploymentStatus={deploymentStatus}
        rpcHealth={rpcHealth}
      />

      {/* Mobile Bottom Floating Glass Navigation Bar (Overview, Mining, Rewards, Analytics) */}
      <nav
        aria-label="Mobile Primary Navigation"
        className="md:hidden fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] inset-x-3.5 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-[408px] z-40"
      >
        <div className="hbz-nav-shell rounded-[20px] p-1 overflow-hidden">
          {/* Integrated Inner Specular & Horizon Rim (flush within capsule) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-[#E81CFF]/35 via-45% to-transparent"
          />

          <div className="relative grid grid-cols-4 gap-1">
            {(
              [
                { id: 'overview', label: 'Overview', icon: 'overview' },
                { id: 'mining', label: 'Mining', icon: 'mining' },
                { id: 'rewards', label: 'Rewards', icon: 'rewards' },
                { id: 'leaderboard', label: 'Analytics', icon: 'analytics' },
              ] as Array<{ id: string; label: string; icon: HBZIconName }>
            ).map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`hbz-nav-item relative flex flex-col items-center justify-center gap-1 py-1.5 px-1 min-h-[46px] rounded-[15px] text-[11px] leading-none transition-all duration-200 ease-out active:scale-[0.97] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]/75 ${
                    isActive
                      ? 'hbz-nav-pill-active text-[#35D6E8] font-semibold'
                      : 'text-[#8FA3C2] hover:text-[#D5E3F7] hover:bg-white/[0.04] font-medium'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-[1px] left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full hbz-nav-indicator"
                    />
                  )}
                  <HBZIcon
                    name={item.icon}
                    size={18}
                    active={isActive}
                    showAccent={isActive}
                    strokeWidth={1.85}
                    className={`transition-transform duration-200 ${
                      isActive
                        ? 'text-[#35D6E8] scale-[1.04] drop-shadow-[0_0_8px_rgba(53,214,232,0.48)]'
                        : 'text-[#8FA3C2]'
                    }`}
                  />
                  <span className="tracking-[0.01em]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary fallbackTitle="Quantum HBZ encountered an unexpected error">
      <ThemeProvider>
        <WalletProvider>
          <ProtocolProvider>
            <AppContent />
          </ProtocolProvider>
        </WalletProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
