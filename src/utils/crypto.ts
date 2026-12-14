/**
 * Cryptographic & Commitment Utilities for Quantum Heisenberg (HBZ)
 * Matches Solidity: keccak256(abi.encode(address(this), block.chainid, epochId, minerAddress, predictedPrice, salt))
 */

import { encodeAbiParameters, parseAbiParameters, keccak256, toHex, getAddress } from 'viem';
import { StoredCommitment, EncryptedVaultBackup } from '../types/protocol';

const LOCAL_STORAGE_KEY = 'hbz_commit_vault_v1';

/**
 * Generate a cryptographically secure 32-byte salt
 */
export function generateSecureSalt(): `0x${string}` {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return toHex(bytes) as `0x${string}`;
}

/**
 * Compute the exact commitment hash matching Solidity abi.encode
 * keccak256(abi.encode(address(this), block.chainid, currentEpoch, msg.sender, predictedPrice, salt))
 */
export function calculateCommitmentHash(params: {
  contractAddress: `0x${string}`;
  chainId: number | bigint;
  epochId: bigint;
  minerAddress: `0x${string}`;
  predictedPrice: bigint;
  salt: `0x${string}`;
}): `0x${string}` {
  const { contractAddress, chainId, epochId, minerAddress, predictedPrice, salt } = params;
  const normalizedContract = getAddress(contractAddress.toLowerCase());
  const normalizedMiner = getAddress(minerAddress.toLowerCase());

  // Exact standard Solidity abi.encode layout: 6 x 32-byte words
  const encoded = encodeAbiParameters(
    parseAbiParameters('address, uint256, uint256, address, uint256, bytes32'),
    [
      normalizedContract,
      BigInt(chainId),
      BigInt(epochId),
      normalizedMiner,
      BigInt(predictedPrice),
      salt,
    ]
  );

  return keccak256(encoded);
}

/**
 * Scale USD float price (e.g. 2750.50) into 18 decimals integer (2750500000000000000000)
 */
export function parseUsdPriceToScaled(priceUsd: string | number): bigint {
  const str = String(priceUsd).trim().replace(/,/g, '');
  if (!/^\d+(\.\d+)?$/.test(str)) return 0n;

  const parts = str.split('.');
  const integerPart = parts[0] || '0';
  let decimalPart = parts[1] || '';

  // Max 18 decimals
  if (decimalPart.length > 18) {
    decimalPart = decimalPart.slice(0, 18);
  } else {
    decimalPart = decimalPart.padEnd(18, '0');
  }

  const combined = integerPart + decimalPart;
  return BigInt(combined);
}

/**
 * Format scaled 18 decimals integer into human readable USD string (e.g. "$2,750.50")
 */
export function formatScaledPriceToUsd(scaled: bigint, decimals: number = 2): string {
  if (scaled === 0n) return '$0.00';
  const scale = 10n ** 18n;
  const integer = scaled / scale;
  const remainder = scaled % scale;

  // Fraction up to requested decimals
  const divisor = 10n ** BigInt(18 - decimals);
  const fraction = remainder / divisor;
  const fractionStr = fraction.toString().padStart(decimals, '0');

  return `$${Number(integer).toLocaleString('en-US')}.${fractionStr}`;
}

// =========================================================================
//                     LOCAL COMMITMENT STORAGE & BACKUP
// =========================================================================

/**
 * Load all stored commitments from secure local storage
 */
function getCommitmentKey(c: {
  epochId: string | bigint;
  minerAddress: string;
  chainId?: number;
  contractAddress?: string;
}): string {
  const cid = c.chainId ?? 8453;
  const addr = (c.contractAddress || '').toLowerCase();
  return `${cid}_${addr}_${String(c.epochId)}_${c.minerAddress.toLowerCase()}`;
}

export function loadAllCommitments(): StoredCommitment[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to parse local commitments', err);
    return [];
  }
}

function safeSetVaultStorage(value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, value);
    }
  } catch (err) {
    console.warn('Unable to persist commitment vault to localStorage:', err);
  }
}

/**
 * Save a newly created commitment locally (scoped by chainId, contractAddress, epochId, minerAddress)
 */
