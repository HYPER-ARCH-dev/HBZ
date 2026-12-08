import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  createPublicClient,
  createWalletClient,
  custom,
  decodeErrorResult,
  encodeAbiParameters,
  getAddress,
  keccak256,
  parseAbiParameters,
  parseEther,
  toFunctionSelector,
  type Abi,
  type Address,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { foundry } from 'viem/chains';
import {
  ContractDecoder,
  EdrContext,
  L1_CHAIN_TYPE,
  l1ProviderFactory,
  l1HardforkLatest,
  l1HardforkToString,
  MineOrdering,
  IncludeTraces,
  StackSnapshotType,
} from '@nomicfoundation/edr';

import { QUANTUM_HEISENBERG_ABI } from '../src/contracts/abi';

const require = createRequire(import.meta.url);
const solc = require('solc');

// ============================================================================
// SOLC COMPILER SETUP
// ============================================================================

interface CompiledArtifact {
  abi: Abi;
  bytecode: Hex;
  deployedBytecode: Hex;
  deployedSizeBytes: number;
}

function compileContracts(): {
  warnings: Array<{ severity: string; formattedMessage: string }>;
  contracts: Record<string, CompiledArtifact>;
} {
  const rootDir = path.resolve(process.cwd());
  const contractPath = path.join(rootDir, 'contracts', 'QuantumHeisenbergToken.sol');
  const mocksPath = path.join(rootDir, 'contracts', 'mocks', 'TestOracleMocks.sol');

  const input = {
    language: 'Solidity',
    sources: {
      'contracts/QuantumHeisenbergToken.sol': {
        content: fs.readFileSync(contractPath, 'utf8'),
      },
      'contracts/mocks/TestOracleMocks.sol': {
        content: fs.readFileSync(mocksPath, 'utf8'),
      },
    },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'],
        },
      },
    },
  };

  function findImports(importPath: string) {
    const candidateNodeModules = path.join(rootDir, 'node_modules', importPath);
    if (fs.existsSync(candidateNodeModules)) {
      return { contents: fs.readFileSync(candidateNodeModules, 'utf8') };
    }
    const candidateLocal = path.join(rootDir, importPath);
    if (fs.existsSync(candidateLocal)) {
      return { contents: fs.readFileSync(candidateLocal, 'utf8') };
    }
    return { error: `Import not found: ${importPath}` };
  }

  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
  const allErrors = (output.errors || []) as Array<{ severity: string; formattedMessage: string }>;
  const fatalErrors = allErrors.filter((e) => e.severity === 'error');
  if (fatalErrors.length > 0) {
    throw new Error(fatalErrors.map((e) => e.formattedMessage).join('\n'));
  }

  const contracts: Record<string, CompiledArtifact> = {};
  for (const [fileName, fileContracts] of Object.entries<any>(output.contracts || {})) {
    for (const [contractName, data] of Object.entries<any>(fileContracts)) {
      const bytecodeObj = data.evm.bytecode.object as string;
      const deployedObj = data.evm.deployedBytecode.object as string;
      contracts[`${fileName}:${contractName}`] = {
        abi: data.abi,
        bytecode: `0x${bytecodeObj}`,
        deployedBytecode: `0x${deployedObj}`,
        deployedSizeBytes: deployedObj.length / 2,
      };
    }
  }

  return { warnings: allErrors, contracts };
}

const COMPILED = compileContracts();
const HBZ_ARTIFACT = COMPILED.contracts['contracts/QuantumHeisenbergToken.sol:QuantumHeisenbergToken'];
const PROXY_ARTIFACT = COMPILED.contracts['contracts/mocks/TestOracleMocks.sol:MockChainlinkProxy'];
const SEQUENCER_ARTIFACT = COMPILED.contracts['contracts/mocks/TestOracleMocks.sol:MockSequencerUptimeFeed'];
const BARE_AGG_ARTIFACT = COMPILED.contracts['contracts/mocks/TestOracleMocks.sol:MockBareAggregator'];

// ============================================================================
// IN-MEMORY EVM HARNESS (@nomicfoundation/edr + viem)
// ============================================================================

const edrContext = new EdrContext();
let edrInitialized = false;

const TEST_KEYS: Hex[] = [
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
  '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
  '0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a',
  '0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba',
  '0x92db14e403b83dfe3df233f83dfa3a0d7096f21ca9b0d6d6b8d88b2b4ec1564e',
  '0x4bbbf85ce3377467afe5d46f804f221813b2bb87f24d81f60f1fcdbf7cbf4356',
  '0xdbda1821b80551c9d65939329250298aa3472ba22feea921c0cf5d620ea67b97',
  '0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6',
  '0xf214f2b2cd398c806f84e317254e0f0b801d0643303237d97a22a48e01628897',
  '0x701b615bbdfb9de65240bc28bd21bbc0d996645a3dd57e7b12bc2bdf6f192c82',
  '0xa267530f49f8280200edf313ee7af6b827f2a8bce2897751d06a843f644967b1',
];

const INITIAL_BASE_TIMESTAMP = 1_750_000_000n;

