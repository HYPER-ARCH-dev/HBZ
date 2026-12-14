import { useState, useEffect } from 'react';
import { HBZIcon } from './icons';
import { OctagonalMotif, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { useWallet } from '../context/WalletContext';
import { BASE_MAINNET, BASE_SEPOLIA } from '../contracts/config';

export function TransactionModal() {
  const { txStatus, resetTxStatus, chainId, selectedReadChainId } = useWallet();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (txStatus.state === 'idle' || txStatus.state === 'pending') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resetTxStatus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [txStatus.state, resetTxStatus]);

  if (txStatus.state === 'idle') return null;

  const activeChainId = chainId === 8453 || chainId === 84532 ? chainId : selectedReadChainId;
  const isSepolia = activeChainId === 84532;
  const isDemoTx = Boolean(txStatus.title?.includes('[DEMO]'));
  const explorerBase = isSepolia ? BASE_SEPOLIA.blockExplorers.default.url : BASE_MAINNET.blockExplorers.default.url;
  const explorerUrl = !isDemoTx && txStatus.hash ? `${explorerBase}/tx/${txStatus.hash}` : null;

  const handleCopyHash = () => {
    if (!txStatus.hash) return;
    navigator.clipboard.writeText(txStatus.hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={txStatus.title || 'Transaction Status'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl p-4 sm:p-6 text-[#0B1324] dark:text-[#F1F5FF]">
        {/* Close button if not pending */}
        {txStatus.state !== 'pending' && (
          <button
            type="button"
            onClick={resetTxStatus}
            aria-label="Close Transaction Modal"
            className="absolute top-3.5 right-3.5 p-2 rounded-lg text-[#475569] dark:text-[#8FA3C2] hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-100 dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center"
          >
            <HBZIcon name="close" size={20} />
          </button>
        )}

        {/* State Content */}
        <div className="text-center pt-2 pb-4">
          {txStatus.state === 'pending' && (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-2 mb-4">
                <OctagonalMotif size={16} variant="cyan" />
                <HBZIcon name="loader" size={34} spin className="text-[#0369A1] dark:text-[#35D6E8]" />
              </div>
              {isDemoTx && (
                <div className="mb-2">
                  <QuantumStatusIndicator kind="DEMO" label="DEMO SIMULATION · OFF-CHAIN" className="text-[10px]" />
                </div>
              )}
              <h3 className="font-heading font-semibold text-lg text-[#0B1324] dark:text-[#F1F5FF]">
                {txStatus.title || 'Transaction in Progress'}
              </h3>
              <p className="mt-2 text-xs text-[#475569] dark:text-[#8FA3C2] max-w-xs leading-relaxed">
                {txStatus.description || 'Please sign in your wallet and wait for block confirmation on Base...'}
              </p>
            </div>
          )}

          {txStatus.state === 'confirmed' && (
            <div className="flex flex-col items-center">
              <HBZIcon
                name="check-circle"
                size={36}
                className={`mb-4 ${isDemoTx ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#047857] dark:text-[#34D399]'}`}
              />
              {isDemoTx && (
                <div className="mb-2">
                  <QuantumStatusIndicator kind="DEMO" label="DEMO SIMULATION · NOT ON-CHAIN" className="text-[10px]" />
                </div>
              )}
              <h3 className="font-heading font-semibold text-lg text-[#0B1324] dark:text-[#F1F5FF]">
                {txStatus.title || 'Transaction Confirmed'}
              </h3>
              <p className={`mt-1 text-xs ${isDemoTx ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#047857] dark:text-[#34D399]'}`}>
                {isDemoTx
                  ? 'Simulated locally in DEMO Sandbox — no Base blockchain transaction was sent.'
                  : 'Smart contract state successfully updated on Base'}
              </p>

              {txStatus.hash && (
                <QuantumChamber className="mt-4 w-full p-2.5 flex items-center justify-between text-xs font-mono-num text-[#475569] dark:text-[#8FA3C2]">
                  <span className="truncate pr-2">
                    {isDemoTx ? 'Sim ID:' : 'Tx:'} {txStatus.hash.slice(0, 10)}...{txStatus.hash.slice(-8)}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyHash}
                      aria-label={isDemoTx ? 'Copy simulation ID' : 'Copy transaction hash'}
                      title={isDemoTx ? 'Copy simulation ID' : 'Copy transaction hash'}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:text-[#0B1324] dark:hover:text-[#F1F5FF] hover:bg-slate-200/70 dark:hover:bg-[#101B33] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                    >
                      {copied ? (
                        <HBZIcon name="check" size={14} className="text-[#047857] dark:text-[#34D399]" />
                      ) : (
                        <HBZIcon name="copy" size={14} />
                      )}
                    </button>
                    {explorerUrl && (
                      <a
                        href={explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="View on BaseScan"
                        title="View on BaseScan"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:text-[#0369A1] dark:hover:text-[#35D6E8] hover:bg-slate-200/70 dark:hover:bg-[#101B33] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                      >
                        <HBZIcon name="external-link" size={14} />
                      </a>
                    )}
                  </div>
                </QuantumChamber>
              )}

              <button
                type="button"
                onClick={resetTxStatus}
                className="mt-5 w-full py-2.5 px-4 min-h-[44px] bg-[#0284C7] hover:bg-[#0369A1] text-white dark:bg-[#35D6E8] dark:hover:bg-[#4BE0F0] dark:text-[#050B18] font-semibold text-xs rounded-xl transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                Done
              </button>
            </div>
          )}

          {txStatus.state === 'failed' && (
            <div className="flex flex-col items-center">
              <HBZIcon name="x-circle" size={36} className="mb-4 text-[#BE123C] dark:text-[#FB7185]" />
              <h3 className="font-heading font-semibold text-lg text-[#0B1324] dark:text-[#F1F5FF]">
                {txStatus.title || 'Transaction Failed'}
              </h3>
              <QuantumChamber className="mt-3 w-full p-3 border-rose-300 dark:border-[#FB7185]/30 text-left text-xs text-[#BE123C] dark:text-[#FB7185] break-words">
                {txStatus.error || 'Execution reverted by contract or user cancelled.'}
              </QuantumChamber>

              <button
                type="button"
                onClick={resetTxStatus}
                className="mt-5 w-full py-2.5 px-4 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-[#0B1324] border border-slate-300 dark:border-[#1B2945] dark:bg-[#0B1426] dark:hover:bg-[#101B33] dark:text-[#F1F5FF] font-medium text-xs rounded-xl transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