export function saveCommitment(commitment: StoredCommitment): void {
  const all = loadAllCommitments();
  const targetKey = getCommitmentKey(commitment);
  const filtered = all.filter((c) => getCommitmentKey(c) !== targetKey);
  filtered.push(commitment);
  safeSetVaultStorage(JSON.stringify(filtered));
}

/**
 * Remove a specific commitment (e.g. if wallet rejected signature before broadcast or tx reverted)
 */
export function removeCommitment(
  epochId: bigint | string,
  minerAddress: string,
  chainId?: number,
  contractAddress?: string
): void {
  const all = loadAllCommitments();
  const targetKey = getCommitmentKey({
    epochId,
    minerAddress,
    chainId,
    contractAddress,
  });
  const filtered = all.filter((c) => getCommitmentKey(c) !== targetKey);
  safeSetVaultStorage(JSON.stringify(filtered));
}

/**
 * Get commitment for specific epoch & miner (and optionally chainId & contractAddress)
 */
export function getCommitmentForEpoch(
  epochId: bigint | string,
  minerAddress: string,
  chainId?: number,
  contractAddress?: string
): StoredCommitment | undefined {
  const all = loadAllCommitments();
  const epStr = String(epochId);
  const minerNorm = minerAddress.toLowerCase();
  const contractNorm = contractAddress?.toLowerCase();

  return all.find((c) => {
    if (c.epochId !== epStr || c.minerAddress.toLowerCase() !== minerNorm) return false;
    if (chainId !== undefined && c.chainId !== chainId) return false;
    if (contractNorm && c.contractAddress && c.contractAddress.toLowerCase() !== contractNorm) {
      return false;
    }
    return true;
  });
}

/**
 * Mark commitment as revealed
 */
export function markCommitmentRevealed(
  epochId: bigint | string,
  minerAddress: string,
  txHash?: string,
  chainId?: number,
  contractAddress?: string
): void {
  const all = loadAllCommitments();
  const epStr = String(epochId);
  const minerNorm = minerAddress.toLowerCase();
  const contractNorm = contractAddress?.toLowerCase();

  const updated = all.map((c) => {
    const matchesCore = c.epochId === epStr && c.minerAddress.toLowerCase() === minerNorm;
    const matchesChain = chainId === undefined || c.chainId === chainId;
    const matchesContract =
      !contractNorm || !c.contractAddress || c.contractAddress.toLowerCase() === contractNorm;

    if (matchesCore && matchesChain && matchesContract) {
      return { ...c, revealed: true, revealTxHash: txHash };
    }
    return c;
  });
  safeSetVaultStorage(JSON.stringify(updated));
}

/**
 * Check if there are any active unrevealed commitments that have NOT been backed up
 */
export function hasUnbackedCommitments(): boolean {
  const all = loadAllCommitments();
  return all.some((c) => !c.revealed && !c.backedUp);
}

/**
 * Export all commitments as JSON string for disaster recovery and mark them backed up
 */
export function exportCommitmentsJson(): string {
  const all = loadAllCommitments();
  const updated = all.map((c) => ({
    ...c,
    backedUp: true,
    backedUpAt: Date.now(),
  }));
  const serialized = JSON.stringify(updated, null, 2);
  safeSetVaultStorage(JSON.stringify(updated));
  return serialized;
}

/**
 * Import and merge commitments from backup JSON or compact HBZ1 QR string
 */