async function createEvmEnv() {
  if (!edrInitialized) {
    await edrContext.registerProviderFactory(L1_CHAIN_TYPE, l1ProviderFactory());
    edrInitialized = true;
  }

  const accounts = TEST_KEYS.map((pk) => privateKeyToAccount(pk));
  const genesisState = accounts.map((acc) => {
    const clean = acc.address.slice(2);
    const bytes = new Uint8Array(20);
    for (let i = 0; i < 20; i++) {
      bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return {
      address: bytes,
      balance: 10_000n * 10n ** 18n,
    };
  });

  let nextId = 1;
  const provider = await edrContext.createProvider(
    L1_CHAIN_TYPE,
    {
      allowBlocksWithSameTimestamp: false,
      allowUnlimitedContractSize: false,
      bailOnCallFailure: false,
      bailOnTransactionFailure: false,
      chainId: 31337n,
      coinbase: new Uint8Array(20),
      genesisState,
      hardfork: l1HardforkToString(l1HardforkLatest()),
      initialBaseFeePerGas: 1_000_000_000n,
      minGasPrice: 0n,
      mining: {
        autoMine: true,
        memPool: { order: MineOrdering.Fifo },
      },
      network: {
        genesisBlockGasLimit: 30_000_000n,
        genesisBlockTime: INITIAL_BASE_TIMESTAMP,
      },
      networkId: 31337n,
      observability: {
        includeCallTraces: IncludeTraces.None,
        recordStack: StackSnapshotType.None,
      },
      ownedAccounts: TEST_KEYS,
      precompileOverrides: [],
    },
    {
      enable: false,
      decodeConsoleLogInputsCallback: () => [],
      printLineCallback: () => {},
    },
    {
      subscriptionCallback: () => {},
    },
    new ContractDecoder()
  );

  async function rpc(method: string, params: any[] = []): Promise<any> {
    const req = JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params });
    const res = await provider.handleRequest(req);
    const parsed = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    if (parsed.error) {
      const errData =
        typeof parsed.error.data === 'string'
          ? parsed.error.data
          : parsed.error.data?.data || parsed.error.data?.result;
      const err: any = new Error(parsed.error.message || 'RPC Error');
      err.code = parsed.error.code === -32602 ? 3 : parsed.error.code || 3;
      err.data = errData ?? parsed.error.data;
      throw err;
    }
    return parsed.result;
  }

  const transport = custom({
    async request({ method, params }) {
      return rpc(method, (params as any[]) || []);
    },
  });

  const publicClient = createPublicClient({
    chain: foundry,
    transport,
  });

  const ownerWallet = createWalletClient({
    account: accounts[0],
    chain: foundry,
    transport,
  });

  async function walletFor(index: number) {
    return createWalletClient({
      account: accounts[index],
      chain: foundry,
      transport,
    });
  }

  async function setTimeAndMine(timestamp: bigint) {
    await rpc('evm_setNextBlockTimestamp', [Number(timestamp)]);
    await rpc('evm_mine', []);
  }

  async function now(): Promise<bigint> {
    const block = await publicClient.getBlock();
    return block.timestamp;
  }

  async function deployProtocol(useBareOracle = false, oracleDecimals = 8) {
    const t0 = await now();
    const seqHash = await ownerWallet.deployContract({
      abi: SEQUENCER_ARTIFACT.abi,
      bytecode: SEQUENCER_ARTIFACT.bytecode,
      args: [0n, t0 - 7200n],
    });
    const seqReceipt = await publicClient.waitForTransactionReceipt({ hash: seqHash });
    const seqAddr = seqReceipt.contractAddress!;

    let oracleAddr: Address;
    if (useBareOracle) {
      const bareHash = await ownerWallet.deployContract({
        abi: BARE_AGG_ARTIFACT.abi,
        bytecode: BARE_AGG_ARTIFACT.bytecode,
        args: [oracleDecimals],
      });
      const bareReceipt = await publicClient.waitForTransactionReceipt({ hash: bareHash });
      oracleAddr = bareReceipt.contractAddress!;
    } else {
      const proxyHash = await ownerWallet.deployContract({
        abi: PROXY_ARTIFACT.abi,
        bytecode: PROXY_ARTIFACT.bytecode,
        args: [oracleDecimals],
      });
      const proxyReceipt = await publicClient.waitForTransactionReceipt({ hash: proxyHash });
      oracleAddr = proxyReceipt.contractAddress!;
    }

    const hbzHash = await ownerWallet.deployContract({
      abi: HBZ_ARTIFACT.abi,
      bytecode: HBZ_ARTIFACT.bytecode,
      args: [oracleAddr, seqAddr, accounts[0].address],
    });
    const hbzReceipt = await publicClient.waitForTransactionReceipt({ hash: hbzHash });
    const hbzAddr = hbzReceipt.contractAddress!;

    return { hbzAddr, oracleAddr, seqAddr };
  }

  return {
    rpc,
    publicClient,
    accounts,
    ownerWallet,
    walletFor,
    setTimeAndMine,
    now,
    deployProtocol,
  };
}

function makeCommitHash(
  contractAddress: Address,
  chainId: bigint,
  epochId: bigint,
  miner: Address,
  predictedPriceScaled: bigint,
  salt: Hex
): Hex {
  return keccak256(
    encodeAbiParameters(parseAbiParameters('address, uint256, uint256, address, uint256, bytes32'), [
      getAddress(contractAddress),
      chainId,
      epochId,
      getAddress(miner),
      predictedPriceScaled,
      salt,
    ])
  );
}

async function expectRevertCustomError(
  fn: () => Promise<any>,
  expectedErrorName: string
) {
  let caught: any = null;
  try {
    await fn();
  } catch (err) {
    caught = err;
  }
  assert.ok(caught, `Expected revert ${expectedErrorName}, but transaction/call succeeded`);

  const msg = String(caught?.shortMessage || caught?.message || '');
  let rawData: Hex | undefined;

  if (typeof caught?.walk === 'function') {
    const withData = caught.walk((e: any) => typeof e?.data === 'string' && e.data.startsWith('0x'));
    if (withData?.data) {
      rawData = withData.data as Hex;
    }
  }

  if (!rawData) {
    rawData =
      caught?.cause?.data ||
      caught?.data ||
      caught?.cause?.raw ||
      (msg.match(/0x[a-fA-F0-9]{8,}/)?.[0] as Hex | undefined);
  }

  if (rawData && typeof rawData === 'string' && rawData.startsWith('0x')) {
    const decoded = decodeErrorResult({
      abi: HBZ_ARTIFACT.abi,
      data: rawData as Hex,
    });
    assert.equal(
      decoded.errorName,
      expectedErrorName,
      `Expected custom error ${expectedErrorName}, got ${decoded.errorName}`
    );
    return;
  }

  assert.ok(
    msg.includes(expectedErrorName),
    `Expected revert containing "${expectedErrorName}", got: ${msg}`
  );
}

