/**
 * Web3 Wallet Context for Base Mainnet & Base Sepolia
 * Handles EIP-1193 & EIP-6963 connections, chain switching, account changes, and transaction states
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { createWalletClient, custom, formatEther, parseEther } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { BASE_MAINNET, BASE_SEPOLIA, SUPPORTED_CHAINS, getEnvContractAddress, PROTOCOL_CONSTANTS } from '../contracts/config';
import { getSharedPublicClient, isPageVisible } from '../contracts/rpcClient';
import { QUANTUM_HEISENBERG_ABI } from '../contracts/abi';
import { TxStatus } from '../types/protocol';

export type DeploymentStatus = 'NOT_DEPLOYED' | 'TESTNET' | 'MAINNET' | 'WRONG_NETWORK' | 'UNVERIFIED';
export type WalletOptionId = 'coinbase' | 'metamask' | 'rabby' | 'injected';

export interface RpcHealth {
  status: 'connected' | 'checking' | 'error';
  latencyMs: number;
  blockNumber?: bigint;
}

export interface EIP1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<any>;
  on?: (event: string, listener: (...args: any[]) => void) => void;
  removeListener?: (event: string, listener: (...args: any[]) => void) => void;
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isRabby?: boolean;
  providers?: EIP1193Provider[];
}

export interface DiscoveredWalletProvider {
  id: WalletOptionId;
  name: string;
  rdns?: string;
  provider: EIP1193Provider;
}

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage write failures in restricted environments
  }
}

function safeStorageRemove(key: string): void {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage removal failures in restricted environments
  }
}

function classifyProvider(p: EIP1193Provider, rdns?: string, name?: string): WalletOptionId {
  const r = (rdns || '').toLowerCase();
  const n = (name || '').toLowerCase();
  if (p.isCoinbaseWallet || r.includes('coinbase') || n.includes('coinbase')) return 'coinbase';
  if (p.isRabby || r.includes('rabby') || n.includes('rabby')) return 'rabby';
  if (p.isMetaMask || r.includes('metamask') || n.includes('metamask')) return 'metamask';
  return 'injected';
}

function getFallbackInjectedProvider(): EIP1193Provider | null {
  if (typeof window === 'undefined') return null;
  try {
    const eth = (window as any).ethereum as EIP1193Provider | undefined;
    if (eth && typeof eth.request === 'function') return eth;
  } catch {
    return null;
  }
  return null;
}

interface WalletContextType {
  address: `0x${string}` | null;
  chainId: number | null;
  selectedReadChainId: number;
  isConnected: boolean;
  isConnecting: boolean;
  isWrongNetwork: boolean;
  ethBalance: string;
  hbzBalance: string;
  contractAddress: `0x${string}` | null;
  isDeployed: boolean;
  contractVerified: boolean;
  contractVerificationError: string | null;
  isVerifyingContract: boolean;
  reverifyContract: () => Promise<boolean>;
  deploymentStatus: DeploymentStatus;
  rpcHealth: RpcHealth;
  txStatus: TxStatus;
  isConnectModalOpen: boolean;
  openConnectModal: () => void;
  closeConnectModal: () => void;
  activeProvider: EIP1193Provider | null;
  detectedWallets: DiscoveredWalletProvider[];
  connectWallet: (preferredWalletId?: WalletOptionId) => Promise<boolean>;
  disconnectWallet: () => void;
  switchNetwork: (targetChainId: number) => Promise<void>;
  setCustomContractAddress: (addr: `0x${string}` | null) => void;
  resetTxStatus: () => void;
  setPendingTx: (title: string, description: string) => void;
  setConfirmedTx: (hash: string, title?: string) => void;
  setFailedTx: (error: string, title?: string) => void;
  isDemoMode: boolean;
  toggleDemoMode: (enabled: boolean) => void;
  demoAddress: `0x${string}`;
  refreshWalletBalances: () => Promise<void>;
  transferHbz: (to: `0x${string}`, amountStr: string) => Promise<boolean>;
  claimTestnetAirdrop: () => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [selectedReadChainId, setSelectedReadChainId] = useState<number>(() => {
    const saved = safeStorageGet('hbz_read_chain_id');
    const parsed = saved ? Number(saved) : 8453;
    return parsed === 84532 ? 84532 : 8453;
  });
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState<boolean>(false);
  const [ethBalance, setEthBalance] = useState<string>('0.00');
  const [hbzBalance, setHbzBalance] = useState<string>('0.00');
  const [rpcHealth, setRpcHealth] = useState<RpcHealth>({ status: 'checking', latencyMs: 0 });
  const [customAddress, setCustomAddress] = useState<`0x${string}` | null>(() => {
    const saved = safeStorageGet('hbz_custom_contract');
    return saved && /^0x[a-fA-F0-9]{40}$/.test(saved) ? (saved as `0x${string}`) : null;
  });
  const [contractVerified, setContractVerified] = useState<boolean>(false);
  const [contractVerificationError, setContractVerificationError] = useState<string | null>(null);
  const [isVerifyingContract, setIsVerifyingContract] = useState<boolean>(false);
  const [discoveredProviders, setDiscoveredProviders] = useState<DiscoveredWalletProvider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<EIP1193Provider | null>(() =>
    getFallbackInjectedProvider()
  );

  // Interactive Sandbox / Demo mode toggle for pre-deployment exploration;
  // automatically switches OFF when a deployed contract verifies on Base Mainnet/Sepolia.
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    const hasContract = Boolean(getEnvContractAddress() || safeStorageGet('hbz_custom_contract'));
    const saved = safeStorageGet('hbz_demo_mode');
    if (saved !== null) return saved === 'true';
    return !hasContract;
  });

  const demoAddress: `0x${string}` = '0x8b32A2f590F8eCb9f94F1c0E090F8014E781F39B';

  const [txStatus, setTxStatus] = useState<TxStatus>({ state: 'idle' });

  // Discover EIP-6963 wallets + legacy window.ethereum.providers[]
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const collectLegacyProviders = (): DiscoveredWalletProvider[] => {
      const list: DiscoveredWalletProvider[] = [];
      const fallback = getFallbackInjectedProvider();
      if (!fallback) return list;

      const rawList = Array.isArray(fallback.providers) && fallback.providers.length > 0
        ? fallback.providers
        : [fallback];

      rawList.forEach((prov) => {
        if (!prov || typeof prov.request !== 'function') return;
        const id = classifyProvider(prov);
        const name =
          id === 'coinbase'
            ? 'Coinbase Wallet'
            : id === 'rabby'
            ? 'Rabby Wallet'
            : id === 'metamask'
            ? 'MetaMask'
            : 'Browser Wallet (EIP-1193)';
        if (!list.some((item) => item.provider === prov)) {
          list.push({ id, name, provider: prov });
        }
      });
      return list;
    };

    setDiscoveredProviders((prev) => {
      const merged = [...prev];
      for (const item of collectLegacyProviders()) {
        if (!merged.some((m) => m.provider === item.provider)) {
          merged.push(item);
        }
      }
      return merged;
    });

    const handleAnnounce = (event: Event) => {
      const customEvt = event as CustomEvent<{
        info?: { name?: string; rdns?: string };
        provider?: EIP1193Provider;
      }>;
      const info = customEvt.detail?.info;
      const provider = customEvt.detail?.provider;
      if (!provider || typeof provider.request !== 'function') return;

      const id = classifyProvider(provider, info?.rdns, info?.name);
      const name = info?.name || 'Browser Wallet';
      setDiscoveredProviders((prev) => {
        if (prev.some((p) => p.provider === provider || (info?.rdns && p.rdns === info.rdns))) {
          return prev;
        }
        return [...prev, { id, name, rdns: info?.rdns, provider }];
      });
      setSelectedProvider((curr) => curr ?? provider);
    };

    window.addEventListener('eip6963:announceProvider', handleAnnounce);
    try {
      window.dispatchEvent(new Event('eip6963:requestProvider'));
    } catch {
      // Ignore if custom event dispatch fails
    }

    return () => {
      window.removeEventListener('eip6963:announceProvider', handleAnnounce);
    };
  }, []);

  const activeProvider = useMemo<EIP1193Provider | null>(() => {
    return selectedProvider || discoveredProviders[0]?.provider || getFallbackInjectedProvider();
  }, [selectedProvider, discoveredProviders]);

  // Effective contract address: environment variable or custom user override
  const contractAddress = customAddress || getEnvContractAddress();
  const isDeployed = Boolean(contractAddress);

  const isWrongNetwork = chainId !== null && !SUPPORTED_CHAINS.some((c) => c.id === chainId);
  const effectiveTargetChainId = chainId !== null && !isWrongNetwork ? chainId : selectedReadChainId;

  // Verify contract bytecode + ABI parity on target chain before allowing LIVE status
  const verifyContract = useCallback(async (): Promise<boolean> => {
    if (!contractAddress) {
      setContractVerified(false);
      setContractVerificationError(null);
      return false;
    }
    if (isWrongNetwork) {
      setContractVerified(false);
      setContractVerificationError(
        `Unsupported wallet chain ID ${chainId}. Switch to Base (8453) or Base Sepolia (84532).`
      );
      return false;
    }

    setIsVerifyingContract(true);
    try {
      const isSepolia = effectiveTargetChainId === 84532;
      const cfg = isSepolia ? BASE_SEPOLIA : BASE_MAINNET;
      const client = getSharedPublicClient(effectiveTargetChainId);

      const bytecode = await client.getBytecode({ address: contractAddress });
      if (!bytecode || bytecode === '0x') {
        setContractVerified(false);
        setContractVerificationError(
          `No contract bytecode found at ${contractAddress.slice(0, 8)}...${contractAddress.slice(-6)} on ${cfg.name} (${effectiveTargetChainId}).`
        );
        return false;
      }

      const [sym, maxSupply, miningReserve] = await Promise.all([
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'symbol' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'MAX_SUPPLY' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'MINING_RESERVE' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'currentEpoch' }),
        client.readContract({ address: contractAddress, abi: QUANTUM_HEISENBERG_ABI, functionName: 'getEmissionStatus' }),
      ]);

      if (
        sym !== 'HBZ' ||
        maxSupply !== PROTOCOL_CONSTANTS.MAX_SUPPLY ||
        miningReserve !== PROTOCOL_CONSTANTS.MINING_RESERVE
      ) {
        setContractVerified(false);
        setContractVerificationError(
          'Address bytecode does not match QuantumHeisenbergToken (HBZ) tokenomics & ABI.'
        );
        return false;
      }

      setContractVerified(true);
      setContractVerificationError(null);

      // Automatically transition out of Sandbox Mode when a newly deployed/configured contract verifies on-chain
      const verifiedKey = `${effectiveTargetChainId}_${contractAddress.toLowerCase()}`;
      if (safeStorageGet('hbz_last_verified_contract') !== verifiedKey) {
        safeStorageSet('hbz_last_verified_contract', verifiedKey);
        setIsDemoMode(false);
        safeStorageSet('hbz_demo_mode', 'false');
      }
      return true;
    } catch (err: any) {
      setContractVerified(false);
      setContractVerificationError(
        err?.shortMessage || err?.message || 'Failed to verify contract ABI against Base RPC.'
      );
      return false;
    } finally {
      setIsVerifyingContract(false);
    }
  }, [contractAddress, isWrongNetwork, chainId, effectiveTargetChainId]);

  useEffect(() => {
    verifyContract();
  }, [verifyContract]);

  // Compute exact deployment status: NEVER claims MAINNET/TESTNET without verified bytecode + ABI
  const deploymentStatus: DeploymentStatus = !isDeployed
    ? 'NOT_DEPLOYED'
    : isWrongNetwork
    ? 'WRONG_NETWORK'
    : !contractVerified
    ? 'UNVERIFIED'
    : effectiveTargetChainId === 8453
    ? 'MAINNET'
    : effectiveTargetChainId === 84532
    ? 'TESTNET'
    : 'NOT_DEPLOYED';

  const openConnectModal = useCallback(() => setIsConnectModalOpen(true), []);
  const closeConnectModal = useCallback(() => setIsConnectModalOpen(false), []);

  const resetTxStatus = useCallback(() => {
    setTxStatus({ state: 'idle' });
  }, []);

  const setPendingTx = useCallback((title: string, description: string) => {
    setTxStatus({ state: 'pending', title, description });
  }, []);

  const setConfirmedTx = useCallback((hash: string, title: string = 'Transaction Confirmed') => {
    setTxStatus({ state: 'confirmed', hash, title });
  }, []);

  const setFailedTx = useCallback((error: string, title: string = 'Transaction Failed') => {
    setTxStatus({ state: 'failed', error, title });
  }, []);

  const toggleDemoMode = useCallback((enabled: boolean) => {
    setIsDemoMode(enabled);
    safeStorageSet('hbz_demo_mode', String(enabled));
  }, []);

  const setCustomContractAddress = useCallback((addr: `0x${string}` | null) => {
    setCustomAddress(addr);
    if (addr) {
      safeStorageSet('hbz_custom_contract', addr);
      safeStorageRemove('hbz_last_verified_contract');
    } else {
      safeStorageRemove('hbz_custom_contract');
      safeStorageRemove('hbz_last_verified_contract');
      if (!getEnvContractAddress()) {
        setIsDemoMode(true);
        safeStorageSet('hbz_demo_mode', 'true');
      }
    }
  }, []);

  // Update ETH and HBZ balances
  const refreshBalances = useCallback(
    async (account: `0x${string}`, currentChainId: number) => {
      if (!account) return;
      const isSupported = SUPPORTED_CHAINS.some((c) => c.id === currentChainId);
      if (!isSupported) {
        setEthBalance('0.00');
        setHbzBalance('0.00');
        return;
      }
      try {
        const client = getSharedPublicClient(currentChainId);

        const balance = await client.getBalance({ address: account });
        const formattedEth = parseFloat(formatEther(balance)).toFixed(4);
        setEthBalance(formattedEth);

        // Query HBZ balanceOf ONLY when contract is verified on this supported chain
        if (contractAddress && contractVerified) {
          try {
            const hbzRaw = await client.readContract({
              address: contractAddress,
              abi: QUANTUM_HEISENBERG_ABI,
              functionName: 'balanceOf',
              args: [account],
            });
            const formattedHbz = parseFloat(formatEther(hbzRaw as bigint)).toLocaleString('en-US', {
              maximumFractionDigits: 2,
            });
            setHbzBalance(formattedHbz);
          } catch (e) {
            console.warn('Could not read HBZ token balance from contract:', e);
            setHbzBalance('0.00');
          }
        } else if (!isDemoMode) {
          setHbzBalance('0.00');
        }
      } catch (err) {
        console.warn('Error fetching wallet balances:', err);
      }
    },
    [contractAddress, contractVerified, isDemoMode]
  );

  const refreshWalletBalances = useCallback(async () => {
    if (address && chainId !== null) {
      await refreshBalances(address, chainId);
    }
  }, [address, chainId, refreshBalances]);

  useEffect(() => {
    if (address && chainId !== null && contractVerified) {
      refreshBalances(address, chainId);
    }
  }, [address, chainId, contractVerified, refreshBalances]);

  // Resolve target EIP-1193 provider by wallet choice
  const resolveProviderForWallet = useCallback(
    (preferredWalletId?: WalletOptionId): EIP1193Provider | null => {
      if (preferredWalletId && preferredWalletId !== 'injected') {
        const matched = discoveredProviders.find((w) => w.id === preferredWalletId);
        if (matched) return matched.provider;

        const fallback = getFallbackInjectedProvider();
        if (fallback) {
          if (preferredWalletId === 'coinbase' && fallback.isCoinbaseWallet) return fallback;
          if (preferredWalletId === 'metamask' && fallback.isMetaMask && !fallback.isRabby) return fallback;
          if (preferredWalletId === 'rabby' && fallback.isRabby) return fallback;
        }
        return null;
      }

      return activeProvider || getFallbackInjectedProvider();
    },
    [discoveredProviders, activeProvider]
  );

  // Connect wallet via selected EIP-1193 / EIP-6963 provider
  const connectWallet = useCallback(
    async (preferredWalletId?: WalletOptionId): Promise<boolean> => {
      const targetProvider = resolveProviderForWallet(preferredWalletId);
      if (!targetProvider) {
        setIsConnectModalOpen(true);
        return false;
      }

      try {
        setIsConnecting(true);
        setSelectedProvider(targetProvider);
        const accounts = await targetProvider.request({ method: 'eth_requestAccounts' });
        const rawChainId = await targetProvider.request({ method: 'eth_chainId' });
        const currentChainId = parseInt(String(rawChainId), 16);

        if (Array.isArray(accounts) && accounts.length > 0) {
          const primary = accounts[0] as `0x${string}`;
          setAddress(primary);
          if (!Number.isNaN(currentChainId)) {
            setChainId(currentChainId);
            refreshBalances(primary, currentChainId);
          }
          return true;
        }
        return false;
      } catch (err: any) {
        console.error('Failed to connect wallet:', err);
        return false;
      } finally {
        setIsConnecting(false);
      }
    },
    [resolveProviderForWallet, refreshBalances]
  );

  // Disconnect wallet
  const disconnectWallet = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setEthBalance('0.00');
    setHbzBalance('0.00');
  }, []);

  // Transfer HBZ tokens via ERC-20 transfer()
  const transferHbz = useCallback(
    async (to: `0x${string}`, amountStr: string): Promise<boolean> => {
      try {
        const cleanTo = to.trim();
        if (!/^0x[a-fA-F0-9]{40}$/.test(cleanTo)) {
          setFailedTx('Invalid recipient address format.', 'InvalidAddress()');
          return false;
        }
        const cleanAmount = amountStr.trim().replace(/,/g, '');
        if (!/^\d+(\.\d{1,18})?$/.test(cleanAmount)) {
          setFailedTx('Invalid HBZ amount format (max 18 decimals).', 'InvalidAmount');
          return false;
        }
        const amountWei = parseEther(cleanAmount);
        if (amountWei <= 0n) {
          setFailedTx('Transfer amount must be greater than 0.', 'InvalidAmount');
          return false;
        }

        if (!isDemoMode) {
          const provider = activeProvider;
          if (!address || !provider) {
            setFailedTx('Connect an EIP-1193 Base wallet to transfer HBZ.', 'Wallet Not Connected');
            return false;
          }
          if (!contractAddress) {
            setFailedTx('HBZ contract is not deployed/configured for LIVE transfers.', 'Not Deployed');
            return false;
          }
          if (!contractVerified) {
            setFailedTx(
              contractVerificationError || 'Contract ABI & bytecode verification required before live transfers.',
              'Contract Unverified'
            );
            return false;
          }
          if (isWrongNetwork || !chainId || !SUPPORTED_CHAINS.some((c) => c.id === chainId)) {
            setFailedTx('Switch wallet to Base Mainnet (8453) or Base Sepolia (84532) before transferring.', 'Wrong Network');
            return false;
          }
          const walletChainHex = await provider.request({ method: 'eth_chainId' });
          const walletChainId = parseInt(String(walletChainHex), 16);
          if (walletChainId !== chainId) {
            setFailedTx(`Wallet network mismatch: expected Chain ID ${chainId}, got ${walletChainId}.`, 'Network Mismatch');
            return false;
          }

          const isSepolia = chainId === 84532;
          const walletClient = createWalletClient({
            account: address,
            chain: isSepolia ? baseSepolia : base,
            transport: custom(provider),
          });
          setPendingTx('Broadcasting HBZ Transfer...', `Transferring ${cleanAmount} HBZ to ${cleanTo}`);
          const txHash = await walletClient.writeContract({
            address: contractAddress,
            abi: QUANTUM_HEISENBERG_ABI,
            functionName: 'transfer',
            args: [cleanTo as `0x${string}`, amountWei],
          });
          const publicClient = getSharedPublicClient(chainId);
          const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
          if (receipt.status !== 'success') {
            throw new Error(`ERC-20 transfer reverted on Base (Tx: ${txHash})`);
          }
          setConfirmedTx(txHash, 'HBZ Transfer Confirmed');
          await refreshBalances(address, chainId);
          return true;
        } else {
          const currentClean = hbzBalance.replace(/,/g, '').trim();
          const currentWei = /^\d+(\.\d{1,18})?$/.test(currentClean) ? parseEther(currentClean) : 0n;
          if (amountWei > currentWei) {
            setFailedTx('Transfer amount exceeds your Sandbox HBZ balance. Use +100k Sandbox first.', 'Insufficient Sandbox Balance');
            return false;
          }
          setPendingTx('[DEMO] Simulating HBZ Transfer...', `Transferring ${cleanAmount} HBZ to ${cleanTo}`);
          await new Promise((r) => setTimeout(r, 900));
          const remainingWei = currentWei - amountWei;
          const remainingFormatted = parseFloat(formatEther(remainingWei)).toLocaleString('en-US', {
            maximumFractionDigits: 2,
          });
          setHbzBalance(remainingFormatted);
          const mockTx = `0x${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}`;
          setConfirmedTx(mockTx, '[DEMO] HBZ Transfer Simulated');
          return true;
        }
      } catch (err: any) {
        setFailedTx(err?.shortMessage || err?.message || 'Transfer failed', 'Transfer Reverted');
        return false;
      }
    },
    [
      address,
      chainId,
      activeProvider,
      contractAddress,
      contractVerified,
      contractVerificationError,
      isWrongNetwork,
      isDemoMode,
      hbzBalance,
      refreshBalances,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
    ]
  );

  // Claim Sandbox Faucet Airdrop (+100,000 HBZ) — STRICTLY DEMO MODE ONLY
  const claimTestnetAirdrop = useCallback(() => {
    if (!isDemoMode) return;
    const currentNum = parseFloat(hbzBalance.replace(/,/g, '')) || 0;
    const nextNum = currentNum + 100_000;
    setHbzBalance(nextNum.toLocaleString('en-US', { maximumFractionDigits: 2 }));
    setConfirmedTx(
      '0x' + Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, '0')).join(''),
      '[DEMO] Sandbox Faucet Airdrop: +100,000 HBZ Credited'
    );
  }, [isDemoMode, hbzBalance, setConfirmedTx]);

  // Switch network to Base Mainnet or Base Sepolia
  const switchNetwork = useCallback(
    async (targetChainId: number) => {
      const targetChain = SUPPORTED_CHAINS.find((c) => c.id === targetChainId);
      if (!targetChain) return;

      setSelectedReadChainId(targetChainId);
      safeStorageSet('hbz_read_chain_id', String(targetChainId));

      const provider = activeProvider;
      if (!provider) return;
      const hexChainId = `0x${targetChainId.toString(16)}`;

      try {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: hexChainId }],
        });
        setChainId(targetChainId);
        if (address) refreshBalances(address, targetChainId);
      } catch (switchError: any) {
        // 4902: Chain not added to wallet yet
        if (switchError?.code === 4902) {
          try {
            await provider.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: hexChainId,
                  chainName: targetChain.name,
                  nativeCurrency: targetChain.nativeCurrency,
                  rpcUrls: targetChain.rpcUrls.default.http,
                  blockExplorerUrls: [targetChain.blockExplorers.default.url],
                },
              ],
            });
            setChainId(targetChainId);
            if (address) refreshBalances(address, targetChainId);
          } catch (addError) {
            console.error('Failed to add chain to wallet:', addError);
          }
        } else {
          console.error('Failed to switch network:', switchError);
        }
      }
    },
    [activeProvider, address, refreshBalances]
  );

  // Listen to EIP-1193 events safely
  useEffect(() => {
    const provider = activeProvider;
    if (!provider) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (!Array.isArray(accounts) || accounts.length === 0) {
        disconnectWallet();
      } else {
        const next = accounts[0] as `0x${string}`;
        setAddress(next);
        if (chainId) refreshBalances(next, chainId);
      }
    };

    const handleChainChanged = (newChainIdHex: string) => {
      const nextChainId = parseInt(String(newChainIdHex), 16);
      if (!Number.isNaN(nextChainId)) {
        setChainId(nextChainId);
        if (address) refreshBalances(address, nextChainId);
      }
    };

    try {
      if (typeof provider.on === 'function') {
        provider.on('accountsChanged', handleAccountsChanged);
        provider.on('chainChanged', handleChainChanged);
      }
    } catch {
      // Ignore provider event registration failures
    }

    // Initial silent check
    if (typeof provider.request === 'function') {
      provider
        .request({ method: 'eth_accounts' })
        .then((accounts: string[]) => {
          if (Array.isArray(accounts) && accounts.length > 0) {
            const acc = accounts[0] as `0x${string}`;
            setAddress(acc);
            return provider
              .request({ method: 'eth_chainId' })
              .then((hex: string) => {
                const cid = parseInt(String(hex), 16);
                if (!Number.isNaN(cid)) {
                  setChainId(cid);
                  refreshBalances(acc, cid);
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    return () => {
      try {
        if (typeof provider.removeListener === 'function') {
          provider.removeListener('accountsChanged', handleAccountsChanged);
          provider.removeListener('chainChanged', handleChainChanged);
        }
      } catch {
        // Ignore listener cleanup errors
      }
    };
  }, [activeProvider, disconnectWallet, chainId, address, refreshBalances]);

  // Independent RPC Health and response latency monitor (paused when browser tab is hidden)
  useEffect(() => {
    const checkRpc = async (force = false) => {
      if (!force && !isPageVisible()) return;
      const targetId = effectiveTargetChainId;
      const client = getSharedPublicClient(targetId);
      const t0 = performance.now();
      try {
        const block = await client.getBlockNumber();
        const latency = Math.round(performance.now() - t0);
        setRpcHealth({ status: 'connected', latencyMs: latency, blockNumber: block });
      } catch {
        setRpcHealth({ status: 'error', latencyMs: 0 });
      }
    };

    checkRpc(true);
    const rpcTimer = setInterval(() => checkRpc(false), 20000);
    const onVisibility = () => {
      if (isPageVisible()) checkRpc(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(rpcTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [effectiveTargetChainId]);

  const contextValue = useMemo<WalletContextType>(
    () => ({
      address,
      chainId,
      selectedReadChainId,
      isConnected: Boolean(address),
      isConnecting,
      isWrongNetwork,
      ethBalance,
      hbzBalance,
      contractAddress,
      isDeployed,
      contractVerified,
      contractVerificationError,
      isVerifyingContract,
      reverifyContract: verifyContract,
      deploymentStatus,
      rpcHealth,
      txStatus,
      isConnectModalOpen,
      openConnectModal,
      closeConnectModal,
      activeProvider,
      detectedWallets: discoveredProviders,
      connectWallet,
      disconnectWallet,
      switchNetwork,
      setCustomContractAddress,
      resetTxStatus,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
      isDemoMode,
      toggleDemoMode,
      demoAddress,
      refreshWalletBalances,
      transferHbz,
      claimTestnetAirdrop,
    }),
    [
      address,
      chainId,
      selectedReadChainId,
      isConnecting,
      isWrongNetwork,
      ethBalance,
      hbzBalance,
      contractAddress,
      isDeployed,
      contractVerified,
      contractVerificationError,
      isVerifyingContract,
      verifyContract,
      deploymentStatus,
      rpcHealth,
      txStatus,
      isConnectModalOpen,
      openConnectModal,
      closeConnectModal,
      activeProvider,
      discoveredProviders,
      connectWallet,
      disconnectWallet,
      switchNetwork,
      setCustomContractAddress,
      resetTxStatus,
      setPendingTx,
      setConfirmedTx,
      setFailedTx,
      isDemoMode,
      toggleDemoMode,
      refreshWalletBalances,
      transferHbz,
      claimTestnetAirdrop,
    ]
  );

  return <WalletContext.Provider value={contextValue}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