export function importCommitmentsJson(
  rawInput: string,
  defaultContractAddress?: string
): { imported: number; error?: string } {
  try {
    const trimmed = rawInput.trim();
    if (trimmed.toUpperCase().startsWith('HBZ1:')) {
      const parts = trimmed.split(':');
      if (parts.length !== 6) {
        return { imported: 0, error: 'Invalid HBZ1 QR commitment payload.' };
      }
      const [, chainStr, epochStr, priceStr, rawSalt, rawMiner] = parts;
      const saltHex = rawSalt.startsWith('0x') || rawSalt.startsWith('0X') ? `0x${rawSalt.slice(2)}` : `0x${rawSalt}`;
      const minerHex = rawMiner.startsWith('0x') || rawMiner.startsWith('0X') ? `0x${rawMiner.slice(2)}` : `0x${rawMiner}`;

      const validEpoch = /^\d{1,18}$/.test(epochStr);
      const validPrice = /^\d+(\.\d{1,18})?$/.test(priceStr);
      const validSalt = /^0x[a-fA-F0-9]{64}$/.test(saltHex);
      const validMiner = /^0x[a-fA-F0-9]{40}$/.test(minerHex);
      if (!validEpoch || !validPrice || !validSalt || !validMiner) {
        return { imported: 0, error: 'Malformed fields in HBZ1 QR commitment payload.' };
      }

      const cleanChainId = Number(chainStr) === 84532 ? 84532 : 8453;
      const cleanContract =
        defaultContractAddress && /^0x[a-fA-F0-9]{40}$/.test(defaultContractAddress)
          ? (getAddress(defaultContractAddress.toLowerCase()) as `0x${string}`)
          : '';
      const normalizedMiner = getAddress(minerHex.toLowerCase()) as `0x${string}`;
      const scaled = parseUsdPriceToScaled(priceStr);
      const cleanSalt = saltHex.toLowerCase() as `0x${string}`;
      const commitmentHash = cleanContract
        ? calculateCommitmentHash({
            contractAddress: cleanContract,
            chainId: cleanChainId,
            epochId: BigInt(epochStr),
            minerAddress: normalizedMiner,
            predictedPrice: scaled,
            salt: cleanSalt,
          })
        : (`0x${'0'.repeat(64)}` as `0x${string}`);

      const restored: StoredCommitment = {
        epochId: epochStr,
        minerAddress: normalizedMiner,
        predictedPriceUsd: priceStr,
        predictedPriceScaled: scaled.toString(),
        stakeAmount: '0',
        salt: cleanSalt,
        commitmentHash,
        createdAt: Date.now(),
        chainId: cleanChainId,
        contractAddress: cleanContract,
        revealed: false,
        backedUp: true,
        backedUpAt: Date.now(),
      };
      saveCommitment(restored);
      return { imported: 1 };
    }

    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      return { imported: 0, error: 'Backup data must be a JSON array.' };
    }

    let count = 0;
    const current = loadAllCommitments();
    const map = new Map<string, StoredCommitment>();

    current.forEach((c) => map.set(getCommitmentKey(c), c));

    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const validEpoch = typeof item.epochId === 'string' && /^\d{1,18}$/.test(item.epochId);
      const validMiner = typeof item.minerAddress === 'string' && /^0x[a-fA-F0-9]{40}$/.test(item.minerAddress);
      const validSalt = typeof item.salt === 'string' && /^0x[a-fA-F0-9]{64}$/.test(item.salt);
      const validHash = typeof item.commitmentHash === 'string' && /^0x[a-fA-F0-9]{64}$/.test(item.commitmentHash);
      if (validEpoch && validMiner && validSalt && validHash) {
        const cleanChainId = item.chainId === 84532 ? 84532 : 8453;
        const cleanContract =
          typeof item.contractAddress === 'string' && /^0x[a-fA-F0-9]{40}$/.test(item.contractAddress)
            ? getAddress(item.contractAddress.toLowerCase())
            : '';
        const cleanPriceUsd =
          typeof item.predictedPriceUsd === 'string' && /^\d+(\.\d{1,18})?$/.test(item.predictedPriceUsd.trim())
            ? item.predictedPriceUsd.trim()
            : '0.00';
        const cleanPriceScaled =
          typeof item.predictedPriceScaled === 'string' && /^\d{1,40}$/.test(item.predictedPriceScaled)
            ? item.predictedPriceScaled
            : parseUsdPriceToScaled(cleanPriceUsd).toString();
        const cleanStake =
          typeof item.stakeAmount === 'string' && /^\d{1,40}$/.test(item.stakeAmount)
            ? item.stakeAmount
            : '0';

        const normalized: StoredCommitment = {
          epochId: item.epochId,
          minerAddress: getAddress(item.minerAddress.toLowerCase()),
          predictedPriceUsd: cleanPriceUsd,
          predictedPriceScaled: cleanPriceScaled,
          stakeAmount: cleanStake,
          salt: item.salt as `0x${string}`,
          commitmentHash: item.commitmentHash as `0x${string}`,
          createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
          chainId: cleanChainId,
          contractAddress: cleanContract,
          revealed: item.revealed === true,
          revealTxHash:
            typeof item.revealTxHash === 'string' && /^0x[a-fA-F0-9]{64}$/.test(item.revealTxHash)
              ? item.revealTxHash
              : undefined,
          backedUp: item.backedUp === true,
          backedUpAt: typeof item.backedUpAt === 'number' && Number.isFinite(item.backedUpAt) ? item.backedUpAt : undefined,
        };
        map.set(getCommitmentKey(normalized), normalized);
        count++;
      }
    }

    if (count === 0 && parsed.length > 0) {
      return { imported: 0, error: 'No valid commitment entries found in backup file.' };
    }

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(map.values())));
    }
    return { imported: count };
  } catch (err: any) {
    return { imported: 0, error: err?.message || 'Invalid JSON format' };
  }
}

