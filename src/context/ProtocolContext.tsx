/**
 * Protocol Context for Quantum Heisenberg Token (HBZ)
 * Strictly aligned 1:1 with QuantumHeisenbergToken.sol on Base.
 * - When deployed (!isDemoMode && contractAddress): executes real RPC multicalls/reads & signed txs.
 * - When NOT DEPLOYED or in Sandbox DEMO mode: runs a deterministic local simulation clearly flagged as DEMO.
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { createWalletClient, custom, parseEther } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { useWallet } from './WalletContext';
import { PROTOCOL_CONSTANTS } from '../contracts/config';
import { getSharedPublicClient, isPageVisible } from '../contracts/rpcClient';
import { computeEpochRemainingSeconds } from '../utils/epochClock';
import { QUANTUM_HEISENBERG_ABI } from '../contracts/abi';
import {
  EpochData,
  EpochPhase,
  MinerData,
  LeaderboardEntry,
  EmissionStatus,
  HistoricalEpochRecord,
} from '../types/protocol';
import {
  calculateCommitmentHash,
  parseUsdPriceToScaled,
  saveCommitment,
  markCommitmentRevealed,
  removeCommitment,
} from '../utils/crypto';
import {
  fetchLiveMarketPrice,
  fetchChainlinkOracleData,
  LiveMarketData,
  ChainlinkOracleData,
} from '../services/oracleService';

interface ProtocolContextType {
  // Provenance flag: true ONLY when reading verified on-chain state
  isLiveOnChain: boolean;
  onChainError: string | null;

  // Global Contract State
  totalSupply: bigint;
  contractOwner: `0x${string}` | null;
  epochDurationSeconds: number;
  onChainPriceFeed: `0x${string}` | null;
  onChainSequencerFeed: `0x${string}` | null;
  currentEpoch: bigint;
  epochData: EpochData | null;
  epochPhase: EpochPhase;
  phaseRemainingSeconds: number;
  totalLockedStake: bigint;
  totalRewardLiability: bigint;
  totalMiningMinted: bigint;
  miningReserveRemaining: bigint;
  isSolvent: boolean;
  emissionStatus: EmissionStatus;
  historicalEpochs: HistoricalEpochRecord[];

  // User Miner State
  userMinerData: MinerData | null;
  userClaimableReward: bigint;
  userClaimableStake: bigint;
  userRewardHistory: Array<{
    epochId: bigint;
    stake: bigint;
    reward: bigint;
    claimed: boolean;
    cancelled?: boolean;
    slashed?: boolean;
  }>;

  // Oracle & Spot
  liveSpotData: LiveMarketData | null;
  chainlinkData: ChainlinkOracleData | null;
  sequencerReadyOnChain: boolean | null;
  epochSnapshotPreview: {
    status: 0 | 1 | 2;
    roundId: bigint;
    normalizedPrice: bigint;
    updatedAt: bigint;
  } | null;
  isLoadingData: boolean;

  // Leaderboard State
  leaderboard: LeaderboardEntry[];
  selectedEpochId: bigint;
  setSelectedEpochId: (ep: bigint) => void;
  selectedEpochData: EpochData | null;

  // Real Smart Contract Write Functions
  commitPrediction: (predictedPriceUsd: string, stakeAmountHbz: string, providedSalt?: `0x${string}`) => Promise<boolean>;
  addStake: (additionalStakeHbz: string) => Promise<boolean>;
  revealPrediction: (predictedPriceUsd: string, salt: `0x${string}`) => Promise<boolean>;
  settleQuantumEpoch: (hintRoundId?: bigint) => Promise<boolean>;
  claimMiningReward: (epochId: bigint) => Promise<boolean>;
  cancelEpochAfterOracleFailure: (hintRoundId?: bigint) => Promise<boolean>;
  emergencyCancelStuckEpoch: () => Promise<boolean>;
  setEpochDuration: (newDurationSeconds: number) => Promise<boolean>;
  refreshOnChainState: () => Promise<void>;

  // Sandbox Simulation Controls (active ONLY in DEMO mode)
  advanceSimulationPhase: () => void;
  resetDemoProtocol: () => void;
}

const ProtocolContext = createContext<ProtocolContextType | undefined>(undefined);

function createEmptyEpoch(epochId: bigint, startTime: bigint, durationSec: bigint = 600n): EpochData {
  return {
    epochId,
    startTime,
    commitEndTime: startTime + durationSec / 2n,
    endTime: startTime + durationSec,
    actualPrice: 0n,
    averagePrediction: 0n,
    averageRelativeError: 0n,
    totalStakedInEpoch: 0n,
    eligibleStake: 0n,
    slashedStake: 0n,
    minerCount: 0,
    eligibleMinerCount: 0,
    snapshotRoundId: 0n,
    snapshotTimestamp: 0n,
    snapshotCaptured: false,
    statusCalculated: false,
    cancelled: false,
    rewardClaimed: 0n,
    mainRewardPool: 0n,
    fairnessRewardPool: 0n,
    mainRewardAllocated: 0n,
    fairnessRewardAllocated: 0n,
    keeperRewardAllocated: 0n,
    undistributedMainReward: 0n,
    undistributedFairnessReward: 0n,
    mintedCoins: 0n,
  };
}

export function ProtocolProvider({ children }: { children: React.ReactNode }) {
  const {
    address,
    chainId,
    selectedReadChainId,
    isWrongNetwork,
    contractAddress,
    isDeployed,
    contractVerified,
    contractVerificationError,
    isDemoMode,
    demoAddress,
    activeProvider,
    setPendingTx,
    setConfirmedTx,
    setFailedTx,
    refreshWalletBalances,
  } = useWallet();

  const isLiveOnChain = Boolean(
    isDeployed && contractAddress && contractVerified && !isDemoMode && !isWrongNetwork
  );
  const activeAddress = address || (isDemoMode ? demoAddress : null);
  const activeChainId = chainId && !isWrongNetwork ? chainId : selectedReadChainId;

  // Oracle & Spot
  const [liveSpotData, setLiveSpotData] = useState<LiveMarketData | null>(null);
  const [chainlinkData, setChainlinkData] = useState<ChainlinkOracleData | null>(null);
  const [sequencerReadyOnChain, setSequencerReadyOnChain] = useState<boolean | null>(null);
  const [epochSnapshotPreview, setEpochSnapshotPreview] = useState<{
    status: 0 | 1 | 2;
    roundId: bigint;
    normalizedPrice: bigint;
    updatedAt: bigint;
  } | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [onChainError, setOnChainError] = useState<string | null>(null);

  // Global Contract State
  const [totalSupply, setTotalSupply] = useState<bigint>(PROTOCOL_CONSTANTS.INITIAL_RELEASE);
  const [contractOwner, setContractOwner] = useState<`0x${string}` | null>(null);
  const [epochDurationSeconds, setEpochDurationSeconds] = useState<number>(PROTOCOL_CONSTANTS.DEFAULT_EPOCH_DURATION);
  const [onChainPriceFeed, setOnChainPriceFeed] = useState<`0x${string}` | null>(null);
  const [onChainSequencerFeed, setOnChainSequencerFeed] = useState<`0x${string}` | null>(null);

  const [currentEpoch, setCurrentEpoch] = useState<bigint>(1n);
  const [selectedEpochId, setSelectedEpochId] = useState<bigint>(1n);
  const [epochData, setEpochData] = useState<EpochData | null>(null);
  const [selectedEpochData, setSelectedEpochData] = useState<EpochData | null>(null);
  const [userMinerData, setUserMinerData] = useState<MinerData | null>(null);
  const [totalLockedStake, setTotalLockedStake] = useState<bigint>(0n);
  const [totalRewardLiability, setTotalRewardLiability] = useState<bigint>(0n);
  const [totalMiningMinted, setTotalMiningMinted] = useState<bigint>(0n);
  const [contractReserveRemaining, setContractReserveRemaining] = useState<bigint>(PROTOCOL_CONSTANTS.MINING_RESERVE);
  const [isSolvent, setIsSolvent] = useState<boolean>(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [userRewardHistory, setUserRewardHistory] = useState<
    Array<{
      epochId: bigint;
      stake: bigint;
      reward: bigint;
      claimed: boolean;
      cancelled?: boolean;
      slashed?: boolean;
    }>
  >([]);

  // Initial DEMO settlement history starts empty to match currentEpoch #1 and totalMiningMinted = 0.
  // Settled records are appended only when epochs actually settle in DEMO or read from chain in LIVE.
  const DEFAULT_DEMO_HISTORICAL_EPOCHS: HistoricalEpochRecord[] = useMemo(() => [], []);

  const [historicalEpochs, setHistoricalEpochs] = useState<HistoricalEpochRecord[]>(DEFAULT_DEMO_HISTORICAL_EPOCHS);

  // Adaptive Emission Cycle State
  const [emissionStatus, setEmissionStatus] = useState<EmissionStatus>({
    cycleIndex: 0,
    periodIndex: 0,
    cycleBaseBudget: PROTOCOL_CONSTANTS.INITIAL_CYCLE_BASE_BUDGET,
    periodBudget: PROTOCOL_CONSTANTS.INITIAL_CYCLE_BASE_BUDGET,
    periodMinted: 0n,
    periodRemaining: PROTOCOL_CONSTANTS.INITIAL_CYCLE_BASE_BUDGET,
    reserveRemaining: PROTOCOL_CONSTANTS.MINING_RESERVE,
    emissionStartTime: Math.floor(Date.now() / 1000) - 86400 * 5,
    periodDaysRemaining: 175,
  });

  // Boundary-triggered phase tick (fires strictly at phase transitions instead of every 1,000ms)
  const [phaseBoundaryTick, setPhaseBoundaryTick] = useState<number>(0);

  // Build shared cached public client with automatic Multicall3 batching
  const getPublicClient = useCallback(() => {
    return getSharedPublicClient(activeChainId);
  }, [activeChainId]);

  // Helper to read a full EpochData object from the 4 Solidity getter functions
  const fetchOnChainEpochData = useCallback(
    async (client: ReturnType<typeof getPublicClient>, contractAddr: `0x${string}`, epId: bigint): Promise<EpochData> => {
      const [timing, result, status, accounting] = await Promise.all([
        client.readContract({
          address: contractAddr,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'getEpochTiming',
          args: [epId],
        }),
        client.readContract({
          address: contractAddr,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'getEpochResult',
          args: [epId],
        }),
        client.readContract({
          address: contractAddr,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'getEpochStatus',
          args: [epId],
        }),
        client.readContract({
          address: contractAddr,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'getEpochAccounting',
          args: [epId],
        }),
      ]);

      return {
        epochId: epId,
        startTime: timing[0],
        commitEndTime: timing[1],
        endTime: timing[2],
        actualPrice: result[0],
        averagePrediction: result[1],
        averageRelativeError: result[2],
        totalStakedInEpoch: result[3],
        eligibleStake: result[4],
        slashedStake: result[5],
        minerCount: Number(result[6]),
        eligibleMinerCount: Number(result[7]),
        snapshotRoundId: result[8],
        snapshotTimestamp: result[9],
        snapshotCaptured: status[0],
        statusCalculated: status[1],
        cancelled: status[2],
        rewardClaimed: status[3],
        mainRewardPool: accounting[0],
        fairnessRewardPool: accounting[1],
        mainRewardAllocated: accounting[2],
        fairnessRewardAllocated: accounting[3],
        keeperRewardAllocated: accounting[4],
        undistributedMainReward: accounting[5],
        undistributedFairnessReward: accounting[6],
        mintedCoins: accounting[7],
      };
    },
    []
  );

  // Helper to build deterministic leaderboard from on-chain miners list
  const fetchOnChainLeaderboard = useCallback(
    async (client: ReturnType<typeof getPublicClient>, contractAddr: `0x${string}`, epId: bigint): Promise<LeaderboardEntry[]> => {
      const miners = (await client.readContract({
        address: contractAddr,
        abi: QUANTUM_HEISENBERG_ABI,
        functionName: 'getMinersByEpoch',
        args: [epId],
      })) as `0x${string}`[];

      if (!miners || miners.length === 0) return [];

      const entries = await Promise.all(
        miners.map(async (miner) => {
          const [md, rewardOwed, topTenFlag] = await Promise.all([
            client.readContract({
              address: contractAddr,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'minerData',
              args: [epId, miner],
            }),
            client.readContract({
              address: contractAddr,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'minerRewardOwed',
              args: [epId, miner],
            }),
            client.readContract({
              address: contractAddr,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'isTopTen',
              args: [epId, miner],
            }),
          ]);

          return {
            rank: 0,
            miner,
            prediction: md[1],
            stake: md[2],
            predictionError: md[3],
            committedAt: md[4],
            revealedAt: md[5],
            committed: md[6],
            revealed: md[7],
            eligible: md[8],
            isTopTen: topTenFlag,
            rewardOwed,
          } as LeaderboardEntry;
        })
      );

      // Sort by exact contract ranking rules:
      // 1. Eligible & revealed first, then smallest predictionError, then earliest revealedAt, then lowest uint160(address)
      entries.sort((a, b) => {
        if (a.revealed !== b.revealed) return a.revealed ? -1 : 1;
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        if (a.predictionError !== b.predictionError) {
          return a.predictionError < b.predictionError ? -1 : 1;
        }
        if (a.revealedAt !== b.revealedAt) {
          return a.revealedAt < b.revealedAt ? -1 : 1;
        }
        return BigInt(a.miner) < BigInt(b.miner) ? -1 : 1;
      });

      return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
    },
    []
  );

  // REAL ON-CHAIN REFRESH
  const refreshOnChainState = useCallback(async () => {
    if (!isLiveOnChain || !contractAddress) return;
    try {
      setOnChainError(null);
      const client = getPublicClient();

      const [
        supply,
        curEpoch,
        epDur,
        locked,
        liability,
        minted,
        resRem,
        solvent,
        emStatus,
        emStart,
        pFeed,
        sFeed,
        ownerAddr,
      ] = await Promise.all([
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'totalSupply' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'currentEpoch' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'epochDuration' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'totalLockedStake' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'totalRewardLiability' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'totalMiningMinted' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'miningReserveRemaining' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'accountingIsSolvent' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'getEmissionStatus' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'emissionStartTime' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'priceFeed' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'sequencerUptimeFeed' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'owner' }),
      ]);

      setTotalSupply(supply);
      setCurrentEpoch(curEpoch);
      setEpochDurationSeconds(Number(epDur));
      setTotalLockedStake(locked);
      setTotalRewardLiability(liability);
      setTotalMiningMinted(minted);
      setContractReserveRemaining(resRem);
      setIsSolvent(solvent);
      setOnChainPriceFeed(pFeed);
      setOnChainSequencerFeed(sFeed);
      setContractOwner(ownerAddr);

      const cycleIdx = Number(emStatus[0]);
      const periodIdx = Number(emStatus[1]);
      const startSec = Number(emStart);
      const periodEndSec =
        startSec +
        cycleIdx * PROTOCOL_CONSTANTS.EMISSION_CYCLE_DURATION_SECONDS +
        (periodIdx + 1) * PROTOCOL_CONSTANTS.EMISSION_PERIOD_SECONDS;
      const daysRem = Math.max(0, Math.ceil((periodEndSec - Math.floor(Date.now() / 1000)) / 86400));

      setEmissionStatus({
        cycleIndex: cycleIdx,
        periodIndex: periodIdx,
        cycleBaseBudget: emStatus[2],
        periodBudget: emStatus[3],
        periodMinted: emStatus[4],
        periodRemaining: emStatus[5],
        reserveRemaining: emStatus[6],
        emissionStartTime: startSec,
        periodDaysRemaining: daysRem,
      });

      const targetSelect = selectedEpochId > curEpoch ? curEpoch : selectedEpochId;
      if (targetSelect !== selectedEpochId) setSelectedEpochId(targetSelect);

      const curEpData = await fetchOnChainEpochData(client, contractAddress, curEpoch);
      setEpochData(curEpData);

      const selEpData =
        targetSelect === curEpoch ? curEpData : await fetchOnChainEpochData(client, contractAddress, targetSelect);
      setSelectedEpochData(selEpData);

      const lb = await fetchOnChainLeaderboard(client, contractAddress, targetSelect);
      setLeaderboard(lb);

      const [seqReady, snapDiag] = await Promise.all([
        client
          .readContract({
            address: contractAddress,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'isSequencerReady',
          })
          .catch(() => null),
        client
          .readContract({
            address: contractAddress,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'previewEpochSnapshotStatus',
            args: [curEpoch],
          })
          .catch(() => null),
      ]);
      setSequencerReadyOnChain(typeof seqReady === 'boolean' ? seqReady : null);
      if (snapDiag && Array.isArray(snapDiag)) {
        const st = Number(snapDiag[0]);
        setEpochSnapshotPreview({
          status: (st === 0 ? 0 : st === 1 ? 1 : 2) as 0 | 1 | 2,
          roundId: BigInt(snapDiag[1] || 0n),
          normalizedPrice: BigInt(snapDiag[2] || 0n),
          updatedAt: BigInt(snapDiag[3] || 0n),
        });
      } else {
        setEpochSnapshotPreview(null);
      }

      // User miner state & recent claimable history
      if (activeAddress) {
        const md = await client.readContract({
          address: contractAddress,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'minerData',
          args: [curEpoch, activeAddress],
        });
        setUserMinerData({
          commitment: md[0],
          prediction: md[1],
          stake: md[2],
          predictionError: md[3],
          committedAt: md[4],
          revealedAt: md[5],
          committed: md[6],
          revealed: md[7],
          eligible: md[8],
        });

        // Scan up to last 12 epochs for user claimable or claimed stakes/rewards
        const startScan = curEpoch > 12n ? curEpoch - 12n : 1n;
        const scanIds: bigint[] = [];
        for (let id = curEpoch; id >= startScan; id--) {
          scanIds.push(id);
          if (id === 1n) break;
        }
        const historyItems = await Promise.all(
          scanIds.map(async (id) => {
            const [mRow, rOwed, epSt] = await Promise.all([
              client.readContract({
                address: contractAddress,
                abi: QUANTUM_HEISENBERG_ABI,
                functionName: 'minerData',
                args: [id, activeAddress],
              }),
              client.readContract({
                address: contractAddress,
                abi: QUANTUM_HEISENBERG_ABI,
                functionName: 'minerRewardOwed',
                args: [id, activeAddress],
              }),
              client.readContract({
                address: contractAddress,
                abi: QUANTUM_HEISENBERG_ABI,
                functionName: 'getEpochStatus',
                args: [id],
              }),
            ]);
            const committed = mRow[6];
            const revealed = mRow[7];
            const stakeVal = mRow[2];
            const settledOrCancelled = epSt[1] || epSt[2];
            if (!committed) return null;
            if (!settledOrCancelled) return null; // Not yet settled
            const isClaimed = stakeVal === 0n && rOwed === 0n;
            return {
              epochId: id,
              stake: stakeVal,
              reward: rOwed,
              claimed: isClaimed,
              cancelled: epSt[2],
              slashed: epSt[1] && !revealed,
            };
          })
        );
        setUserRewardHistory(
          historyItems.filter((item): item is NonNullable<typeof item> => item !== null)
        );
      } else {
        setUserMinerData(null);
        setUserRewardHistory([]);
      }

      // Fetch up to 8 most recent settled epochs for HistoricalAnalytics
      if (curEpoch > 1n) {
        const pastIds: bigint[] = [];
        const minEp = curEpoch > 8n ? curEpoch - 8n : 1n;
        for (let id = curEpoch - 1n; id >= minEp; id--) {
          pastIds.push(id);
          if (id === 1n) break;
        }
        const pastRecords = await Promise.all(
          pastIds.map(async (id) => {
            const [epD, lbList] = await Promise.all([
              fetchOnChainEpochData(client, contractAddress, id),
              fetchOnChainLeaderboard(client, contractAddress, id),
            ]);
            if (!epD.statusCalculated || epD.actualPrice === 0n) return null;
            const actualUsd = Number(epD.actualPrice) / 1e18;
            const avgPredUsd = epD.averagePrediction > 0n ? Number(epD.averagePrediction) / 1e18 : actualUsd;
            const deltaUsd = avgPredUsd - actualUsd;
            const deltaBps = actualUsd > 0 ? Math.abs((deltaUsd / actualUsd) * 10000) : 0;
            const winner = lbList[0];
            return {
              epochId: Number(id),
              oracleSettlementPriceUsd: Number(actualUsd.toFixed(2)),
              averagePredictionUsd: Number(avgPredUsd.toFixed(2)),
              deltaUsd: Number(deltaUsd.toFixed(2)),
              deltaBps: Number(deltaBps.toFixed(1)),
              within2PercentThreshold: deltaBps <= 200,
              toleranceUpperUsd: Number((actualUsd * 1.02).toFixed(2)),
              toleranceLowerUsd: Number((actualUsd * 0.98).toFixed(2)),
              minerCount: epD.minerCount,
              eligibleMinerCount: epD.eligibleMinerCount,
              totalStakedHbz: Math.round(Number(epD.totalStakedInEpoch) / 1e18),
              slashedHbz: Math.round(Number(epD.slashedStake) / 1e18),
              mintedHbz: Math.round(Number(epD.mintedCoins) / 1e18),
              keeperRewardHbz: Math.round(Number(epD.keeperRewardAllocated) / 1e18),
              mainAllocatedHbz: Math.round(Number(epD.mainRewardAllocated) / 1e18),
              fairnessDistributedHbz: Math.round(Number(epD.fairnessRewardAllocated) / 1e18),
              undistributedHbz: Math.round(
                Number(epD.undistributedMainReward + epD.undistributedFairnessReward) / 1e18
              ),
              chainlinkRoundId: epD.snapshotRoundId.toString(),
              settledAtTimestamp: Number(epD.snapshotTimestamp || epD.endTime),
              winningMiner: winner?.miner || '0x0000000000000000000000000000000000000000',
              winningMinerPredictionUsd: winner ? Number(winner.prediction) / 1e18 : actualUsd,
              winningMinerErrorUsd: winner ? Number(winner.predictionError) / 1e18 : 0,
              isOnChain: true,
            } as HistoricalEpochRecord;
          })
        );
        setHistoricalEpochs(pastRecords.filter((r): r is HistoricalEpochRecord => r !== null));
      } else {
        setHistoricalEpochs([]);
      }
    } catch (err: any) {
      console.warn('On-chain contract read error:', err);
      setEpochData(null);
      setSelectedEpochData(null);
      setLeaderboard([]);
      setHistoricalEpochs([]);
      setUserMinerData(null);
      setUserRewardHistory([]);
      setSequencerReadyOnChain(null);
      setEpochSnapshotPreview(null);
      setOnChainError(err?.shortMessage || err?.message || 'Failed to read contract state via Base RPC');
    }
  }, [
    isLiveOnChain,
    contractAddress,
    getPublicClient,
    selectedEpochId,
    activeAddress,
    fetchOnChainEpochData,
    fetchOnChainLeaderboard,
  ]);

  // Fetch live market data and Chainlink oracle + sequencer feed
  const refreshMarketPrices = useCallback(async () => {
    try {
      const [spot, cl] = await Promise.all([
        fetchLiveMarketPrice(),
        fetchChainlinkOracleData(
          activeChainId,
          onChainPriceFeed || undefined,
          onChainSequencerFeed || undefined
        ),
      ]);
      setLiveSpotData(spot);
      setChainlinkData(cl);
    } catch (e) {
      console.warn('Error refreshing market prices:', e);
    } finally {
      setIsLoadingData(false);
    }
  }, [activeChainId, onChainPriceFeed, onChainSequencerFeed]);

  useEffect(() => {
    refreshMarketPrices();
    const interval = setInterval(() => {
      if (isPageVisible()) {
        refreshMarketPrices();
      }
    }, 15000);
    const onVisibility = () => {
      if (isPageVisible()) {
        refreshMarketPrices();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshMarketPrices]);

  // Initialize DEMO state ONLY when NOT live on-chain
  const initDemoProtocol = useCallback(() => {
    const start = BigInt(Math.floor(Date.now() / 1000) - 120);
    const initialEp = createEmptyEpoch(1n, start, 600n);
    initialEp.totalStakedInEpoch = 110_000n * 10n ** 18n;
    initialEp.minerCount = 4;

    setTotalSupply(PROTOCOL_CONSTANTS.INITIAL_RELEASE);
    setContractOwner(null);
    setEpochDurationSeconds(PROTOCOL_CONSTANTS.DEFAULT_EPOCH_DURATION);
    setOnChainPriceFeed(null);
    setOnChainSequencerFeed(null);
    setSequencerReadyOnChain(true);
    setEpochSnapshotPreview(null);
    setCurrentEpoch(1n);
    setSelectedEpochId(1n);
    setEpochData(initialEp);
    setSelectedEpochData(initialEp);
    setUserMinerData(null);
    setUserRewardHistory([]);
    setTotalLockedStake(110_000n * 10n ** 18n);
    setTotalRewardLiability(0n);
    setTotalMiningMinted(0n);
    setContractReserveRemaining(PROTOCOL_CONSTANTS.MINING_RESERVE);
    setIsSolvent(true);
    setHistoricalEpochs(DEFAULT_DEMO_HISTORICAL_EPOCHS);

    const samplePrice = 2748.5;
    const sampleMiners: LeaderboardEntry[] = [
      {
        rank: 1,
        miner: '0x1C23bA453dE3eA3c85D7e39a58D14890B6159A41',
        stake: 45_000n * 10n ** 18n,
        prediction: parseUsdPriceToScaled((samplePrice - 0.8).toFixed(2)),
        predictionError: parseUsdPriceToScaled('0.80'),
        committedAt: start + 25n,
        revealedAt: start + 330n,
        committed: true,
        revealed: true,
        eligible: true,
        isTopTen: true,
        rewardOwed: 29_100n * 10n ** 18n, // 50% of Top3 (60% of 97% of 100k)
      },
      {
        rank: 2,
        miner: '0x7e5f4552091A69125d5DfCb7b8C2659029395Bdf',
        stake: 30_000n * 10n ** 18n,
        prediction: parseUsdPriceToScaled((samplePrice + 2.1).toFixed(2)),
        predictionError: parseUsdPriceToScaled('2.10'),
        committedAt: start + 42n,
        revealedAt: start + 345n,
        committed: true,
        revealed: true,
        eligible: true,
        isTopTen: true,
        rewardOwed: 19_400n * 10n ** 18n, // 33.33% of Top3
      },
      {
        rank: 3,
        miner: '0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF',
        stake: 15_000n * 10n ** 18n,
        prediction: parseUsdPriceToScaled((samplePrice + 5.5).toFixed(2)),
        predictionError: parseUsdPriceToScaled('5.50'),
        committedAt: start + 68n,
        revealedAt: start + 360n,
        committed: true,
        revealed: true,
        eligible: true,
        isTopTen: true,
        rewardOwed: 9_700n * 10n ** 18n, // 16.67% of Top3
      },
      {
        rank: 4,
        miner: '0x6813Eb9362372EEF6200f3b1dbC3f819671cBA69',
        stake: 20_000n * 10n ** 18n,
        prediction: parseUsdPriceToScaled((samplePrice + 72.0).toFixed(2)),
        predictionError: parseUsdPriceToScaled('72.00'),
        committedAt: start + 88n,
        revealedAt: start + 380n,
        committed: true,
        revealed: true,
        eligible: false, // > 2% -> receives 1% Fairness Pool
        isTopTen: false,
        rewardOwed: 1_000n * 10n ** 18n,
      },
    ];
    setLeaderboard(sampleMiners);
  }, [DEFAULT_DEMO_HISTORICAL_EPOCHS]);

  // Clear stale protocol data when UNAVAILABLE (neither LIVE on-chain nor DEMO Sandbox)
  const clearUnavailableProtocolState = useCallback(() => {
    setTotalSupply(0n);
    setContractOwner(null);
    setEpochDurationSeconds(PROTOCOL_CONSTANTS.DEFAULT_EPOCH_DURATION);
    setOnChainPriceFeed(null);
    setOnChainSequencerFeed(null);
    setSequencerReadyOnChain(null);
    setEpochSnapshotPreview(null);
    setCurrentEpoch(0n);
    setSelectedEpochId(0n);
    setEpochData(null);
    setSelectedEpochData(null);
    setUserMinerData(null);
    setUserRewardHistory([]);
    setTotalLockedStake(0n);
    setTotalRewardLiability(0n);
    setTotalMiningMinted(0n);
    setContractReserveRemaining(0n);
    setIsSolvent(false);
    setLeaderboard([]);
    setHistoricalEpochs([]);
    setEmissionStatus({
      cycleIndex: 0,
      periodIndex: 0,
      cycleBaseBudget: 0n,
      periodBudget: 0n,
      periodMinted: 0n,
      periodRemaining: 0n,
      reserveRemaining: 0n,
      emissionStartTime: 0,
      periodDaysRemaining: 0,
    });
  }, []);

  // Switch between real on-chain sync and DEMO mode strictly (never silent fallback)
  useEffect(() => {
    if (isLiveOnChain) {
      clearUnavailableProtocolState();
      refreshOnChainState();
      const poll = setInterval(() => {
        if (isPageVisible()) {
          refreshOnChainState();
        }
      }, 12000);
      const onVisibility = () => {
        if (isPageVisible()) {
          refreshOnChainState();
        }
      };
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        clearInterval(poll);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    } else if (isDemoMode) {
      setOnChainError(null);
      initDemoProtocol();
    } else {
      // LIVE requested (!isDemoMode), but contract/network is unverified or not deployed
      clearUnavailableProtocolState();
      setOnChainError(
        contractVerificationError ||
          (!isDeployed
            ? 'LIVE mode requires a deployed QuantumHeisenbergToken contract address.'
            : isWrongNetwork
            ? `Unsupported wallet network (${chainId}). Switch to Base Mainnet (8453) or Base Sepolia (84532).`
            : 'Contract ABI / bytecode verification pending or failed on target Base RPC.')
      );
    }
  }, [
    isLiveOnChain,
    isDemoMode,
    isDeployed,
    isWrongNetwork,
    chainId,
    contractVerificationError,
    refreshOnChainState,
    initDemoProtocol,
    clearUnavailableProtocolState,
  ]);

  // Keep emission status in sync in DEMO mode ONLY
  useEffect(() => {
    if (isLiveOnChain || !isDemoMode) return;
    setEmissionStatus((prev) => {
      const budget = PROTOCOL_CONSTANTS.INITIAL_CYCLE_BASE_BUDGET;
      const rem = budget > totalMiningMinted ? budget - totalMiningMinted : 0n;
      const resRem =
        PROTOCOL_CONSTANTS.MINING_RESERVE > totalMiningMinted
          ? PROTOCOL_CONSTANTS.MINING_RESERVE - totalMiningMinted
          : 0n;
      return {
        ...prev,
        cycleBaseBudget: budget,
        periodBudget: budget,
        periodMinted: totalMiningMinted,
        periodRemaining: rem,
        reserveRemaining: resRem,
      };
    });
  }, [isLiveOnChain, isDemoMode, totalMiningMinted]);

  // Exact Solidity Phase State Machine (only updates at phase boundaries)
  const epochPhase: EpochPhase = useMemo(() => {
    void phaseBoundaryTick;
    if (!epochData) return 'COMMIT_PHASE';
    if (epochData.cancelled) return 'CANCELLED';
    if (epochData.statusCalculated) return 'SETTLED';

    const currentSec = BigInt(Math.floor(Date.now() / 1000));
    if (currentSec < epochData.commitEndTime) {
      return 'COMMIT_PHASE';
    } else if (currentSec < epochData.endTime) {
      return 'REVEAL_PHASE';
    } else {
      if (epochData.minerCount === 0) {
        return 'READY_FOR_SETTLEMENT';
      }
      if (currentSec <= epochData.endTime + BigInt(PROTOCOL_CONSTANTS.SNAPSHOT_WINDOW_SECONDS)) {
        return 'READY_FOR_SETTLEMENT';
      }
      if (currentSec < epochData.endTime + BigInt(PROTOCOL_CONSTANTS.ORACLE_FAILURE_GRACE_SECONDS)) {
        return 'AWAITING_CANCELLATION_GRACE';
      }
      return 'CANCELLABLE';
    }
  }, [epochData, phaseBoundaryTick]);

  // Schedule single boundary timeout for next phase transition + catch up on tab visibility
  useEffect(() => {
    if (!epochData || epochData.cancelled || epochData.statusCalculated) return;

    let timerId: number | null = null;
    const scheduleBoundary = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      const nowSec = Math.floor(Date.now() / 1000);
      const currentSec = BigInt(nowSec);
      let nextBoundary: bigint | null = null;

      if (currentSec < epochData.commitEndTime) {
        nextBoundary = epochData.commitEndTime;
      } else if (currentSec < epochData.endTime) {
        nextBoundary = epochData.endTime;
      } else if (
        epochData.minerCount > 0 &&
        currentSec <= epochData.endTime + BigInt(PROTOCOL_CONSTANTS.SNAPSHOT_WINDOW_SECONDS)
      ) {
        nextBoundary = epochData.endTime + BigInt(PROTOCOL_CONSTANTS.SNAPSHOT_WINDOW_SECONDS) + 1n;
      } else if (
        epochData.minerCount > 0 &&
        currentSec < epochData.endTime + BigInt(PROTOCOL_CONSTANTS.ORACLE_FAILURE_GRACE_SECONDS)
      ) {
        nextBoundary = epochData.endTime + BigInt(PROTOCOL_CONSTANTS.ORACLE_FAILURE_GRACE_SECONDS);
      }

      if (nextBoundary !== null) {
        const delayMs = Math.min(2_147_000_000, Math.max(200, (Number(nextBoundary) - nowSec) * 1000 + 80));
        timerId = window.setTimeout(() => {
          setPhaseBoundaryTick((n) => n + 1);
        }, delayMs);
      }
    };

    scheduleBoundary();
    const onVisibility = () => {
      if (isPageVisible()) {
        setPhaseBoundaryTick((n) => n + 1);
        scheduleBoundary();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [epochData, epochPhase]);

  // Snapshot countdown at current phase boundary (live 1s components subscribe via usePhaseRemainingSeconds)
  const phaseRemainingSeconds = useMemo(() => {
    return computeEpochRemainingSeconds(epochData, epochPhase, Math.floor(Date.now() / 1000));
  }, [epochData, epochPhase]);

  // Sandbox fast-forward (DEMO mode ONLY)
  const advanceSimulationPhase = useCallback(() => {
    if (isLiveOnChain) return;
    setEpochData((prev) => {
      if (!prev) return prev;
      const currentSec = BigInt(Math.floor(Date.now() / 1000));

      if (epochPhase === 'COMMIT_PHASE') {
        return {
          ...prev,
          commitEndTime: currentSec - 5n,
          endTime: currentSec + 240n,
        };
      } else if (epochPhase === 'REVEAL_PHASE') {
        return {
          ...prev,
          commitEndTime: currentSec - 300n,
          endTime: currentSec - 5n,
        };
      } else if (epochPhase === 'SETTLED' || epochPhase === 'CANCELLED') {
        const nextId = prev.epochId + 1n;
        setCurrentEpoch(nextId);
        setSelectedEpochId(nextId);
        setUserMinerData(null);
        return createEmptyEpoch(nextId, currentSec, 600n);
      }
      return prev;
    });
  }, [isLiveOnChain, epochPhase]);

  // Strict pre-transaction guard for LIVE mode (prevents silent fallback to DEMO)
  const assertLiveWalletMatchesChain = useCallback(async () => {
    if (!contractAddress) {
      throw new Error('Contract address is not configured for LIVE execution.');
    }
    if (!contractVerified) {
      throw new Error(contractVerificationError || 'Contract ABI and bytecode could not be verified on this chain.');
    }
    if (isWrongNetwork) {
      throw new Error(`Unsupported wallet network (Chain ID ${chainId}). Switch to Base Mainnet (8453) or Base Sepolia (84532).`);
    }
    const walletProvider = activeProvider || (typeof window !== 'undefined' ? (window as any).ethereum : null);
    if (!address || !walletProvider) {
      throw new Error('Wallet disconnected. Please connect an EIP-1193 Base wallet to sign transactions.');
    }
    const walletChainHex = await walletProvider.request({ method: 'eth_chainId' });
    const walletChainId = parseInt(String(walletChainHex), 16);
    if (walletChainId !== activeChainId) {
      throw new Error(`Wallet network mismatch: expected Chain ID ${activeChainId}, got ${walletChainId}.`);
    }
  }, [contractAddress, contractVerified, contractVerificationError, isWrongNetwork, chainId, address, activeChainId, activeProvider]);

  // 1. COMMIT PREDICTION -> commitPrediction(bytes32 commitment, uint256 stakeAmount)
  const commitPrediction = useCallback(
    async (predictedPriceUsd: string, stakeAmountHbz: string, providedSalt?: `0x${string}`): Promise<boolean> => {
      const cleanStakeStr = stakeAmountHbz.trim();
      if (!/^\d+(\.\d{1,18})?$/.test(cleanStakeStr)) {
        setFailedTx('Enter a valid numeric HBZ stake amount (max 18 decimals).', 'InvalidStake()');
        return false;
      }

      let stakeWei: bigint;
      try {
        stakeWei = parseEther(cleanStakeStr);
      } catch {
        setFailedTx('Stake amount format could not be parsed as wei.', 'InvalidStake()');
        return false;
      }

      if (stakeWei < PROTOCOL_CONSTANTS.MIN_STAKE || stakeWei > PROTOCOL_CONSTANTS.MAX_STAKE) {
        setFailedTx('Stake must be between 1,000 HBZ and 50,000 HBZ', 'InvalidStake()');
        return false;
      }

      const predictedPriceScaled = parseUsdPriceToScaled(predictedPriceUsd);
      if (predictedPriceScaled === 0n || predictedPriceScaled > PROTOCOL_CONSTANTS.MAX_PREDICTED_PRICE) {
        setFailedTx('Predicted ETH/USD price must be > 0 and <= 1e30', 'InvalidPrediction()');
        return false;
      }

      const effectiveMiner = activeAddress;
      if (!effectiveMiner) {
        setFailedTx('Wallet connection required to commit prediction', 'Wallet Not Connected');
        return false;
      }

      setPendingTx(
        'Computing Cryptographic Commitment...',
        'Encoding abi.encode(contract, chainId, currentEpoch, msg.sender, predictedPrice, salt)'
      );

      let commitmentSaved = false;
      let txBroadcasted = false;
      let targetContract: `0x${string}` | null = null;

      try {
        if (!isDemoMode) {
          await assertLiveWalletMatchesChain();
          if (!contractAddress) {
            throw new Error('Contract address is not configured for LIVE execution.');
          }
          targetContract = contractAddress;
        } else {
          targetContract = contractAddress || ('0x4296b48529C8B9fC256E10543eEb1e5055b8543E' as `0x${string}`);
        }

        let saltHex: `0x${string}`;
        if (providedSalt && /^0x[a-fA-F0-9]{64}$/.test(providedSalt)) {
          saltHex = providedSalt;
        } else {
          const saltBytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
          saltHex = `0x${Array.from(saltBytes).map((b) => b.toString(16).padStart(2, '0')).join('')}` as `0x${string}`;
        }

        const hash = calculateCommitmentHash({
          contractAddress: targetContract,
          chainId: activeChainId,
          epochId: currentEpoch,
          minerAddress: effectiveMiner,
          predictedPrice: predictedPriceScaled,
          salt: saltHex,
        });

        // Save strictly in local browser Salt Vault BEFORE sending tx
        saveCommitment({
          epochId: currentEpoch.toString(),
          minerAddress: effectiveMiner,
          predictedPriceUsd,
          predictedPriceScaled: predictedPriceScaled.toString(),
          stakeAmount: stakeWei.toString(),
          salt: saltHex,
          commitmentHash: hash,
          createdAt: Date.now(),
          contractAddress: targetContract,
          chainId: activeChainId,
          revealed: false,
        });
        commitmentSaved = true;

        if (!isDemoMode) {
          setPendingTx('Awaiting Wallet Signature...', 'Executing commitPrediction(bytes32, uint256) on Base');
          const walletClient = createWalletClient({
            account: effectiveMiner,
            chain: activeChainId === 84532 ? baseSepolia : base,
            transport: custom((activeProvider || (window as any).ethereum) as any),
          });

          const txHash = await walletClient.writeContract({
            address: targetContract,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'commitPrediction',
            args: [hash, stakeWei],
          });
          txBroadcasted = true;

          setPendingTx('Confirming on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
          const publicClient = getPublicClient();
          const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
          if (receipt.status !== 'success') {
            txBroadcasted = false; // Definitively reverted on-chain -> safe to clean up local salt
            throw new Error(`Transaction reverted on Base (Tx: ${txHash})`);
          }

          await refreshOnChainState();
          await refreshWalletBalances();
          setConfirmedTx(txHash, 'PredictionCommitted Confirmed');
        } else {
          setPendingTx('[DEMO] Simulating Confirmation...', 'Running deterministic DEMO contract execution locally...');
          await new Promise((r) => setTimeout(r, 1000));
          const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}`;

          setUserMinerData({
            commitment: hash,
            prediction: 0n, // hidden on-chain until revealPrediction!
            stake: stakeWei,
            predictionError: 0n,
            committedAt: BigInt(Math.floor(Date.now() / 1000)),
            revealedAt: 0n,
            committed: true,
            revealed: false,
            eligible: false,
          });

          setEpochData((prev) =>
            prev
              ? {
                  ...prev,
                  minerCount: prev.minerCount + 1,
                  totalStakedInEpoch: prev.totalStakedInEpoch + stakeWei,
                }
              : prev
          );

          setTotalLockedStake((prev) => prev + stakeWei);
          setConfirmedTx(mockTx, '[DEMO] PredictionCommitted Simulated');
        }

        return true;
      } catch (err: any) {
        if (commitmentSaved && !txBroadcasted && targetContract) {
          removeCommitment(currentEpoch, effectiveMiner, activeChainId, targetContract);
        }
        console.error('Commitment error:', err);
        setFailedTx(err?.shortMessage || err?.message || 'Commitment transaction failed', 'Transaction Reverted');
        return false;
      }
    },
    [
      activeAddress,
      activeChainId,
      currentEpoch,
      contractAddress,
      isDemoMode,
      assertLiveWalletMatchesChain,
      getPublicClient,
      refreshOnChainState,
      refreshWalletBalances,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
    ]
  );

  // 2. ADD STAKE -> addStake(uint256 additionalStake)
  const addStake = useCallback(
    async (additionalStakeHbz: string): Promise<boolean> => {
      const cleanAddStr = additionalStakeHbz.trim();
      if (!/^\d+(\.\d{1,18})?$/.test(cleanAddStr)) {
        setFailedTx('Enter a valid numeric HBZ stake amount (max 18 decimals).', 'InvalidStake()');
        return false;
      }

      let addWei: bigint;
      try {
        addWei = parseEther(cleanAddStr);
      } catch {
        setFailedTx('Additional stake format could not be parsed as wei.', 'InvalidStake()');
        return false;
      }

      if (addWei <= 0n) {
        setFailedTx('Additional stake must be > 0', 'InvalidStake()');
        return false;
      }

      const effectiveMiner = activeAddress;
      if (!effectiveMiner) {
        setFailedTx('Wallet connection required', 'Wallet Not Connected');
        return false;
      }

      const currentStake = userMinerData?.stake || 0n;
      if (currentStake + addWei > PROTOCOL_CONSTANTS.MAX_STAKE) {
        setFailedTx('Total stake per miner cannot exceed 50,000 HBZ per epoch', 'InvalidStake()');
        return false;
      }

      setPendingTx(
        isDemoMode ? '[DEMO] Simulating addStake()...' : 'Submitting addStake()...',
        isDemoMode ? 'Simulating stake weight increase locally' : 'Increasing stake weight during Phase 1'
      );
      try {
        if (!isDemoMode) {
          await assertLiveWalletMatchesChain();
          const walletClient = createWalletClient({
            account: effectiveMiner,
            chain: activeChainId === 84532 ? baseSepolia : base,
            transport: custom((activeProvider || (window as any).ethereum) as any),
          });

          const txHash = await walletClient.writeContract({
            address: contractAddress!,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'addStake',
            args: [addWei],
          });

          setPendingTx('Confirming on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
          const publicClient = getPublicClient();
          const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
          if (receipt.status !== 'success') {
            throw new Error(`addStake reverted (Tx: ${txHash})`);
          }

          await refreshOnChainState();
          await refreshWalletBalances();
          setConfirmedTx(txHash, 'StakeAdded Confirmed');
        } else {
          await new Promise((r) => setTimeout(r, 900));
          const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}`;

          setUserMinerData((prev) => (prev ? { ...prev, stake: prev.stake + addWei } : prev));
          setEpochData((prev) =>
            prev ? { ...prev, totalStakedInEpoch: prev.totalStakedInEpoch + addWei } : prev
          );
          setTotalLockedStake((prev) => prev + addWei);
          setConfirmedTx(mockTx, '[DEMO] StakeAdded Simulated');
        }
        return true;
      } catch (err: any) {
        setFailedTx(err?.shortMessage || err?.message || 'Failed to add stake', 'Transaction Failed');
        return false;
      }
    },
    [
      activeAddress,
      activeChainId,
      contractAddress,
      userMinerData?.stake,
      isDemoMode,
      assertLiveWalletMatchesChain,
      getPublicClient,
      refreshOnChainState,
      refreshWalletBalances,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
    ]
  );

  // 3. REVEAL PREDICTION -> revealPrediction(uint256 predictedPrice, bytes32 salt)
  const revealPrediction = useCallback(
    async (predictedPriceUsd: string, salt: `0x${string}`): Promise<boolean> => {
      const effectiveMiner = activeAddress;
      if (!effectiveMiner) {
        setFailedTx('Wallet connection required to reveal', 'Wallet Not Connected');
        return false;
      }

      const predictedScaled = parseUsdPriceToScaled(predictedPriceUsd);
      if (predictedScaled === 0n || predictedScaled > PROTOCOL_CONSTANTS.MAX_PREDICTED_PRICE) {
        setFailedTx('Invalid predicted price', 'InvalidPrediction()');
        return false;
      }

      setPendingTx(
        isDemoMode ? '[DEMO] Verifying Commitment Parity...' : 'Verifying Commitment Parity...',
        'Checking keccak256(abi.encode(...)) before submission'
      );
      try {
        if (!isDemoMode) {
          await assertLiveWalletMatchesChain();
        }

        const targetContract = isDemoMode
          ? contractAddress || ('0x4296b48529C8B9fC256E10543eEb1e5055b8543E' as `0x${string}`)
          : contractAddress!;
        const expectedHash = calculateCommitmentHash({
          contractAddress: targetContract,
          chainId: activeChainId,
          epochId: currentEpoch,
          minerAddress: effectiveMiner,
          predictedPrice: predictedScaled,
          salt,
        });

        if (userMinerData && userMinerData.commitment !== expectedHash) {
          setFailedTx(
            `Computed hash ${expectedHash.slice(0, 10)}... does not match commitment ${userMinerData.commitment.slice(
              0,
              10
            )}...`,
            'InvalidCommitment()'
          );
          return false;
        }

        if (!isDemoMode) {
          setPendingTx('Submitting Reveal...', 'Executing revealPrediction(uint256, bytes32) on Base');
          const walletClient = createWalletClient({
            account: effectiveMiner,
            chain: activeChainId === 84532 ? baseSepolia : base,
            transport: custom((activeProvider || (window as any).ethereum) as any),
          });

          const txHash = await walletClient.writeContract({
            address: targetContract,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'revealPrediction',
            args: [predictedScaled, salt],
          });

          setPendingTx('Confirming Reveal on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
          const publicClient = getPublicClient();
          const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
          if (receipt.status !== 'success') {
            throw new Error(`revealPrediction reverted (Tx: ${txHash})`);
          }

          markCommitmentRevealed(currentEpoch, effectiveMiner, txHash, activeChainId, targetContract);
          await refreshOnChainState();
          setConfirmedTx(txHash, 'PredictionRevealed Confirmed');
        } else {
          await new Promise((r) => setTimeout(r, 900));
          const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}`;

          setUserMinerData((prev) =>
            prev
              ? {
                  ...prev,
                  prediction: predictedScaled,
                  revealedAt: BigInt(Math.floor(Date.now() / 1000)),
                  revealed: true,
                }
              : prev
          );

          markCommitmentRevealed(currentEpoch, effectiveMiner, mockTx, activeChainId, targetContract);
          setConfirmedTx(mockTx, '[DEMO] PredictionRevealed Simulated');
        }
        return true;
      } catch (err: any) {
        setFailedTx(err?.shortMessage || err?.message || 'Reveal failed', 'Transaction Failed');
        return false;
      }
    },
    [
      activeAddress,
      activeChainId,
      contractAddress,
      currentEpoch,
      userMinerData,
      isDemoMode,
      assertLiveWalletMatchesChain,
      getPublicClient,
      refreshOnChainState,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
    ]
  );

  // 4. SETTLE QUANTUM EPOCH -> settleQuantumEpoch() or settleQuantumEpochWithHint(uint80 hintRoundId)
  // Atomically reads Chainlink First Valid Round >= endTime, evaluates all miners, burns 10% non-reveals,
  // allocates 2% Keeper + 1% Fairness + 97% Main (60% Top 3 + 40% Top 4-10 if >=10 eligible), mints & advances epoch.
  const settleQuantumEpoch = useCallback(async (hintRoundId?: bigint): Promise<boolean> => {
    const validHint = typeof hintRoundId === 'bigint' && hintRoundId > 0n;
    setPendingTx(
      isDemoMode
        ? '[DEMO] Simulating Atomic Settlement...'
        : validHint
        ? 'Executing Hint-Assisted Settlement...'
        : 'Executing Atomic Settlement...',
      isDemoMode
        ? 'Running local DEMO settlement simulation (reference price: Chainlink -> Off-Chain Spot -> Fallback)'
        : validHint
        ? `Calling settleQuantumEpochWithHint(${hintRoundId.toString()}): O(1) snapshot capture + evaluation + minting`
        : 'Calling settleQuantumEpoch(): Oracle snapshot capture + evaluation + minting + 2% Keeper Reward'
    );
    try {
      if (!isDemoMode) {
        await assertLiveWalletMatchesChain();
        const walletClient = createWalletClient({
          account: activeAddress!,
          chain: activeChainId === 84532 ? baseSepolia : base,
          transport: custom((activeProvider || (window as any).ethereum) as any),
        });

        const txHash = validHint
          ? await walletClient.writeContract({
              address: contractAddress!,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'settleQuantumEpochWithHint',
              args: [hintRoundId],
            })
          : await walletClient.writeContract({
              address: contractAddress!,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'settleQuantumEpoch',
              args: [],
            });

        setPendingTx('Confirming Settlement on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
        const publicClient = getPublicClient();
        const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
        if (receipt.status !== 'success') {
          throw new Error(`${validHint ? 'settleQuantumEpochWithHint' : 'settleQuantumEpoch'} reverted (Tx: ${txHash})`);
        }

        await refreshOnChainState();
        await refreshWalletBalances();
        setConfirmedTx(txHash, 'EpochSettled Confirmed (Keeper Reward Paid)');
      } else {
        await new Promise((r) => setTimeout(r, 1300));
        const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')}`;

        const snapPrice =
          chainlinkData?.normalizedPriceScaled ||
          (liveSpotData && liveSpotData.status === 'live' && liveSpotData.price > 0
            ? parseUsdPriceToScaled(liveSpotData.price.toFixed(2))
            : parseUsdPriceToScaled('2748.50'));
        const snapRoundId = chainlinkData?.roundId || 18446744073709556815n;
        const nowSec = BigInt(Math.floor(Date.now() / 1000));

        let userEligible = false;
        let userReward = 0n;
        let userStakeReturned = userMinerData?.stake || 0n;
        let userSlashed = 0n;
        let userWasRevealed = Boolean(userMinerData?.revealed);

        if (userMinerData && userMinerData.committed) {
          if (userMinerData.revealed) {
            const delta =
              userMinerData.prediction > snapPrice
                ? userMinerData.prediction - snapPrice
                : snapPrice - userMinerData.prediction;
            userEligible = delta * 10_000n <= snapPrice * 200n;
            // In demo, simulate Rank 2 reward or 1% Fairness pool share
            userReward = userEligible ? 19_400n * 10n ** 18n : 500n * 10n ** 18n;

            setUserMinerData((prev) =>
              prev ? { ...prev, predictionError: delta, eligible: userEligible } : prev
            );
          } else {
            // Exact Solidity 10% Non-Reveal Slash & Burn
            userSlashed = (userMinerData.stake * 1_000n) / 10_000n;
            userStakeReturned = userMinerData.stake - userSlashed;
            setUserMinerData((prev) => (prev ? { ...prev, stake: userStakeReturned } : prev));
          }

          setUserRewardHistory((prev) => [
            ...prev,
            {
              epochId: currentEpoch,
              stake: userStakeReturned,
              reward: userReward,
              claimed: false,
              slashed: !userWasRevealed,
            },
          ]);
        }

        const theoreticalReward = 100_000n * 10n ** 18n;
        const availablePeriod = emissionStatus.periodRemaining;
        const boundedTheoretical = theoreticalReward > availablePeriod ? availablePeriod : theoreticalReward;
        const keeperReward = (boundedTheoretical * 200n) / 10_000n; // 2%
        const fairnessPool = (boundedTheoretical * 100n) / 10_000n; // 1%
        const mainPool = boundedTheoretical - keeperReward - fairnessPool; // 97%
        const mainTop3 = (mainPool * 6_000n) / 10_000n; // 60% of Main (40% deferred since <10 eligible in 4-miner demo)
        const actualMinted = mainTop3 + fairnessPool + keeperReward;

        setTotalMiningMinted((prev) => prev + actualMinted);
        setTotalRewardLiability((prev) => prev + mainTop3 + fairnessPool);
        if (userSlashed > 0n) {
          setTotalLockedStake((prev) => (prev > userSlashed ? prev - userSlashed : 0n));
        }

        const actualPriceFloat = Number(snapPrice) / 1e18;
        const avgPredFloat =
          userMinerData?.revealed && userMinerData.prediction > 0n
            ? Number(userMinerData.prediction) / 1e18
            : actualPriceFloat - 1.85;
        const deltaUsd = avgPredFloat - actualPriceFloat;
        const deltaBps = Math.abs((deltaUsd / (actualPriceFloat || 1)) * 10000);

        const settledRecord: HistoricalEpochRecord = {
          epochId: Number(currentEpoch),
          oracleSettlementPriceUsd: Number(actualPriceFloat.toFixed(2)),
          averagePredictionUsd: Number(avgPredFloat.toFixed(2)),
          deltaUsd: Number(deltaUsd.toFixed(2)),
          deltaBps: Number(deltaBps.toFixed(1)),
          within2PercentThreshold: Math.abs(deltaBps) <= 200,
          toleranceUpperUsd: Number((actualPriceFloat * 1.02).toFixed(2)),
          toleranceLowerUsd: Number((actualPriceFloat * 0.98).toFixed(2)),
          minerCount: epochData?.minerCount || 4,
          eligibleMinerCount: 3 + (userEligible ? 1 : 0),
          totalStakedHbz: Math.round(Number(epochData?.totalStakedInEpoch || 0n) / 1e18),
          slashedHbz: Math.round(Number(userSlashed) / 1e18),
          mintedHbz: Math.round(Number(actualMinted) / 1e18),
          keeperRewardHbz: Math.round(Number(keeperReward) / 1e18),
          mainAllocatedHbz: Math.round(Number(mainTop3) / 1e18),
          fairnessDistributedHbz: Math.round(Number(fairnessPool) / 1e18),
          undistributedHbz: Math.round(Number(mainPool - mainTop3) / 1e18),
          chainlinkRoundId: snapRoundId.toString(),
          settledAtTimestamp: Number(nowSec),
          winningMiner: activeAddress || '0x1C23bA453dE3eA3c85D7e39a58D14890B6159A41',
          winningMinerPredictionUsd:
            userMinerData?.revealed && userMinerData.prediction > 0n
              ? Number((Number(userMinerData.prediction) / 1e18).toFixed(2))
              : Number(actualPriceFloat.toFixed(2)),
          winningMinerErrorUsd:
            userMinerData?.revealed && userMinerData.prediction > 0n
              ? Number((Math.abs(Number(userMinerData.prediction - snapPrice)) / 1e18).toFixed(2))
              : 0.8,
          isOnChain: false,
        };

        setHistoricalEpochs((prev) => [
          settledRecord,
          ...prev.filter((e) => e.epochId !== settledRecord.epochId),
        ]);

        // Contract advances currentEpoch immediately on settleQuantumEpoch()
        const nextId = currentEpoch + 1n;
        setCurrentEpoch(nextId);
        setSelectedEpochId(currentEpoch);
        setSelectedEpochData({
          ...(epochData || createEmptyEpoch(currentEpoch, nowSec - 600n)),
          actualPrice: snapPrice,
          snapshotRoundId: snapRoundId,
          snapshotTimestamp: nowSec,
          snapshotCaptured: true,
          statusCalculated: true,
          slashedStake: userSlashed,
          mainRewardPool: mainPool,
          fairnessRewardPool: fairnessPool,
          mainRewardAllocated: mainTop3,
          fairnessRewardAllocated: fairnessPool,
          keeperRewardAllocated: keeperReward,
          undistributedMainReward: mainPool - mainTop3,
          undistributedFairnessReward: 0n,
          mintedCoins: actualMinted,
        });
        setEpochData(createEmptyEpoch(nextId, nowSec, 600n));
        setUserMinerData(null);

        setConfirmedTx(mockTx, `[DEMO] Epoch #${currentEpoch.toString()} Settled -> Epoch #${nextId.toString()} Active`);
      }
      return true;
    } catch (err: any) {
      setFailedTx(err?.shortMessage || err?.message || 'Settlement failed', 'Settlement Error');
      return false;
    }
  }, [
    isDemoMode,
    assertLiveWalletMatchesChain,
    contractAddress,
    activeAddress,
    activeChainId,
    chainlinkData,
    liveSpotData,
    userMinerData,
    currentEpoch,
    emissionStatus.periodRemaining,
    epochData,
    getPublicClient,
    refreshOnChainState,
    refreshWalletBalances,
    setPendingTx,
    setConfirmedTx,
    setFailedTx,
  ]);

  // 5. CLAIM MINING REWARD -> claimMiningReward(uint256 epochId)
  const claimMiningReward = useCallback(
    async (epochId: bigint): Promise<boolean> => {
      setPendingTx(
        isDemoMode ? '[DEMO] Simulating Mining Reward Claim...' : 'Claiming Mining Reward...',
        isDemoMode
          ? `Simulating claimMiningReward(${epochId.toString()}) locally`
          : `Executing claimMiningReward(${epochId.toString()})`
      );
      try {
        if (!isDemoMode) {
          await assertLiveWalletMatchesChain();
          const walletClient = createWalletClient({
            account: activeAddress!,
            chain: activeChainId === 84532 ? baseSepolia : base,
            transport: custom((activeProvider || (window as any).ethereum) as any),
          });

          const txHash = await walletClient.writeContract({
            address: contractAddress!,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'claimMiningReward',
            args: [epochId],
          });

          setPendingTx('Confirming Claim on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
          const publicClient = getPublicClient();
          const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
          if (receipt.status !== 'success') {
            throw new Error(`claimMiningReward reverted (Tx: ${txHash})`);
          }

          await refreshOnChainState();
          await refreshWalletBalances();
          setConfirmedTx(txHash, `RewardClaimed for Epoch #${epochId.toString()}`);
        } else {
          await new Promise((r) => setTimeout(r, 900));
          const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}`;

          setUserRewardHistory((prev) =>
            prev.map((item) => (item.epochId === epochId ? { ...item, claimed: true } : item))
          );

          setConfirmedTx(mockTx, `[DEMO] Reward & Stake Claimed for Epoch #${epochId.toString()}`);
        }
        return true;
      } catch (err: any) {
        setFailedTx(err?.shortMessage || err?.message || 'Claim failed', 'Claim Error');
        return false;
      }
    },
    [
      isDemoMode,
      assertLiveWalletMatchesChain,
      contractAddress,
      activeAddress,
      activeChainId,
      getPublicClient,
      refreshOnChainState,
      refreshWalletBalances,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
    ]
  );

  // 6. CANCEL EPOCH AFTER ORACLE FAILURE -> cancelEpochAfterOracleFailure() or cancelEpochAfterOracleFailureWithHint(uint80)
  const cancelEpochAfterOracleFailure = useCallback(async (hintRoundId?: bigint): Promise<boolean> => {
    const validHint = typeof hintRoundId === 'bigint' && hintRoundId > 0n;
    setPendingTx(
      isDemoMode
        ? '[DEMO] Simulating Epoch Cancellation...'
        : validHint
        ? 'Cancelling Stalled Epoch With Hint...'
        : 'Cancelling Stalled Epoch...',
      isDemoMode
        ? 'Simulating cancelEpochAfterOracleFailure() locally'
        : validHint
        ? `Executing cancelEpochAfterOracleFailureWithHint(${hintRoundId.toString()}) after 6h ORACLE_FAILURE_GRACE`
        : 'Executing cancelEpochAfterOracleFailure() after 6h ORACLE_FAILURE_GRACE'
    );
    try {
      if (!isDemoMode) {
        await assertLiveWalletMatchesChain();
        const walletClient = createWalletClient({
          account: activeAddress!,
          chain: activeChainId === 84532 ? baseSepolia : base,
          transport: custom((activeProvider || (window as any).ethereum) as any),
        });

        const txHash = validHint
          ? await walletClient.writeContract({
              address: contractAddress!,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'cancelEpochAfterOracleFailureWithHint',
              args: [hintRoundId],
            })
          : await walletClient.writeContract({
              address: contractAddress!,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'cancelEpochAfterOracleFailure',
              args: [],
            });

        setPendingTx('Confirming Cancellation on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
        const publicClient = getPublicClient();
        const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
        if (receipt.status !== 'success') {
          throw new Error(`${validHint ? 'cancelEpochAfterOracleFailureWithHint' : 'cancelEpochAfterOracleFailure'} reverted (Tx: ${txHash})`);
        }

        await refreshOnChainState();
        setConfirmedTx(txHash, `EpochCancelled -> Stake 100% Refundable`);
      } else {
        await new Promise((r) => setTimeout(r, 900));
        const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')}`;
        const nowSec = BigInt(Math.floor(Date.now() / 1000));
        if (userMinerData?.committed) {
          setUserRewardHistory((prev) => [
            ...prev,
            { epochId: currentEpoch, stake: userMinerData.stake, reward: 0n, claimed: false, cancelled: true },
          ]);
        }
        const nextId = currentEpoch + 1n;
        setCurrentEpoch(nextId);
        setEpochData(createEmptyEpoch(nextId, nowSec, 600n));
        setUserMinerData(null);
        setConfirmedTx(mockTx, '[DEMO] EpochCancelled Simulated');
      }
      return true;
    } catch (err: any) {
      setFailedTx(err?.shortMessage || err?.message || 'Cancel epoch failed', 'Transaction Failed');
      return false;
    }
  }, [
    isDemoMode,
    assertLiveWalletMatchesChain,
    contractAddress,
    activeAddress,
    activeChainId,
    userMinerData,
    currentEpoch,
    getPublicClient,
    refreshOnChainState,
    setPendingTx,
    setConfirmedTx,
    setFailedTx,
  ]);

  // 6b. EMERGENCY ESCAPE HATCH -> emergencyCancelStuckEpoch()
  const emergencyCancelStuckEpoch = useCallback(async (): Promise<boolean> => {
    setPendingTx(
      isDemoMode ? '[DEMO] Simulating Emergency Escape...' : 'Executing Emergency Escape...',
      isDemoMode
        ? 'Simulating emergencyCancelStuckEpoch() after 3d EMERGENCY_DELAY'
        : 'Calling emergencyCancelStuckEpoch() after 3-day EMERGENCY_DELAY'
    );
    try {
      if (!isDemoMode) {
        await assertLiveWalletMatchesChain();
        const walletClient = createWalletClient({
          account: activeAddress!,
          chain: activeChainId === 84532 ? baseSepolia : base,
          transport: custom((activeProvider || (window as any).ethereum) as any),
        });
        const txHash = await walletClient.writeContract({
          address: contractAddress!,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'emergencyCancelStuckEpoch',
          args: [],
        });
        setPendingTx('Confirming Emergency Cancellation...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
        const publicClient = getPublicClient();
        const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
        if (receipt.status !== 'success') {
          throw new Error(`emergencyCancelStuckEpoch reverted (Tx: ${txHash})`);
        }
        await refreshOnChainState();
        setConfirmedTx(txHash, 'EpochEmergencyCancelled -> Stake 100% Refundable');
      } else {
        await new Promise((r) => setTimeout(r, 900));
        const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')}`;
        const nowSec = BigInt(Math.floor(Date.now() / 1000));
        if (userMinerData?.committed) {
          setUserRewardHistory((prev) => [
            ...prev,
            { epochId: currentEpoch, stake: userMinerData.stake, reward: 0n, claimed: false, cancelled: true },
          ]);
        }
        const nextId = currentEpoch + 1n;
        setCurrentEpoch(nextId);
        setEpochData(createEmptyEpoch(nextId, nowSec, 600n));
        setUserMinerData(null);
        setConfirmedTx(mockTx, '[DEMO] EpochEmergencyCancelled Simulated');
      }
      return true;
    } catch (err: any) {
      setFailedTx(err?.shortMessage || err?.message || 'Emergency cancel failed', 'Transaction Failed');
      return false;
    }
  }, [
    isDemoMode,
    assertLiveWalletMatchesChain,
    contractAddress,
    activeAddress,
    activeChainId,
    userMinerData,
    currentEpoch,
    getPublicClient,
    refreshOnChainState,
    setPendingTx,
    setConfirmedTx,
    setFailedTx,
  ]);

  // 7. OWNER: SET EPOCH DURATION -> setEpochDuration(uint256 newDuration)
  const setEpochDuration = useCallback(
    async (newDurationSeconds: number): Promise<boolean> => {
      if (newDurationSeconds < 120 || newDurationSeconds > 86400) {
        setFailedTx('Duration must be between 120 seconds (2 min) and 86,400 seconds (1 day)', 'DurationOutOfRange()');
        return false;
      }
      if (isDemoMode) {
        setFailedTx('Owner-only setEpochDuration() is disabled in DEMO sandbox.', 'DEMO Mode');
        return false;
      }

      setPendingTx('Updating Epoch Duration...', `Calling setEpochDuration(${newDurationSeconds}) as owner`);
      try {
        await assertLiveWalletMatchesChain();
        const walletClient = createWalletClient({
          account: activeAddress!,
          chain: activeChainId === 84532 ? baseSepolia : base,
          transport: custom((activeProvider || (window as any).ethereum) as any),
        });
        const txHash = await walletClient.writeContract({
          address: contractAddress!,
          abi: QUANTUM_HEISENBERG_ABI,
          functionName: 'setEpochDuration',
          args: [BigInt(newDurationSeconds)],
        });
        setPendingTx('Confirming Epoch Duration on Base...', `Tx ${txHash.slice(0, 10)}... Waiting for receipt...`);
        const publicClient = getPublicClient();
        const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
        if (receipt.status !== 'success') throw new Error('setEpochDuration reverted');
        await refreshOnChainState();
        setConfirmedTx(txHash, 'EpochDurationUpdated Confirmed');
        return true;
      } catch (err: any) {
        setFailedTx(err?.shortMessage || err?.message || 'Owner call failed', 'Transaction Failed');
        return false;
      }
    },
    [isDemoMode, assertLiveWalletMatchesChain, contractAddress, activeAddress, activeChainId, getPublicClient, refreshOnChainState, setPendingTx, setConfirmedTx, setFailedTx]
  );

  const miningReserveRemaining = isLiveOnChain
    ? contractReserveRemaining
    : PROTOCOL_CONSTANTS.MINING_RESERVE - totalMiningMinted;

  const userClaimableReward = useMemo(() => {
    return userRewardHistory.filter((h) => !h.claimed).reduce((acc, curr) => acc + curr.reward, 0n);
  }, [userRewardHistory]);

  const userClaimableStake = useMemo(() => {
    return userRewardHistory.filter((h) => !h.claimed).reduce((acc, curr) => acc + curr.stake, 0n);
  }, [userRewardHistory]);

  const contextValue = useMemo<ProtocolContextType>(
    () => ({
      isLiveOnChain,
      onChainError,
      totalSupply,
      contractOwner,
      epochDurationSeconds,
      onChainPriceFeed,
      onChainSequencerFeed,
      currentEpoch,
      epochData,
      epochPhase,
      phaseRemainingSeconds,
      totalLockedStake,
      totalRewardLiability,
      totalMiningMinted,
      miningReserveRemaining,
      isSolvent,
      emissionStatus,
      historicalEpochs,
      userMinerData,
      userClaimableReward,
      userClaimableStake,
      userRewardHistory,
      liveSpotData,
      chainlinkData,
      sequencerReadyOnChain,
      epochSnapshotPreview,
      isLoadingData,
      leaderboard,
      selectedEpochId,
      setSelectedEpochId,
      selectedEpochData,
      commitPrediction,
      addStake,
      revealPrediction,
      settleQuantumEpoch,
      claimMiningReward,
      cancelEpochAfterOracleFailure,
      emergencyCancelStuckEpoch,
      setEpochDuration,
      refreshOnChainState,
      advanceSimulationPhase,
      resetDemoProtocol: initDemoProtocol,
    }),
    [
      isLiveOnChain,
      onChainError,
      totalSupply,
      contractOwner,
      epochDurationSeconds,
      onChainPriceFeed,
      onChainSequencerFeed,
      currentEpoch,
      epochData,
      epochPhase,
      phaseRemainingSeconds,
      totalLockedStake,
      totalRewardLiability,
      totalMiningMinted,
      miningReserveRemaining,
      isSolvent,
      emissionStatus,
      historicalEpochs,
      userMinerData,
      userClaimableReward,
      userClaimableStake,
      userRewardHistory,
      liveSpotData,
      chainlinkData,
      sequencerReadyOnChain,
      epochSnapshotPreview,
      isLoadingData,
      leaderboard,
      selectedEpochId,
      selectedEpochData,
      commitPrediction,
      addStake,
      revealPrediction,
      settleQuantumEpoch,
      claimMiningReward,
      cancelEpochAfterOracleFailure,
      emergencyCancelStuckEpoch,
      setEpochDuration,
      refreshOnChainState,
      advanceSimulationPhase,
      initDemoProtocol,
    ]
  );

  return (
    <ProtocolContext.Provider value={contextValue}>
      {children}
    </ProtocolContext.Provider>
  );
}

export function useProtocol() {
  const ctx = useContext(ProtocolContext);
  if (!ctx) throw new Error('useProtocol must be used within ProtocolProvider');
  return ctx;
}