async function setupCommitAndReveal(
  env: Awaited<ReturnType<typeof createEvmEnv>>,
  hbzAddr: Address,
  minerIndex: number,
  predictedPriceScaled: bigint,
  stakeEther: bigint,
  salt: Hex
) {
  const minerWallet = await env.walletFor(minerIndex);
  const minerAddr = env.accounts[minerIndex].address;

  const bal = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'balanceOf',
    args: [minerAddr],
  })) as bigint;

  if (bal < stakeEther) {
    const tx = await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'transfer',
      args: [minerAddr, stakeEther],
    });
    await env.publicClient.waitForTransactionReceipt({ hash: tx });
  }

  const curEpoch = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'currentEpoch',
  })) as bigint;

  const commitHash = makeCommitHash(
    hbzAddr,
    31337n,
    curEpoch,
    minerAddr,
    predictedPriceScaled,
    salt
  );

  const cTx = await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'commitPrediction',
    args: [commitHash, stakeEther],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: cTx });

  const timing = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochTiming',
    args: [curEpoch],
  })) as [bigint, bigint, bigint];

  return { epochId: curEpoch, timing, minerWallet, minerAddr };
}

const GAS_BENCHMARKS: Record<string, bigint> = {};

// ============================================================================
// TEST 0: SOLC COMPILATION, SIZE LIMIT & ABI PARITY
// ============================================================================

test('0. Solidity Compilation, Contract Bytecode Limit (<24KB) & 1:1 dApp ABI Parity', () => {
  assert.ok(HBZ_ARTIFACT, 'QuantumHeisenbergToken failed to compile');
  assert.ok(
    HBZ_ARTIFACT.deployedSizeBytes > 1000 && HBZ_ARTIFACT.deployedSizeBytes <= 24_576,
    `Deployed bytecode size ${HBZ_ARTIFACT.deployedSizeBytes} exceeds EIP-170 limit (24576)`
  );

  const compiledItems = HBZ_ARTIFACT.abi;
  for (const item of QUANTUM_HEISENBERG_ABI) {
    if (item.type === 'function') {
      const sel = toFunctionSelector(item as any);
      const match = compiledItems.find(
        (c: any) => c.type === 'function' && toFunctionSelector(c) === sel
      );
      assert.ok(match, `dApp ABI function selector mismatch or missing in compiled contract: ${item.name}`);
      assert.equal(
        (match as any).outputs.length,
        item.outputs.length,
        `Output tuple length mismatch for ${item.name}`
      );
    } else if (item.type === 'event') {
      const match = compiledItems.find(
        (c: any) =>
          c.type === 'event' &&
          c.name === item.name &&
          c.inputs.length === item.inputs.length
      );
      assert.ok(match, `dApp ABI event missing in compiled contract: ${item.name}`);
    } else if (item.type === 'error') {
      const match = compiledItems.find(
        (c: any) => c.type === 'error' && c.name === item.name
      );
      assert.ok(match, `dApp ABI custom error missing in compiled contract: ${item.name}`);
    }
  }
});

// ============================================================================
// TEST 1: SNAPSHOT EXACT AT endTime
// ============================================================================

test('1. First Valid Round: Snapshot exact at endTime (updatedAt == endTime)', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr } = await env.deployProtocol();

  const salt = ('0x' + '11'.repeat(32)) as Hex;
  const pred = parseEther('3000');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2900_00000000n, commitEndTime],
  });

  await env.setTimeAndMine(commitEndTime + 10n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.setTimeAndMine(endTime + 120n);
  const expectedRoundId = ((1n << 64n) | 2n);
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3000_00000000n, endTime],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3500_00000000n, endTime + 90n],
  });

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  const receipt = await env.publicClient.waitForTransactionReceipt({ hash: settleTx });
  GAS_BENCHMARKS['settleQuantumEpoch (1 miner)'] = receipt.gasUsed;

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];

  assert.equal(res[0], parseEther('3000'), 'Must lock exact endTime round price $3000, not $3500');
  assert.equal(res[8], expectedRoundId, 'Must record roundId 2 of phase 1');
  assert.equal(res[9], endTime, 'snapshotTimestamp must equal endTime');
});

// ============================================================================
// TEST 2: SNAPSHOT WITHIN 1 HOUR WINDOW (INCLUSIVE BOUNDARY)
// ============================================================================

test('2. First Valid Round: Snapshot within 1h SNAPSHOT_WINDOW (endTime + 3600s inclusive)', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr } = await env.deployProtocol();

  const salt = ('0x' + '22'.repeat(32)) as Hex;
  const pred = parseEther('2750');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2700_00000000n, endTime - 5n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  const boundaryTs = endTime + 3600n;
  await env.setTimeAndMine(boundaryTs + 30n);
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2750_00000000n, boundaryTs],
  });

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];

  assert.equal(res[0], parseEther('2750'));
  assert.equal(res[9], boundaryTs);
});

// ============================================================================
// TEST 3: SNAPSHOT PAST 1 HOUR WINDOW
// ============================================================================

test('3. Snapshot Window Expired: First round >= endTime at endTime + 3601s yields DEFINITIVELY_NOT_FOUND & reverts', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr } = await env.deployProtocol();

  const salt = ('0x' + '33'.repeat(32)) as Hex;
  const pred = parseEther('2800');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2790_00000000n, endTime - 10n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  const lateTs = endTime + 3601n;
  await env.setTimeAndMine(lateTs + 10n);
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2800_00000000n, lateTs],
  });

  const diag = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [epochId],
  })) as any[];
  assert.equal(Number(diag[0]), 1, 'Expected SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND (1)');

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    'SnapshotWindowExpired'
  );
});

// ============================================================================
// TEST 4: MULTIPLE ROUNDS WITH IDENTICAL TIMESTAMP
// ============================================================================