// =========================================================================
//            AES-GCM 256-BIT CLIENT-SIDE PASSWORD ENCRYPTION
// =========================================================================

function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBuffer(hex: string): Uint8Array {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
  const match = cleanHex.match(/.{1,2}/g);
  if (!match) return new Uint8Array(0);
  return new Uint8Array(match.map((byte) => parseInt(byte, 16)));
}

/**
 * Check if a raw JSON string represents an encrypted vault backup
 */
export function isEncryptedBackup(jsonStr: string): boolean {
  try {
    const parsed = JSON.parse(jsonStr);
    return parsed && parsed.version === 'hbz-encrypted-vault-v1' && typeof parsed.ciphertext === 'string';
  } catch {
    return false;
  }
}

/**
 * Encrypt the entire vault backup JSON with a user-supplied password using PBKDF2 (100k rounds) + AES-GCM (256-bit).
 * Strictly zero telemetry: all operations occur within native browser SubtleCrypto.
 */
export async function encryptVaultData(plaintextJson: string, password: string): Promise<string> {
  const enc = new TextEncoder();
  const passwordKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const kdfSalt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100_000;

  const aesKey = await globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: kdfSalt,
      iterations,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    enc.encode(plaintextJson)
  );

  const payload: EncryptedVaultBackup = {
    version: 'hbz-encrypted-vault-v1',
    algorithm: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bufferToHex(kdfSalt),
    iv: bufferToHex(iv),
    ciphertext: bufferToHex(cipherBuffer),
    createdAt: Date.now(),
    commitmentCount: loadAllCommitments().length,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Decrypt an AES-GCM encrypted backup with password
 */
export async function decryptVaultData(encryptedPayloadJson: string, password: string): Promise<string> {
  const parsed = JSON.parse(encryptedPayloadJson);
  if (parsed.version !== 'hbz-encrypted-vault-v1' || !parsed.ciphertext || !parsed.salt || !parsed.iv) {
    throw new Error('Unrecognized encrypted backup format.');
  }

  const enc = new TextEncoder();
  const passwordKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const kdfSalt = hexToBuffer(parsed.salt);
  const iv = hexToBuffer(parsed.iv);
  const cipherBuffer = hexToBuffer(parsed.ciphertext);
  const iterations = parsed.iterations || 100_000;

  const aesKey = await globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: kdfSalt as unknown as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  try {
    const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      aesKey,
      cipherBuffer as unknown as BufferSource
    );
    const dec = new TextDecoder();
    return dec.decode(decryptedBuffer);
  } catch {
    throw new Error('Decryption failed. Incorrect password or corrupted backup file.');
  }
}

/**
 * Format single commitment for CLI reveal script
 */
export function formatCommitmentCliCommand(c: StoredCommitment, contractAddress: string): string {
  const isSepolia = c.chainId === 84532;
  const networkName = isSepolia ? 'Base Sepolia' : 'Base Mainnet';
  const rpcUrl = isSepolia ? 'https://sepolia.base.org' : 'https://mainnet.base.org';
  const targetAddr = c.contractAddress || contractAddress;
  return `# ${networkName} Reveal Command for Epoch #${c.epochId}\ncast send ${targetAddr} "revealPrediction(uint256,bytes32)" ${c.predictedPriceScaled} ${c.salt} --rpc-url ${rpcUrl}`;
}
