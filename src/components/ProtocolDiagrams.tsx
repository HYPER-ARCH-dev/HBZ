import { type ReactNode, useId, useState } from 'react';
import { BaseNetworkIcon, EthereumNetworkIcon, HBZ_BRAND_LOGO_SRC } from './icons';
import {
  EmissionDecayHologram,
  HBZCorePedestal,
  HBZTokenCoin,
  HBZTokenCoinStack,
  MinerAgentNodeHardware,
  MiningReserveVault3D,
} from './HBZTokenCoin';
import { OctagonalMotif, useReducedMotionPref } from './QuantumUI';

import protocolArchImg from '../assets/images/hbz_protocol_arch_ultra_1796821808236.jpg';
import commitRevealImg from '../assets/images/hbz_commit_reveal_base_eth_1796821408206.jpg';
import oracleFirstRoundImg from '../assets/images/hbz_oracle_round_ultra_1796821809900.jpg';
import rewardDistImg from '../assets/images/hbz_reward_dist_ultra_1796821810515.jpg';
import docsSettlementImg from '../assets/images/hbz_docs_settlement_ultra_1796821811647.jpg';
import docsSaltVaultImg from '../assets/images/hbz_docs_salt_vault_tech_1796892788835.jpg';
import docsContractKernelImg from '../assets/images/hbz_docs_contract_kernel_tech_1796892789051.jpg';
import docsEpochStateMachineImg from '../assets/images/hbz_docs_epoch_statemachine_tech_1796892790310.jpg';

// =========================================================================
// CLEAN 3D ARTWORK SHOWCASE (FRAMELESS GALLERY PRESENTATION)
// =========================================================================

interface HolographicFrameProps {
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  overlay?: ReactNode;
}

