import React, { useState, useEffect, useMemo, useRef } from 'react';
import { HBZIcon, HBZIconName } from '../components/icons';
import { QuantumWaveBackground } from '../components/QuantumWaveBackground';
import {
  HBZWithLogo,
  OctagonalMotif,
  QuantumPanel,
  QuantumChamber,
  QuantumStatusIndicator,
} from '../components/QuantumUI';
import {
  LiveEpochCountdown,
  LiveMiningSegmentTrack,
  LiveRoundEngineRing,
  LiveWindowPercentText,
} from '../components/EpochClockWidgets';
import { useProtocol } from '../context/ProtocolContext';
import { useWallet } from '../context/WalletContext';
import { PROTOCOL_CONSTANTS } from '../contracts/config';
import {
  calculateCommitmentHash,
  parseUsdPriceToScaled,
  formatScaledPriceToUsd,
  getCommitmentForEpoch,
  generateSecureSalt,
  hasUnbackedCommitments,
} from '../utils/crypto';

interface PredictionMiningViewProps {
  onOpenVault: () => void;
  onNavigateToRewards: () => void;
}

export function PredictionMiningView({
  onOpenVault,
  onNavigateToRewards,
}: PredictionMiningViewProps) {
  const {
    isLiveOnChain,
    epochDurationSeconds,
    currentEpoch,
    epochData,
    epochPhase,
    userMinerData,
    liveSpotData,
    chainlinkData,
    sequencerReadyOnChain,
    epochSnapshotPreview,
    commitPrediction,
    addStake,
    revealPrediction,
    settleQuantumEpoch,
    cancelEpochAfterOracleFailure,
    emergencyCancelStuckEpoch,
    advanceSimulationPhase,
  } = useProtocol();

  const {
    address,
    openConnectModal,
    hbzBalance,
    isDemoMode,
    demoAddress,
    contractAddress,
    chainId,
    selectedReadChainId,
    txStatus,
  } = useWallet();

  const effectiveAddress = address || (isDemoMode ? demoAddress : null);
  const effectiveChainId = chainId === 8453 || chainId === 84532 ? chainId : selectedReadChainId;

  // Sub-tabs in Mining Interface: Commit, Add Stake, Reveal, Settlement
  const [activeMiningTab, setActiveMiningTab] = useState<'commit' | 'add_stake' | 'reveal' | 'settlement'>('commit');

  // Form states - Commit
  const [predictedPriceInput, setPredictedPriceInput] = useState<string>('');
  const [stakeInput, setStakeInput] = useState<string>('5000');
  const [previewSalt, setPreviewSalt] = useState<`0x${string}` | null>(null);

  // Form states - Add Stake
  const [additionalStakeInput, setAdditionalStakeInput] = useState<string>('5000');

  // Form states - Hint-Assisted Settlement / Cancel
  const [showHintInput, setShowHintInput] = useState<boolean>(false);
  const [hintRoundInput, setHintRoundInput] = useState<string>('');

  // Form states - Manual Reveal Recovery
  const [manualPriceInput, setManualPriceInput] = useState<string>('');
  const [manualSaltInput, setManualSaltInput] = useState<string>('');
  const [copiedHash, setCopiedHash] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const hasAutoFilledPriceRef = useRef(false);

  // Auto sync initial price input once from verified Chainlink on-chain oracle price
  useEffect(() => {
    if (
      !hasAutoFilledPriceRef.current &&
      chainlinkData?.status === 'verified' &&
      chainlinkData.priceUsd > 0 &&
      !predictedPriceInput
    ) {
      hasAutoFilledPriceRef.current = true;
      setPredictedPriceInput(chainlinkData.priceUsd.toFixed(2));
    }
  }, [chainlinkData, predictedPriceInput]);

  // Generate a live preview salt for the commit form (passed directly into commitPrediction)
  useEffect(() => {
    setPreviewSalt(generateSecureSalt());
  }, [currentEpoch]);

  // Pre-load saved commitment for current epoch + chain + contract if exists
  const localCommitment = useMemo(() => {
    if (!effectiveAddress) return null;
    return getCommitmentForEpoch(
      currentEpoch,
      effectiveAddress,
      effectiveChainId,
      contractAddress || undefined
    );
  }, [currentEpoch, effectiveAddress, effectiveChainId, contractAddress, userMinerData?.committed]);

  const unbackedSaltWarning = useMemo(() => {
    return hasUnbackedCommitments();
  }, [userMinerData?.committed, userMinerData?.revealed, currentEpoch]);

  // Auto-fill reveal inputs from local vault
  useEffect(() => {
    if (localCommitment) {
      setManualPriceInput(localCommitment.predictedPriceUsd);
      setManualSaltInput(localCommitment.salt);
    }
  }, [localCommitment]);

  // Compute live estimated commitment hash preview (Commit tab)
  const estimatedCommitmentHash = useMemo(() => {
    if (!effectiveAddress || !previewSalt || !predictedPriceInput) return null;
    const scaled = parseUsdPriceToScaled(predictedPriceInput);
    if (scaled === 0n) return null;

    try {
      return calculateCommitmentHash({
        contractAddress: contractAddress || '0x4296b48529C8B9fC256E10543eEb1e5055b8543E',
        chainId: effectiveChainId,
        epochId: currentEpoch,
        minerAddress: effectiveAddress,
        predictedPrice: scaled,
        salt: previewSalt,
      });
    } catch {
      return null;
    }
  }, [effectiveAddress, previewSalt, predictedPriceInput, currentEpoch, contractAddress, effectiveChainId]);

  // Compute real hash parity check for Reveal inputs against userMinerData.commitment
  const revealHashParity = useMemo(() => {
    if (!effectiveAddress || !manualPriceInput || !/^0x[a-fA-F0-9]{64}$/.test(manualSaltInput.trim())) {
      return null;
    }
    const scaled = parseUsdPriceToScaled(manualPriceInput);
    if (scaled <= 0n) return null;
    try {
      const computed = calculateCommitmentHash({
        contractAddress: contractAddress || '0x4296b48529C8B9fC256E10543eEb1e5055b8543E',
        chainId: effectiveChainId,
        epochId: currentEpoch,
        minerAddress: effectiveAddress,
        predictedPrice: scaled,
        salt: manualSaltInput.trim() as `0x${string}`,
      });
      const onChainHash = userMinerData?.commitment;
      const hasOnChainHash = Boolean(
        onChainHash && onChainHash !== '0x0000000000000000000000000000000000000000000000000000000000000000'
      );
      return {
        computed,
        hasOnChainHash,
        matches: hasOnChainHash ? computed.toLowerCase() === onChainHash!.toLowerCase() : null,
      };
    } catch {
      return null;
    }
  }, [effectiveAddress, manualPriceInput, manualSaltInput, contractAddress, effectiveChainId, currentEpoch, userMinerData?.commitment]);



  const halfMins = Math.round(epochDurationSeconds / 120);
  const fullMins = Math.round(epochDurationSeconds / 60);
  const phases = [
    { id: 'COMMIT_PHASE', label: '01. Commit', eigenstate: 'Hash Lock', desc: `0–${halfMins} min` },
    { id: 'REVEAL_PHASE', label: '02. Reveal', eigenstate: 'Salt Proof', desc: `${halfMins}–${fullMins} min` },
    { id: 'READY_FOR_SETTLEMENT', label: '03. Settle', eigenstate: 'Oracle Collapse', desc: '1h Snapshot Window' },
  ];

  const currentPhaseIndex = phases.findIndex((p) => p.id === epochPhase);
  const phaseAccentHex =
    epochPhase === 'COMMIT_PHASE'
      ? '#E81CFF'
      : epochPhase === 'REVEAL_PHASE'
      ? '#6F85FF'
      : '#35D6E8';

  // Pre-Transaction Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    type: 'commit' | 'reveal';
    epochId: bigint;
    title: string;
    details: Array<{ label: string; value: string }>;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Close stale confirmation modal if epoch rolls over or phase no longer allows the pending action
  useEffect(() => {
    if (!confirmModal?.open) return;
    const epochChanged = confirmModal.epochId !== currentEpoch;
    const commitInvalid = confirmModal.type === 'commit' && epochPhase !== 'COMMIT_PHASE';
    const revealInvalid = confirmModal.type === 'reveal' && epochPhase !== 'REVEAL_PHASE';
    if (epochChanged || commitInvalid || revealInvalid) {
      setConfirmModal(null);
    }
  }, [confirmModal, currentEpoch, epochPhase]);

  useEffect(() => {
    if (!confirmModal?.open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmModal?.open]);

  const handleCommitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!effectiveAddress) {
      openConnectModal();
      return;
    }
    if (epochPhase !== 'COMMIT_PHASE' || userMinerData?.committed) {
      setFormError('Commitments can only be submitted once per epoch during Phase 1 (COMMIT_PHASE).');
      return;
    }
    const scaledPrice = parseUsdPriceToScaled(predictedPriceInput);
    if (scaledPrice <= 0n) {
      setFormError('Enter a valid positive ETH/USD target price.');
      return;
    }
    const cleanStake = stakeInput.trim();
    if (!/^\d+(\.\d{1,18})?$/.test(cleanStake)) {
      setFormError('Enter a valid numeric HBZ stake amount (1,000 – 50,000 HBZ).');
      return;
    }
    const stakeNum = Number(cleanStake);
    if (!Number.isFinite(stakeNum) || stakeNum < 1_000 || stakeNum > 50_000) {
      setFormError('Stake weight must be between 1,000 HBZ and 50,000 HBZ.');
      return;
    }
    const numericBalance = Number(hbzBalance.replace(/,/g, ''));
    if (!isDemoMode && Number.isFinite(numericBalance) && stakeNum > numericBalance) {
      setFormError(`Insufficient HBZ balance (${hbzBalance} HBZ available).`);
      return;
    }
    if (!isDemoMode && !isLiveOnChain) {
      setFormError('Connect a verified Base wallet with a deployed HBZ contract to commit on-chain.');
      return;
    }

    const lockedSalt = previewSalt || generateSecureSalt();

    setConfirmModal({
      open: true,
      type: 'commit',
      epochId: currentEpoch,
      title: 'Confirm Cryptographic Commitment',
      details: [
        { label: 'Target Epoch', value: `Epoch #${currentEpoch.toString()}` },
        { label: 'Predicted Price', value: `$${predictedPriceInput} USD` },
        { label: 'Locked Stake', value: `${stakeNum.toLocaleString()} HBZ` },
        { label: 'Commitment Hash', value: estimatedCommitmentHash || 'Computing...' },
        { label: 'Private Salt', value: lockedSalt },
        { label: 'Target Network', value: `Base (Chain ID ${effectiveChainId})` },
      ],
      onConfirm: async () => {
        setConfirmModal(null);
        const ok = await commitPrediction(predictedPriceInput, cleanStake, lockedSalt);
        if (ok) {
          setPreviewSalt(generateSecureSalt());
        }
      },
    });
  };

  const handleAddStakeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!effectiveAddress) {
      openConnectModal();
      return;
    }
    const cleanAdd = additionalStakeInput.trim();
    if (!/^\d+(\.\d{1,18})?$/.test(cleanAdd) || Number(cleanAdd) <= 0) {
      setFormError('Enter a valid positive HBZ stake increment.');
      return;
    }
    await addStake(cleanAdd);
  };

  const handleRevealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!effectiveAddress) {
      openConnectModal();
      return;
    }
    const cleanSalt = manualSaltInput.trim();
    if (!/^0x[a-fA-F0-9]{64}$/.test(cleanSalt) || parseUsdPriceToScaled(manualPriceInput) <= 0n) {
      setFormError('Provide both a valid positive USD prediction and a 32-byte (0x + 64 hex) salt.');
      return;
    }

    setConfirmModal({
      open: true,
      type: 'reveal',
      epochId: currentEpoch,
      title: 'Confirm On-Chain Reveal Submission',
      details: [
        { label: 'Target Epoch', value: `Epoch #${currentEpoch.toString()}` },
        { label: 'Predicted Price', value: `$${manualPriceInput} USD` },
        { label: 'Salt Key', value: cleanSalt },
        { label: 'Method', value: 'revealPrediction(uint256, bytes32)' },
      ],
      onConfirm: async () => {
        setConfirmModal(null);
        await revealPrediction(manualPriceInput, cleanSalt as `0x${string}`);
      },
    });
  };

  const handleApplySpotDelta = (pctDelta: number) => {
    const baseSpot = liveSpotData?.price ?? chainlinkData?.priceUsd ?? (Number(predictedPriceInput) || 0);
    if (baseSpot <= 0) return;
    const adjusted = baseSpot * (1 + pctDelta / 100);
    setPredictedPriceInput(adjusted.toFixed(2));
  };

  const handleCopyHash = () => {
    if (!estimatedCommitmentHash) return;
    navigator.clipboard.writeText(estimatedCommitmentHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  const chainlinkUsd = chainlinkData?.priceUsd ?? null;
  const spotUsd = liveSpotData?.price ?? null;
  const corridorReference = chainlinkUsd ?? spotUsd;
  const corridorLower =
    corridorReference !== null && corridorReference > 0
      ? (corridorReference * 0.98).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;
  const corridorUpper =
    corridorReference !== null && corridorReference > 0
      ? (corridorReference * 1.02).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;

  const userEligible = userMinerData?.eligible || false;
  const userPredictionFormatted = userMinerData?.prediction
    ? formatScaledPriceToUsd(userMinerData.prediction)
    : '$0.00';

  const protocolSource: 'ON-CHAIN' | 'DEMO' | 'UNAVAILABLE' = isLiveOnChain
    ? 'ON-CHAIN'
    : isDemoMode
    ? 'DEMO'
    : 'UNAVAILABLE';
  const stakeNumPreview = Number(stakeInput) || 0;
  const stakeCapPct = Math.min(100, Math.max(1, (stakeNumPreview / 50_000) * 100));
  const isTxPending = txStatus?.state === 'pending';

  const parsedCommitPrice = Number(predictedPriceInput);
  const hasCommitPrice = Number.isFinite(parsedCommitPrice) && parsedCommitPrice > 0;
  const commitBpsDiff =
    corridorReference !== null && corridorReference > 0 && hasCommitPrice
      ? Math.round(((parsedCommitPrice - corridorReference) / corridorReference) * 10_000)
      : null;
  const commitWithinBand = commitBpsDiff !== null && Math.abs(commitBpsDiff) <= 200;

  const numericWalletBalance = Number(hbzBalance.replace(/,/g, ''));
  const commitStakeOutOfBounds =
    stakeInput.trim() !== '' &&
    (!Number.isFinite(stakeNumPreview) || stakeNumPreview < 1_000 || stakeNumPreview > 50_000);
  const commitStakeExceedsBalance =
    !isDemoMode &&
    Boolean(effectiveAddress) &&
    Number.isFinite(numericWalletBalance) &&
    stakeNumPreview > numericWalletBalance;
  const commitPriceInvalid = predictedPriceInput.trim() !== '' && !hasCommitPrice;

  const parsedHintRoundId = useMemo(() => {
    const clean = hintRoundInput.trim();
    if (!/^\d+$/.test(clean)) return undefined;
    try {
      const val = BigInt(clean);
      return val > 0n ? val : undefined;
    } catch {
      return undefined;
    }
  }, [hintRoundInput]);

  const emergencyDelayElapsed = Boolean(
    epochData &&
      BigInt(Math.floor(Date.now() / 1000)) >=
        epochData.endTime + BigInt(PROTOCOL_CONSTANTS.EMERGENCY_DELAY_SECONDS)
  );

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto pb-10">
      {/* Top Quantum Prediction Engine Command Header & Lifecycle Dial */}
      <section className="relative overflow-hidden quantum-panel rounded-2xl p-4 sm:p-6 space-y-4">
        <QuantumWaveBackground variant="terminal" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#334155] dark:text-[#B8C5D9]">
              <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8]">
                <OctagonalMotif size={13} variant="cyan" />
                <span>QUANTUM PREDICTION ENGINE · EPOCH #{currentEpoch.toString()}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{fullMins}-Min Commit-Reveal Cycle</span>
              <span aria-hidden="true">·</span>
              <QuantumStatusIndicator kind={protocolSource} />
            </div>
            <h1 className="font-heading font-bold text-xl sm:text-3xl text-[#0B1324] dark:text-[#F1F5FF] tracking-tight text-balance flex flex-wrap items-center gap-2.5">
              <span>Prediction Mining Terminal</span>
              <HBZWithLogo size="xs" className="text-sm sm:text-base text-[#0369A1] dark:text-[#35D6E8]" />
            </h1>
          </div>

          <QuantumChamber className="flex items-center justify-between sm:justify-start gap-4 px-4 py-3 self-start lg:self-auto w-full sm:w-auto">
            <div className="flex items-center gap-3 min-w-0">
              <LiveRoundEngineRing
                epochData={epochData}
                epochPhase={epochPhase}
                epochDurationSeconds={epochDurationSeconds}
                offline={protocolSource === 'UNAVAILABLE'}
                phaseAccentHex={phaseAccentHex}
                dotRadius={3.5}
                dotOpacity={0.9}
              />
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-[#475569] dark:text-[#8D9BB3] font-semibold truncate">
                  {epochPhase.replace(/_/g, ' ')}
                </div>
                <div className="text-xl sm:text-2xl font-mono-num font-bold leading-tight" style={{ color: phaseAccentHex }}>
                  <LiveEpochCountdown
                    epochData={epochData}
                    epochPhase={epochPhase}
                    offline={protocolSource === 'UNAVAILABLE'}
                  />
                </div>
              </div>
            </div>
            <div className="pl-4 border-l border-slate-200 dark:border-white/10 text-right shrink-0 min-w-[92px]">
              <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block font-mono-num">CAPACITY</span>
              <span className="text-sm font-bold font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                {epochData?.minerCount || 0} / 100
              </span>
              <div className="mt-1 h-1 w-full rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#0284C7] dark:from-[#6F85FF] dark:to-[#35D6E8] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, epochData?.minerCount || 0))}%` }}
                />
              </div>
            </div>
          </QuantumChamber>
        </div>

        {/* Inline 3-Step Quantum Eigenstate Lifecycle */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {phases.map((p, idx) => {
            const isCurrent = epochPhase === p.id;
            const isCompleted = currentPhaseIndex > idx || epochPhase === 'SETTLED';
            const stepTitleClass = isCurrent
              ? p.id === 'COMMIT_PHASE'
                ? 'text-[#A21CAF] dark:text-[#E81CFF]'
                : p.id === 'REVEAL_PHASE'
                ? 'text-[#3730A3] dark:text-[#6F85FF]'
                : 'text-[#0369A1] dark:text-[#35D6E8]'
              : isCompleted
              ? 'text-[#047857] dark:text-[#34D399]'
              : 'text-[#475569] dark:text-[#8D9BB3]';
            const stepCardTone = isCurrent
              ? p.id === 'COMMIT_PHASE'
                ? 'bg-fuchsia-50 border-fuchsia-300 text-[#0B1324] dark:bg-[#160D20]/95 dark:border-[#E81CFF]/45 dark:text-[#F1F5FF]'
                : p.id === 'REVEAL_PHASE'
                ? 'bg-indigo-50 border-indigo-300 text-[#0B1324] dark:bg-[#0D1328]/95 dark:border-[#3545FF]/45 dark:text-[#F1F5FF]'
                : 'bg-sky-50 border-sky-300 text-[#0B1324] dark:bg-[#0A1822]/95 dark:border-[#35D6E8]/45 dark:text-[#F1F5FF]'
              : isCompleted
              ? 'bg-emerald-50/85 border-emerald-300 text-[#334155] dark:bg-[#09111F]/80 dark:border-[#34D399]/30 dark:text-[#B8C5D9]'
              : 'bg-slate-50 border-slate-200 text-[#475569] dark:bg-[#070C18]/75 dark:border-white/[0.06] dark:text-[#8D9BB3]/70';

            return (
              <div
                key={p.id}
                className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${stepCardTone}`}
              >
                <div>
                  <div className={`font-mono-num font-semibold ${stepTitleClass}`}>
                    {p.label}
                  </div>
                  <div className="text-[10px] text-[#475569] dark:text-[#8D9BB3]">
                    {p.eigenstate} · {p.desc}
                  </div>
                </div>
                {isCompleted ? (
                  <HBZIcon name="check-circle" size={15} className="text-[#047857] dark:text-[#34D399]" />
                ) : isCurrent ? (
                  <span
                    className={`text-[10px] font-mono-num font-semibold ${stepTitleClass}`}
                  >
                    <LiveWindowPercentText
                      epochData={epochData}
                      epochPhase={epochPhase}
                      epochDurationSeconds={epochDurationSeconds}
                      minPct={4}
                    />
                  </span>
                ) : (
                  <HBZIcon name="clock" size={14} className="text-[#475569] dark:text-[#8D9BB3]/40" />
                )}
              </div>
            );
          })}
        </div>

        {/* Proportional Phase Timeline + Contextual Action Cue */}
        {(() => {

          const actionCue = (() => {
            if (epochPhase === 'COMMIT_PHASE') {
              if (!userMinerData?.committed) {
                return {
                  tone: 'text-[#0369A1] border-sky-300 bg-sky-50 dark:text-[#35D6E8] dark:border-[#35D6E8]/25 dark:bg-[#35D6E8]/10',
                  text: 'Next Step: Lock your ETH/USD prediction & HBZ stake before Phase 2 starts.',
                  cta: activeMiningTab !== 'commit' ? { label: 'Go to Commit', tab: 'commit' as const } : null,
                };
              }
              return {
                tone: 'text-[#047857] border-emerald-300 bg-emerald-50 dark:text-[#34D399] dark:border-[#34D399]/25 dark:bg-[#34D399]/10',
                text: 'Position Committed: Hold until Phase 2 (Reveal) opens; you may top up stake now.',
                cta: null,
              };
            }
            if (epochPhase === 'REVEAL_PHASE') {
              if (userMinerData?.committed && !userMinerData?.revealed) {
                return {
                  tone: 'text-[#B45309] border-amber-300 bg-amber-50 dark:text-[#FBBF24] dark:border-[#FBBF24]/35 dark:bg-[#FBBF24]/10',
                  text: 'Action Required: Submit revealPrediction() with your salt now to avoid 10% burn.',
                  cta: activeMiningTab !== 'reveal' ? { label: 'Go to Reveal', tab: 'reveal' as const } : null,
                };
              }
              if (userMinerData?.revealed) {
                return {
                  tone: 'text-[#047857] border-emerald-300 bg-emerald-50 dark:text-[#34D399] dark:border-[#34D399]/25 dark:bg-[#34D399]/10',
                  text: 'Revealed On-Chain: Awaiting endTime countdown for Chainlink snapshot settlement.',
                  cta: null,
                };
              }
              return {
                tone: 'text-[#475569] dark:text-[#8D9BB3] border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0A1020]',
                text: 'Reveal Window Active: Committed miners are revealing secret predictions.',
                cta: null,
              };
            }
            if (epochPhase === 'READY_FOR_SETTLEMENT') {
              return {
                tone: 'text-[#047857] border-emerald-300 bg-emerald-50 dark:text-[#34D399] dark:border-[#34D399]/30 dark:bg-[#34D399]/10',
                text: 'Settlement Open: Anyone can call settleQuantumEpoch() and earn +2% Keeper Reward.',
                cta: activeMiningTab !== 'settlement' ? { label: 'Go to Settle', tab: 'settlement' as const } : null,
              };
            }
            return {
              tone: 'text-[#475569] dark:text-[#8D9BB3] border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0A1020]',
              text: 'Epoch Finalized: Proceed to Mining Rewards to claim principal stake & rewards.',
              cta: null,
            };
          })();

          return (
            <div className="relative z-10 space-y-2.5">
              <LiveMiningSegmentTrack
                epochData={epochData}
                epochPhase={epochPhase}
                epochDurationSeconds={epochDurationSeconds}
                phases={phases}
                currentPhaseIndex={currentPhaseIndex}
              />

              <div
                className={`px-3 py-2.5 rounded-lg border text-[11px] flex flex-wrap items-center justify-between gap-2 ${actionCue.tone}`}
              >
                <span className="font-medium">{actionCue.text}</span>
                {actionCue.cta && (
                  <button
                    type="button"
                    onClick={() => setActiveMiningTab(actionCue.cta!.tab)}
                    className="min-h-[38px] sm:min-h-[34px] px-3 py-1 rounded-md bg-white hover:bg-slate-50 dark:bg-[#050B18]/85 dark:hover:bg-[#050B18] border border-current/30 font-semibold text-[11px] shrink-0 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    {actionCue.cta.label} →
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Unbacked Salt Warning Banner */}
        {unbackedSaltWarning && (
          <div className="relative z-10 px-3.5 py-2.5 bg-amber-50 dark:bg-[#FBBF24]/10 border border-amber-300 dark:border-[#FBBF24]/35 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#92400E] dark:text-[#FBBF24]">
            <span className="flex items-start sm:items-center gap-2">
              <HBZIcon name="alert-triangle" size={16} className="shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Unbacked secret salt detected for an unrevealed commitment. Export an encrypted backup before clearing browser storage or missing reveal triggers a 10% burn.
              </span>
            </span>
            <button
              type="button"
              onClick={onOpenVault}
              className="min-h-[42px] sm:min-h-[38px] px-3.5 py-1.5 bg-[#D97706] hover:bg-[#B45309] dark:bg-[#FBBF24] dark:hover:brightness-110 text-white dark:text-[#050B18] font-semibold rounded-lg text-[11px] shrink-0 self-start sm:self-auto transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              Backup Salt Vault
            </button>
          </div>
        )}

        {/* Sandbox Phase Stepper Bar */}
        {!isLiveOnChain && (
          <div className="relative z-10 px-3.5 py-2.5 bg-slate-100 dark:bg-[#050B18]/85 border border-slate-200 dark:border-[#1B2945] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <span className="text-[#475569] dark:text-[#8FA3C2] flex items-center gap-2">
              <HBZIcon name="settings" size={14} className="text-[#0284C7] dark:text-[#35D6E8] shrink-0" />
              <span>DEMO Simulation: Fast-forward epoch phases to test Reveal & Atomic Settlement.</span>
            </span>
            <button
              type="button"
              onClick={advanceSimulationPhase}
              className="min-h-[42px] sm:min-h-[38px] px-3.5 py-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-600/35 text-[#0369A1] dark:bg-[#0B1426] dark:hover:bg-[#101B33] dark:border-[#35D6E8]/35 dark:text-[#35D6E8] font-semibold rounded-lg text-[11px] flex items-center gap-1 self-start sm:self-auto transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
            >
              <span>Advance Phase</span>
              <HBZIcon name="chevron-right" size={14} />
            </button>
          </div>
        )}
      </section>

      {/* Main 12-Column Terminal Workspace */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 7 COLS: Quantum Mining Execution Chamber */}
        <div
          className={`lg:col-span-7 ${
            activeMiningTab === 'commit'
              ? 'quantum-surface-commit'
              : activeMiningTab === 'reveal'
              ? 'quantum-surface-reveal'
              : activeMiningTab === 'settlement'
              ? 'quantum-surface-settle'
              : 'quantum-card-elevated'
          } rounded-2xl overflow-hidden transition-all duration-300`}
        >
          {/* Segmented Tabs with Luminous Focus Horizon */}
          <div className="p-1.5 sm:p-2 bg-slate-100 dark:bg-[#050B18] border-b border-slate-200 dark:border-[#1B2945] grid grid-cols-4 gap-1">
            {(
              [
                {
                  id: 'commit',
                  label: 'Commit',
                  icon: 'lock',
                  accent: '#E81CFF',
                  activeBg:
                    'bg-fuchsia-100/90 border border-fuchsia-300 text-[#A21CAF] dark:bg-[#E81CFF]/15 dark:border-[#E81CFF]/40 dark:text-[#E81CFF] dark:shadow-[0_0_18px_-4px_rgba(232,28,255,0.45)]',
                },
                {
                  id: 'add_stake',
                  label: 'Add Stake',
                  icon: 'coins',
                  accent: '#35D6E8',
                  activeBg:
                    'bg-sky-100/90 border border-sky-300 text-[#0369A1] dark:bg-[#35D6E8]/15 dark:border-[#35D6E8]/40 dark:text-[#35D6E8] dark:shadow-[0_0_18px_-4px_rgba(53,214,232,0.45)]',
                },
                {
                  id: 'reveal',
                  label: 'Reveal',
                  icon: 'unlock',
                  accent: '#6F85FF',
                  activeBg:
                    'bg-indigo-100/90 border border-indigo-300 text-[#3730A3] dark:bg-[#3545FF]/15 dark:border-[#3545FF]/40 dark:text-[#6F85FF] dark:shadow-[0_0_18px_-4px_rgba(53,69,255,0.45)]',
                },
                {
                  id: 'settlement',
                  label: 'Settle',
                  icon: 'settlement',
                  accent: '#35D6E8',
                  activeBg:
                    'bg-sky-100/90 border border-sky-300 text-[#0369A1] dark:bg-[#35D6E8]/15 dark:border-[#35D6E8]/40 dark:text-[#35D6E8] dark:shadow-[0_0_18px_-4px_rgba(53,214,232,0.45)]',
                },
              ] as const
            ).map((tab) => {
              const active = activeMiningTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setActiveMiningTab(tab.id);
                  }}
                  className={`relative py-2 px-1 sm:px-2 min-h-[44px] sm:min-h-[40px] rounded-lg text-[11px] sm:text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] min-w-0 ${
                    active
                      ? tab.activeBg
                      : 'text-[#475569] hover:text-[#0B1324] hover:bg-white/75 dark:text-[#B8C7DE] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <HBZIcon name={tab.icon as HBZIconName} size={14} active={active} showAccent={false} />
                  <span className="truncate max-w-full">{tab.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-[2px] rounded-full"
                      style={{ background: `linear-gradient(90deg, transparent, ${tab.accent}, transparent)` }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {formError && (
            <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-[#FB7185]/10 border border-[#FB7185]/35 text-xs text-[#FB7185] flex items-center gap-2">
              <HBZIcon name="alert-triangle" size={14} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* TAB 1: COMMIT */}
          {activeMiningTab === 'commit' && (
            <form onSubmit={handleCommitSubmit} className="p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div>
                  <h2 className="font-heading font-semibold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                    <OctagonalMotif size={14} variant="magenta" />
                    <span>Submit Price Prediction</span>
                  </h2>
                  <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9] mt-0.5 flex flex-wrap items-center gap-1">
                    <span>Target ETH/USD settlement price and lock</span>
                    <HBZWithLogo size="2xs" />
                    <span>stake inside Epoch #{currentEpoch.toString()}</span>
                  </p>
                </div>
                <QuantumStatusIndicator
                  kind={epochPhase === 'COMMIT_PHASE' ? 'ACTIVE' : 'UNAVAILABLE'}
                  label={epochPhase === 'COMMIT_PHASE' ? 'COMMIT OPEN' : 'COMMIT CLOSED'}
                />
              </div>

              {/* Input Well 1: Precision Predicted ETH/USD */}
              <div
                className={`dapp-well rounded-xl p-3.5 sm:p-4 space-y-3 transition-all ${
                  commitPriceInvalid
                    ? 'border-[#FB7185]/55'
                    : 'focus-within:border-[#E81CFF]/60 focus-within:shadow-[0_0_24px_-12px_rgba(232,28,255,0.45)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-[#334155] dark:text-[#B8C5D9]">
                  <span className="font-medium">Target ETH / USD Price</span>
                  <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px]">
                    {spotUsd !== null && (
                      <button
                        type="button"
                        disabled={epochPhase !== 'COMMIT_PHASE'}
                        onClick={() => setPredictedPriceInput(spotUsd.toFixed(2))}
                        className="text-[#0369A1] dark:text-[#35D6E8] hover:underline disabled:text-slate-400 dark:disabled:text-[#8D9BB3] disabled:no-underline"
                      >
                        Spot ${spotUsd.toFixed(2)}
                      </button>
                    )}
                    {chainlinkUsd !== null && (
                      <>
                        {spotUsd !== null && <span className="text-slate-400 dark:text-white/20" aria-hidden="true">·</span>}
                        <button
                          type="button"
                          disabled={epochPhase !== 'COMMIT_PHASE'}
                          onClick={() => setPredictedPriceInput(chainlinkUsd.toFixed(2))}
                          className="text-[#4338CA] dark:text-[#6F85FF] hover:underline disabled:text-slate-400 dark:disabled:text-[#8D9BB3] disabled:no-underline"
                        >
                          Chainlink ${chainlinkUsd.toFixed(2)}
                        </button>
                      </>
                    )}
                    {spotUsd === null && chainlinkUsd === null && (
                      <span className="text-[#475569] dark:text-[#8D9BB3]">Reference Feed Unavailable</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-baseline gap-1.5 flex-1 min-w-0">
                    <span className="text-lg sm:text-2xl font-mono-num font-bold text-[#475569] dark:text-[#8D9BB3] select-none">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      max="1000000"
                      required
                      value={predictedPriceInput}
                      onChange={(e) => {
                        setFormError(null);
                        setPredictedPriceInput(e.target.value);
                      }}
                      disabled={epochPhase !== 'COMMIT_PHASE'}
                      className="w-full min-w-0 bg-transparent text-2xl sm:text-3xl tracking-tight font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] focus:outline-none disabled:opacity-50"
                      placeholder="3245.50"
                    />
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-xs font-mono-num font-semibold text-[#0B1324] dark:bg-[#10182A] dark:border-white/10 dark:text-[#F1F5FF] shrink-0">
                    USD
                  </div>
                </div>

                {/* Live Inline BPS & Corridor Eligibility Feedback */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num">
                  {commitPriceInvalid ? (
                    <span className="text-[#BE123C] dark:text-[#FB7185]">Enter a positive ETH/USD price above $0.00.</span>
                  ) : commitBpsDiff !== null ? (
                    <span className={commitWithinBand ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B45309] dark:text-[#FBBF24]'}>
                      {commitBpsDiff >= 0 ? '+' : ''}
                      {commitBpsDiff} BPS vs {chainlinkUsd !== null ? 'Chainlink' : 'Spot'} ·{' '}
                      {commitWithinBand ? 'Within ±2.00% Corridor' : 'Outside ±2% (Fairness Share)'}
                    </span>
                  ) : (
                    <span className="text-[#475569] dark:text-[#8D9BB3]">Sealed off-chain until Reveal Phase</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {[
                    { label: '-1.0%', delta: -1 },
                    { label: '-0.5%', delta: -0.5 },
                    { label: 'Spot', delta: 0 },
                    { label: '+0.5%', delta: 0.5 },
                    { label: '+1.0%', delta: 1 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={epochPhase !== 'COMMIT_PHASE'}
                      onClick={() => handleApplySpotDelta(chip.delta)}
                      className="min-h-[38px] px-3 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-[11px] font-mono-num text-[#334155] hover:text-[#0B1324] dark:bg-[#10182A] dark:hover:bg-[#1B2740] dark:border-white/[0.08] dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF] transition-colors disabled:opacity-40"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Well 2: Stake Weight */}
              <div
                className={`dapp-well rounded-xl p-3.5 sm:p-4 space-y-3 transition-all ${
                  commitStakeOutOfBounds || commitStakeExceedsBalance
                    ? 'border-[#FB7185]/55'
                    : 'focus-within:border-[#E81CFF]/60 focus-within:shadow-[0_0_24px_-12px_rgba(232,28,255,0.45)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-[#334155] dark:text-[#B8C5D9]">
                  <span className="font-medium inline-flex items-center gap-1">
                    <span>Stake Weight (1K – 50K</span>
                    <HBZWithLogo size="2xs" energized />
                    <span>)</span>
                  </span>
                  <span className="font-mono-num text-[11px] inline-flex items-center gap-1">
                    <span>Balance:</span>
                    <span className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">{hbzBalance}</span>
                    <HBZWithLogo size="2xs" energized />
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <input
                    type="number"
                    step="500"
                    min="1000"
                    max="50000"
                    required
                    value={stakeInput}
                    onChange={(e) => {
                      setFormError(null);
                      setStakeInput(e.target.value);
                    }}
                    disabled={epochPhase !== 'COMMIT_PHASE'}
                    className="w-full min-w-0 bg-transparent text-2xl sm:text-3xl tracking-tight font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] focus:outline-none disabled:opacity-50"
                    placeholder="5000"
                  />
                  <div className="flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-xs font-semibold text-[#0B1324] dark:bg-[#10182A] dark:border-white/10 dark:text-[#F1F5FF] shrink-0">
                    <HBZWithLogo size="xs" energized textClassName="font-semibold text-[#0369A1] dark:text-[#35D6E8]" />
                  </div>
                </div>

                {(commitStakeOutOfBounds || commitStakeExceedsBalance) && (
                  <div className="text-[11px] font-mono-num text-[#BE123C] dark:text-[#FB7185]">
                    {commitStakeOutOfBounds
                      ? 'Stake must stay within 1,000 – 50,000 HBZ.'
                      : `Exceeds available wallet balance (${hbzBalance} HBZ).`}
                  </div>
                )}

                <div className="space-y-1.5 pt-0.5">
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#060A14] border border-slate-300 dark:border-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E81CFF] via-[#3545FF] to-[#35D6E8] transition-all duration-300"
                      style={{ width: `${stakeCapPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-mono-num text-[#475569] dark:text-[#8D9BB3] px-0.5">
                    <span>1K MIN</span>
                    <span>15K</span>
                    <span>35K</span>
                    <span>50K MAX</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: 'Min (1K)', val: '1000' },
                        { label: '10K', val: '10000' },
                        { label: '25K', val: '25000' },
                        { label: 'Max (50K)', val: '50000' },
                      ].map((preset) => (
                        <button
                          key={preset.val}
                          type="button"
                          disabled={epochPhase !== 'COMMIT_PHASE'}
                          onClick={() => {
                            setFormError(null);
                            setStakeInput(preset.val);
                          }}
                          className={`min-h-[38px] px-3 py-1 rounded-md border text-[11px] font-mono-num transition-colors disabled:opacity-40 ${
                            stakeInput === preset.val
                              ? 'bg-fuchsia-100 border-fuchsia-400 text-[#A21CAF] dark:bg-[#E81CFF]/15 dark:border-[#E81CFF]/45 dark:text-[#E81CFF] font-semibold'
                              : 'bg-white hover:bg-slate-100 border-slate-300 text-[#334155] hover:text-[#0B1324] dark:bg-[#10182A] dark:hover:bg-[#1B2740] dark:border-white/[0.08] dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] font-mono-num text-[#475569] dark:text-[#8D9BB3] hidden sm:inline">
                      {Math.round(stakeCapPct)}% cap
                    </span>
                  </div>
                </div>
              </div>

              {/* Security Intelligence Matrix (Hairline 2x2 Grid) */}
              <div className="rounded-xl border border-slate-200 dark:border-[#1B2945] bg-white dark:bg-[#050B18]/80 overflow-hidden text-xs">
                <div className="px-3.5 py-2 border-b border-slate-200 dark:border-[#1B2945] flex items-center justify-between text-[10px] font-mono-num uppercase tracking-wider text-[#475569] dark:text-[#8FA3C2]">
                  <span>Security Intelligence</span>
                  <span className="text-[#0369A1] dark:text-[#35D6E8]">Deterministic Guards</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 border-slate-200 dark:border-[#1B2945]">
                  <div className="p-3 sm:border-r sm:border-b border-slate-200 dark:border-[#1B2945] flex sm:flex-col justify-between gap-1">
                    <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2]">Accuracy Band</span>
                    <span className="font-mono-num font-semibold text-[#047857] dark:text-[#34D399]">±2.00% (200 BPS)</span>
                  </div>
                  <div className="p-3 sm:border-b border-slate-200 dark:border-[#1B2945] flex sm:flex-col justify-between gap-1">
                    <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2]">Principal Safety</span>
                    <span className="font-mono-num font-semibold text-[#047857] dark:text-[#34D399]">0% Slash (100% Returnable)</span>
                  </div>
                  <div className="p-3 sm:border-r border-slate-200 dark:border-[#1B2945] flex sm:flex-col justify-between gap-1">
                    <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2]">Non-Reveal Penalty</span>
                    <span className="font-mono-num font-semibold text-[#BE123C] dark:text-[#FB7185]">10% Burned (1,000 BPS)</span>
                  </div>
                  <div className="p-3 flex sm:flex-col justify-between gap-1">
                    <span className="text-[11px] text-[#475569] dark:text-[#8FA3C2]">Secret Salt Storage</span>
                    <span className="font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8]">Local Browser Vault Only</span>
                  </div>
                </div>
              </div>

              {/* CTA */}
              {!effectiveAddress ? (
                <button
                  type="button"
                  onClick={openConnectModal}
                  className="w-full min-h-[48px] py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#059669] dark:from-[#35D6E8] dark:to-[#34D399] hover:brightness-110 text-white dark:text-[#050B18] font-heading font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                >
                  <HBZIcon name="wallet" size={16} />
                  <span>Connect Wallet to Commit</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={
                    epochPhase !== 'COMMIT_PHASE' ||
                    userMinerData?.committed ||
                    isTxPending ||
                    commitPriceInvalid ||
                    commitStakeOutOfBounds ||
                    commitStakeExceedsBalance
                  }
                  className={`w-full min-h-[48px] py-3.5 px-4 rounded-xl font-heading font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                    userMinerData?.committed
                      ? 'bg-emerald-100 dark:bg-[#34D399]/15 text-[#047857] dark:text-[#34D399] border border-emerald-300 dark:border-[#34D399]/30 cursor-default'
                      : isTxPending
                      ? 'bg-sky-100 dark:bg-[#35D6E8]/20 text-[#0369A1] dark:text-[#35D6E8] border border-sky-300 dark:border-[#35D6E8]/40 cursor-wait'
                      : epochPhase !== 'COMMIT_PHASE' ||
                        commitPriceInvalid ||
                        commitStakeOutOfBounds ||
                        commitStakeExceedsBalance
                      ? 'bg-slate-200 dark:bg-white/5 text-slate-500 dark:text-[#8FA3C2] border border-slate-300 dark:border-[#1B2945] cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#C026D3] to-[#A21CAF] dark:from-[#E81CFF] dark:to-[#BD00CC] hover:brightness-110 text-white shadow-[0_8px_28px_-10px_rgba(232,28,255,0.65)]'
                  }`}
                >
                  {isTxPending ? <HBZIcon name="loader" size={16} spin /> : <HBZIcon name="lock" size={16} />}
                  <span className="inline-flex items-center gap-1.5">
                    {userMinerData?.committed ? (
                      'Committed for This Epoch'
                    ) : isTxPending ? (
                      'Transaction Pending...'
                    ) : epochPhase !== 'COMMIT_PHASE' ? (
                      'Commit Window Closed'
                    ) : commitStakeExceedsBalance ? (
                      <>
                        <span>Insufficient</span>
                        <HBZWithLogo size="2xs" />
                        <span>Balance</span>
                      </>
                    ) : (
                      'Review & Commit Prediction'
                    )}
                  </span>
                </button>
              )}
            </form>
          )}

          {/* TAB 2: ADD STAKE */}
          {activeMiningTab === 'add_stake' && (
            <form onSubmit={handleAddStakeSubmit} className="p-4 sm:p-6 space-y-4">
              <div>
                <h2 className="font-heading font-semibold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                  <OctagonalMotif size={14} variant="cyan" />
                  <span>Increase Epoch Stake</span>
                </h2>
                <p className="text-xs text-[#334155] dark:text-[#B8C7DE] mt-0.5">
                  Add weight to your existing commitment without modifying your predicted price hash.
                </p>
              </div>

              <div className="dapp-well rounded-xl p-3.5 sm:p-4 space-y-2.5 focus-within:border-[#35D6E8]/60 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-[#334155] dark:text-[#B8C7DE]">
                  <span>Additional Stake Amount</span>
                  <span className="font-mono-num inline-flex items-center gap-1">
                    <span>Current:</span>
                    <span className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">
                      {userMinerData?.committed
                        ? (Number(userMinerData.stake) / 1e18).toLocaleString()
                        : '0'}
                    </span>
                    <HBZWithLogo size="2xs" energized />
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <input
                    type="number"
                    step="500"
                    min="1"
                    max="50000"
                    value={additionalStakeInput}
                    onChange={(e) => setAdditionalStakeInput(e.target.value)}
                    disabled={epochPhase !== 'COMMIT_PHASE' || !userMinerData?.committed || isTxPending}
                    className="w-full min-w-0 bg-transparent text-2xl sm:text-3xl tracking-tight font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] focus:outline-none disabled:opacity-50"
                    placeholder="5000"
                  />
                  <div className="flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-xs font-semibold text-[#0B1324] dark:bg-[#0B1426] dark:border-[#1B2945] dark:text-[#F1F5FF] shrink-0">
                    <HBZWithLogo size="xs" energized textClassName="font-semibold text-[#0369A1] dark:text-[#35D6E8]" />
                  </div>
                </div>

                <div className="flex justify-between text-[11px] font-mono-num text-[#475569] dark:text-[#8FA3C2] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <span>Max Combined Stake: 50,000</span>
                    <HBZWithLogo size="2xs" energized />
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={epochPhase !== 'COMMIT_PHASE' || !userMinerData?.committed || isTxPending}
                className="w-full min-h-[48px] py-3.5 px-4 bg-gradient-to-r from-[#0284C7] to-[#059669] dark:from-[#35D6E8] dark:to-[#34D399] hover:brightness-110 disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:from-transparent disabled:to-transparent disabled:text-slate-500 dark:disabled:text-[#8FA3C2] disabled:border disabled:border-slate-300 dark:disabled:border-[#1B2945] disabled:cursor-not-allowed text-white dark:text-[#050B18] font-heading font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] shadow-md"
              >
                {isTxPending ? <HBZIcon name="loader" size={16} spin /> : <HBZIcon name="coins" size={16} />}
                <span>
                  {isTxPending
                    ? 'Transaction Pending...'
                    : !userMinerData?.committed
                    ? 'Commit a Prediction First'
                    : 'Submit Additional Stake'}
                </span>
              </button>
            </form>
          )}

          {/* TAB 3: REVEAL */}
          {activeMiningTab === 'reveal' && (
            <form onSubmit={handleRevealSubmit} className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading font-semibold text-base sm:text-lg text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                    <OctagonalMotif size={14} variant="cobalt" />
                    <span>Reveal Secret Prediction</span>
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#8D9BB3] mt-0.5">
                    Submit your clear ETH/USD prediction and 32-byte salt during Phase 2.
                  </p>
                </div>
                <QuantumStatusIndicator
                  kind={epochPhase === 'REVEAL_PHASE' ? 'ACTIVE' : 'UNAVAILABLE'}
                  label={epochPhase === 'REVEAL_PHASE' ? 'REVEAL OPEN' : 'INACTIVE'}
                />
              </div>

              {userMinerData?.revealed ? (
                <div className="p-3.5 bg-emerald-50 dark:bg-[#34D399]/10 border border-emerald-300 dark:border-[#34D399]/30 rounded-xl flex items-center gap-3 text-xs text-[#047857] dark:text-[#34D399]">
                  <HBZIcon name="check-circle" size={20} />
                  <div>
                    <strong className="block font-semibold">Prediction Revealed On-Chain</strong>
                    Proceed to the Settle tab once the Oracle Snapshot window opens.
                  </div>
                </div>
              ) : localCommitment ? (
                <div className="p-3.5 dapp-well rounded-xl text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#047857] dark:text-[#34D399] font-semibold flex items-center gap-1.5">
                      <HBZIcon name="check-circle" size={14} />
                      Auto-loaded from Local Vault
                    </span>
                    <button
                      type="button"
                      onClick={onOpenVault}
                      className="text-[11px] text-[#0369A1] dark:text-[#35D6E8] hover:underline min-h-[28px] px-1"
                    >
                      Open Vault
                    </button>
                  </div>
                  <div className="text-[#475569] dark:text-[#8D9BB3]">
                    Committed Price:{' '}
                    <span className="text-[#0B1324] dark:text-[#F1F5FF] font-mono-num font-semibold">
                      ${localCommitment.predictedPriceUsd} USD
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 dapp-well border-amber-300 dark:border-[#FBBF24]/30 rounded-xl text-xs text-[#B45309] dark:text-[#FBBF24] flex flex-wrap items-center justify-between gap-2">
                  <span>No local salt found for Epoch #{currentEpoch.toString()}.</span>
                  <button
                    type="button"
                    onClick={onOpenVault}
                    className="underline text-[#0B1324] dark:text-[#F1F5FF] hover:text-[#0369A1] dark:hover:text-[#35D6E8] min-h-[28px] px-1"
                  >
                    Restore Backup
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <div className="quantum-input-field rounded-xl p-3.5">
                  <label className="block text-[11px] text-[#475569] dark:text-[#8D9BB3] mb-1">
                    Predicted Price (USD)
                  </label>
                  <input
                    type="text"
                    required
                    value={manualPriceInput}
                    onChange={(e) => setManualPriceInput(e.target.value)}
                    disabled={epochPhase !== 'REVEAL_PHASE' || userMinerData?.revealed || isTxPending}
                    className="w-full bg-transparent text-xl font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] focus:outline-none disabled:opacity-50"
                    placeholder="2750.00"
                  />
                </div>

                <div className="quantum-input-field rounded-xl p-3.5">
                  <label className="block text-[11px] text-[#475569] dark:text-[#8D9BB3] mb-1">
                    Secret 32-Byte Salt (0x...)
                  </label>
                  <input
                    type="text"
                    required
                    value={manualSaltInput}
                    onChange={(e) => setManualSaltInput(e.target.value)}
                    disabled={epochPhase !== 'REVEAL_PHASE' || userMinerData?.revealed || isTxPending}
                    className="w-full bg-transparent text-xs font-mono-num text-[#0B1324] dark:text-[#F1F5FF] focus:outline-none disabled:opacity-50"
                    placeholder="0x..."
                  />
                </div>
              </div>

              {/* Live Cryptographic Hash Parity Verification */}
              {revealHashParity && !userMinerData?.revealed && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#050914]/75 text-[11px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#475569] dark:text-[#8D9BB3]">Commitment Hash Parity Check</span>
                    {revealHashParity.matches === true ? (
                      <QuantumStatusIndicator kind="ON-CHAIN" label="HASH MATCH VERIFIED" />
                    ) : revealHashParity.matches === false ? (
                      <QuantumStatusIndicator kind="SLASHED" label="HASH MISMATCH" />
                    ) : (
                      <span className="font-mono-num text-[#35D6E8]">HASH COMPUTED</span>
                    )}
                  </div>
                  <div className="font-mono-num text-[10px] text-[#475569] dark:text-[#8D9BB3] truncate">
                    {revealHashParity.computed}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={epochPhase !== 'REVEAL_PHASE' || userMinerData?.revealed || isTxPending}
                className="w-full min-h-[48px] py-3.5 px-4 bg-gradient-to-r from-[#3545FF] to-[#6F85FF] hover:brightness-110 shadow-[0_8px_28px_-10px_rgba(53,69,255,0.7)] disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:from-transparent disabled:to-transparent disabled:text-slate-500 dark:disabled:text-[#8FA3C2] disabled:border disabled:border-slate-300 dark:disabled:border-[#1B2945] disabled:cursor-not-allowed disabled:shadow-none text-white font-heading font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                {isTxPending ? <HBZIcon name="loader" size={16} spin /> : <HBZIcon name="unlock" size={16} />}
                <span>
                  {userMinerData?.revealed
                    ? 'Already Revealed'
                    : isTxPending
                    ? 'Transaction Pending...'
                    : epochPhase !== 'REVEAL_PHASE'
                    ? 'Awaiting Reveal Window'
                    : 'Submit On-Chain Reveal'}
                </span>
              </button>
            </form>
          )}

          {/* TAB 4: ATOMIC ORACLE SETTLEMENT & FAILSAFE */}
          {activeMiningTab === 'settlement' && (
            <div className="p-4 sm:p-6 space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#060B16]/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                    <OctagonalMotif size={14} variant="cyan" />
                    <HBZIcon name="settlement" size={16} className="text-[#34D399]" />
                    <span>Atomic Oracle Snapshot &amp; Settlement</span>
                  </span>
                  <QuantumStatusIndicator
                    kind={
                      epochPhase === 'READY_FOR_SETTLEMENT' || epochPhase === 'SETTLED'
                        ? 'ON-CHAIN'
                        : 'UNAVAILABLE'
                    }
                    label={
                      epochPhase === 'READY_FOR_SETTLEMENT'
                        ? 'SETTLE OPEN'
                        : epochPhase === 'SETTLED'
                        ? 'SETTLED'
                        : 'WAITING'
                    }
                  />
                </div>
                <p className="text-xs text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
                  Calling <code className="text-[#0369A1] dark:text-[#35D6E8]">settleQuantumEpoch()</code> executes Base Sequencer verification, captures the First Valid Chainlink round (<code>updatedAt &gt;= endTime</code> within 1h), burns 10% on non-reveals, allocates Top 10 + Fairness, and pays <strong className="text-[#047857] dark:text-[#34D399]">2% Keeper Reward</strong>.
                </p>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0A101D] border border-slate-200 dark:border-white/[0.06] text-[11px] space-y-1.5 text-[#334155] dark:text-[#B8C5D9]">
                  <div className="flex flex-wrap justify-between gap-1">
                    <span>On-Chain Sequencer Check (<code>isSequencerReady()</code>):</span>
                    <span
                      className={`font-mono-num font-semibold ${
                        sequencerReadyOnChain === true || chainlinkData?.sequencerGracePassed
                          ? 'text-[#047857] dark:text-[#34D399]'
                          : sequencerReadyOnChain === false || chainlinkData?.sequencerUp === false
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {sequencerReadyOnChain === true
                        ? 'READY (Sequencer UP & Grace > 1h)'
                        : sequencerReadyOnChain === false
                        ? 'BLOCKED (Down or Grace < 1h)'
                        : chainlinkData?.sequencerAddress === '0x0000000000000000000000000000000000000000'
                        ? 'Testnet / Unconfigured'
                        : chainlinkData?.sequencerGracePassed
                        ? 'UP & Grace Passed (>1h)'
                        : chainlinkData?.sequencerUp === true
                        ? 'UP (Grace Active <1h)'
                        : chainlinkData?.sequencerUp === false
                        ? 'DOWN (Settlement Blocked)'
                        : 'Checking...'}
                    </span>
                  </div>

                  {epochSnapshotPreview && (
                    <div className="flex flex-wrap justify-between gap-1">
                      <span>Snapshot Preview (<code>previewEpochSnapshotStatus</code>):</span>
                      <span
                        className={`font-mono-num font-semibold ${
                          epochSnapshotPreview.status === 0
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : epochSnapshotPreview.status === 1
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#475569] dark:text-[#8D9BB3]'
                        }`}
                      >
                        {epochSnapshotPreview.status === 0
                          ? `FOUND · Round #${epochSnapshotPreview.roundId.toString()} (${formatScaledPriceToUsd(epochSnapshotPreview.normalizedPrice)})`
                          : epochSnapshotPreview.status === 1
                          ? 'DEFINITIVELY NOT FOUND (Expired Window)'
                          : 'UNKNOWN (Pending / >100 Rounds / Unprovable)'}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap justify-between gap-1">
                    <span>Keeper Incentive (KEEPER_REWARD_BPS):</span>
                    <span className="text-[#047857] dark:text-[#34D399] font-mono-num font-semibold">2.00% (200 BPS)</span>
                  </div>
                </div>

                {/* Optional Hint Round ID Override */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowHintInput((v) => !v)}
                    className="text-[11px] font-mono-num text-[#0369A1] dark:text-[#35D6E8] hover:underline flex items-center gap-1"
                  >
                    <HBZIcon name="settings" size={12} />
                    <span>{showHintInput ? 'Hide uint80 Hint Round ID' : 'Advanced: Supply O(1) Hint Round ID (uint80)'}</span>
                  </button>
                  {showHintInput && (
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0A101D] border border-sky-300 dark:border-[#35D6E8]/25 space-y-1.5">
                      <label className="block text-[10px] text-[#475569] dark:text-[#8D9BB3] font-mono-num">
                        Optional Chainlink Proxy Round ID (for &gt;100 rounds lookback via WithHint)
                      </label>
                      <input
                        type="text"
                        value={hintRoundInput}
                        onChange={(e) => setHintRoundInput(e.target.value)}
                        placeholder="e.g. 18446744073709556815"
                        className="quantum-input-field w-full px-3 py-1.5 rounded-md text-xs font-mono-num text-[#0B1324] dark:text-[#F1F5FF]"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => settleQuantumEpoch(parsedHintRoundId)}
                  disabled={epochPhase !== 'READY_FOR_SETTLEMENT' || isTxPending}
                  className="w-full min-h-[46px] py-3 px-4 bg-gradient-to-r from-[#0284C7] to-[#059669] dark:from-[#35D6E8] dark:to-[#34D399] hover:brightness-110 shadow-[0_8px_28px_-10px_rgba(53,214,232,0.7)] disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:from-transparent disabled:to-transparent disabled:text-slate-500 dark:disabled:text-[#8FA3C2] disabled:border disabled:border-slate-300 dark:disabled:border-[#1B2945] disabled:cursor-not-allowed disabled:shadow-none text-white dark:text-[#050B18] font-heading font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                >
                  {isTxPending ? <HBZIcon name="loader" size={15} spin /> : <HBZIcon name="settlement" size={14} showAccent={false} />}
                  <span>
                    {isTxPending
                      ? 'Transaction Pending...'
                      : epochPhase === 'READY_FOR_SETTLEMENT'
                      ? parsedHintRoundId
                        ? 'Call settleQuantumEpochWithHint() (+2% Keeper)'
                        : 'Call settleQuantumEpoch() (+2% Keeper Reward)'
                      : epochPhase === 'COMMIT_PHASE' || epochPhase === 'REVEAL_PHASE'
                      ? 'Awaiting endTime Countdown'
                      : 'Settlement Window Closed'}
                  </span>
                </button>
              </div>

              <div className="p-4 rounded-xl border border-[#FBBF24]/25 bg-white dark:bg-[#050B18]/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                    <OctagonalMotif size={14} variant="gold" />
                    <HBZIcon name="radio" size={16} className="text-[#FBBF24]" />
                    <span>Oracle Failure Failsafe &amp; Escape Hatch</span>
                  </span>
                  <QuantumStatusIndicator
                    kind={epochPhase === 'CANCELLABLE' ? 'DEMO' : 'UNAVAILABLE'}
                    label={epochPhase === 'CANCELLABLE' ? 'CANCELLABLE' : 'FAILSAFE GUARDED'}
                    className="text-[10px]"
                  />
                </div>
                <p className="text-xs text-[#334155] dark:text-[#B8C7DE] leading-relaxed">
                  After <code>endTime + 6 hours</code>, anyone can call{' '}
                  <code className="text-[#FBBF24]">cancelEpochAfterOracleFailure()</code> when snapshot status is <code>DEFINITIVELY_NOT_FOUND</code>. If oracle state stays <code>UNKNOWN</code> past <strong>3 days</strong> (<code>EMERGENCY_DELAY</code>),{' '}
                  <code className="text-[#FB7185]">emergencyCancelStuckEpoch()</code> unlocks 100% principal refund.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cancelEpochAfterOracleFailure(parsedHintRoundId)}
                    disabled={epochPhase !== 'CANCELLABLE' || isTxPending}
                    className="w-full min-h-[44px] py-2.5 px-3 bg-[#D97706] hover:bg-[#B45309] dark:bg-[#FBBF24] dark:hover:bg-[#FCD34D] disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:text-slate-500 dark:disabled:text-[#8FA3C2] disabled:border disabled:border-slate-300 dark:disabled:border-[#1B2945] disabled:cursor-not-allowed text-white dark:text-[#050B18] font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    {isTxPending ? <HBZIcon name="loader" size={14} spin /> : <HBZIcon name="radio" size={14} />}
                    <span>
                      {isTxPending
                        ? 'Pending...'
                        : epochPhase === 'CANCELLABLE'
                        ? parsedHintRoundId
                          ? 'Cancel With Hint'
                          : 'Cancel Stalled Epoch (6h)'
                        : epochPhase === 'AWAITING_CANCELLATION_GRACE' ? (
                          <LiveEpochCountdown
                            epochData={epochData}
                            epochPhase={epochPhase}
                            prefix="Unlocks in "
                          />
                        ) : (
                          '6h Grace Failsafe'
                        )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => emergencyCancelStuckEpoch()}
                    disabled={!emergencyDelayElapsed || isTxPending || epochPhase === 'SETTLED' || epochPhase === 'CANCELLED'}
                    className="w-full min-h-[44px] py-2.5 px-3 bg-[#BE123C]/10 dark:bg-[#FB7185]/15 hover:bg-[#BE123C]/20 dark:hover:bg-[#FB7185]/25 border border-[#BE123C]/30 dark:border-[#FB7185]/40 disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:border-slate-300 dark:disabled:border-[#1B2945] disabled:text-slate-500 dark:disabled:text-[#8FA3C2] disabled:cursor-not-allowed text-[#BE123C] dark:text-[#FB7185] font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
                  >
                    {isTxPending ? <HBZIcon name="loader" size={14} spin /> : <HBZIcon name="alert-triangle" size={14} />}
                    <span>
                      {emergencyDelayElapsed ? 'Emergency Escape (3d)' : 'Escape Hatch (3d Delay)'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT 5 COLS: Position, Corridor & Proof Inspector */}
        <div className="lg:col-span-5 space-y-4">
          {/* Your Epoch Position (Hairline-Divided Matrix) */}
          <QuantumPanel className="overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2">
              <h3 className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cyan" />
                <span>Your Epoch #{currentEpoch.toString()} Position</span>
              </h3>
              <QuantumStatusIndicator
                kind={
                  userMinerData?.revealed
                    ? 'ON-CHAIN'
                    : userMinerData?.committed
                    ? 'OFF-CHAIN SERVICE'
                    : 'UNAVAILABLE'
                }
                label={
                  userMinerData?.revealed
                    ? 'REVEALED'
                    : userMinerData?.committed
                    ? 'COMMITTED'
                    : 'NO POSITION'
                }
              />
            </div>

            <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-white/[0.08] text-xs">
              <div className="p-4">
                <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block">Locked Stake</span>
                <span className="font-mono-num font-bold text-sm sm:text-base text-[#0B1324] dark:text-[#F1F5FF] mt-0.5 inline-flex items-center gap-1.5 flex-wrap">
                  <span>
                    {userMinerData?.committed
                      ? (Number(userMinerData.stake) / 1e18).toLocaleString()
                      : '0'}
                  </span>
                  <HBZWithLogo size="2xs" energized />
                </span>
              </div>
              <div className="p-4">
                <span className="text-[10px] text-[#475569] dark:text-[#8D9BB3] block">Predicted Price</span>
                <span className="font-mono-num font-bold text-sm sm:text-base text-[#0369A1] dark:text-[#35D6E8] mt-0.5 block">
                  {localCommitment
                    ? `$${localCommitment.predictedPriceUsd}`
                    : userMinerData?.revealed
                    ? userPredictionFormatted
                    : '—'}
                </span>
              </div>
            </div>

            {epochData?.statusCalculated && (
              <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between text-xs bg-white dark:bg-[#050914]/55">
                <span className="text-[#475569] dark:text-[#8D9BB3]">
                  Status:{' '}
                  <strong className={userEligible ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B45309] dark:text-[#FBBF24]'}>
                    {userEligible ? 'Eligible (≤ 2%)' : 'Fairness Share'}
                  </strong>
                </span>
                <button
                  onClick={onNavigateToRewards}
                  className="text-[#047857] dark:text-[#34D399] font-semibold hover:underline flex items-center gap-1 min-h-[32px]"
                >
                  <span>Claim Rewards</span>
                  <HBZIcon name="arrow-right" size={14} />
                </button>
              </div>
            )}
          </QuantumPanel>

          {/* Oracle Reference & Tolerance Corridor */}
          <QuantumPanel className="overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs">
              <span className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
                <OctagonalMotif size={13} variant="cobalt" />
                <HBZIcon name="oracle" size={16} className="text-[#3730A3] dark:text-[#6F85FF]" />
                <span>Oracle Tolerance Corridor</span>
              </span>
              <span className="text-[10px] font-mono-num text-[#047857] dark:text-[#34D399]">±2.00% Band</span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/[0.07] text-xs">
              <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-1 text-[#475569] dark:text-[#8D9BB3]">
                <span className="flex items-center gap-1.5">
                  <span>Chainlink ETH/USD</span>
                  <span aria-hidden="true">·</span>
                  <QuantumStatusIndicator
                    kind={
                      chainlinkData
                        ? chainlinkData.status === 'verified'
                          ? 'ON-CHAIN'
                          : 'STALE'
                        : 'UNAVAILABLE'
                    }
                    label={
                      chainlinkData
                        ? chainlinkData.status === 'verified'
                          ? 'ON-CHAIN'
                          : 'STALE'
                        : 'UNAVAILABLE'
                    }
                    className="text-[10px]"
                  />
                </span>
                <span className="font-mono-num font-semibold text-[#3730A3] dark:text-[#6F85FF]">
                  {chainlinkUsd !== null
                    ? `$${chainlinkUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : 'UNAVAILABLE'}
                </span>
              </div>
              <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-1 text-[#475569] dark:text-[#8D9BB3]">
                <span className="flex items-center gap-1.5">
                  <span>Off-Chain Spot</span>
                  <span aria-hidden="true">·</span>
                  <QuantumStatusIndicator
                    kind={spotUsd !== null ? 'OFF-CHAIN SERVICE' : 'UNAVAILABLE'}
                    className="text-[10px]"
                  />
                </span>
                <span className="font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                  {spotUsd !== null
                    ? `$${spotUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : 'UNAVAILABLE'}
                </span>
              </div>
              <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-1 text-[#475569] dark:text-[#8D9BB3]">
                <span>Eligible Target Range:</span>
                <span className="font-mono-num font-semibold text-[#047857] dark:text-[#34D399]">
                  {corridorLower && corridorUpper ? `$${corridorLower} – $${corridorUpper}` : 'UNAVAILABLE'}
                </span>
              </div>
            </div>

            {/* Interactive Corridor & Tolerance Gauge (-3% to +3%, ±2.00% Eligible Zone) */}
            <div className="p-4 sm:px-5 border-t border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#050914]/55">
              {(() => {
                const parsedPrediction = Number(predictedPriceInput);
                const hasValidRef = corridorReference !== null && corridorReference > 0;
                const hasValidInput = Number.isFinite(parsedPrediction) && parsedPrediction > 0;

                if (!hasValidRef) {
                  return (
                    <div className="text-[11px] text-[#475569] dark:text-[#8D9BB3]">
                      Corridor gauge awaits a valid Chainlink or Spot reference price.
                    </div>
                  );
                }

                const pctDiff = hasValidInput
                  ? ((parsedPrediction - corridorReference) / corridorReference) * 100
                  : 0;
                const bpsDiff = Math.round(pctDiff * 100);
                const usdDiff = hasValidInput ? parsedPrediction - corridorReference : 0;
                const withinBand = Math.abs(bpsDiff) <= 200;
                const pointerLeftPct = Math.min(97, Math.max(3, ((pctDiff + 3) / 6) * 100));

                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#475569] dark:text-[#8D9BB3]">
                        Input vs {chainlinkUsd !== null ? 'Chainlink' : 'Spot Ref'}
                      </span>
                      {hasValidInput ? (
                        <span
                          className={`font-mono-num font-semibold ${
                            withinBand ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          {usdDiff >= 0 ? '+' : '-'}${Math.abs(usdDiff).toFixed(2)} ({bpsDiff >= 0 ? '+' : ''}
                          {bpsDiff} BPS)
                        </span>
                      ) : (
                        <span className="text-[#475569] dark:text-[#8D9BB3] font-mono-num">Enter price</span>
                      )}
                    </div>

                    {/* Visual Scale Track (-3% to +3%) */}
                    <div className="relative h-6 flex items-center">
                      <div className="relative w-full h-2 rounded-full bg-slate-100 dark:bg-[#0A1020] border border-slate-200 dark:border-white/10 overflow-hidden">
                        <div
                          className="absolute inset-y-0 bg-emerald-500/20 dark:bg-[#34D399]/20 border-x border-emerald-500/50 dark:border-[#34D399]/50"
                          style={{ left: '16.67%', right: '16.67%' }}
                        />
                        <div className="absolute inset-y-0 left-1/2 w-px bg-slate-400 dark:bg-white/40 -translate-x-1/2" />
                      </div>

                      {hasValidInput && (
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#050914] transition-all duration-150 ${
                            withinBand
                              ? 'bg-[#0284C7] dark:bg-[#35D6E8] shadow-[0_0_10px_rgba(2,132,199,0.55)] dark:shadow-[0_0_10px_rgba(53,214,232,0.75)]'
                              : 'bg-[#D97706] dark:bg-[#FBBF24] shadow-[0_0_10px_rgba(217,119,6,0.55)] dark:shadow-[0_0_10px_rgba(251,191,36,0.75)]'
                          }`}
                          style={{ left: `${pointerLeftPct}%` }}
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#475569] dark:text-[#8D9BB3]">
                      <span>-3%</span>
                      <span className="text-[#047857] dark:text-[#34D399]">-2%</span>
                      <span className="text-[#0B1324] dark:text-[#F1F5FF]">Ref</span>
                      <span className="text-[#047857] dark:text-[#34D399]">+2%</span>
                      <span>+3%</span>
                    </div>

                    {hasValidInput && (
                      <div className="pt-1.5 border-t border-slate-200 dark:border-white/[0.06] flex items-center justify-between text-[10px] font-mono-num">
                        <span className="text-[#475569] dark:text-[#8D9BB3]">Eligibility Projection:</span>
                        <span
                          className={`font-mono-num font-semibold ${
                            withinBand ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          {withinBand ? 'ELIGIBLE TOP-10 BAND' : 'OUTSIDE ±2% (FAIRNESS ONLY)'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </QuantumPanel>

          {/* Cryptographic Proof & Vault Card */}
          <QuantumPanel className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-heading font-semibold text-xs text-[#0369A1] dark:text-[#35D6E8] uppercase tracking-wider flex items-center gap-1.5">
                <OctagonalMotif size={12} variant="cyan" />
                <HBZIcon name="vault" size={14} />
                <span>Commitment Hash Preview</span>
              </span>
              <button
                type="button"
                onClick={onOpenVault}
                className="text-[11px] text-[#0369A1] dark:text-[#35D6E8] hover:underline min-h-[28px] px-1"
              >
                Salt Vault →
              </button>
            </div>

            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#050914]/85 border border-slate-200 dark:border-white/[0.07] flex items-center justify-between gap-2">
              <span className="font-mono-num text-[11px] text-[#047857] dark:text-[#34D399] truncate">
                {estimatedCommitmentHash || 'Enter valid price to preview hash'}
              </span>
              {estimatedCommitmentHash && (
                <button
                  type="button"
                  onClick={handleCopyHash}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md text-[#475569] hover:text-[#0B1324] hover:bg-slate-200/70 dark:text-[#8D9BB3] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.05] shrink-0"
                  title="Copy hash"
                  aria-label="Copy commitment hash"
                >
                  {copiedHash ? (
                    <HBZIcon name="check" size={14} className="text-[#047857] dark:text-[#34D399]" />
                  ) : (
                    <HBZIcon name="copy" size={14} />
                  )}
                </button>
              )}
            </div>

            <div className="text-[11px] text-[#475569] dark:text-[#8D9BB3] font-mono-num break-all">
              keccak256(abi.encode(contract, chainId, epoch, miner, price, salt))
            </div>
          </QuantumPanel>
        </div>
      </div>

      {/* Pre-Transaction Confirmation Modal */}
      {confirmModal?.open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={confirmModal.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4"
        >
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto quantum-vault-surface rounded-2xl p-4 sm:p-6 text-[#0B1324] dark:text-[#F1F5FF] space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
              <OctagonalMotif size={16} variant="magenta" />
              <HBZIcon
                name={confirmModal.type === 'commit' ? 'lock' : 'unlock'}
                size={20}
                className="text-[#0369A1] dark:text-[#35D6E8] shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-heading font-bold text-base text-[#0B1324] dark:text-[#F1F5FF]">
                  {confirmModal.title}
                </h3>
                <span className="text-xs text-[#475569] dark:text-[#8D9BB3]">
                  Review transaction parameters before signing
                </span>
              </div>
            </div>

            <QuantumChamber className="p-3.5 space-y-2 text-xs">
              {confirmModal.details.map((d, i) => (
                <div key={i} className="flex justify-between items-baseline gap-2 min-w-0">
                  <span className="text-[#475569] dark:text-[#8D9BB3] shrink-0">{d.label}:</span>
                  <span className="font-mono-num text-[#0B1324] dark:text-[#F1F5FF] text-right truncate min-w-0 inline-flex items-center gap-1 justify-end">
                    {d.label === 'Locked Stake' && d.value.endsWith(' HBZ') ? (
                      <>
                        <span>{d.value.replace(/\s*HBZ$/, '')}</span>
                        <HBZWithLogo size="2xs" energized />
                      </>
                    ) : (
                      d.value
                    )}
                  </span>
                </div>
              ))}
            </QuantumChamber>

            <div className="p-3 bg-amber-50 dark:bg-[#050914] rounded-xl border border-amber-300 dark:border-[#FBBF24]/30 text-[11px] text-[#92400E] dark:text-[#FBBF24] flex items-start gap-2">
              <HBZIcon name="shield" size={16} className="mt-0.5 shrink-0" />
              <span>
                {confirmModal.type === 'commit'
                  ? 'Commitment locks your stake until settlement. Your 32-byte salt is automatically saved in your local browser vault.'
                  : 'Reveal verifies your predicted price and salt against your on-chain commitment hash.'}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#1B2945] text-xs text-[#475569] hover:text-[#0B1324] hover:bg-slate-100 dark:text-[#8FA3C2] dark:hover:text-[#F1F5FF] dark:hover:bg-[#101B33] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => confirmModal.onConfirm()}
                className="min-h-[44px] px-5 py-2.5 bg-gradient-to-r from-[#E81CFF] via-[#3545FF] to-[#35D6E8] hover:brightness-110 text-white font-heading font-bold text-xs rounded-xl transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] flex items-center gap-2 shadow-[0_8px_24px_-8px_rgba(232,28,255,0.55)]"
              >
                <span>Confirm &amp; Sign</span>
                <HBZIcon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
