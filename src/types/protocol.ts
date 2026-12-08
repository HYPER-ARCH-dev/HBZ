/**
 * Quantum Heisenberg (HBZ) Protocol Type Definitions
 * Strictly mirrors structs and getter tuples in QuantumHeisenbergToken.sol
 */

export type EpochPhase =
  | 'COMMIT_PHASE'
  | 'REVEAL_PHASE'
  | 'READY_FOR_SETTLEMENT'
  | 'AWAITING_CANCELLATION_GRACE'
  | 'CANCELLABLE'
  | 'SETTLED'
  | 'CANCELLED';

export interface EpochData {
  epochId: bigint;
  // getEpochTiming
  startTime: bigint;
  commitEndTime: bigint;
  endTime: bigint;
  // getEpochResult
  actualPrice: bigint;
  averagePrediction: bigint;
  averageRelativeError: bigint;
  totalStakedInEpoch: bigint;
  eligibleStake: bigint;
  slashedStake: bigint;
  minerCount: number;
  eligibleMinerCount: number;
  snapshotRoundId: bigint;
  snapshotTimestamp: bigint;
  // getEpochStatus
  snapshotCaptured: boolean;
  statusCalculated: boolean;
  cancelled: boolean;
  rewardClaimed: bigint;
  // getEpochAccounting
  mainRewardPool: bigint;
  fairnessRewardPool: bigint;
  mainRewardAllocated: bigint;
  fairnessRewardAllocated: bigint;
  keeperRewardAllocated: bigint;
  undistributedMainReward: bigint;
  undistributedFairnessReward: bigint;
  mintedCoins: bigint;
}

export interface MinerData {
  commitment: `0x${string}`;
  prediction: bigint;
  stake: bigint;
  predictionError: bigint;
  committedAt: bigint;
  revealedAt: bigint;
  committed: boolean;
  revealed: boolean;
  eligible: boolean;
}

export interface StoredCommitment {
  epochId: string;
  minerAddress: string;
  predictedPriceUsd: string;
  predictedPriceScaled: string;
  stakeAmount: string;
  salt: `0x${string}`;
  commitmentHash: `0x${string}`;
  createdAt: number;
  contractAddress: string;
  chainId: number;
  revealed?: boolean;
  revealTxHash?: string;
  backedUp?: boolean;
  backedUpAt?: number;
}

export interface LeaderboardEntry {
  rank: number;
  miner: `0x${string}`;
  stake: bigint;
  prediction: bigint;
  predictionError: bigint;
  committedAt: bigint;
  revealedAt: bigint;
  committed: boolean;
  revealed: boolean;
  eligible: boolean;
  isTopTen: boolean;
  rewardOwed: bigint;
}

export interface EpochAccounting {
  mainRewardPool: bigint;
  fairnessRewardPool: bigint;
  mainRewardAllocated: bigint;
  fairnessRewardAllocated: bigint;
  keeperRewardAllocated: bigint;
  undistributedMainReward: bigint;
  undistributedFairnessReward: bigint;
  mintedCoins: bigint;
}

export interface TxStatus {
  state: 'idle' | 'pending' | 'confirmed' | 'failed';
  hash?: string;
  error?: string;
  title?: string;
  description?: string;
}

export interface EmissionStatus {
  cycleIndex: number;
  periodIndex: number;
  cycleBaseBudget: bigint;
  periodBudget: bigint;
  periodMinted: bigint;
  periodRemaining: bigint;
  reserveRemaining: bigint;
  emissionStartTime?: number;
  periodDaysRemaining?: number;
}

export interface HistoricalEpochRecord {
  epochId: number;
  oracleSettlementPriceUsd: number;
  averagePredictionUsd: number;
  deltaUsd: number;
  deltaBps: number;
  within2PercentThreshold: boolean;
  toleranceUpperUsd: number;
  toleranceLowerUsd: number;
  minerCount: number;
  eligibleMinerCount: number;
  totalStakedHbz: number;
  slashedHbz: number;
  mintedHbz: number;
  keeperRewardHbz: number;
  mainAllocatedHbz: number;
  fairnessDistributedHbz: number;
  undistributedHbz: number;
  chainlinkRoundId: string;
  settledAtTimestamp: number;
  winningMiner: string;
  winningMinerPredictionUsd: number;
  winningMinerErrorUsd: number;
  isOnChain: boolean;
}

export interface EncryptedVaultBackup {
  version: 'hbz-encrypted-vault-v1';
  algorithm: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string; // hex
  iv: string; // hex
  ciphertext: string; // hex
  createdAt: number;
  commitmentCount: number;
  appletId?: string;
}
