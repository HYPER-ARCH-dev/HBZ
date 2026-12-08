/**
 * Pure deterministic protocol math & validation helpers
 * Mirrors QuantumHeisenbergToken.sol integer arithmetic and bounds.
 */

import { PROTOCOL_CONSTANTS } from '../contracts/config';

export interface SequencerCheckInput {
  answer: bigint;
  startedAt: bigint;
  nowSeconds: bigint;
}

export interface OracleRoundInput {
  roundId: bigint;
  answer: bigint;
  updatedAt: bigint;
  answeredInRound: bigint;
  feedDecimals: number;
  nowSeconds: bigint;
}

export interface SettlementDistributionInput {
  theoreticalReward: bigint;
  periodRemaining: bigint;
  reserveRemaining: bigint;
  eligibleCount: number;
  ineligibleRevealedCount: number;
}

export interface SettlementDistributionResult {
  boundedTheoretical: bigint;
  keeperReward: bigint;
  fairnessPool: bigint;
  mainPool: bigint;
  topThreePool: bigint;
  otherPool: bigint;
  topThreeAllocated: [bigint, bigint, bigint];
  otherPoolDeferred: boolean;
  otherPoolCapPerMiner: bigint;
  fairnessAllocatedMax: bigint;
  undistributedMain: bigint;
}

/**
 * Mirrors Solidity _isSequencerUp():
 * answer == 0 && startedAt > 0 && block.timestamp >= startedAt + SEQUENCER_GRACE_PERIOD
 */
export function evaluateSequencerUptime({ answer, startedAt, nowSeconds }: SequencerCheckInput): {
  sequencerUp: boolean;
  gracePassed: boolean;
} {
  const sequencerUp = answer === 0n && startedAt > 0n;
  const gracePassed =
    sequencerUp && nowSeconds >= startedAt + BigInt(PROTOCOL_CONSTANTS.SEQUENCER_GRACE_PERIOD_SECONDS);
  return { sequencerUp, gracePassed };
}

/**
 * Mirrors Solidity _readValidPrice() validation checks
 */
export function validateOracleRound(input: OracleRoundInput): {
  valid: boolean;
  reason?: string;
  normalizedPriceScaled: bigint;
} {
  if (input.feedDecimals < 0 || input.feedDecimals > 18) {
    return { valid: false, reason: 'InvalidOracle: feedDecimals > 18', normalizedPriceScaled: 0n };
  }
  if (input.answer <= 0n) {
    return { valid: false, reason: 'InvalidOracle: answer <= 0', normalizedPriceScaled: 0n };
  }
  if (input.updatedAt <= 0n) {
    return { valid: false, reason: 'InvalidOracle: updatedAt == 0', normalizedPriceScaled: 0n };
  }
  if (input.answeredInRound < input.roundId) {
    return { valid: false, reason: 'InvalidOracle: stale answeredInRound', normalizedPriceScaled: 0n };
  }
  const scale = 10n ** BigInt(18 - input.feedDecimals);
  const normalizedPriceScaled = input.answer * scale;
  if (normalizedPriceScaled > PROTOCOL_CONSTANTS.MAX_PREDICTED_PRICE) {
    return { valid: false, reason: 'InvalidOracle: exceeds MAX_PREDICTED_PRICE', normalizedPriceScaled: 0n };
  }

  const isStale =
    input.nowSeconds > input.updatedAt &&
    input.nowSeconds - input.updatedAt > BigInt(PROTOCOL_CONSTANTS.MAX_ORACLE_AGE_SECONDS);

  return {
    valid: true,
    reason: isStale ? 'MAX_ORACLE_AGE exceeded' : undefined,
    normalizedPriceScaled,
  };
}

/**
 * Mirrors Solidity linear 2.00% tolerance check:
 * (delta * BPS_DENOMINATOR) <= (actualPrice * ACCURACY_TOLERANCE_BPS)
 */
export function isPredictionEligible(predictedScaled: bigint, actualPriceScaled: bigint): {
  delta: bigint;
  eligible: boolean;
} {
  if (actualPriceScaled <= 0n) return { delta: 0n, eligible: false };
  const delta =
    predictedScaled > actualPriceScaled
      ? predictedScaled - actualPriceScaled
      : actualPriceScaled - predictedScaled;
  const eligible =
    delta * BigInt(PROTOCOL_CONSTANTS.BPS_DENOMINATOR) <=
    actualPriceScaled * BigInt(PROTOCOL_CONSTANTS.ACCURACY_TOLERANCE_BPS);
  return { delta, eligible };
}

/**
 * Mirrors Solidity 10% non-reveal slash & burn:
 * penalty = (stake * NON_REVEAL_PENALTY_BPS) / BPS_DENOMINATOR
 */