test('4. Identical Timestamp Rounds: Selects earliest sequential round sharing updatedAt == endTime', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr } = await env.deployProtocol();

  const salt = ('0x' + '44'.repeat(32)) as Hex;
  const pred = parseEther('3100');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3050_00000000n, endTime - 30n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.setTimeAndMine(endTime + 60n);

  const firstTiedRoundId = (1n << 64n) | 2n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3100_00000000n, endTime],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3200_00000000n, endTime],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3300_00000000n, endTime],
  });

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];

  assert.equal(res[8], firstTiedRoundId, 'Must select earliest tied round (round 2)');
  assert.equal(res[0], parseEther('3100'), 'Must select $3,100 price of round 2');
});

// ============================================================================
// TEST 5: > 100 ROUNDS AFTER endTime (MAX_ROUND_LOOKBACK EXHAUSTED)
// ============================================================================

test('5. >100 Rounds After endTime: Search returns UNKNOWN, blocks unsafe cancel, and WithHint settles in O(1)', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const salt = ('0x' + '55'.repeat(32)) as Hex;
  const pred = parseEther('2950');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2900_00000000n, endTime - 10n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.setTimeAndMine(endTime + 22_000n);
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, endTime, endTime],
  });

  const firstValidRoundId = (1n << 64n) | 2n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2950_00000000n, endTime + 20n],
  });

  for (let i = 1; i <= 110; i++) {
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [BigInt(3100 + i) * 100000000n, endTime + 20n + BigInt(i * 10)],
    });
  }

  const diag = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [epochId],
  })) as any[];
  assert.equal(Number(diag[0]), 2, 'Expected UNKNOWN when lookback > 100 rounds');

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    'SnapshotUnavailable'
  );

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  const wrongHintRoundId = (1n << 64n) | 3n;
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpochWithHint',
        args: [wrongHintRoundId],
      }),
    'SnapshotUnavailable'
  );

  const hintTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpochWithHint',
    args: [firstValidRoundId],
  });
  const hintReceipt = await env.publicClient.waitForTransactionReceipt({ hash: hintTx });
  GAS_BENCHMARKS['settleQuantumEpochWithHint (1 miner, >100 rounds)'] = hintReceipt.gasUsed;

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];

  assert.equal(res[0], parseEther('2950'));
  assert.equal(res[8], firstValidRoundId);
});

// ============================================================================
// TEST 6: CHAINLINK PHASE BOUNDARY (CROSSING + UNPROVABLE BOUNDARY)
// ============================================================================

test('6a. Phase Transition: Crosses Phase 2 -> Phase 1 via phaseAggregators and selects (2,1) when (1,last) < endTime', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr } = await env.deployProtocol();

  const salt = ('0x' + '61'.repeat(32)) as Hex;
  const pred = parseEther('3400');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3300_00000000n, commitEndTime - 20n],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3320_00000000n, endTime - 15n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'startNewPhase',
    args: [],
  });

  await env.setTimeAndMine(endTime + 120n);
  const expectedPhase2Round1 = (2n << 64n) | 1n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3400_00000000n, endTime + 10n],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3600_00000000n, endTime + 90n],
  });

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];

  assert.equal(res[8], expectedPhase2Round1, 'Must select Phase 2 round 1 after verifying Phase 1 last round < endTime');
  assert.equal(res[0], parseEther('3400'));
});

test('6b. Phase Transition Mid-Search: Continues from Phase 2 into Phase 1 when First Valid Round was in Phase 1', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr } = await env.deployProtocol();

  const salt = ('0x' + '62'.repeat(32)) as Hex;
  const pred = parseEther('3410');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3380_00000000n, endTime - 10n],
  });
  const expectedPhase1Round2 = (1n << 64n) | 2n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3410_00000000n, endTime + 5n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'startNewPhase',
    args: [],
  });
  await env.setTimeAndMine(endTime + 120n);
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3500_00000000n, endTime + 60n],
  });

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];

  assert.equal(res[8], expectedPhase1Round2, 'Must traverse Phase 2 -> Phase 1 and capture (1,2)');
  assert.equal(res[0], parseEther('3410'));
});

test('6c. Unprovable Phase Boundary: Missing phaseAggregators yields UNKNOWN (never DEFINITIVELY_NOT_FOUND) and blocks cancel', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol(true);

  const salt = ('0x' + '63'.repeat(32)) as Hex;
  const pred = parseEther('3000');
  const { epochId, timing } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, , endTime] = timing;

  await env.setTimeAndMine(endTime + 22_000n);
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, endTime, endTime],
  });

  const phase2Round1 = (2n << 64n) | 1n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: BARE_AGG_ARTIFACT.abi,
    functionName: 'setRound',
    args: [phase2Round1, 3000_00000000n, endTime + 7200n],
  });

  const diag = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [epochId],
  })) as any[];
  assert.equal(Number(diag[0]), 2, 'Unprovable phase boundary must yield UNKNOWN, NOT DEFINITIVELY_NOT_FOUND');

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );
});

// ============================================================================
// TEST 7: ORACLE TEMPORARILY UNAVAILABLE
// ============================================================================

test('7. Oracle Temporarily Unavailable: Reverts during outage -> UNKNOWN -> blocks cancel; settles cleanly upon recovery', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const salt = ('0x' + '77'.repeat(32)) as Hex;
  const pred = parseEther('3150');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3100_00000000n, endTime - 15n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.setTimeAndMine(endTime + 22_000n);
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, endTime, endTime],
  });

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3150_00000000n, endTime + 45n],
  });

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRevertLatest',
    args: [true],
  });

  const diagDuringOutage = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [epochId],
  })) as any[];
  assert.equal(Number(diagDuringOutage[0]), 2, 'Reverting oracle must yield UNKNOWN');

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    'SnapshotUnavailable'
  );

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRevertLatest',
    args: [false],
  });

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];
  assert.equal(res[0], parseEther('3150'));
});

// ============================================================================
// TEST 8: SEQUENCER DOWN & GRACE PERIOD
// ============================================================================

