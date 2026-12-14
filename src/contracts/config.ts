/**
 * Base Network & Quantum Heisenberg Protocol Configurations
 * Constants strictly synchronized with QuantumHeisenbergToken.sol
 */

export interface ChainConfig {
  id: number;
  name: string;
  network: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: {
    default: { http: string[] };
    public: { http: string[] };
  };
  blockExplorers: {
    default: { name: string; url: string };
  };
  oracleAddress: `0x${string}`;
  sequencerAddress: `0x${string}`;
  isTestnet: boolean;
}

export const BASE_MAINNET: ChainConfig = {
  id: 8453,
  name: 'Base Mainnet',
  network: 'base',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://mainnet.base.org'] },
    public: {
      http: [
        'https://mainnet.base.org',
        'https://base-rpc.publicnode.com',
        'https://base.llamarpc.com',
        'https://1rpc.io/base',
      ],
    },
  },
  blockExplorers: {
    default: { name: 'BaseScan', url: 'https://basescan.org' },
  },
  oracleAddress: '0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70', // Chainlink ETH/USD on Base Mainnet
  sequencerAddress: '0xBCF85224fc0756B9Fa45aA7892530B47e10b6433', // Base Sequencer Uptime Feed
  isTestnet: false,
};

export const BASE_SEPOLIA: ChainConfig = {
  id: 84532,
  name: 'Base Sepolia',
  network: 'base-sepolia',
  nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://sepolia.base.org'] },
    public: {
      http: [
        'https://sepolia.base.org',
        'https://base-sepolia-rpc.publicnode.com',
      ],
    },
  },
  blockExplorers: {
    default: { name: 'BaseScan Sepolia', url: 'https://sepolia.basescan.org' },
  },
  oracleAddress: '0x4aDC67696bA383F43DD60A9e78F2C97Fbbfc7cb1', // Chainlink ETH/USD on Base Sepolia
  sequencerAddress: '0x0000000000000000000000000000000000000000', // Mock / deployed testnet uptime feed supplied in constructor
  isTestnet: true,
};

export const SUPPORTED_CHAINS = [BASE_MAINNET, BASE_SEPOLIA];

export const DEFAULT_CHAIN_ID = 8453; // Base Mainnet

// Exact Solidity contract constants
export const PROTOCOL_CONSTANTS = {
  // Tokenomics
  MAX_SUPPLY: 100_000_000n * 10n ** 18n,
  INITIAL_RELEASE: 4_000_000n * 10n ** 18n,
  MINING_RESERVE: 96_000_000n * 10n ** 18n,
  MAX_EPOCH_REWARD: 100_000n * 10n ** 18n,

  // Adaptive Emission Cycle
  INITIAL_CYCLE_BASE_BUDGET: 2_000_000n * 10n ** 18n, // INITIAL_CYCLE_BASE_BUDGET
  EMISSION_PERIOD_DAYS: 180,
  EMISSION_PERIOD_SECONDS: 180 * 86400, // EMISSION_PERIOD
  EMISSION_CYCLE_DURATION_DAYS: 1825,
  EMISSION_CYCLE_DURATION_SECONDS: 5 * 365 * 86400, // EMISSION_CYCLE_DURATION
  EMISSION_RETAIN_BPS: 9000, // EMISSION_RETAIN_BPS (10% decay per period)
  EMISSION_BPS: 10_000, // EMISSION_BPS

  // Prediction & Staking Rules
  MIN_STAKE: 1_000n * 10n ** 18n, // MIN_STAKE_PER_MINER
  MAX_STAKE: 50_000n * 10n ** 18n, // MAX_STAKE_PER_MINER
  MAX_MINERS_PER_EPOCH: 100, // MAX_MINERS_PER_EPOCH
  MAX_PREDICTED_PRICE: 10n ** 30n, // MAX_PREDICTED_PRICE
  RELATIVE_ERROR_SCALE: 10n ** 18n, // RELATIVE_ERROR_SCALE
  K_RELATIVE_CONSTANT: (100_000n * 10n ** 18n) * 10n ** 16n, // K_RELATIVE_CONSTANT

  // Accuracy, Pools & Penalties
  ACCURACY_TOLERANCE_BPS: 200, // 2.00% linear error threshold
  FAIRNESS_REWARD_BPS: 100, // 1.00% of theoreticalReward
  KEEPER_REWARD_BPS: 200, // 2.00% of theoreticalReward paid to settleQuantumEpoch() caller
  MAIN_POOL_BPS: 9_700, // theoreticalReward - keeperReward - fairnessPool (97.00%)
  TOP_THREE_POOL_BPS: 6_000, // 60.00% of mainRewardPool
  OTHER_POOL_BPS: 4_000, // 40.00% of mainRewardPool (only if eligibleCount >= 10)
  TOP_TEN_WEIGHT_TOTAL: 35, // 8+7+6+5+4+3+2 for ranks 4..10
  TOP_TEN_RANK_WEIGHTS: [8, 7, 6, 5, 4, 3, 2],
  MIN_ELIGIBLE_FOR_TOP_TEN: 10,
  TOP_REWARD_SLOTS: 10,
  TOP_THREE_SLOTS: 3,
  NON_REVEAL_PENALTY_BPS: 1_000, // 10.00% slash & burn for unrevealed miners
  BPS_DENOMINATOR: 10_000,

  // Oracle & Timing
  SNAPSHOT_WINDOW_SECONDS: 3600, // SNAPSHOT_WINDOW = 1 hours
  MAX_ORACLE_AGE_SECONDS: 3600, // MAX_ORACLE_AGE = 1 hours
  ORACLE_FAILURE_GRACE_SECONDS: 21600, // ORACLE_FAILURE_GRACE = 6 hours
  EMERGENCY_DELAY_SECONDS: 259200, // EMERGENCY_DELAY = 3 days
  SEQUENCER_GRACE_PERIOD_SECONDS: 3600, // SEQUENCER_GRACE_PERIOD = 1 hours
  MAX_ROUND_LOOKBACK: 100, // MAX_ROUND_LOOKBACK = 100
  DEFAULT_EPOCH_DURATION: 600, // 10 minutes (configurable 2 minutes..1 day)
};

// Retrieve configured contract address or detect status
export function getEnvContractAddress(): `0x${string}` | null {
  const envAddr = (import.meta as any).env?.VITE_HBZ_CONTRACT_ADDRESS?.trim();
  if (envAddr && /^0x[a-fA-F0-9]{40}$/.test(envAddr)) {
    return envAddr as `0x${string}`;
  }
  return null;
}

/**
 * Resolve ordered RPC endpoint list for a given Base chain, prioritizing optional
 * dedicated RPC environment variables before failing over across public endpoints.
 */
export function getConfiguredRpcUrls(chainId: number = DEFAULT_CHAIN_ID): string[] {
  const isSepolia = chainId === 84532;
  const cfg = isSepolia ? BASE_SEPOLIA : BASE_MAINNET;
  const env = (import.meta as any).env || {};
  const customRpc = (isSepolia ? env.VITE_BASE_SEPOLIA_RPC_URL : env.VITE_BASE_RPC_URL)?.trim();

  const urls: string[] = [];
  if (customRpc && /^https?:\/\/.+/.test(customRpc)) {
    urls.push(customRpc);
  }
  for (const url of cfg.rpcUrls.public.http) {
    if (!urls.includes(url)) {
      urls.push(url);
    }
  }
  return urls;
}
