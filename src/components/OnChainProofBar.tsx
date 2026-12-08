import React, { useState } from 'react';
import { HBZBrandMark, HBZIcon } from './icons';
import { OctagonalMotif, QuantumChamber, QuantumPanel, QuantumStatusIndicator } from './QuantumUI';
import { useWallet } from '../context/WalletContext';
import { useProtocol } from '../context/ProtocolContext';
import { BASE_MAINNET, SUPPORTED_CHAINS } from '../contracts/config';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

interface OnChainProofBarProps {
  onOpenNetworkConfig?: () => void;
  compact?: boolean;
}

export function OnChainProofBar({
  onOpenNetworkConfig,
  compact = false,
}: OnChainProofBarProps) {
  const {
    contractAddress,
    chainId,
    selectedReadChainId,
    isDeployed,
    contractVerified,
    deploymentStatus,
    isDemoMode,
  } = useWallet();
  const { onChainPriceFeed, onChainSequencerFeed, chainlinkData } = useProtocol();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeChainId = chainId ?? selectedReadChainId;
  const activeChain =
    SUPPORTED_CHAINS.find((c) => c.id === activeChainId) || BASE_MAINNET;
  const explorerUrl = activeChain.blockExplorers.default.url;

  const resolvedPriceFeed =
    onChainPriceFeed && onChainPriceFeed !== ZERO_ADDRESS
      ? onChainPriceFeed
      : activeChain.oracleAddress;

  const resolvedSequencerFeed =
    onChainSequencerFeed && onChainSequencerFeed !== ZERO_ADDRESS
      ? onChainSequencerFeed
      : activeChain.sequencerAddress;

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const shorten = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const contractStateKind =
    isDeployed && contractVerified
      ? 'ON-CHAIN'
      : deploymentStatus === 'UNVERIFIED' || deploymentStatus === 'WRONG_NETWORK'
      ? deploymentStatus
      : isDemoMode
      ? 'DEMO'
      : 'UNAVAILABLE';

  const contractStateLabel =
    isDeployed && contractVerified
      ? 'CONTRACT DEPLOYED'
      : deploymentStatus === 'UNVERIFIED'
      ? 'CONTRACT UNVERIFIED'
      : deploymentStatus === 'WRONG_NETWORK'
      ? 'WRONG NETWORK'
      : isDemoMode
      ? 'NOT DEPLOYED · SANDBOX'
      : 'AWAITING DEPLOYMENT';

  const oracleFeedKind =
    chainlinkData?.status === 'verified'
      ? 'ON-CHAIN'
      : chainlinkData?.status === 'delayed'
      ? 'STALE'
      : 'UNAVAILABLE';

  const sequencerStatusText =
    resolvedSequencerFeed === ZERO_ADDRESS
      ? 'Testnet Param'
      : chainlinkData?.sequencerGracePassed
      ? 'UP · Grace Passed'
      : chainlinkData?.sequencerUp === true
      ? 'UP · Grace Active'
      : chainlinkData?.sequencerUp === false
      ? 'DOWN · Blocked'
      : 'Active Feed';

  const content = (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <OctagonalMotif size={14} variant="cyan" />
          <HBZIcon name="shield-check" size={16} className="text-[#32DDED] shrink-0" />
          <span className="font-heading font-semibold text-[#F1F5FF]">
            Contract &amp; Oracle Proof Registry
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span className="text-[11px] font-mono-num text-[#8D9BB3]">
            {activeChain.name} ({activeChain.id})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <QuantumStatusIndicator
            kind={contractStateKind}
            label={contractStateLabel}
            className="text-[10px]"
          />
          <span className="text-white/20 hidden sm:inline" aria-hidden="true">|</span>
          <span className="text-[11px] font-mono-num text-[#8D9BB3]">
            Sandbox:{' '}
            <strong className={isDemoMode ? 'text-[#FBBF24]' : 'text-[#F1F5FF]'}>
              {isDemoMode ? 'ON' : 'OFF'}
            </strong>
          </span>
          {onOpenNetworkConfig && (
            <button
              type="button"
              onClick={onOpenNetworkConfig}
              className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] hover:border-[#32DDED]/40 text-[11px] font-medium text-[#32DDED] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <HBZIcon name="settings" size={12} />
              <span>Network &amp; Sandbox</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] rounded-xl border border-[#1D2A40] bg-[#050914]/80 overflow-hidden text-xs">
        {/* 1. HBZ Token & Mining Contract (Independent Deployment State) */}
        <div className="p-3.5 flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <HBZBrandMark size="2xs" />
              <span className="text-[10px] uppercase tracking-wider text-[#8D9BB3]">
                HBZ Protocol Contract
              </span>
            </div>
            {contractAddress ? (
              <span className="font-mono-num text-[#F1F5FF] font-semibold block truncate">
                {shorten(contractAddress)}
              </span>
            ) : (
              <span className="font-mono-num text-[#FBBF24] font-semibold block truncate">
                Pending Deployment
              </span>
            )}
            <span className="text-[10px] font-mono-num text-[#8D9BB3] block truncate">
              {isDeployed && contractVerified
                ? 'Verified bytecode on-chain'
                : isDemoMode
                ? 'Simulated locally (no live contract)'
                : 'No HBZ address configured'}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {contractAddress ? (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy('hbz', contractAddress)}
                  aria-label="Copy contract address"
                  className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[#8D9BB3] hover:text-[#F1F5FF] transition-colors"
                  title="Copy contract address"
                >
                  <HBZIcon
                    name={copiedKey === 'hbz' ? 'check' : 'copy'}
                    size={13}
                    className={copiedKey === 'hbz' ? 'text-[#34D399]' : ''}
                  />
                </button>
                <a
                  href={`${explorerUrl}/address/${contractAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Verify HBZ contract on BaseScan"
                  className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[#32DDED] transition-colors"
                  title="Verify on BaseScan"
                >
                  <HBZIcon name="external-link" size={13} />
                </a>
              </>
            ) : (
              onOpenNetworkConfig && (
                <button
                  type="button"
                  onClick={onOpenNetworkConfig}
                  className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[11px] font-semibold text-[#32DDED] transition-colors whitespace-nowrap"
                >
                  Configure
                </button>
              )
            )}
          </div>
        </div>

        {/* 2. Chainlink ETH/USD AggregatorV3 Feed (Independent Oracle Telemetry) */}
        <div className="p-3.5 flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-[#8D9BB3] truncate">
                Chainlink ETH/USD
              </span>
              <QuantumStatusIndicator
                kind={oracleFeedKind}
                label={oracleFeedKind}
                className="text-[10px]"
              />
            </div>
            <span className="font-mono-num text-[#6F85FF] font-semibold block truncate">
              {shorten(resolvedPriceFeed)}
            </span>
            <span className="text-[10px] font-mono-num text-[#8D9BB3] block truncate">
              Independent AggregatorV3 feed
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy('oracle', resolvedPriceFeed)}
              aria-label="Copy Chainlink feed address"
              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[#8D9BB3] hover:text-[#F1F5FF] transition-colors"
              title="Copy Chainlink feed address"
            >
              <HBZIcon
                name={copiedKey === 'oracle' ? 'check' : 'copy'}
                size={13}
                className={copiedKey === 'oracle' ? 'text-[#34D399]' : ''}
              />
            </button>
            <a
              href={`${explorerUrl}/address/${resolvedPriceFeed}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Inspect Chainlink feed on BaseScan"
              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[#32DDED] transition-colors"
              title="Inspect Chainlink Feed on BaseScan"
            >
              <HBZIcon name="external-link" size={13} />
            </a>
          </div>
        </div>

        {/* 3. Base L2 Sequencer Uptime Feed */}
        <div className="p-3.5 flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-[#8D9BB3] truncate">
                L2 Sequencer Uptime
              </span>
            </div>
            {resolvedSequencerFeed !== ZERO_ADDRESS ? (
              <span className="font-mono-num text-[#34D399] font-semibold block truncate">
                {shorten(resolvedSequencerFeed)}
              </span>
            ) : (
              <span className="font-mono-num text-[#8D9BB3] font-semibold block truncate">
                Constructor Param (Testnet)
              </span>
            )}
            <span className="text-[10px] font-mono-num text-[#8D9BB3] block truncate">
              Status: {sequencerStatusText}
            </span>
          </div>
          {resolvedSequencerFeed !== ZERO_ADDRESS && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy('seq', resolvedSequencerFeed)}
                aria-label="Copy Sequencer feed address"
                className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[#8D9BB3] hover:text-[#F1F5FF] transition-colors"
                title="Copy Sequencer feed address"
              >
                <HBZIcon
                  name={copiedKey === 'seq' ? 'check' : 'copy'}
                  size={13}
                  className={copiedKey === 'seq' ? 'text-[#34D399]' : ''}
                />
              </button>
              <a
                href={`${explorerUrl}/address/${resolvedSequencerFeed}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Inspect Sequencer feed on BaseScan"
                className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0A1020] hover:bg-[#10182A] border border-[#1D2A40] text-[#32DDED] transition-colors"
                title="Inspect Sequencer Feed on BaseScan"
              >
                <HBZIcon name="external-link" size={13} />
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );

  if (compact) {
    return (
      <section>
        <QuantumChamber className="p-3.5 space-y-3">{content}</QuantumChamber>
      </section>
    );
  }

  return (
    <section>
      <QuantumPanel className="p-4 sm:p-5 space-y-3">{content}</QuantumPanel>
    </section>
  );
}