test('8. Sequencer Down & 1h Grace Period: Blocks settlement while down or in grace; succeeds after 1h grace', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const salt = ('0x' + '88'.repeat(32)) as Hex;
  const pred = parseEther('3200');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3180_00000000n, endTime - 10n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.setTimeAndMine(endTime + 120n);
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3200_00000000n, endTime + 20n],
  });

  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [1n, endTime + 50n, endTime + 50n],
  });

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    'InvalidSequencer'
  );

  const seqUpTime = endTime + 100n;
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, seqUpTime, seqUpTime],
  });

  await env.setTimeAndMine(seqUpTime + 3598n);
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    'InvalidSequencer'
  );

  await env.setTimeAndMine(seqUpTime + 3600n);
  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const status = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochStatus',
    args: [epochId],
  })) as any[];
  assert.equal(status[1], true, 'Epoch should settle cleanly after sequencer grace');
});

// ============================================================================
// TEST 9: VALID SNAPSHOT AVAILABLE, KEEPER SETTLES LATE (+ MULTI-MINER BENCHMARK)
// ============================================================================

test('9. Late Keeper Settlement: Locks deterministic First Valid Round price, handles slash/fairness/rewards & solvency', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const curEpoch = 1n;
  const timing = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochTiming',
    args: [curEpoch],
  })) as [bigint, bigint, bigint];
  const [, commitEndTime, endTime] = timing;

  const minerIndices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const salts = minerIndices.map((idx) => (`0x${idx.toString(16).padStart(2, '0').repeat(32)}`) as Hex);
  const prices = minerIndices.map((idx) => {
    if (idx <= 10) return parseEther((2500 + idx).toString());
    return parseEther('2900');
  });

  for (let i = 0; i < minerIndices.length; i++) {
    const mIdx = minerIndices[i];
    const mAddr = env.accounts[mIdx].address;
    const mWallet = await env.walletFor(mIdx);
    const txT = await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'transfer',
      args: [mAddr, parseEther('10000')],
    });
    await env.publicClient.waitForTransactionReceipt({ hash: txT });

    const commitHash = makeCommitHash(hbzAddr, 31337n, curEpoch, mAddr, prices[i], salts[i]);
    const txC = await mWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'commitPrediction',
      args: [commitHash, parseEther('10000')],
    });
    await env.publicClient.waitForTransactionReceipt({ hash: txC });
  }

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2480_00000000n, endTime - 20n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  for (let i = 0; i < 11; i++) {
    const mWallet = await env.walletFor(minerIndices[i]);
    const txR = await mWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'revealPrediction',
      args: [prices[i], salts[i]],
    });
    await env.publicClient.waitForTransactionReceipt({ hash: txR });
  }

  await env.setTimeAndMine(endTime + 10_800n);
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, endTime, endTime],
  });

  const expectedFirstRoundId = (1n << 64n) | 2n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2500_00000000n, endTime + 15n],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [4000_00000000n, endTime + 10_700n],
  });

  const keeperBalBefore = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'balanceOf',
    args: [env.accounts[0].address],
  })) as bigint;

  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpoch',
    args: [],
  });
  const receipt = await env.publicClient.waitForTransactionReceipt({ hash: settleTx });
  GAS_BENCHMARKS['settleQuantumEpoch (12 miners, Top10+Fairness+Slash)'] = receipt.gasUsed;

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [curEpoch],
  })) as any[];
  const acc = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochAccounting',
    args: [curEpoch],
  })) as any[];

  assert.equal(res[0], parseEther('2500'), 'Late keeper MUST still settle at $2,500 First Valid Round');
  assert.equal(res[8], expectedFirstRoundId);
  assert.equal(res[5], parseEther('1000'), '10% of miner 12 10k stake must be slashed & burned');
  assert.equal(res[7], 10, '10 eligible miners');

  const keeperBalAfter = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'balanceOf',
    args: [env.accounts[0].address],
  })) as bigint;
  assert.equal(keeperBalAfter - keeperBalBefore, acc[4], 'Keeper reward minted directly to keeper');

  const m1Wallet = await env.walletFor(1);
  await env.publicClient.waitForTransactionReceipt({
    hash: await m1Wallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'claimMiningReward',
      args: [curEpoch],
    }),
  });
  const m12Wallet = await env.walletFor(12);
  await env.publicClient.waitForTransactionReceipt({
    hash: await m12Wallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'claimMiningReward',
      args: [curEpoch],
    }),
  });
  const m12Bal = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'balanceOf',
    args: [env.accounts[12].address],
  })) as bigint;
  assert.equal(m12Bal, parseEther('9000'));

  const solvent = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'accountingIsSolvent',
  })) as boolean;
  assert.equal(solvent, true, 'Contract must remain strictly solvent');
});

// ============================================================================
// TEST 10: CANCELLATION REJECTED WHEN SEARCH STATUS IS UNKNOWN OR FOUND
// ============================================================================

test('10. Cancellation Safety: Rejects cancelEpochAfterOracleFailure() when FOUND, before 6h grace, or UNKNOWN (future ts / stale / corrupt)', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const salt = ('0x' + 'aa'.repeat(32)) as Hex;
  const { timing } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    parseEther('3000'),
    parseEther('10000'),
    salt
  );
  const [, , endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [2990_00000000n, endTime - 10n],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3000_00000000n, endTime + 30n],
  });

  await env.setTimeAndMine(endTime + 21_590n);
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, endTime, endTime],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  await env.setTimeAndMine(endTime + 21_605n);
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRound',
    args: [1, 2n, -100n, endTime + 30n, false, 0n, false],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRound',
    args: [1, 2n, 3000_00000000n, endTime + 30n, true, 1n, false],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRound',
    args: [1, 1n, 2990_00000000n, endTime + 100n, false, 0n, false],
  });
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRound',
    args: [1, 2n, 3000_00000000n, endTime + 30n, false, 0n, false],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRound',
    args: [1, 2n, 3000_00000000n, endTime + 99_999n, false, 0n, false],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailure',
        args: [],
      }),
    'EpochNotCancellable'
  );
});

// ============================================================================
// TEST 11: VALID CANCELLATION WHEN DEFINITIVELY_NOT_FOUND (+ HINTED CANCEL)
// ============================================================================

