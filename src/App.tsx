import React, { Suspense, lazy, useCallback, useLayoutEffect, useState } from 'react';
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
      <div className="h-28 rounded-2xl border border-[#1D2A40] bg-[#0A1020]/70" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-72 rounded-2xl border border-[#1D2A40] bg-[#0A1020]/60" />
        <div className="lg:col-span-5 h-72 rounded-2xl border border-[#1D2A40] bg-[#0A1020]/60" />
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
    contractAddress,
    contractVerificationError,
    isWrongNetwork,
    isDemoMode,
    switchNetwork,
    selectedReadChainId,
    reverifyContract,
  } = useWallet();
  const { chainlinkData, onChainError, refreshOnChainState } = useProtocol();

  const liveErrorBanner = !isDemoMode ? (contractVerificationError || onChainError || (isWrongNetwork ? 'Wallet connected to an unsupported network. Switch to Base Mainnet (8453) or Base Sepolia (84532).' : null)) : null;

  return (
    <div className="relative min-h-screen bg-[#050914] text-[#F1F5FF] flex flex-col bg-quantum-grid">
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
        <div className="relative z-10 bg-[#FB7185]/10 border-b border-[#FB7185]/30 px-4 sm:px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-[#FB7185]">
              <HBZIcon name="alert-triangle" size={16} className="mt-0.5 sm:mt-0" />
              <span>{liveErrorBanner}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isWrongNetwork && (
                <button
                  onClick={() => switchNetwork(selectedReadChainId)}
                  className="px-2.5 py-1 rounded bg-[#FB7185] text-[#050914] font-semibold text-[11px]"
                >
                  Switch to Base
                </button>
              )}
              <button
                onClick={async () => {
                  await reverifyContract();
                  await refreshOnChainState();
                }}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[#F1F5FF] text-[11px] flex items-center gap-1"
              >
                <HBZIcon name="refresh" size={12} />
                <span>Retry RPC</span>
              </button>
              <button
                onClick={() => setNetworkModalOpen(true)}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[#32DDED] text-[11px]"
              >
                Contract Config
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-7 min-w-0">
        <QuantumNavigationTransition moduleKey={activeTab}>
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
                onNavigateToLeaderboard={() => navigateToTab('leaderboard')}
                onNavigateToRewards={() => navigateToTab('rewards')}
              />
            )}
            {activeTab === 'leaderboard' && <LeaderboardView />}
            {activeTab === 'rewards' && <RewardsView />}
            {activeTab === 'protocol' && <ProtocolView />}
            {activeTab === 'docs' && <DocumentationView />}
          </Suspense>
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
      <div className="pb-[76px] md:pb-0">
        <QuantumArchitecturalFooter
          activeTab={activeTab}
          setActiveTab={navigateToTab}
          setVaultOpen={setVaultOpen}
          setNetworkModalOpen={setNetworkModalOpen}
          deploymentStatus={deploymentStatus}
          rpcHealth={rpcHealth}
        />
      </div>

      {/* Mobile Bottom Navigation Bar (Overview, Mining, Rewards, Analytics) */}
      <nav
        aria-label="Mobile Primary Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#050914]/95 backdrop-blur-xl border-t border-[#1D2A40] px-2 py-1.5"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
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
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 min-h-[48px] rounded-xl text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#32DDED] bg-[#32DDED]/10 font-semibold'
                    : 'text-[#8D9BB3] hover:text-[#F1F5FF]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 top-0 h-[2px] rounded-full bg-gradient-to-r from-[#EC00FF]/75 via-[#3545FF] to-[#32DDED]"
                  />
                )}
                <HBZIcon name={item.icon} size={16} active={isActive} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <WalletProvider>
      <ProtocolProvider>
        <AppContent />
      </ProtocolProvider>
    </WalletProvider>
  );
}
