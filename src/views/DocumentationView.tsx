import React, { useMemo, useState } from 'react';
import { HBZIcon } from '../components/icons';
import { QuantumWaveBackground } from '../components/QuantumWaveBackground';
import {
  HBZWithLogo,
  OctagonalMotif,
  QuantumChamber,
  QuantumModuleHeader,
  QuantumPanel,
  QuantumStatusIndicator,
} from '../components/QuantumUI';
import { QUANTUM_HEISENBERG_ABI } from '../contracts/abi';

export function DocumentationView() {
  const [copiedAbi, setCopiedAbi] = useState(false);

  const abiSummary = useMemo(() => {
    const fns = QUANTUM_HEISENBERG_ABI.filter((x) => x.type === 'function');
    const writes = fns.filter((x) => x.stateMutability !== 'view' && x.stateMutability !== 'pure');
    const views = fns.filter((x) => x.stateMutability === 'view' || x.stateMutability === 'pure');
    const events = QUANTUM_HEISENBERG_ABI.filter((x) => x.type === 'event');
    const errors = QUANTUM_HEISENBERG_ABI.filter((x) => x.type === 'error');
    return { writes: writes.length, views: views.length, events: events.length, errors: errors.length };
  }, []);

  const handleCopyAbi = () => {
    navigator.clipboard.writeText(JSON.stringify(QUANTUM_HEISENBERG_ABI, null, 2));
    setCopiedAbi(true);
    setTimeout(() => setCopiedAbi(false), 2000);
  };

  const contractFunctions = [
    {
      sig: 'commitPrediction(bytes32 commitment, uint256 stakeAmount)',
      role: 'User Tx (Phase 1)',
      desc: 'Active while block.timestamp < ep.commitEndTime. Transfers 1,000–50,000 HBZ to contract, stores commitment, max 100 miners/epoch.',
    },
    {
      sig: 'addStake(uint256 additionalStake)',
      role: 'User Tx (Phase 1)',
      desc: 'Increases existing miner stake during Commit phase without changing commitment hash (capped at MAX_STAKE_PER_MINER = 50,000 HBZ).',
    },
    {
      sig: 'revealPrediction(uint256 predictedPrice, bytes32 salt)',
      role: 'User Tx (Phase 2)',
      desc: 'Active between commitEndTime and endTime. Verifies keccak256(abi.encode(address(this), block.chainid, currentEpoch, msg.sender, predictedPrice, salt)).',
    },
    {
      sig: 'settleQuantumEpoch()',
      role: 'Permissionless Keeper',
      desc: 'Active after endTime within 1h SNAPSHOT_WINDOW. Checks Base Sequencer uptime, captures First Valid Round (updatedAt >= endTime) across phase boundaries, burns 10% non-reveal stakes, allocates Top 10 + Fairness, pays 2% Keeper reward.',
    },
    {
      sig: 'settleQuantumEpochWithHint(uint80 hintRoundId)',
      role: 'Keeper O(1) Proof',
      desc: 'Verifies caller-supplied hintRoundId in O(1) when >100 oracle rounds elapsed after endTime (exceeding MAX_ROUND_LOOKBACK), preventing freeze under high-frequency Chainlink updates.',
    },
    {
      sig: 'claimMiningReward(uint256 epochId)',
      role: 'User Tx (Post-Settle)',
      desc: 'Callable after statusCalculated or cancelled. Transfers remaining stake + minerRewardOwed[epochId][msg.sender] atomically.',
    },
    {
      sig: 'cancelEpochAfterOracleFailure()',
      role: 'Oracle Failsafe (6h)',
      desc: 'Callable after endTime + 6h ORACLE_FAILURE_GRACE strictly when snapshot search is DEFINITIVELY_NOT_FOUND. Blocks unsafe cancellation on UNKNOWN / incomplete phase history.',
    },
    {
      sig: 'cancelEpochAfterOracleFailureWithHint(uint80 hintRoundId)',
      role: 'Failsafe O(1) Proof',
      desc: 'Proves First Valid Round fell past endTime + 1h SNAPSHOT_WINDOW using hintRoundId when lookback > 100 rounds, safely unlocking 100% stake refund.',
    },
    {
      sig: 'emergencyCancelStuckEpoch()',
      role: 'Escape Hatch (3d)',
      desc: 'Callable by anyone after endTime + 3 days EMERGENCY_DELAY if snapshot remains non-FOUND or Base sequencer remains unhealthy. Unlocks 100% principal refund.',
    },
    {
      sig: 'setEpochDuration(uint256 newDuration)',
      role: 'onlyOwner',
      desc: 'Adjusts epochDuration (2 minutes to 1 day) strictly when current epoch has 0 miners and before commitEndTime.',
    },
    {
      sig: 'rescueSurplusTokens(address recipient, uint256 amount)',
      role: 'onlyOwner',
      desc: 'Transfers surplus tokens strictly above totalLockedStake + totalRewardLiability.',
    },
  ];

  const readGetters = [
    { name: 'getEpochTiming(epochId)', out: '(startTime, commitEndTime, endTime)' },
    {
      name: 'getEpochResult(epochId)',
      out: '(actualPrice, averagePrediction, averageRelativeError, totalStakedInEpoch, eligibleStake, slashedStake, minerCount, eligibleMinerCount, snapshotRoundId, snapshotTimestamp)',
    },
    { name: 'getEpochStatus(epochId)', out: '(snapshotCaptured, statusCalculated, cancelled, rewardClaimed)' },
    {
      name: 'getEpochAccounting(epochId)',
      out: '(mainRewardPool, fairnessRewardPool, mainRewardAllocated, fairnessRewardAllocated, keeperRewardAllocated, undistributedMainReward, undistributedFairnessReward, mintedCoins)',
    },
    {
      name: 'previewEpochSnapshot(epochId)',
      out: '(roundId, normalizedPrice, updatedAt)',
    },
    {
      name: 'previewEpochSnapshotStatus(epochId)',
      out: '(status [0=FOUND, 1=DEFINITIVELY_NOT_FOUND, 2=UNKNOWN], roundId, normalizedPrice, updatedAt)',
    },
    { name: 'isSequencerReady()', out: 'bool (sequencerUp && grace >= SEQUENCER_GRACE_PERIOD)' },
    { name: 'getMinersByEpoch(epochId)', out: 'address[]' },
    { name: 'minerData(epochId, miner)', out: '(commitment, prediction, stake, predictionError, committedAt, revealedAt, committed, revealed, eligible)' },
    { name: 'isTopTen(epochId, miner)', out: 'bool' },
    { name: 'minerRewardOwed(epochId, miner)', out: 'uint256' },
    { name: 'getEmissionStatus()', out: '(cycleIndex, periodIndex, cycleBaseBudget, periodBudget, periodMinted, periodRemaining, reserveRemaining)' },
    { name: 'accountingIsSolvent()', out: 'bool (balanceOf(this) >= totalLockedStake + totalRewardLiability)' },
  ];

  const alignmentMatrix = [
    { feature: 'Commit (1K–50K HBZ), Add Stake, Reveal & Claim Flows', target: 'commitPrediction / addStake / revealPrediction / claimMiningReward', status: 'ON-CHAIN' },
    { feature: 'First Valid Round Settlement + Hint O(1) + 2% Keeper Reward', target: 'settleQuantumEpoch() / settleQuantumEpochWithHint(uint80)', status: 'ON-CHAIN' },
    { feature: 'Live Snapshot Diagnostics & Base Sequencer Readiness', target: 'previewEpochSnapshotStatus(uint256) + isSequencerReady()', status: 'ON-CHAIN' },
    { feature: '6h Oracle Failure Cancellation & 3-Day Emergency Escape Hatch', target: 'cancelEpochAfterOracleFailure* / emergencyCancelStuckEpoch()', status: 'ON-CHAIN' },
    { feature: '10% Non-Reveal Penalty Slash & Burn', target: 'NON_REVEAL_PENALTY_BPS = 1,000 + _burn()', status: 'ON-CHAIN' },
    { feature: 'Top 3 (60% Main) & Rank 4–10 (40% Main if ≥10 Eligible)', target: '_distributeMain() + _distributeTopTen()', status: 'ON-CHAIN' },
    { feature: 'AES-GCM-256 Encrypted Salt Vault & QR Transfer', target: 'Browser LocalStorage + SubtleCrypto (Zero Server)', status: 'OFF-CHAIN SERVICE' },
    { feature: 'ETH/USD Exchange Spot Ticker', target: 'Coinbase / Binance Public REST API', status: 'OFF-CHAIN SERVICE' },
    { feature: 'Pre-Deployment Epoch Simulation Controls', target: 'Activated only when VITE_HBZ_CONTRACT_ADDRESS is unset or Demo ON', status: 'DEMO' },
  ];

  return (
    <div className="relative max-w-7xl mx-auto pb-10">
      <QuantumWaveBackground variant="reference" className="rounded-2xl" />
      <div className="relative z-10 space-y-6 sm:space-y-8">
        <QuantumModuleHeader
          subsystem="SOURCE-VERIFIED SPECIFICATION"
          context="QuantumHeisenbergToken.sol (Solidity ^0.8.24)"
          title="Smart Contract Alignment & Architecture Reference"
          subtitle="Canonical mapping between interface capabilities, ABI selectors, commitment hash parity, and Base settlement execution."
          icon="documentation"
        />

        {/* Feature-to-Contract Alignment Audit Matrix */}
        <QuantumPanel className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-heading font-bold text-base sm:text-lg text-[#F1F5FF] flex items-center gap-2">
              <OctagonalMotif size={15} variant="cyan" />
              <HBZIcon name="documentation" size={18} className="text-[#32DDED]" />
              <span>Dashboard Feature &amp; Contract Alignment Matrix</span>
              <HBZWithLogo size="2xs" className="ml-1" />
            </h3>
            <span className="text-[11px] font-mono-num text-[#34D399]">1:1 ABI &amp; BYTECODE VERIFIED</span>
          </div>

          {/* Mobile Cards */}
          <div className="block md:hidden divide-y divide-subtle rounded-xl border border-subtle bg-[#070B16]">
            {alignmentMatrix.map((row) => (
              <div key={row.feature} className="p-3.5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[#F1F5FF]">{row.feature}</span>
                  <QuantumStatusIndicator kind={row.status} className="text-[10px]" />
                </div>
                <div className="font-mono-num text-[11px] text-[#B8C5D9] break-words">{row.target}</div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-subtle">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#0B1221] border-b border-subtle text-[#8D9BB3] uppercase text-[10px]">
                  <th className="py-2.5 px-4">Dashboard Capability</th>
                  <th className="py-2.5 px-4">Verified Source Mapping</th>
                  <th className="py-2.5 px-4 text-right">Execution Layer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle bg-[#070B16]">
                {alignmentMatrix.map((row) => (
                  <tr key={row.feature} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-medium text-[#F1F5FF]">{row.feature}</td>
                    <td className="py-2.5 px-4 font-mono-num text-[#B8C5D9]">{row.target}</td>
                    <td className="py-2.5 px-4 text-right">
                      <QuantumStatusIndicator kind={row.status} className="text-[10px] justify-end" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QuantumPanel>

        {/* Cryptographic Hash Construction Guide */}
        <QuantumPanel className="p-4 sm:p-6 space-y-4">
          <h3 className="font-heading font-bold text-base sm:text-lg text-[#F1F5FF] flex items-center gap-2">
            <OctagonalMotif size={15} variant="magenta" />
            <HBZIcon name="code" size={18} className="text-[#EC00FF]" />
            <span>Commitment Hash Specification (Solidity Parity)</span>
          </h3>
          <p className="text-xs text-[#B8C5D9] leading-relaxed">
            Commitments are calculated strictly with <strong>standard Solidity abi.encode</strong> (not abi.encodePacked) binding contract address, chainId, epochId, miner address, 18-decimal scaled price, and 32-byte salt.
          </p>

          <QuantumChamber className="p-3.5 sm:p-4 font-mono-num text-xs text-[#32DDED] overflow-x-auto break-all sm:break-normal">
            keccak256(abi.encode(address(this), block.chainid, currentEpoch, msg.sender, predictedPrice, salt))
          </QuantumChamber>
        </QuantumPanel>

        {/* Transaction Functions */}
        <div className="space-y-4">
          <h3 className="font-heading font-bold text-base sm:text-lg text-[#F1F5FF] flex items-center gap-2">
            <OctagonalMotif size={15} variant="cyan" />
            <HBZIcon name="shield" size={18} className="text-[#34D399]" />
            <span>Verified State-Changing Contract Functions</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 text-xs">
            {contractFunctions.map((fn) => (
              <QuantumPanel key={fn.sig} className="p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-num font-semibold text-[#32DDED] break-all">{fn.sig}</span>
                  <span className="text-[10px] font-mono-num text-[#8D9BB3] shrink-0">
                    {fn.role}
                  </span>
                </div>
                <p className="text-[#B8C5D9] leading-relaxed">{fn.desc}</p>
              </QuantumPanel>
            ))}
          </div>
        </div>

        {/* View Getters */}
        <div className="space-y-4">
          <h3 className="font-heading font-bold text-base sm:text-lg text-[#F1F5FF] flex items-center gap-2">
            <OctagonalMotif size={15} variant="cobalt" />
            <HBZIcon name="database" size={18} className="text-[#6F85FF]" />
            <span>Verified Read / View Functions (Internal Epochs Mapping)</span>
          </h3>
          <p className="text-xs text-[#B8C5D9]">
            Because <code className="text-[#32DDED]">mapping(uint256 =&gt; EpochData) internal epochs</code> is internal in Solidity, the dApp reads epoch telemetry exclusively via the specialized public getters below:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {readGetters.map((g) => (
              <QuantumChamber key={g.name} className="p-3.5 space-y-1">
                <div className="font-mono-num font-semibold text-[#34D399] break-all">{g.name}</div>
                <div className="font-mono-num text-[11px] text-[#B8C5D9] break-all">Returns: {g.out}</div>
              </QuantumChamber>
            ))}
          </div>
        </div>

        {/* Copy ABI Button */}
        <QuantumPanel className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-heading font-semibold text-base text-[#F1F5FF] flex items-center gap-2">
              <HBZWithLogo size="xs" />
              <span>QuantumHeisenbergToken ABI Export</span>
            </h4>
            <p className="text-xs text-[#B8C5D9] mt-0.5">
              Verified JSON ABI matching {abiSummary.views} view/constant getters, {abiSummary.writes} write transactions, {abiSummary.events} events, and {abiSummary.errors} custom errors.
            </p>
          </div>

          <button
            onClick={handleCopyAbi}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[42px] quantum-chamber hover:border-[#32DDED] text-[#F1F5FF] text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <HBZIcon name={copiedAbi ? 'check' : 'copy'} size={16} className={copiedAbi ? 'text-[#34D399]' : ''} />
            <span>{copiedAbi ? 'ABI Copied to Clipboard' : 'Copy Verified ABI (JSON)'}</span>
          </button>
        </QuantumPanel>
      </div>
    </div>
  );
}