test('11. Valid Cancellation: Cancels when DEFINITIVELY_NOT_FOUND after 6h grace & grants 100% stake refund', async () => {
  {
    const env = await createEvmEnv();
    const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

    const salt = ('0x' + 'b1'.repeat(32)) as Hex;
    const { epochId, timing } = await setupCommitAndReveal(
      env,
      hbzAddr,
      1,
      parseEther('3000'),
      parseEther('25000'),
      salt
    );
    const [, , endTime] = timing;

    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [2980_00000000n, endTime - 30n],
    });

    await env.setTimeAndMine(endTime + 21_600n);
    await env.ownerWallet.writeContract({
      address: seqAddr,
      abi: SEQUENCER_ARTIFACT.abi,
      functionName: 'setStatus',
      args: [0n, endTime, endTime],
    });

    const cancelTx = await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'cancelEpochAfterOracleFailure',
      args: [],
    });
    const receipt = await env.publicClient.waitForTransactionReceipt({ hash: cancelTx });
    GAS_BENCHMARKS['cancelEpochAfterOracleFailure (no new round)'] = receipt.gasUsed;

    const status = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'getEpochStatus',
      args: [epochId],
    })) as any[];
    assert.equal(status[2], true, 'Epoch must be marked cancelled');

    const m1Wallet = await env.walletFor(1);
    await env.publicClient.waitForTransactionReceipt({
      hash: await m1Wallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'claimMiningReward',
        args: [epochId],
      }),
    });
    const bal = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'balanceOf',
      args: [env.accounts[1].address],
    })) as bigint;
    assert.equal(bal, parseEther('25000'), 'Cancelled epoch must refund 100% stake');
  }

  {
    const env = await createEvmEnv();
    const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

    const salt = ('0x' + 'b2'.repeat(32)) as Hex;
    const { epochId, timing } = await setupCommitAndReveal(
      env,
      hbzAddr,
      1,
      parseEther('3000'),
      parseEther('10000'),
      salt
    );
    const [, , endTime] = timing;

    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [2980_00000000n, endTime - 10n],
    });

    await env.setTimeAndMine(endTime + 22_000n);
    await env.ownerWallet.writeContract({
      address: seqAddr,
      abi: SEQUENCER_ARTIFACT.abi,
      functionName: 'setStatus',
      args: [0n, endTime, endTime],
    });

    const firstPostGapRoundId = (1n << 64n) | 2n;
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [3020_00000000n, endTime + 4000n],
    });

    for (let i = 1; i <= 105; i++) {
      await env.ownerWallet.writeContract({
        address: oracleAddr,
        abi: PROXY_ARTIFACT.abi,
        functionName: 'pushRound',
        args: [3050_00000000n, endTime + 4000n + BigInt(i * 10)],
      });
    }

    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailure',
          args: [],
        }),
      'EpochNotCancellable'
    );

    const cancelHintTx = await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'cancelEpochAfterOracleFailureWithHint',
      args: [firstPostGapRoundId],
    });
    const receipt = await env.publicClient.waitForTransactionReceipt({ hash: cancelHintTx });
    GAS_BENCHMARKS['cancelEpochAfterOracleFailureWithHint (O(1) proof)'] = receipt.gasUsed;

    const status = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'getEpochStatus',
      args: [epochId],
    })) as any[];
    assert.equal(status[2], true);
  }
});

// ============================================================================
// TEST 12: ORACLE PRICE BOUND (MAX_PREDICTED_PRICE), DECIMALS (0, 8, 18) & OVERFLOW SAFETY
// ============================================================================

test('12. Oracle Price Bounds & Normalization: Handles decimals 0, 8, 18, rejects >18, blocks overflow & >MAX_PREDICTED_PRICE as UNKNOWN', async () => {
  {
    const env = await createEvmEnv();
    await expectRevertCustomError(() => env.deployProtocol(false, 19), 'InvalidOracle');
  }

  for (const dec of [0, 8, 18] as const) {
    const env = await createEvmEnv();
    const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol(false, dec);
    const scale = 10n ** BigInt(18 - dec);
    const maxRawAnswer = 10n ** 30n / scale;

    const salt = ('0x' + (dec + 1).toString(16).padStart(2, '0').repeat(32)) as Hex;
    const { epochId, timing, minerWallet } = await setupCommitAndReveal(
      env,
      hbzAddr,
      1,
      10n ** 30n,
      parseEther('10000'),
      salt
    );
    const [, commitEndTime, endTime] = timing;

    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [3000n * (10n ** BigInt(dec)), endTime - 10n],
    });

    await env.setTimeAndMine(commitEndTime + 5n);
    await minerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'revealPrediction',
      args: [10n ** 30n, salt],
    });

    await env.setTimeAndMine(endTime + 22_000n);
    await env.ownerWallet.writeContract({
      address: seqAddr,
      abi: SEQUENCER_ARTIFACT.abi,
      functionName: 'setStatus',
      args: [0n, endTime, endTime],
    });

    const extremeAnswer = dec === 0 ? 10n ** 65n : maxRawAnswer + 1n;
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [extremeAnswer, endTime + 20n],
    });

    const diagOver = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'previewEpochSnapshotStatus',
      args: [epochId],
    })) as any[];
    assert.equal(Number(diagOver[0]), 2, `dec=${dec}: Over-bound/overflow price must yield UNKNOWN, not panic`);

    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'settleQuantumEpoch',
          args: [],
        }),
      'SnapshotUnavailable'
    );
    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailure',
          args: [],
        }),
      'EpochNotCancellable'
    );

    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'setRound',
      args: [1, 2n, maxRawAnswer, endTime + 20n, false, 0n, false],
    });

    const diagMax = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'previewEpochSnapshotStatus',
      args: [epochId],
    })) as any[];
    assert.equal(Number(diagMax[0]), 0, `dec=${dec}: Exact MAX_PREDICTED_PRICE must be FOUND`);
    assert.equal(diagMax[2], 10n ** 30n, `dec=${dec}: Normalized ceiling price must equal 1e30`);

    const settleTx = await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'settleQuantumEpoch',
      args: [],
    });
    await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

    const res = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'getEpochResult',
      args: [epochId],
    })) as any[];
    assert.equal(res[0], 10n ** 30n);
    assert.equal(res[7], 1, 'Tolerance calculation at 1e30 must evaluate miner eligible without overflow');
  }

  for (const [dec, rawAnswer, expected] of [
    [0, 3123n, parseEther('3123')],
    [8, 3123_00000000n, parseEther('3123')],
    [18, parseEther('3123'), parseEther('3123')],
  ] as const) {
    const env = await createEvmEnv();
    const { hbzAddr, oracleAddr } = await env.deployProtocol(false, dec);
    const salt = ('0x' + 'c9'.repeat(32)) as Hex;
    const { epochId, timing, minerWallet } = await setupCommitAndReveal(
      env,
      hbzAddr,
      1,
      expected,
      parseEther('10000'),
      salt
    );
    const [, commitEndTime, endTime] = timing;

    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [rawAnswer - 1n, endTime - 5n],
    });
    await env.setTimeAndMine(commitEndTime + 5n);
    await minerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'revealPrediction',
      args: [expected, salt],
    });
    await env.setTimeAndMine(endTime + 30n);
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [rawAnswer, endTime + 10n],
    });
    await env.publicClient.waitForTransactionReceipt({
      hash: await env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    });
    const res = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'getEpochResult',
      args: [epochId],
    })) as any[];
    assert.equal(res[0], expected, `Decimals=${dec} normalization mismatch`);
  }
});

