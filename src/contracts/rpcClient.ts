import { createPublicClient, fallback, http, type PublicClient } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { getConfiguredRpcUrls } from './config';

const clientCache = new Map<number, PublicClient>();

/**
 * Returns a cached Viem PublicClient configured with automatic Multicall3 batching
 * and ordered multi-RPC failover (dedicated env RPC -> public Base endpoints).
 */
export function getSharedPublicClient(chainId: number = 8453): PublicClient {
  const normalizedId = chainId === 84532 ? 84532 : 8453;
  const cached = clientCache.get(normalizedId);
  if (cached) return cached;

  const isSepolia = normalizedId === 84532;
  const rpcUrls = getConfiguredRpcUrls(normalizedId);
  const transports = rpcUrls.map((url) =>
    http(url, {
      retryCount: 1,
      timeout: 10_000,
    })
  );

  const client = createPublicClient({
    chain: isSepolia ? baseSepolia : base,
    transport: fallback(transports, {
      rank: false,
      retryCount: 1,
    }),
    batch: {
      multicall: {
        batchSize: 1024,
        wait: 16,
      },
    },
  }) as PublicClient;

  clientCache.set(normalizedId, client);
  return client;
}

export function isPageVisible(): boolean {
  return typeof document === 'undefined' ? true : !document.hidden;
}
