/**
 * Oracle, Base L2 Sequencer Uptime & Live Market Data Service
 * Strictly distinguishes:
 * 1. Off-chain Spot Market Price (Coinbase / Binance public ticker)
 * 2. Chainlink On-Chain AggregatorV3 ETH/USD + Sequencer Uptime Feed on Base
 * 3. Contract Epoch Snapshot (Captured atomically inside settleQuantumEpoch())
 */

import { BASE_MAINNET, BASE_SEPOLIA } from '../contracts/config';
import { getSharedPublicClient } from '../contracts/rpcClient';
import { evaluateSequencerUptime, validateOracleRound } from '../utils/protocolMath';

const AGGREGATOR_V3_ABI = [
  {
    type: 'function',
    name: 'decimals',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint8', name: '' }],
  },
  {
    type: 'function',
    name: 'latestRoundData',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      { type: 'uint80', name: 'roundId' },
      { type: 'int256', name: 'answer' },
      { type: 'uint256', name: 'startedAt' },
      { type: 'uint256', name: 'updatedAt' },
      { type: 'uint80', name: 'answeredInRound' },
    ],
  },
] as const;

export interface LiveMarketData {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  source: string;
  timestamp: number;
  status: 'live' | 'stale' | 'unavailable';
}

export interface ChainlinkOracleData {
  roundId: bigint;
  rawPrice: bigint;
  decimals: number;
  normalizedPriceScaled: bigint; // 18 decimals
  priceUsd: number;
  updatedAt: number;
  status: 'verified' | 'delayed' | 'unavailable';
  contractAddress: `0x${string}`;
  sequencerUp: boolean | null;
  sequencerGracePassed: boolean | null;
  sequencerAddress: `0x${string}`;
}

export interface PriceChartPoint {
  time: string;
  price: number;
  timestamp: number;
}

/**
 * Fetch Live Spot Price from public exchange (Coinbase or Binance) - Off-chain Reference
 */
export async function fetchLiveMarketPrice(): Promise<LiveMarketData> {
  const makeTimeoutSignal = () =>
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(8000)
      : undefined;
  try {
    const res = await fetch('https://api.coinbase.com/v2/prices/ETH-USD/spot', {
      headers: { Accept: 'application/json' },
      signal: makeTimeoutSignal(),
    });
    if (!res.ok) throw new Error('Exchange HTTP ' + res.status);
    const json = await res.json();
    const price = parseFloat(json?.data?.amount);
    if (!price || isNaN(price)) throw new Error('Invalid price data');

    return {
      price,
      change24h: 0,
      high24h: price,
      low24h: price,
      source: 'Coinbase Spot API (Off-Chain)',
      timestamp: Date.now(),
      status: 'live',
    };
  } catch {
    try {
      const res2 = await fetch('https://api.binance.com/api/v3/ticker/24hr?symbol=ETHUSDT', {
        signal: makeTimeoutSignal(),
      });
      if (!res2.ok) throw new Error('Binance HTTP ' + res2.status);
      const json2 = await res2.json();
      const price = parseFloat(json2?.lastPrice);
      const change24h = parseFloat(json2?.priceChangePercent);
      const high24h = parseFloat(json2?.highPrice);
      const low24h = parseFloat(json2?.lowPrice);

      return {
        price,
        change24h,
        high24h,
        low24h,
        source: 'Binance Public Ticker (Off-Chain)',
        timestamp: Date.now(),
        status: 'live',
      };
    } catch (e) {
      console.warn('Live spot market price unavailable:', e);
      return {
        price: 0,
        change24h: 0,
        high24h: 0,
        low24h: 0,
        source: 'Unavailable',
        timestamp: Date.now(),
        status: 'unavailable',
      };
    }
  }
}

/**
 * Read live Chainlink AggregatorV3 ETH/USD & Base L2 Sequencer Uptime Feed
 * Mirrors _isSequencerUp() and _readValidPrice() in QuantumHeisenbergToken.sol
 */
export async function fetchChainlinkOracleData(
  chainId: number = 8453,
  overrideOracleAddress?: `0x${string}`,
  overrideSequencerAddress?: `0x${string}`
): Promise<ChainlinkOracleData | null> {
  const isSepolia = chainId === 84532;
  const config = isSepolia ? BASE_SEPOLIA : BASE_MAINNET;
  const targetOracle = overrideOracleAddress || config.oracleAddress;
  const targetSequencer = overrideSequencerAddress || config.sequencerAddress;

  const client = getSharedPublicClient(chainId);

  try {
    const [decimals, roundData] = await Promise.all([
      client.readContract({
        address: targetOracle,
        abi: AGGREGATOR_V3_ABI,
        functionName: 'decimals',
      }),
      client.readContract({
        address: targetOracle,
        abi: AGGREGATOR_V3_ABI,
        functionName: 'latestRoundData',
      }),
    ]);

    let sequencerUp: boolean | null = null;
    let sequencerGracePassed: boolean | null = null;

    if (targetSequencer !== '0x0000000000000000000000000000000000000000') {
      try {
        const seqData = await client.readContract({
          address: targetSequencer,
          abi: AGGREGATOR_V3_ABI,
          functionName: 'latestRoundData',
        });
        const evalSeq = evaluateSequencerUptime({
          answer: BigInt(seqData[1]),
          startedAt: BigInt(seqData[2]),
          nowSeconds: BigInt(Math.floor(Date.now() / 1000)),
        });
        sequencerUp = evalSeq.sequencerUp;
        sequencerGracePassed = evalSeq.gracePassed;
      } catch {
        sequencerUp = false;
        sequencerGracePassed = false;
      }
    }

    const roundId = BigInt(roundData[0]);
    const rawAnswer = BigInt(roundData[1]);
    const updatedAtSec = BigInt(roundData[3]);
    const answeredInRound = BigInt(roundData[4]);
    const feedDecimals = Number(decimals);
    const nowSec = BigInt(Math.floor(Date.now() / 1000));

    const roundCheck = validateOracleRound({
      roundId,
      answer: rawAnswer,
      updatedAt: updatedAtSec,
      answeredInRound,
      feedDecimals,
      nowSeconds: nowSec,
    });

    if (!roundCheck.valid) {
      console.warn('Invalid Chainlink oracle round:', roundCheck.reason);
      return null;
    }

    const updatedAt = Number(updatedAtSec) * 1000;
    const priceUsd = Number(rawAnswer) / 10 ** feedDecimals;
    const isStale = Boolean(roundCheck.reason);

    return {
      roundId,
      rawPrice: rawAnswer,
      decimals: feedDecimals,
      normalizedPriceScaled: roundCheck.normalizedPriceScaled,
      priceUsd,
      updatedAt,
      status: isStale ? 'delayed' : 'verified',
      contractAddress: targetOracle,
      sequencerUp,
      sequencerGracePassed,
      sequencerAddress: targetSequencer,
    };
  } catch (err) {
    console.warn('Failed to query Chainlink oracle on Base:', err);
    return null;
  }
}