// ============================================================================
// TEST 13: HINT CANDIDATE VERIFICATION (VALID, TOO NEW, MISSING, CROSS-PHASE)
// ============================================================================

test('13. Hint Candidate Safety: Rejects hints beyond latestRoundData(), missing hints, fake future phases, and verifies cross-phase hints', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const salt = ('0x' + 'd1'.repeat(32)) as Hex;
  const pred = parseEther('3300');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3250_00000000n, endTime - 20n],
  });
  const validPhase1Hint = (1n << 64n) | 2n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3300_00000000n, endTime + 15n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'startNewPhase',
    args: [],
  });
  await env.setTimeAndMine(endTime + 22_000n);
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, endTime, endTime],
  });

  for (let i = 1; i <= 105; i++) {
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [BigInt(3400 + i) * 100000000n, endTime + 100n + BigInt(i * 10)],
    });
  }

  for (const missingHint of [(2n << 64n) | 999n, (1n << 64n) | 99n, (5n << 64n) | 1n, 0n]) {
    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'settleQuantumEpochWithHint',
          args: [missingHint],
        }),
      'SnapshotUnavailable'
    );
    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailureWithHint',
          args: [missingHint],
        }),
      'EpochNotCancellable'
    );
  }

  const futureUnpublishedHint = (2n << 64n) | 106n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setUnpublishedRound',
    args: [2, 106n, 3999_00000000n, endTime + 7200n],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpochWithHint',
        args: [futureUnpublishedHint],
      }),
    'SnapshotUnavailable'
  );
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailureWithHint',
        args: [futureUnpublishedHint],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setHidePrevPhaseAggregator',
    args: [true],
  });
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpochWithHint',
        args: [validPhase1Hint],
      }),
    'SnapshotUnavailable'
  );
  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'cancelEpochAfterOracleFailureWithHint',
        args: [validPhase1Hint],
      }),
    'EpochNotCancellable'
  );

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setHidePrevPhaseAggregator',
    args: [false],
  });
  const settleTx = await env.ownerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'settleQuantumEpochWithHint',
    args: [validPhase1Hint],
  });
  await env.publicClient.waitForTransactionReceipt({ hash: settleTx });

  const res = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochResult',
    args: [epochId],
  })) as any[];
  assert.equal(res[8], validPhase1Hint);
  assert.equal(res[0], parseEther('3300'));
});

// ============================================================================
// TEST 14: PREVIEW vs SEQUENCER READINESS & FINALIZED EPOCH ISOLATION
// ============================================================================

