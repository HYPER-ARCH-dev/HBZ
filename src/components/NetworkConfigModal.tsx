import { useState, useEffect } from 'react';
import { HBZIcon } from './icons';
import { OctagonalMotif, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { useWallet } from '../context/WalletContext';
import { BASE_MAINNET, getEnvContractAddress } from '../contracts/config';

interface NetworkConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NetworkConfigModal({ isOpen, onClose }: NetworkConfigModalProps) {
  const {
    contractAddress,
    isDeployed,
    contractVerified,
    contractVerificationError,
    isVerifyingContract,
    reverifyContract,
    deploymentStatus,
    rpcHealth,
    setCustomContractAddress,
    isDemoMode,
    toggleDemoMode,
    chainId,
    selectedReadChainId,
    switchNetwork,
  } = useWallet();

  const [inputAddress, setInputAddress] = useState(contractAddress || '');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setInputAddress(contractAddress || '');
    }
  }, [isOpen, contractAddress]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    const trimmed = inputAddress.trim();
    if (trimmed === '') {
      setCustomContractAddress(null);
      setSaveMessage('Cleared custom address. Status reset to NOT DEPLOYED (Sandbox Mode).');
    } else if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      setCustomContractAddress(trimmed as `0x${string}`);
      setSaveMessage('Contract saved. Verifying on-chain & switching to LIVE mode automatically...');
    } else {
      setSaveMessage('Invalid address format (must be 0x followed by 40 hex characters).');
    }
    setTimeout(() => setSaveMessage(null), 3500);
  };

  const envAddr = getEnvContractAddress();

  const statusKind =
    deploymentStatus === 'MAINNET' || deploymentStatus === 'TESTNET'
      ? 'ON-CHAIN'
      : deploymentStatus === 'UNVERIFIED' || deploymentStatus === 'WRONG_NETWORK'
      ? deploymentStatus
      : 'DEMO';

  const statusLabel =
    deploymentStatus === 'MAINNET'
      ? 'BASE MAINNET (8453) · VERIFIED'
      : deploymentStatus === 'TESTNET'
      ? 'BASE SEPOLIA (84532) · VERIFIED'
      : deploymentStatus === 'UNVERIFIED'
      ? 'CONTRACT UNVERIFIED (ABI / BYTECODE CHECK FAILED)'
      : deploymentStatus === 'WRONG_NETWORK'
      ? 'WRONG NETWORK'
      : 'NOT DEPLOYED (SANDBOX DEMO)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Base Contract Configuration"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl p-4 sm:p-6 text-[#0B1324] dark:text-[#F1F5FF]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-subtle">
          <div className="flex items-center gap-3 min-w-0">
            <OctagonalMotif size={15} variant="cyan" />
            <HBZIcon name="settings" size={20} className="text-[#0369A1] dark:text-[#35D6E8] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-heading font-semibold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] truncate">Base Contract Configuration</h3>
              <p className="text-xs text-[#475569] dark:text-[#8FA3C2]">
                Manage target blockchain environment and deployed smart contract
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Base Contract Configuration"
            className="p-2 rounded-lg text-[#475569] dark:text-[#8FA3C2] hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-100 dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] shrink-0 min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center"
          >
            <HBZIcon name="close" size={20} />
          </button>
        </div>

        <div className="mt-4 sm:mt-5 space-y-4">
          {/* Status card with strict Deployment status */}
          <QuantumChamber className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <span className="text-[10px] text-[#475569] dark:text-[#8FA3C2] uppercase tracking-wider block">Verified Status</span>
              <QuantumStatusIndicator kind={statusKind} label={statusLabel} className="text-xs" />
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#475569] dark:text-[#8FA3C2]">
                <span>RPC: {rpcHealth.status === 'error' ? 'RPC Error' : rpcHealth.latencyMs ? `${rpcHealth.latencyMs}ms` : 'Checking...'}</span>
                <span>·</span>
                <span>Chain ID: {chainId || selectedReadChainId}</span>
                {isDeployed && (
                  <>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => reverifyContract()}
                      disabled={isVerifyingContract}
                      className="text-[#0369A1] dark:text-[#35D6E8] hover:underline inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      <HBZIcon name="refresh" size={12} spin={isVerifyingContract} />
                      <span>{isVerifyingContract ? 'Verifying...' : contractVerified ? 'Verified' : 'Re-verify'}</span>
                    </button>
                  </>
                )}
              </div>
              {contractVerificationError && (
                <p className="mt-1.5 text-[11px] text-[#BE123C] dark:text-[#FB7185] break-words">{contractVerificationError}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[#475569] dark:text-[#8FA3C2]">Sandbox Mode:</span>
              <button
                type="button"
                onClick={() => toggleDemoMode(!isDemoMode)}
                className={`px-3 py-1.5 min-h-[40px] sm:min-h-[36px] text-xs rounded-lg font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                  isDemoMode
                    ? 'bg-sky-50 dark:bg-[#35D6E8]/20 text-[#0369A1] dark:text-[#35D6E8] border border-sky-300 dark:border-[#35D6E8]/40'
                    : 'bg-slate-100 dark:bg-[#0B1426] text-[#475569] dark:text-[#8FA3C2] border border-slate-200 dark:border-[#1B2945]'
                }`}
              >
                {isDemoMode ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </QuantumChamber>

          {/* Contract Address Input */}
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-[#8FA3C2] mb-1.5">
              QuantumHeisenbergToken Contract Address (Base)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={inputAddress}
                onChange={(e) => setInputAddress(e.target.value)}
                placeholder="0x... (leave empty for NOT DEPLOYED sandbox mode)"
                className="flex-1 min-w-0 quantum-input-field rounded-xl px-3 py-2.5 min-h-[42px] text-xs font-mono-num"
              />
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2.5 min-h-[44px] sm:min-h-[40px] bg-[#0284C7] hover:bg-[#0369A1] text-white dark:bg-[#35D6E8] dark:hover:bg-[#53E8F6] dark:text-[#050B18] font-semibold text-xs rounded-xl transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] flex items-center justify-center gap-1.5 shrink-0"
              >
                <HBZIcon name="check" size={14} />
                Save
              </button>
            </div>
            {saveMessage && (
              <p className="mt-1 text-xs text-[#0369A1] dark:text-[#35D6E8]">{saveMessage}</p>
            )}
            {envAddr && (
              <p className="mt-1 text-[11px] text-[#475569] dark:text-[#8FA3C2] break-all">
                Configured via .env: <span className="font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">{envAddr}</span>
              </p>
            )}
          </div>

          {/* Network Switcher Cards */}
          <div className="pt-2 border-t border-subtle">
            <span className="text-xs font-medium text-[#475569] dark:text-[#8FA3C2] block mb-2">
              Target Base Environment
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => switchNetwork(8453)}
                className={`p-3 rounded-xl border text-left transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] min-h-[56px] ${
                  (chainId || selectedReadChainId) === 8453
                    ? 'bg-sky-50 dark:bg-[#35D6E8]/10 border-[#0284C7] dark:border-[#35D6E8] text-[#0B1324] dark:text-[#F1F5FF]'
                    : 'quantum-chamber text-[#475569] dark:text-[#8FA3C2] hover:border-slate-300 dark:hover:border-[#35D6E8]/35'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-[#0B1324] dark:text-[#F1F5FF]">Base Mainnet</span>
                  <span className="text-[10px] font-mono-num text-[#0369A1] dark:text-[#35D6E8]">8453</span>
                </div>
                <div className="mt-1 text-[10px] text-[#475569] dark:text-[#8FA3C2]">Production Chain</div>
              </button>

              <button
                type="button"
                onClick={() => switchNetwork(84532)}
                className={`p-3 rounded-xl border text-left transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] min-h-[56px] ${
                  (chainId || selectedReadChainId) === 84532
                    ? 'bg-indigo-50 dark:bg-[#6F85FF]/10 border-[#4F46E5] dark:border-[#6F85FF] text-[#0B1324] dark:text-[#F1F5FF]'
                    : 'quantum-chamber text-[#475569] dark:text-[#8FA3C2] hover:border-slate-300 dark:hover:border-[#35D6E8]/35'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-[#0B1324] dark:text-[#F1F5FF]">Base Sepolia</span>
                  <span className="text-[10px] font-mono-num text-[#3730A3] dark:text-[#6F85FF]">84532</span>
                </div>
                <div className="mt-1 text-[10px] text-[#475569] dark:text-[#8FA3C2]">Public Testnet</div>
              </button>
            </div>
          </div>

          {/* Reference Info */}
          <QuantumChamber className="p-3 space-y-1.5 text-[11px] text-[#475569] dark:text-[#8FA3C2]">
            <div className="flex flex-wrap justify-between gap-1">
              <span>Base Mainnet Oracle (ETH/USD):</span>
              <span className="font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">{BASE_MAINNET.oracleAddress.slice(0, 8)}...{BASE_MAINNET.oracleAddress.slice(-6)}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-1">
              <span>Base Sequencer Uptime:</span>
              <span className="font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">{BASE_MAINNET.sequencerAddress.slice(0, 8)}...{BASE_MAINNET.sequencerAddress.slice(-6)}</span>
            </div>
          </QuantumChamber>
        </div>
      </div>
    </div>
  );
}