export function calculateNonRevealSlash(stakeWei: bigint): {
  slashedBurned: bigint;
  returnedStake: bigint;
} {
  const slashedBurned =
    (stakeWei * BigInt(PROTOCOL_CONSTANTS.NON_REVEAL_PENALTY_BPS)) /
    BigInt(PROTOCOL_CONSTANTS.BPS_DENOMINATOR);
  return {
    slashedBurned,
    returnedStake: stakeWei - slashedBurned,
  };
}

/**
 * Mirrors Solidity stake validation for commitPrediction / addStake
 */
export function validateStakeBounds(currentStakeWei: bigint, additionalStakeWei: bigint, isNewCommit: boolean): boolean {
  if (additionalStakeWei <= 0n) return false;
  const total = currentStakeWei + additionalStakeWei;
  if (isNewCommit && total < PROTOCOL_CONSTANTS.MIN_STAKE) return false;
  if (total > PROTOCOL_CONSTANTS.MAX_STAKE) return false;
  return true;
}

/**
 * Mirrors Solidity epoch pool split & floor rounding:
 * - boundedTheoretical = min(theoreticalReward, periodRemaining, reserveRemaining, MAX_EPOCH_REWARD)
 * - keeperReward = (bounded * 200) / 10_000 (2%)
 * - fairnessPool = (bounded * 100) / 10_000 (1%)
 * - mainPool = bounded - keeperReward - fairnessPool (97%)
 * - topThreePool = (mainPool * 6_000) / 10_000 (60% of Main, 3:2:1 weights out of 6)
 * - otherPool = mainPool - topThreePool (40% of Main, unlocked ONLY if eligibleCount >= 10)
 */
export function calculateSettlementPools(input: SettlementDistributionInput): SettlementDistributionResult {
  let bounded = input.theoreticalReward;
  if (bounded > PROTOCOL_CONSTANTS.MAX_EPOCH_REWARD) bounded = PROTOCOL_CONSTANTS.MAX_EPOCH_REWARD;
  if (bounded > input.periodRemaining) bounded = input.periodRemaining;
  if (bounded > input.reserveRemaining) bounded = input.reserveRemaining;

  const bps = BigInt(PROTOCOL_CONSTANTS.BPS_DENOMINATOR);
  const keeperReward = (bounded * BigInt(PROTOCOL_CONSTANTS.KEEPER_REWARD_BPS)) / bps;
  const fairnessPool = (bounded * BigInt(PROTOCOL_CONSTANTS.FAIRNESS_REWARD_BPS)) / bps;
  const mainPool = bounded - keeperReward - fairnessPool;

  const topThreePool = (mainPool * BigInt(PROTOCOL_CONSTANTS.TOP_THREE_POOL_BPS)) / bps;
  const otherPool = mainPool - topThreePool;

  const r1 = input.eligibleCount >= 1 ? (topThreePool * 3n) / 6n : 0n;
  const r2 = input.eligibleCount >= 2 ? (topThreePool * 2n) / 6n : 0n;
  const r3 = input.eligibleCount >= 3 ? (topThreePool * 1n) / 6n : 0n;

  const otherPoolDeferred = input.eligibleCount < PROTOCOL_CONSTANTS.MIN_ELIGIBLE_FOR_TOP_TEN;
  const topThreeAllocSum = r1 + r2 + r3;

  let otherAllocSum = 0n;
  if (!otherPoolDeferred) {
    const slots = Math.min(input.eligibleCount, PROTOCOL_CONSTANTS.TOP_REWARD_SLOTS);
    const weights = PROTOCOL_CONSTANTS.TOP_TEN_RANK_WEIGHTS; // [8,7,6,5,4,3,2]
    const totalWeight = BigInt(PROTOCOL_CONSTANTS.TOP_TEN_WEIGHT_TOTAL); // 35
    for (let i = 3; i < slots; i++) {
      let share = (otherPool * BigInt(weights[i - 3])) / totalWeight;
      if (share > r3) share = r3;
      otherAllocSum += share;
    }
  }

  const undistributedMain = mainPool - topThreeAllocSum - otherAllocSum;
  const fairnessAllocatedMax = input.ineligibleRevealedCount > 0 ? fairnessPool : 0n;

  return {
    boundedTheoretical: bounded,
    keeperReward,
    fairnessPool,
    mainPool,
    topThreePool,
    otherPool,
    topThreeAllocated: [r1, r2, r3],
    otherPoolDeferred,
    otherPoolCapPerMiner: r3,
    fairnessAllocatedMax,
    undistributedMain,
  };
}

/**
 * Mirrors Solidity getEmissionPeriodBudget(cycleBaseBudget, periodIndex)
 */
export function computeEmissionPeriodBudget(cycleBaseBudget: bigint, periodIndex: number): bigint {
  let budget = cycleBaseBudget;
  for (let i = 0; i < periodIndex; i++) {
    budget =
      (budget * BigInt(PROTOCOL_CONSTANTS.EMISSION_RETAIN_BPS)) /
      BigInt(PROTOCOL_CONSTANTS.EMISSION_BPS);
  }
  return budget;
}