test('14. Preview & Sequencer Readiness: Preview shows FOUND while sequencer DOWN (isSequencerReady=false), and settled/cancelled epochs never surface new snapshots', async () => {
  const env = await createEvmEnv();
  const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();

  const salt = ('0x' + 'e1'.repeat(32)) as Hex;
  const pred = parseEther('3050');
  const { epochId, timing, minerWallet } = await setupCommitAndReveal(
    env,
    hbzAddr,
    1,
    pred,
    parseEther('10000'),
    salt
  );
  const [, commitEndTime, endTime] = timing;

  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3000_00000000n, endTime - 10n],
  });

  await env.setTimeAndMine(commitEndTime + 5n);
  await minerWallet.writeContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'revealPrediction',
    args: [pred, salt],
  });

  await env.setTimeAndMine(endTime + 120n);
  const lockedRoundId = (1n << 64n) | 2n;
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [3050_00000000n, endTime + 15n],
  });

  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [1n, endTime + 30n, endTime + 30n],
  });

  const previewDown = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [epochId],
  })) as any[];
  const seqReadyDown = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'isSequencerReady',
  })) as boolean;

  assert.equal(Number(previewDown[0]), 0, 'Preview must still report FOUND when price round exists even if sequencer is DOWN');
  assert.equal(previewDown[2], parseEther('3050'));
  assert.equal(seqReadyDown, false, 'isSequencerReady() must cleanly differentiate sequencer outage');

  await expectRevertCustomError(
    () =>
      env.ownerWallet.writeContract({
        address: hbzAddr,
        abi: HBZ_ARTIFACT.abi,
        functionName: 'settleQuantumEpoch',
        args: [],
      }),
    'InvalidSequencer'
  );

  const seqUpAt = endTime + 200n;
  await env.ownerWallet.writeContract({
    address: seqAddr,
    abi: SEQUENCER_ARTIFACT.abi,
    functionName: 'setStatus',
    args: [0n, seqUpAt, seqUpAt],
  });
  await env.setTimeAndMine(seqUpAt + 3600n);
  assert.equal(
    await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'isSequencerReady',
    }),
    true
  );
  await env.publicClient.waitForTransactionReceipt({
    hash: await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'settleQuantumEpoch',
      args: [],
    }),
  });

  for (let i = 1; i <= 110; i++) {
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [BigInt(4000 + i) * 100000000n, seqUpAt + 3600n + BigInt(i)],
    });
  }
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'setRound',
    args: [1, 2n, 9999_00000000n, endTime + 15n, false, 0n, false],
  });

  const postSettlePreview = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [epochId],
  })) as any[];
  assert.equal(Number(postSettlePreview[0]), 0);
  assert.equal(postSettlePreview[1], lockedRoundId);
  assert.equal(postSettlePreview[2], parseEther('3050'), 'Settled epoch preview must return locked price, never newly pushed/mutated oracle data');

  const ep2Timing = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'getEpochTiming',
    args: [2n],
  })) as [bigint, bigint, bigint];
  await env.setTimeAndMine(ep2Timing[2] + 10n);
  await env.ownerWallet.writeContract({
    address: oracleAddr,
    abi: PROXY_ARTIFACT.abi,
    functionName: 'pushRound',
    args: [4200_00000000n, ep2Timing[2] + 5n],
  });
  await env.publicClient.waitForTransactionReceipt({
    hash: await env.ownerWallet.writeContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'settleQuantumEpoch',
      args: [],
    }),
  });
  const emptyPreview = (await env.publicClient.readContract({
    address: hbzAddr,
    abi: HBZ_ARTIFACT.abi,
    functionName: 'previewEpochSnapshotStatus',
    args: [2n],
  })) as any[];
  assert.equal(Number(emptyPreview[0]), 2, 'Empty closed epoch must not surface live oracle rounds via preview');
  assert.equal(emptyPreview[2], 0n);
});

// ============================================================================
// TEST 15: PERMANENT ORACLE REVERT & INCOMPLETE HISTORY -> UNKNOWN BLOCKS ALL CANCELS
// ============================================================================

test('15. Permanent Oracle Outage & Incomplete History: Always yields UNKNOWN and blocks all cancellation paths', async () => {
  {
    const env = await createEvmEnv();
    const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();
    const salt = ('0x' + 'f1'.repeat(32)) as Hex;
    const { epochId, timing } = await setupCommitAndReveal(
      env,
      hbzAddr,
      1,
      parseEther('3000'),
      parseEther('10000'),
      salt
    );
    const [, , endTime] = timing;

    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [3000_00000000n, endTime + 20n],
    });
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'setRevertLatest',
      args: [true],
    });

    await env.setTimeAndMine(endTime + 100_000n);
    await env.ownerWallet.writeContract({
      address: seqAddr,
      abi: SEQUENCER_ARTIFACT.abi,
      functionName: 'setStatus',
      args: [0n, endTime, endTime],
    });

    const diag = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'previewEpochSnapshotStatus',
      args: [epochId],
    })) as any[];
    assert.equal(Number(diag[0]), 2, 'Permanent revert must yield UNKNOWN');

    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailure',
          args: [],
        }),
      'EpochNotCancellable'
    );
    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailureWithHint',
          args: [(1n << 64n) | 1n],
        }),
      'EpochNotCancellable'
    );
  }

  {
    const env = await createEvmEnv();
    const { hbzAddr, oracleAddr, seqAddr } = await env.deployProtocol();
    const salt = ('0x' + 'f2'.repeat(32)) as Hex;
    const { epochId, timing } = await setupCommitAndReveal(
      env,
      hbzAddr,
      1,
      parseEther('3000'),
      parseEther('10000'),
      salt
    );
    const [, , endTime] = timing;

    await env.setTimeAndMine(endTime + 30_000n);
    await env.ownerWallet.writeContract({
      address: seqAddr,
      abi: SEQUENCER_ARTIFACT.abi,
      functionName: 'setStatus',
      args: [0n, endTime, endTime],
    });

    const genesisRound = (1n << 64n) | 1n;
    await env.ownerWallet.writeContract({
      address: oracleAddr,
      abi: PROXY_ARTIFACT.abi,
      functionName: 'pushRound',
      args: [3050_00000000n, endTime + 7200n],
    });

    const diag = (await env.publicClient.readContract({
      address: hbzAddr,
      abi: HBZ_ARTIFACT.abi,
      functionName: 'previewEpochSnapshotStatus',
      args: [epochId],
    })) as any[];
    assert.equal(Number(diag[0]), 2, 'Incomplete history (phase 1 round 1) must yield UNKNOWN, never DEFINITIVELY_NOT_FOUND');

    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailure',
          args: [],
        }),
      'EpochNotCancellable'
    );
    await expectRevertCustomError(
      () =>
        env.ownerWallet.writeContract({
          address: hbzAddr,
          abi: HBZ_ARTIFACT.abi,
          functionName: 'cancelEpochAfterOracleFailureWithHint',
          args: [genesisRound],
        }),
      'EpochNotCancellable'
    );
  }
});

// ============================================================================
// TEST 16: PRINT COMPILE SUMMARY & GAS REPORT
// ============================================================================

test('16. Report: Prints measured bytecode size and gas metrics', () => {
  console.log('\n=== SOLIDITY COMPILE & GAS BENCHMARK SUMMARY ===');
  console.log(`QuantumHeisenbergToken deployed size: ${HBZ_ARTIFACT.deployedSizeBytes} / 24576 bytes`);
  console.log(`Solc warnings count: ${COMPILED.warnings.length}`);
  for (const w of COMPILED.warnings) {
    console.log(w.formattedMessage);
  }
  for (const [label, gas] of Object.entries(GAS_BENCHMARKS)) {
    console.log(`  - ${label}: ${gas.toString()} gas`);
  }
  assert.ok(Object.keys(GAS_BENCHMARKS).length >= 4);
});