function HolographicArtworkFrame({
  src,
  alt,
  caption,
  aspectClass = 'aspect-[16/10] sm:aspect-[16/9]',
  overlay,
}: HolographicFrameProps) {
  const [imgError, setImgError] = useState(false);
  const reducedMotion = useReducedMotionPref();

  return (
    <figure className="space-y-2.5">
      <div className="group relative rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#0B1222] ring-1 ring-slate-900/[0.08] dark:ring-white/[0.09] shadow-[0_20px_50px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_-22px_rgba(2,132,199,0.20)]">
        <div className={`relative w-full ${aspectClass} overflow-hidden`}>
          {!imgError ? (
            <>
              <img
                src={src}
                alt={alt}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className={`w-full h-full object-cover object-center select-none dark:brightness-[0.95] dark:contrast-[1.03] ${
                  reducedMotion ? '' : 'transition-transform duration-700 ease-out group-hover:scale-[1.012]'
                }`}
                loading="lazy"
              />
              {!reducedMotion && overlay}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-[#0B1222]">
              <OctagonalMotif size={32} variant="cyan" />
              <span className="mt-3 font-heading font-semibold text-xs text-[#475569] dark:text-[#B8C5D9]">
                {alt}
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_0_38px_rgba(5,9,20,0.34)]"
          />
        </div>
      </div>
      {caption && (
        <figcaption className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-relaxed px-0.5">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

// =========================================================================
// SUBTLE AMBIENT STUDIO SPOTLIGHTS (ZERO FLAT SVG POLYGONS / LINES)
// =========================================================================

function ArchitectureSpotlightOverlay({
  activeSubsystem = 'all',
}: {
  activeSubsystem?: ArchitectureSubsystem;
}) {
  if (activeSubsystem === 'all') return null;

  const focusMap: Record<Exclude<ArchitectureSubsystem, 'all'>, { x: string; y: string; tint: string }> = {
    miner: { x: '24%', y: '28%', tint: 'rgba(232, 28, 255, 0.24)' },
    contract: { x: '50%', y: '50%', tint: 'rgba(53, 214, 232, 0.24)' },
    oracle: { x: '76%', y: '28%', tint: 'rgba(53, 214, 232, 0.24)' },
    reserve: { x: '25%', y: '74%', tint: 'rgba(56, 189, 248, 0.24)' },
    settlement: { x: '75%', y: '72%', tint: 'rgba(52, 211, 153, 0.24)' },
  };
  const spot = focusMap[activeSubsystem];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      style={{
        background: `radial-gradient(circle 28% at ${spot.x} ${spot.y}, ${spot.tint} 0%, rgba(5, 9, 20, 0.36) 72%)`,
      }}
    />
  );
}

function CommitRevealSpotlightOverlay({ selectedPhase = 1 }: { selectedPhase?: number }) {
  const focus =
    selectedPhase === 1
      ? { x: '32%', y: '54%', tint: 'rgba(232, 28, 255, 0.20)' }
      : selectedPhase === 2
      ? { x: '74%', y: '44%', tint: 'rgba(53, 214, 232, 0.22)' }
      : { x: '52%', y: '48%', tint: 'rgba(52, 211, 153, 0.18)' };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      style={{
        background: `radial-gradient(circle 34% at ${focus.x} ${focus.y}, ${focus.tint} 0%, rgba(5, 9, 20, 0.20) 78%)`,
      }}
    />
  );
}

function OracleSpotlightOverlay({
  resolutionMode = 'standard',
}: {
  resolutionMode?: 'standard' | 'hint';
}) {
  if (resolutionMode !== 'hint') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      style={{
        background:
          'radial-gradient(circle 26% at 64% 50%, rgba(232, 28, 255, 0.22) 0%, rgba(5, 9, 20, 0.28) 76%)',
      }}
    />
  );
}

function RewardSpotlightOverlay({
  eligibleCountTier = 'full',
}: {
  eligibleCountTier?: 'full' | 'deferred';
}) {
  if (eligibleCountTier !== 'deferred') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      style={{
        background:
          'radial-gradient(circle 30% at 68% 58%, rgba(15, 23, 42, 0.44) 0%, transparent 72%)',
      }}
    />
  );
}

// =========================================================================
// 1. PROTOCOL ARCHITECTURE (3D Holographic System Composition)
// =========================================================================

export type ArchitectureSubsystem = 'all' | 'miner' | 'contract' | 'oracle' | 'settlement' | 'reserve';

export function ProtocolArchitectureDiagram() {
  const [activeSubsystem, setActiveSubsystem] = useState<ArchitectureSubsystem>('all');

  const subsystemDetails: Record<
    ArchitectureSubsystem,
    { title: string; role: string; spec: string; summary: string }
  > = {
    all: {
      title: 'Complete Five-Node System Architecture',
      role: 'End-to-End Deterministic Coordination',
      spec: 'MAX_SUPPLY = 100,000,000 HBZ · MINING_RESERVE = 96,000,000 HBZ',
      summary:
        'Miner terminals seal commitments via Keccak-256, Chainlink ETH/USD AggregatorV3 & Base Sequencer Uptime Feed anchor finality after epoch.endTime, permissionless keepers execute atomic settlement, and dynamic minting preserves unallocated reserve.',
    },
    miner: {
      title: 'Miner Client & Local Salt Vault',
      role: 'Cryptographic Commit, Reveal & Claim',
      spec: 'commitPrediction() · addStake() · revealPrediction() · claimMiningReward()',
      summary:
        'Miners lock 1,000 to 50,000 HBZ (max 100 miners per epoch) alongside a salted commitment hash. Secret salts remain isolated locally in browser AES-GCM-256 storage until Phase 2 reveal.',
    },
    contract: {
      title: 'QuantumHeisenbergToken (HBZ Core)',
      role: 'Immutable On-Chain Settlement & Accounting Kernel',
      spec: 'Solidity ^0.8.24 · ERC20Permit · Ownable · ReentrancyGuard',
      summary:
        'Enforces phase timing boundaries, verifies abi.encode hash parity across chainId and epochId, computes 2.00% accuracy eligibility, and enforces exact solvency invariants before releasing funds.',
    },
    oracle: {
      title: 'Chainlink AggregatorV3 & Base Sequencer Feed',
      role: 'First Valid Round & L2 Liveness Gatekeeper',
      spec: 'priceFeed (8 -> 18 dec) · sequencerUptimeFeed (1h Grace)',
      summary:
        'Verifies Base Sequencer is healthy (answer == 0) beyond SEQUENCER_GRACE_PERIOD (1 hour) and resolves the earliest Chainlink round with updatedAt >= endTime within the 1-hour SNAPSHOT_WINDOW.',
    },
    settlement: {
      title: 'Permissionless Keeper Settlement Engine',
      role: 'Lookback & O(1) Hint-Verified Finalization',
      spec: 'settleQuantumEpoch() · settleQuantumEpochWithHint(uint80)',
      summary:
        'Any address may finalize a completed epoch, burning 10.00% non-reveal stakes, minting strict liabilities, and receiving KEEPER_REWARD_BPS = 200 (2.00%) directly upon execution.',
    },
    reserve: {
      title: 'Solvency Guard & Adaptive Emission Reserve',
      role: 'Zero-Dilution Accounting & Unminted Conservation',
      spec: 'balanceOf(this) >= totalLockedStake + totalRewardLiability',
      summary:
        'Only tokens strictly earned by eligible miners and the keeper are minted. Deferred Top 4–10 pools and empty Fairness pools remain unminted inside the 96M mining reserve.',
    },
  };

  const current = subsystemDetails[activeSubsystem];

  return (
    <div className="space-y-4">
      {/* 3D Holographic Architecture Visual */}
      <HolographicArtworkFrame
        src={protocolArchImg}
        alt="3D Holographic HBZ Protocol Architecture featuring the embedded HBZ Core on a Base L2 hardware substrate, connected to Miner Terminal, Chainlink ETH/USD Oracle Prism with Ethereum diamond crystal, Settlement Turbine, and Reserve Vault"
        caption="Central HBZ Core running on Base L2, coordinating Miner Commit–Reveal terminals, Chainlink ETH/USD AggregatorV3 & Base Sequencer verification, Keeper settlement, and 96M Mining Reserve accounting."
        overlay={<ArchitectureSpotlightOverlay activeSubsystem={activeSubsystem} />}
      />

      {/* Interactive Component Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 dark:text-slate-400 mr-1 text-[11px] font-medium">
            Inspect Node:
          </span>
          {[
            { id: 'all', label: 'All Nodes' },
            { id: 'miner', label: 'Miner Client' },
            { id: 'contract', label: 'HBZ Core' },
            { id: 'oracle', label: 'Chainlink Oracle' },
            { id: 'settlement', label: 'Keeper Settlement' },
            { id: 'reserve', label: 'Reserve Accounting' },
          ].map((item) => {
            const isActive = activeSubsystem === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSubsystem(item.id as ArchitectureSubsystem)}
                className={`px-3 py-1.5 rounded-lg transition-colors font-medium text-xs sm:whitespace-nowrap shrink-0 min-h-[36px] ${
                  isActive
                    ? 'bg-[#0284C7] text-white dark:bg-[#35D6E8] dark:text-[#050914] font-semibold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80 dark:text-[#9AA8C0] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.06]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="inline-flex items-center gap-2 text-xs font-mono-num text-[#475569] dark:text-[#8D9BB3]">
          <span className="inline-flex items-center gap-1">
            <BaseNetworkIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Base L2</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <EthereumNetworkIcon className="w-3.5 h-3.5 shrink-0" />
            <span>ETH/USD</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>QuantumHeisenbergToken.sol</span>
        </span>
      </div>

      {/* Focused Subsystem Specification (Unboxed Hairline Typography) */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.08] space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-heading font-bold text-sm sm:text-base text-[#0B1324] dark:text-[#F1F5FF] flex items-center gap-2">
              <OctagonalMotif size={12} variant="cyan" />
              <span>{current.title}</span>
            </h4>
            <p className="text-xs text-[#475569] dark:text-[#8D9BB3] mt-0.5">{current.role}</p>
          </div>
          <code className="text-[11px] font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8] overflow-x-auto">
            {current.spec}
          </code>
        </div>
        <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
          {current.summary}
        </p>
      </div>
    </div>
  );
}

// =========================================================================
// 2. COMMIT–REVEAL LIFECYCLE (Cinematic Two-Stage Visual & Phase Matrix)
// =========================================================================

export function CommitRevealLifecycleDiagram() {
  const [selectedPhase, setSelectedPhase] = useState<number>(1);

  const phaseDetails = [
    {
      id: 1,
      shortLabel: '1. Commit Window',
      title: 'Phase 1: Sealed Prediction Commitment',
      timeRange: 'startTime to commitEndTime (0 to T/2)',
      duration: '50% of Epoch Duration',
      action: 'commitPrediction(bytes32 commitment, uint256 stakeAmount) & addStake(uint256)',
      bullets: [
        'Stake range bounded strictly between MIN_STAKE_PER_MINER (1,000 HBZ) and MAX_STAKE_PER_MINER (50,000 HBZ).',
        'Epoch participation bounded at MAX_MINERS_PER_EPOCH = 100 miners for deterministic settlement gas.',
        'Stores abi.encode Keccak-256 hash without leaking price coordinates to mempool observers.',
        'addStake() allows topping up stake before commitEndTime without altering the commitment hash.',
      ],
    },
    {
      id: 2,
      shortLabel: '2. Reveal Window',
      title: 'Phase 2: Salt Disclosure & Verification',
      timeRange: 'commitEndTime to endTime (T/2 to T)',
      duration: '50% of Epoch Duration',
      action: 'revealPrediction(uint256 predictedPrice, bytes32 salt)',
      bullets: [
        'Miners submit 18-decimal predictedPrice (1..1e30) and 32-byte salt stored in their local Salt Vault.',
        'Contract asserts keccak256(abi.encode(this, chainid, currentEpoch, sender, price, salt)) == commitment.',
        'Unrevealed participants lose NON_REVEAL_PENALTY_BPS = 1,000 (10.00% of stake) at settlement.',
        'Slashed non-reveal stake is immediately burned via _burn(address(this), totalSlashed).',
      ],
    },
    {
      id: 3,
      shortLabel: '3. Settlement Window',
      title: 'Phase 3: First Valid Round Settlement',
      timeRange: 'endTime to endTime + SNAPSHOT_WINDOW (1 Hour)',
      duration: '3,600s Snapshot Window',
      action: 'settleQuantumEpoch() / settleQuantumEpochWithHint(uint80 hintRoundId)',
      bullets: [
        'Requires Sequencer uptime feed healthy (answer == 0) beyond SEQUENCER_GRACE_PERIOD (1 hour).',
        'Captures earliest Chainlink round where updatedAt >= endTime within the 1-hour snapshot window.',
        'Evaluates eligibility: |prediction - actualPrice| * 10,000 <= actualPrice * 200 (2.00% linear bound).',
        'Mints exact owed rewards (2% Keeper, 1% Fairness, 97% Main Pool) and starts currentEpoch + 1.',
      ],
    },
    {
      id: 4,
      shortLabel: '4. Oracle Cancel (6h)',
      title: 'Failsafe: Oracle Failure Cancellation',
      timeRange: 'endTime + ORACLE_FAILURE_GRACE (6 Hours)',
      duration: 'After 21,600s Grace',
      action: 'cancelEpochAfterOracleFailure() / cancelEpochAfterOracleFailureWithHint(uint80)',
      bullets: [
        'Permitted ONLY when oracle lookup resolves strictly to SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND.',
        'FOUND or UNKNOWN status (oracle outage or unprovable phase boundary) strictly reverts EpochNotCancellable().',
        'Cancels the epoch cleanly with zero minting and zero non-reveal slashing.',
        'Unlocks 100% of principal stakes via claimMiningReward(epochId).',
      ],
    },
    {
      id: 5,
      shortLabel: '5. Emergency Hatch (3d)',
      title: 'Escape Hatch: Permissionless Principal Rescue',
      timeRange: 'endTime + EMERGENCY_DELAY (3 Days)',
      duration: 'After 259,200s Delay',
      action: 'emergencyCancelStuckEpoch()',
      bullets: [
        'Callable by any address after 3 full days post-endTime if snapshot stays non-FOUND or sequencer stays down.',
        'Prevents permanent stake lockup even if Chainlink phase history becomes permanently unprovable (UNKNOWN).',
        'Reverts if a valid snapshot is FOUND and Sequencer is healthy (must settle normally instead).',
        'Emits EpochCancelled & EpochEmergencyCancelled and unlocks 100% stake recovery.',
      ],
    },
  ];

  const current = phaseDetails.find((p) => p.id === selectedPhase) || phaseDetails[0];

  return (
    <div className="space-y-4">
      {/* 3D Commit-Reveal Render */}
      <HolographicArtworkFrame
        src={commitRevealImg}
        alt="Cinematic 3D visualization of the Base L2 sealed obsidian commit vault housing an Ethereum ETH/USD prediction crystal, transitioning into an unlocked prismatic chamber displaying the embedded HBZ hologram"
        caption="Sealed cryptographic ETH/USD commitments on Base L2 in Phase 1 (0 to T/2) transition to verifiable price-and-salt disclosure in Phase 2 (T/2 to T), protected by 1-hour settlement and multi-tier failsafes."
        overlay={<CommitRevealSpotlightOverlay selectedPhase={selectedPhase} />}
      />

      {/* Phase Selector */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200/80 dark:border-white/[0.08] pb-2.5">
        {phaseDetails.map((phase) => {
          const isActive = selectedPhase === phase.id;
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => setSelectedPhase(phase.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors sm:whitespace-nowrap shrink-0 min-h-[36px] ${
                isActive
                  ? 'bg-[#A21CAF] text-white dark:bg-[#E81CFF] dark:text-[#050914] font-semibold'
                  : 'text-[#334155] hover:text-[#0B1324] hover:bg-slate-100/80 dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.06]'
              }`}
            >
              {phase.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Active Phase Inspection (Unboxed Hairline Typography) */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/60 dark:border-white/[0.05]">
          <div>
            <div className="text-[11px] font-mono-num text-[#475569] dark:text-[#8D9BB3]">
              {current.timeRange} · {current.duration}
            </div>
            <h4 className="font-heading font-bold text-sm sm:text-base text-[#0B1324] dark:text-[#F1F5FF] mt-0.5">
              {current.title}
            </h4>
          </div>
          <code className="text-[11px] font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8] overflow-x-auto">
            {current.action}
          </code>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs text-[#334155] dark:text-[#B8C5D9]">
          {current.bullets.map((b, idx) => (
            <li key={idx} className="leading-relaxed">
              <span className="font-mono-num font-semibold text-[#A21CAF] dark:text-[#E81CFF] mr-1.5">
                0{idx + 1}.
              </span>
              {b}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// =========================================================================
// 3. ORACLE FIRST VALID ROUND (Futuristic Crystalline Instrument Visual)
// =========================================================================

export function OracleFirstValidRoundDiagram() {
  const [resolutionMode, setResolutionMode] = useState<'standard' | 'hint'>('standard');

  return (
    <div className="space-y-4">
      {/* 3D Oracle Instrument Visual */}
      <HolographicArtworkFrame
        src={oracleFirstRoundImg}
        alt="3D holographic oracle instrument showing Base Sequencer L2 verification collar and Ethereum ETH/USD crystal passing the epoch.endTime glass boundary into the Chainlink First Valid Round crystal and HBZ settlement receiver"
        caption="Verifies Base Sequencer liveness, checks the ETH/USD feed, and locks the earliest sequential Chainlink round whose updatedAt >= epoch.endTime within the 1-hour snapshot window."
        overlay={<OracleSpotlightOverlay resolutionMode={resolutionMode} />}
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setResolutionMode('standard')}
            className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors sm:whitespace-nowrap text-left sm:text-center min-h-[36px] ${
              resolutionMode === 'standard'
                ? 'bg-[#0284C7] text-white dark:bg-[#35D6E8] dark:text-[#050914] font-semibold'
                : 'text-[#334155] hover:text-[#0B1324] hover:bg-slate-100/80 dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.06]'
            }`}
          >
            Standard Lookback (_searchFirstValidRound)
          </button>
          <button
            type="button"
            onClick={() => setResolutionMode('hint')}
            className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors sm:whitespace-nowrap text-left sm:text-center min-h-[36px] ${
              resolutionMode === 'hint'
                ? 'bg-[#A21CAF] text-white dark:bg-[#E81CFF] dark:text-[#050914] font-semibold'
                : 'text-[#334155] hover:text-[#0B1324] hover:bg-slate-100/80 dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.06]'
            }`}
          >
            Hint-Assisted O(1) Proof (settleQuantumEpochWithHint)
          </button>
        </div>
        <span className="text-xs font-mono-num text-[#475569] dark:text-[#8D9BB3]">
          SNAPSHOT_WINDOW = 3,600s · MAX_ROUND_LOOKBACK = 100
        </span>
      </div>

      {/* Technical Verification Matrix (Unboxed Hairline Columns) */}
      <div className="pt-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-heading font-bold text-sm text-[#0369A1] dark:text-[#35D6E8]">
                Chainlink AggregatorV3 &amp; Phase Proxy Traversal
              </span>
              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8D9BB3]">
                _tryGetPreviousValidRound()
              </span>
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              {resolutionMode === 'standard'
                ? 'Walks backwards up to MAX_ROUND_LOOKBACK = 100 rounds from latestRoundData(). When aggRoundId == 1, resolves the prior aggregator contract via IAggregatorPhaseProxy.phaseAggregators(phaseId - 1) instead of naive subtraction.'
                : 'When more than 100 rounds occur after endTime, a keeper passes an off-chain discovered uint80 hintRoundId. _verifyHintCandidate() proves prev.updatedAt < endTime <= candidate.updatedAt <= endTime + 1h in O(1) gas.'}
            </p>
          </div>

          <div className="space-y-1.5 md:border-l md:border-slate-200/80 md:dark:border-white/[0.08] md:pl-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-heading font-bold text-sm text-[#047857] dark:text-[#34D399]">
                Base Sequencer Uptime &amp; 3-State Diagnostics
              </span>
              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8D9BB3]">
                isSequencerReady()
              </span>
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Settlement enforces <code className="font-mono font-semibold">answer == 0</code> and{' '}
              <code className="font-mono font-semibold">block.timestamp &gt;= startedAt + 1 hours</code>. Read view{' '}
              <code className="font-mono">previewEpochSnapshotStatus()</code> returns{' '}
              <span className="font-mono-num font-semibold">FOUND (0)</span>,{' '}
              <span className="font-mono-num font-semibold">DEFINITIVELY_NOT_FOUND (1)</span>, or{' '}
              <span className="font-mono-num font-semibold">UNKNOWN (2)</span>. Unprovable history yields{' '}
              <span className="font-mono-num font-semibold">UNKNOWN</span> and blocks premature cancellation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. REWARD DISTRIBUTION (3D Liquid-Glass Allocation Sculpture & Breakdown)
// =========================================================================

export function RewardDistributionTreeDiagram() {
  const [eligibleCountTier, setEligibleCountTier] = useState<'full' | 'deferred'>('full');

  return (
    <div className="space-y-4">
      {/* 3D Liquid-Glass Waterfall Render */}
      <HolographicArtworkFrame
        src={rewardDistImg}
        alt="3D holographic sculpture showing the embedded HBZ reservoir feeding three Top 3 podium pillars, seven-step Top 4–10 crystal array, and emerald Keeper prism"
        caption="Deterministic allocation of bounded theoretical epoch rewards across the 2% Keeper Bounty, 1% Fairness Pool, Top 3 Precision Podium (60% of Main), and Ranks 4–10 Array (40% of Main)."
        overlay={<RewardSpotlightOverlay eligibleCountTier={eligibleCountTier} />}
      />

      {/* Interactive Scenario Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEligibleCountTier('full')}
            className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors sm:whitespace-nowrap text-left sm:text-center min-h-[36px] ${
              eligibleCountTier === 'full'
                ? 'bg-[#047857] text-white dark:bg-[#34D399] dark:text-[#050914] font-semibold'
                : 'text-[#334155] hover:text-[#0B1324] hover:bg-slate-100/80 dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.06]'
            }`}
          >
            10+ Eligible Miners (Full Top 10 Distribution)
          </button>
          <button
            type="button"
            onClick={() => setEligibleCountTier('deferred')}
            className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors sm:whitespace-nowrap text-left sm:text-center min-h-[36px] ${
              eligibleCountTier === 'deferred'
                ? 'bg-[#B45309] text-white dark:bg-[#FBBF24] dark:text-[#050914] font-semibold'
                : 'text-[#334155] hover:text-[#0B1324] hover:bg-slate-100/80 dark:text-[#B8C5D9] dark:hover:text-[#F1F5FF] dark:hover:bg-white/[0.06]'
            }`}
          >
            Under 10 Eligible (OtherPoolDeferred · Saved)
          </button>
        </div>
        <span className="text-xs font-mono-num text-[#475569] dark:text-[#8D9BB3]">
          K_RELATIVE_CONSTANT / averageRelativeError
        </span>
      </div>

      {/* Exact On-Chain Allocation Rules (Unboxed Hairline Layout) */}
      <div className="pt-1 space-y-4">
        {/* Exact Total-Epoch Basis-Point Spectrum Bar (10,000 BPS) */}
        <div className="space-y-2 border-b border-slate-200/80 dark:border-white/[0.06] pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num">
            <span className="text-[#475569] dark:text-[#8D9BB3]">
              Epoch Allocation Split (10,000 BPS Total)
            </span>
            <span className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">
              {eligibleCountTier === 'full'
                ? '100.00% Minted across Keeper + Fairness + Top 10'
                : '61.20% Max Eligible Minted · 38.80% Preserved Unminted'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#050914] border border-slate-300/80 dark:border-white/[0.08]">
            <div
              style={{ width: '2%' }}
              className="h-full bg-[#059669] dark:bg-[#34D399]"
              title="Keeper Bounty: 2.00% (200 BPS)"
            />
            <div
              style={{ width: '1%' }}
              className="h-full bg-[#D97706] dark:bg-[#FBBF24]"
              title="Fairness Pool: 1.00% (100 BPS)"
            />
            <div
              style={{ width: '58.2%' }}
              className="h-full bg-[#0284C7] dark:bg-[#35D6E8]"
              title="Top 3 Precision Pool: 58.20% of Epoch (60% of 97% Main Pool)"
            />
            <div
              style={{ width: '38.8%' }}
              className={
                eligibleCountTier === 'full'
                  ? 'h-full bg-[#A21CAF] dark:bg-[#E81CFF] transition-opacity duration-200'
                  : 'h-full bg-slate-300/70 dark:bg-white/[0.08] transition-opacity duration-200'
              }
              title={
                eligibleCountTier === 'full'
                  ? 'Ranks 4–10 Pool: 38.80% of Epoch (40% of 97% Main Pool)'
                  : 'OtherPoolDeferred: 38.80% Preserved in 96M Mining Reserve'
              }
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono-num text-[#475569] dark:text-[#8D9BB3]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-[#059669] dark:bg-[#34D399]" />
              <span>Keeper 2.00%</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-[#D97706] dark:bg-[#FBBF24]" />
              <span>Fairness 1.00%</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-[#0284C7] dark:bg-[#35D6E8]" />
              <span>Top 3 58.20%</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-xs ${
                  eligibleCountTier === 'full'
                    ? 'bg-[#A21CAF] dark:bg-[#E81CFF]'
                    : 'bg-slate-400 dark:bg-white/25'
                }`}
              />
              <span>
                {eligibleCountTier === 'full'
                  ? 'Ranks 4–10 38.80%'
                  : 'Deferred 38.80% (Unminted)'}
              </span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs border-b border-slate-200/80 dark:border-white/[0.06] pb-3.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-[#047857] dark:text-[#34D399]">
                2.00% Keeper Bounty
              </span>
              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8D9BB3]">200 BPS</span>
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Minted directly to <code className="font-mono">msg.sender</code> executing{' '}
              <code className="font-mono">settleQuantumEpoch()</code> inside the 1-hour snapshot window.
            </p>
          </div>

          <div className="space-y-1 sm:border-l sm:border-slate-200 sm:dark:border-white/[0.08] sm:pl-4">
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-[#B45309] dark:text-[#FBBF24]">
                1.00% Fairness Pool
              </span>
              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8D9BB3]">100 BPS</span>
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Split equally (<code className="font-mono">fairnessPool / ineligibleCount</code>) among revealed miners outside the 2.00% accuracy bound.
            </p>
          </div>

          <div className="space-y-1 sm:border-l sm:border-slate-200 sm:dark:border-white/[0.08] sm:pl-4">
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-[#0369A1] dark:text-[#35D6E8]">
                97.00% Main Pool
              </span>
              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#8D9BB3]">9,700 BPS</span>
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Awarded to revealed miners within <span className="font-mono-num font-semibold">&le; 2.00%</span> error, ranked by smallest error then earliest reveal timestamp.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-bold text-[#0B1324] dark:text-[#F1F5FF]">
                Top 3 Precision Pool (60% of Main · 6,000 BPS)
              </span>
              <span className="font-mono-num text-[#0369A1] dark:text-[#35D6E8] font-semibold">3 : 2 : 1 Weights</span>
            </div>
            <div className="space-y-1 font-mono-num text-[11px] text-[#334155] dark:text-[#B8C5D9]">
              <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-white/[0.05]">
                <span>Rank 1 (Smallest Delta)</span>
                <span className="font-bold text-[#0369A1] dark:text-[#35D6E8]">3/6 Share · 50.00% of Top 3</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-white/[0.05]">
                <span>Rank 2</span>
                <span className="font-bold text-[#0369A1] dark:text-[#35D6E8]">2/6 Share · 33.33% of Top 3</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Rank 3</span>
                <span className="font-bold text-[#0369A1] dark:text-[#35D6E8]">1/6 Share · 16.67% of Top 3</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 md:border-l md:border-slate-200 md:dark:border-white/[0.08] md:pl-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-bold text-[#0B1324] dark:text-[#F1F5FF]">
                Ranks 4–10 Pool (40% of Main · 4,000 BPS)
              </span>
              <span className="font-mono-num text-[#A21CAF] dark:text-[#E81CFF] font-semibold">
                {eligibleCountTier === 'full' ? '8:7:6:5:4:3:2 (Total 35)' : 'Deferred'}
              </span>
            </div>

            {eligibleCountTier === 'full' ? (
              <div className="space-y-1 font-mono-num text-[11px] text-[#334155] dark:text-[#B8C5D9]">
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-white/[0.05]">
                  <span>Rank 4 – Rank 6 Weights</span>
                  <span>8/35 (22.9%) · 7/35 (20.0%) · 6/35 (17.1%)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-white/[0.05]">
                  <span>Rank 7 – Rank 10 Weights</span>
                  <span>5/35 · 4/35 · 3/35 · 2/35</span>
                </div>
                <p className="text-[11px] font-sans text-[#475569] dark:text-[#8D9BB3] pt-0.5">
                  Unlocked when <code className="font-mono">eligibleCount &ge; 10</code>; every rank share strictly capped at Rank 3 reward (<code className="font-mono">topThreePool / 6</code>).
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 text-[#334155] dark:text-[#B8C5D9]">
                <div className="font-mono-num text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  emit OtherPoolDeferred(epochId, eligibleCount, otherPool)
                </div>
                <p className="text-xs leading-relaxed">
                  When <code className="font-mono">eligibleCount &lt; 10</code>, the 40.00% other pool is never minted,
                  keeping unallocated tokens preserved inside the 96,000,000 HBZ mining reserve.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4B. UNIFIED SEAMLESS 3D HBZ TOKENOMICS ECOSYSTEM (FRAMELESS COMPOSITION)
// =========================================================================

const DECAY_TIERS = [
  { period: 0, days: 'Day 1 – 180', budget: '2,000,000', retentionPct: 100.0 },
  { period: 1, days: 'Day 181 – 360', budget: '1,800,000', retentionPct: 90.0 },
  { period: 2, days: 'Day 361 – 540', budget: '1,620,000', retentionPct: 81.0 },
  { period: 3, days: 'Day 541 – 720', budget: '1,458,000', retentionPct: 72.9 },
  { period: 4, days: 'Day 721 – 900', budget: '1,312,200', retentionPct: 65.6 },
  { period: 5, days: 'Day 901 – 1,080', budget: '1,180,980', retentionPct: 59.0 },
  { period: 6, days: 'Day 1,081 – 1,260', budget: '1,062,882', retentionPct: 53.1 },
  { period: 7, days: 'Day 1,261 – 1,440', budget: '956,593', retentionPct: 47.8 },
  { period: 8, days: 'Day 1,441 – 1,620', budget: '860,934', retentionPct: 43.0 },
  { period: 9, days: 'Day 1,621 – 1,800', budget: '774,841', retentionPct: 38.7 },
];

export interface TokenomicsEcosystemSceneProps {
  protocolSource: 'ON-CHAIN' | 'DEMO' | 'UNAVAILABLE';
  activeCycleIndex: number;
  activePeriodIndex: number;
  formattedMiningMinted: string;
  formattedReserveRemaining: string;
  reserveFillRatio?: number;
}

function SvgTravelingHBZCoin({
  path,
  begin,
  dur,
  accent,
  clipId,
  staticPoint,
  reducedMotion,
}: {
  path: string;
  begin: string;
  dur: string;
  accent: string;
  clipId: string;
  staticPoint: { x: number; y: number };
  reducedMotion: boolean;
}) {
  const coinFace = (
    <>
      <circle cx="0" cy="0" r="13" fill="#0F172A" stroke={accent} strokeWidth="1.6" />
      <circle cx="0" cy="0" r="10.8" fill="#050914" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="-11" y="-11" width="22" height="22" fill="#050914" />
        <image
          href={HBZ_BRAND_LOGO_SRC}
          x="-24"
          y="-24"
          width="48"
          height="48"
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
    </>
  );

  if (reducedMotion) {
    return <g transform={`translate(${staticPoint.x}, ${staticPoint.y})`}>{coinFace}</g>;
  }

  return (
    <g>
      <animateMotion path={path} begin={begin} dur={dur} repeatCount="indefinite" />
      {coinFace}
    </g>
  );
}

/**
 * Seamless, borderless 3D Institutional DeFi Tokenomics Ecosystem.
 * Zero rectangular frame or nested card boxes: places the octagonal HBZ Core focal point at center,
 * encircled by floating Genesis coins, Mining Reserve cylinder, descending holographic decay rings,
 * and autonomous Miner & Keeper agent nodes joined by magenta/cyan energy splines and moving HBZ coins.
 */
export function TokenomicsEcosystemScene({
  protocolSource,
  activeCycleIndex,
  activePeriodIndex,
  formattedMiningMinted,
  formattedReserveRemaining,
  reserveFillRatio = 1,
}: TokenomicsEcosystemSceneProps) {
  const uid = useId().replace(/:/g, '');
  const reducedMotion = useReducedMotionPref();
  const clampedPeriod = Math.min(9, Math.max(0, activePeriodIndex));
  const [selectedTier, setSelectedTier] = useState<number>(clampedPeriod);
  const activeTier = DECAY_TIERS[selectedTier] ?? DECAY_TIERS[0];

  const coinClipId = `eco-coin-clip-${uid}`;
  const glowId = `eco-glow-${uid}`;
  const gradGenesis = `eco-gen-${uid}`;
  const gradReserve = `eco-res-${uid}`;
  const gradMain = `eco-main-${uid}`;
  const gradFair = `eco-fair-${uid}`;
  const gradKeep = `eco-keep-${uid}`;

  const pathGenesis = 'M 190 155 C 330 155, 405 198, 515 198';
  const pathReserve = 'M 190 420 C 330 420, 405 225, 515 225';
  const pathPrecision = 'M 685 192 C 770 192, 795 102, 865 102';
  const pathFairness = 'M 685 212 C 770 212, 795 292, 865 292';
  const pathKeeper = 'M 685 232 C 768 242, 795 480, 865 480';

  return (
    <div className="relative w-full py-4 sm:py-6">
      {/* Subtle Feathered Radial Depth Field (No Rectangular Frame or Borders) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-85 dark:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse 68% 62% at 50% 42%, rgba(53, 214, 232, 0.11) 0%, rgba(232, 28, 255, 0.06) 46%, transparent 78%)',
        }}
      />

      {/* DESKTOP: Immersive Wide 3D Ecosystem Composition */}
      <div className="hidden lg:grid grid-cols-12 items-center relative min-h-[580px] z-10">
        {/* Continuous SVG Energy Splines & Traveling HBZ Coins */}
        <svg
          viewBox="0 0 1200 580"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full z-0 overflow-visible"
        >
          <defs>
            <clipPath id={coinClipId}>
              <circle cx="0" cy="0" r="10.8" />
            </clipPath>
            <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={gradGenesis} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E81CFF" stopOpacity="0.25" />
              <stop offset="55%" stopColor="#E81CFF" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#35D6E8" stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id={gradReserve} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6F85FF" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#35D6E8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id={gradMain} x1="0%" y1="50%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E81CFF" stopOpacity="0.45" />
              <stop offset="52%" stopColor="#35D6E8" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#35D6E8" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id={gradFair} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#35D6E8" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#E81CFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id={gradKeep} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#35D6E8" stopOpacity="0.45" />
              <stop offset="58%" stopColor="#34D399" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0.5" />
            </linearGradient>
          </defs>

          {/* Genesis Anchor Halo Path (Static Genesis Allocation beside ecosystem) */}
          <path
            d={pathGenesis}
            fill="none"
            stroke={`url(#${gradGenesis})`}
            strokeWidth="1.8"
            strokeDasharray="6 6"
            strokeOpacity="0.72"
          />

          {/* Reserve Vault -> HBZ Core Dynamic Mint Conduit */}
          <path
            d={pathReserve}
            fill="none"
            stroke={`url(#${gradReserve})`}
            strokeWidth="2.4"
            filter={`url(#${glowId})`}
          />

          {/* HBZ Core -> 3 Miner/Keeper Agent Distribution Splines */}
          <path
            d={pathPrecision}
            fill="none"
            stroke={`url(#${gradMain})`}
            strokeWidth="2.4"
            filter={`url(#${glowId})`}
          />
          <path
            d={pathFairness}
            fill="none"
            stroke={`url(#${gradFair})`}
            strokeWidth="2"
            filter={`url(#${glowId})`}
          />
          <path
            d={pathKeeper}
            fill="none"
            stroke={`url(#${gradKeep})`}
            strokeWidth="2"
            filter={`url(#${glowId})`}
          />

          {/* Plumb Light Column from HBZ Core down into Holographic Decay Stack */}
          <line
            x1="600"
            y1="286"
            x2="600"
            y2="372"
            stroke="#35D6E8"
            strokeOpacity="0.38"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Traveling Metallic HBZ Token Coins (Exact HBZ_BRAND_LOGO_SRC face) */}
          <SvgTravelingHBZCoin
            path={pathReserve}
            begin="0s"
            dur="4.4s"
            accent="#35D6E8"
            clipId={coinClipId}
            staticPoint={{ x: 360, y: 318 }}
            reducedMotion={reducedMotion}
          />
          <SvgTravelingHBZCoin
            path={pathPrecision}
            begin="0.4s"
            dur="3.6s"
            accent="#35D6E8"
            clipId={coinClipId}
            staticPoint={{ x: 780, y: 145 }}
            reducedMotion={reducedMotion}
          />
          <SvgTravelingHBZCoin
            path={pathFairness}
            begin="1.6s"
            dur="4.2s"
            accent="#E81CFF"
            clipId={coinClipId}
            staticPoint={{ x: 780, y: 256 }}
            reducedMotion={reducedMotion}
          />
          <SvgTravelingHBZCoin
            path={pathKeeper}
            begin="2.3s"
            dur="4.6s"
            accent="#34D399"
            clipId={coinClipId}
            staticPoint={{ x: 780, y: 365 }}
            reducedMotion={reducedMotion}
          />
        </svg>

        {/* LEFT ORBIT: Floating Genesis HBZ Coin Stack + Mining Reserve Cylinder */}
        <div className="col-span-4 relative z-10 flex flex-col justify-between gap-24 pl-2 pr-4">
          {/* Genesis Allocation (4,000,000 HBZ) */}
          <div className="flex items-center gap-4">
            <HBZTokenCoinStack count={4} accent="magenta" />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-mono-num font-semibold text-[#A21CAF] dark:text-[#E81CFF]">
                Genesis Allocation · 4.0%
              </div>
              <div className="font-heading font-bold text-base font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                4,000,000 HBZ
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                Fixed initial release minted once at deployment.
              </p>
            </div>
          </div>

          {/* Mining Reserve Vault (96,000,000 HBZ Cylinder) */}
          <div className="flex items-center gap-3.5">
            <MiningReserveVault3D fillRatio={reserveFillRatio} />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8]">
                Mining Reserve Vault · 96.0%
              </div>
              <div className="font-heading font-bold text-base font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                {protocolSource === 'UNAVAILABLE' ? '96,000,000 HBZ' : `${formattedReserveRemaining} HBZ`}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                {protocolSource === 'UNAVAILABLE' ? '0' : formattedMiningMinted} minted · Releases strictly at epoch settlement.
              </p>
            </div>
          </div>
        </div>

        {/* CENTER FOCAL POINT: HBZ Core Octagonal Pedestal + 180-Day Emission Decay Rings */}
        <div className="col-span-4 relative z-10 flex flex-col items-center justify-between gap-6 py-2">
          <div className="flex flex-col items-center text-center">
            <HBZCorePedestal reducedMotion={reducedMotion} />
            <div className="mt-1 space-y-0.5">
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                HBZ Core Contract
              </div>
              <div className="text-[11px] font-mono-num text-[#0369A1] dark:text-[#35D6E8]">
                settleQuantumEpoch() · Dynamic Minting
              </div>
            </div>
          </div>

          {/* Descending Luminous Holographic 180-Day Emission Decay Rings */}
          <div className="w-full flex flex-col items-center text-center space-y-1.5">
            <EmissionDecayHologram
              tiers={DECAY_TIERS}
              selectedTier={selectedTier}
              livePeriod={clampedPeriod}
              isLiveActive={protocolSource !== 'UNAVAILABLE'}
              onSelectTier={setSelectedTier}
            />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono-num font-semibold text-[#A21CAF] dark:text-[#E81CFF]">
                {protocolSource === 'UNAVAILABLE'
                  ? '180-Day Emission Decay Rings · 90% Retention'
                  : `Cycle #${activeCycleIndex} · Period #${activeTier.period} (${activeTier.days})`}
              </div>
              <div className="text-xs font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="cyan" depth={false} />
                <span>{activeTier.budget} HBZ</span>
                <span className="font-normal text-[#475569] dark:text-[#8D9BB3]">
                  ({activeTier.retentionPct.toFixed(1)}% · Hover or tap ring)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT ORBIT: Floating Autonomous Miner & Keeper Agent Nodes */}
        <div className="col-span-4 relative z-10 flex flex-col justify-between gap-12 pl-4 pr-2">
          {/* Precision Miner Agents (97% Main Pool) */}
          <div className="flex items-center gap-3.5">
            <MinerAgentNodeHardware accent="cyan" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="cyan" depth={false} />
                <span className="text-[11px] font-mono-num font-bold text-[#0369A1] dark:text-[#35D6E8]">
                  97% Main Pool
                </span>
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                Precision Miner Agents
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                &le; 2.00% error · Top 3 (60%) &amp; Ranks 4–10 (40% if &ge; 10 qualify).
              </p>
            </div>
          </div>

          {/* Revealed Participation Agents (1% Fairness Pool) */}
          <div className="flex items-center gap-3.5">
            <MinerAgentNodeHardware accent="magenta" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="magenta" depth={false} />
                <span className="text-[11px] font-mono-num font-bold text-[#A21CAF] dark:text-[#E81CFF]">
                  1% Fairness Pool
                </span>
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                Revealed Participation Agents
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                &gt; 2.00% error equal split + 100% stake unlock (10% burn if unrevealed).
              </p>
            </div>
          </div>

          {/* Keeper Settlement Node (2% Keeper Bounty) */}
          <div className="flex items-center gap-3.5">
            <MinerAgentNodeHardware accent="emerald" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="emerald" depth={false} />
                <span className="text-[11px] font-mono-num font-bold text-[#047857] dark:text-[#34D399]">
                  2% Keeper Bounty
                </span>
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                Keeper Settlement Node
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                Locks Chainlink First Valid Round and triggers epoch reward minting.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE: Vertically Composed Cinematic Scene (Frameless, Clear Labels) */}
      <div className="lg:hidden relative z-10 flex flex-col items-center gap-6">
        {/* Stage 1: Supply Sources (Genesis & Reserve) */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex items-center gap-3.5">
            <HBZTokenCoinStack count={4} accent="magenta" />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-mono-num font-semibold text-[#A21CAF] dark:text-[#E81CFF]">
                Genesis Allocation · 4.0%
              </div>
              <div className="font-heading font-bold text-sm font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                4,000,000 HBZ
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                Fixed release minted once at deployment.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <MiningReserveVault3D fillRatio={reserveFillRatio} />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-mono-num font-semibold text-[#0369A1] dark:text-[#35D6E8]">
                Mining Reserve Vault · 96.0%
              </div>
              <div className="font-heading font-bold text-sm font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
                {protocolSource === 'UNAVAILABLE' ? '96,000,000 HBZ' : `${formattedReserveRemaining} HBZ`}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                Mints dynamically at epoch settlement.
              </p>
            </div>
          </div>
        </div>

        {/* Vertical Optical Feed -> Core */}
        <div className="relative h-14 flex items-center justify-center">
          <div className="w-[2px] h-full bg-gradient-to-b from-[#35D6E8]/70 via-[#E81CFF] to-[#35D6E8]/70 rounded-full" />
          <div className={`absolute top-0 left-1/2 -translate-x-1/2 ${reducedMotion ? 'top-3' : 'hbz-coin-flow-y'}`}>
            <HBZTokenCoin size="xs" accent="cyan" depth />
          </div>
        </div>

        {/* Stage 2: Central HBZ Core Focal Point */}
        <div className="flex flex-col items-center text-center">
          <HBZCorePedestal reducedMotion={reducedMotion} />
          <div className="mt-1 space-y-0.5">
            <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
              HBZ Core Contract
            </div>
            <div className="text-[11px] font-mono-num text-[#0369A1] dark:text-[#35D6E8]">
              settleQuantumEpoch() · Dynamic Minting
            </div>
          </div>
        </div>

        {/* Vertical Optical Feed -> Agents */}
        <div className="relative h-14 flex items-center justify-center">
          <div className="w-[2px] h-full bg-gradient-to-b from-[#E81CFF]/70 via-[#35D6E8] to-[#34D399]/70 rounded-full" />
          <div className={`absolute top-0 left-1/2 -translate-x-1/2 ${reducedMotion ? 'top-3' : 'hbz-coin-flow-y'}`}>
            <HBZTokenCoin size="xs" accent="magenta" depth />
          </div>
        </div>

        {/* Stage 3: Autonomous Miner & Keeper Agent Nodes */}
        <div className="w-full space-y-5">
          <div className="flex items-center gap-3.5">
            <MinerAgentNodeHardware accent="cyan" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="cyan" depth={false} />
                <span className="text-[11px] font-mono-num font-bold text-[#0369A1] dark:text-[#35D6E8]">
                  97% Main Pool
                </span>
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                Precision Miner Agents
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                &le; 2.00% error · Top 3 (60%) &amp; Ranks 4–10 (40% if &ge; 10 qualify).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <MinerAgentNodeHardware accent="magenta" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="magenta" depth={false} />
                <span className="text-[11px] font-mono-num font-bold text-[#A21CAF] dark:text-[#E81CFF]">
                  1% Fairness Pool
                </span>
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                Revealed Participation Agents
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                &gt; 2.00% error equal split + 100% stake unlock (10% burn if unrevealed).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <MinerAgentNodeHardware accent="emerald" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <HBZTokenCoin size="xs" accent="emerald" depth={false} />
                <span className="text-[11px] font-mono-num font-bold text-[#047857] dark:text-[#34D399]">
                  2% Keeper Bounty
                </span>
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                Keeper Settlement Node
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8D9BB3] leading-snug">
                Locks Chainlink First Valid Round and triggers epoch reward minting.
              </p>
            </div>
          </div>
        </div>

        {/* Stage 4: Descending Holographic Emission Rings */}
        <div className="w-full pt-2 flex flex-col items-center text-center space-y-2">
          <EmissionDecayHologram
            tiers={DECAY_TIERS}
            selectedTier={selectedTier}
            livePeriod={clampedPeriod}
            isLiveActive={protocolSource !== 'UNAVAILABLE'}
            onSelectTier={setSelectedTier}
          />
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono-num font-semibold text-[#A21CAF] dark:text-[#E81CFF]">
              180-Day Emission Decay · Period #{activeTier.period} ({activeTier.days})
            </div>
            <div className="text-xs font-mono-num font-bold text-[#0B1324] dark:text-[#F1F5FF] inline-flex items-center gap-1.5">
              <HBZTokenCoin size="xs" accent="cyan" depth={false} />
              <span>{activeTier.budget} HBZ ({activeTier.retentionPct.toFixed(1)}% · Tap ring)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Unboxed Explanatory Strip Below Ecosystem (Clean Typography + Hairline Dividers, Zero Nested Cards) */}
      <div className="mt-8 pt-6 border-t border-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
        <div className="space-y-1">
          <div className="font-mono-num text-[11px] font-bold text-[#A21CAF] dark:text-[#E81CFF]">
            INITIAL_RELEASE · 4.0%
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            4,000,000 HBZ at Genesis
          </div>
          <p className="text-[#475569] dark:text-[#8D9BB3] leading-relaxed">
            Immutable constructor release allocated once at deployment; remaining supply enters circulation solely via settled epochs.
          </p>
        </div>

        <div className="space-y-1">
          <div className="font-mono-num text-[11px] font-bold text-[#0369A1] dark:text-[#35D6E8]">
            MINING_RESERVE · 96.0%
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            96,000,000 HBZ Dynamic Pool
          </div>
          <p className="text-[#475569] dark:text-[#8D9BB3] leading-relaxed">
            Tokens mint strictly on demand inside <code className="font-mono">settleQuantumEpoch()</code> against <code className="font-mono">MAX_SUPPLY = 100,000,000</code>.
          </p>
        </div>

        <div className="space-y-1">
          <div className="font-mono-num text-[11px] font-bold text-[#3730A3] dark:text-[#6F85FF]">
            5-YEAR CYCLE · 180D DECAY
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            2M Base Budget · 90% Retention
          </div>
          <p className="text-[#475569] dark:text-[#8D9BB3] leading-relaxed">
            Each 180-day period retains <code className="font-mono">EMISSION_RETAIN_BPS = 9,000</code> (10% decay) inside a 1,825-day reset cycle.
          </p>
        </div>

        <div className="space-y-1">
          <div className="font-mono-num text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
            ZERO UNUSED INFLATION
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            Unspent Budget Preserved
          </div>
          <p className="text-[#475569] dark:text-[#8D9BB3] leading-relaxed">
            Deferred pools (<code className="font-mono">OtherPoolDeferred</code>) and unspent period allocations remain unminted inside <code className="font-mono">MINING_RESERVE</code>.
          </p>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// DOCUMENTATION PAGE COMPACT VISUAL ASSETS (ZERO OVERLAID CONTAINERS)
// =========================================================================

// 5. SALT VAULT FLOW (Docs: Local Encryption & Privacy Isolation)
export function SaltVaultFlowDiagram() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-2">
      <div className="lg:col-span-5 flex flex-col">
        <HolographicArtworkFrame
          src={docsSaltVaultImg}
          alt="3D hardware security visualization of concentric smoked-glass cryptographic Salt Vault sphere housing the embedded HBZ octagonal core inside a titanium Faraday lattice"
          aspectClass="aspect-[16/10]"
        />
      </div>

      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-xs">
        <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
          <div className="font-mono-num text-[11px] font-bold text-[#0369A1] dark:text-[#35D6E8]">
            01. PBKDF2 Key Derivation
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            100,000 SHA-256 Iterations
          </div>
          <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
            Derives a 256-bit SubtleCrypto master key locally in the browser from the user&apos;s vault passphrase and unique storage salt.
          </p>
        </div>

        <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
          <div className="font-mono-num text-[11px] font-bold text-[#A21CAF] dark:text-[#E81CFF]">
            02. AES-GCM-256 Encryption
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            32-Byte Secret Salt Isolation
          </div>
          <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
            Generates cryptographic randomness via <code className="font-mono">crypto.getRandomValues</code> and isolates secrets per chainId, contract, epoch, and miner.
          </p>
        </div>

        <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
          <div className="font-mono-num text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
            03. On-Chain Hash Parity
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            Standard abi.encode Keccak-256
          </div>
          <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
            Submits only the 32-byte commitment hash to <code className="font-mono">commitPrediction()</code>; plaintext predictions never hit RPC or servers.
          </p>
        </div>

        <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
          <div className="font-mono-num text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
            04. Phase 2 Auto-Reveal
          </div>
          <div className="font-heading font-semibold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
            Deterministic Unsealing
          </div>
          <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
            Decrypts locally in Phase 2 to execute <code className="font-mono">revealPrediction(predictedPrice, salt)</code> with optional encrypted JSON backup export.
          </p>
        </div>
      </div>
    </div>
  );
}

// 6. COMPACT SMART CONTRACT ARCHITECTURE (Docs: Overview Modular Visual)
export function CompactSubsystemDiagram() {
  return (
    <div className="pt-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 flex flex-col">
          <HolographicArtworkFrame
            src={docsContractKernelImg}
            alt="3D isometric cutaway of modular QuantumHeisenbergToken.sol kernel architecture crowned with the embedded HBZ octagonal processor above stacked Tokenomics, Commit-Reveal, Oracle Proxy, and Settlement execution layers"
            aspectClass="aspect-[16/10]"
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-xs">
          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <span className="font-mono-num font-bold text-[#0369A1] dark:text-[#35D6E8] block">
              1. Tokenomics &amp; Solvency
            </span>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Immutable 100M hard cap, 4M initial release, 96M mining reserve, 180-day emission decay, and <code className="font-mono">accountingIsSolvent()</code> verification.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <span className="font-mono-num font-bold text-[#A21CAF] dark:text-[#E81CFF] block">
              2. Commit–Reveal State Core
            </span>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Two-phase prediction registry enforcing 1K–50K HBZ stake limits, 100 miners/epoch cap, and <code className="font-mono">abi.encode</code> Keccak verification.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <span className="font-mono-num font-bold text-[#047857] dark:text-[#34D399] block">
              3. Oracle &amp; Phase Proxy Engine
            </span>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Chainlink First Valid Round lookup across <code className="font-mono">phaseAggregators</code> boundaries, 1h sequencer grace, and O(1) hint proofs.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <span className="font-mono-num font-bold text-[#B45309] dark:text-[#FBBF24] block">
              4. Settlement &amp; Reward Vault
            </span>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              2% Keeper payout, 1% Fairness equal split, 97% Top 10 Main Pool, 10% non-reveal burn, and atomic <code className="font-mono">claimMiningReward()</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// 7. COMPACT EPOCH LIFECYCLE (Docs: Visual Stage Progression)
export function CompactLifecycleDiagram() {
  return (
    <div className="pt-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 flex flex-col">
          <HolographicArtworkFrame
            src={docsEpochStateMachineImg}
            alt="3D isometric chronological state-machine track showing Commit lock vault, central HBZ octagonal verification chamber, Chainlink Oracle crystal prism, and Failsafe escape rail"
            aspectClass="aspect-[16/10]"
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-xs">
          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <div className="flex items-center justify-between font-mono-num text-[11px]">
              <span className="font-bold text-[#A21CAF] dark:text-[#E81CFF]">Phase 1: Commit</span>
              <span className="text-[#475569] dark:text-[#8D9BB3]">0 .. T/2</span>
            </div>
            <div className="font-mono font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
              commitPrediction() / addStake()
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Locks 1K–50K HBZ and stores secret commitment hash while hiding user prediction.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <div className="flex items-center justify-between font-mono-num text-[11px]">
              <span className="font-bold text-[#0369A1] dark:text-[#35D6E8]">Phase 2: Reveal</span>
              <span className="text-[#475569] dark:text-[#8D9BB3]">T/2 .. T</span>
            </div>
            <div className="font-mono font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
              revealPrediction(price, salt)
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Unseals prediction against stored hash. Unrevealed miners incur a 10% burned slash.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <div className="flex items-center justify-between font-mono-num text-[11px]">
              <span className="font-bold text-[#047857] dark:text-[#34D399]">Phase 3: Settle</span>
              <span className="text-[#475569] dark:text-[#8D9BB3]">T .. T+1h</span>
            </div>
            <div className="font-mono font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
              settleQuantumEpoch[WithHint]()
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Captures First Valid Round, allocates rewards, pays 2% keeper, increments epoch.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200/80 dark:border-white/[0.08] pt-3">
            <div className="flex items-center justify-between font-mono-num text-[11px]">
              <span className="font-bold text-[#B45309] dark:text-[#FBBF24]">Failsafe Escapes</span>
              <span className="text-[#475569] dark:text-[#8D9BB3]">T+6h / T+3d</span>
            </div>
            <div className="font-mono font-semibold text-[#0B1324] dark:text-[#F1F5FF]">
              cancelEpoch* / emergencyCancel
            </div>
            <p className="text-[#334155] dark:text-[#B8C5D9] leading-relaxed">
              Restores 100% principal stake if oracle window expires or stays unrecoverable.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// 8. COMPACT SETTLEMENT PIPELINE (Docs: Atomic Settlement Sequence)
export function CompactSettlementSequenceDiagram() {
  return (
    <div className="pt-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 flex flex-col">
          <HolographicArtworkFrame
            src={docsSettlementImg}
            alt="Isometric 3D atomic settlement engine render integrating Chainlink oracle ring, Base Sequencer medallion, Ethereum crystal core, and HBZ settlement chamber"
            aspectClass="aspect-[16/10]"
          />
        </div>

        <div className="lg:col-span-7 divide-y divide-slate-200/80 dark:divide-white/[0.08] border-y border-slate-200/80 dark:border-white/[0.08] text-xs">
          {[
            {
              step: '01',
              fn: '_isSequencerUp()',
              accent: 'text-[#0369A1] dark:text-[#35D6E8]',
              desc: 'Checks Base Sequencer uptime feed (answer == 0) and ensures SEQUENCER_GRACE_PERIOD (1h) elapsed.',
            },
            {
              step: '02',
              fn: '_searchFirstValidRound() / _verifyHintCandidate()',
              accent: 'text-[#A21CAF] dark:text-[#E81CFF]',
              desc: 'Locks earliest Chainlink round >= endTime within 1h SNAPSHOT_WINDOW (or verifies O(1) hintRoundId).',
            },
            {
              step: '03',
              fn: '_evaluateMiners()',
              accent: 'text-[#BE123C] dark:text-[#FB7185]',
              desc: 'Burns 10% non-reveal stakes and classifies revealed predictions within <= 2.00% linear error bound.',
            },
            {
              step: '04',
              fn: '_allocateAndMintEpochRewards()',
              accent: 'text-[#B45309] dark:text-[#FBBF24]',
              desc: 'Allocates 2% Keeper, 1% Fairness, Top 3 (60%), Ranks 4–10 (40% if >= 10 eligible) within emission cap.',
            },
            {
              step: '05',
              fn: 'accountingIsSolvent() & _startNewEpoch()',
              accent: 'text-[#047857] dark:text-[#34D399]',
              desc: 'Asserts contract balance covers locked stakes + reward liabilities before advancing currentEpoch + 1.',
            },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-3 py-2.5">
              <span className={`font-mono-num font-bold text-xs shrink-0 mt-0.5 ${item.accent}`}>
                {item.step}
              </span>
              <div className="min-w-0 space-y-0.5">
                <div className={`font-mono font-bold text-[11px] break-all ${item.accent}`}>
                  {item.fn}
                </div>
                <p className="text-[11px] text-[#334155] dark:text-[#B8C5D9] leading-snug">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
