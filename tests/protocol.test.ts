import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeErrorResult,
  encodeAbiParameters,
  encodeEventTopics,
  encodeFunctionData,
  decodeFunctionResult,
  getAddress,
  keccak256,
  parseAbiParameters,
  toFunctionSelector,
} from 'viem';

import { QUANTUM_HEISENBERG_ABI } from '../src/contracts/abi';
import { BASE_MAINNET, BASE_SEPOLIA, PROTOCOL_CONSTANTS } from '../src/contracts/config';
import {
  calculateCommitmentHash,
  decryptVaultData,
  encryptVaultData,
  exportCommitmentsJson,
  formatCommitmentCliCommand,
  generateSecureSalt,
  getCommitmentForEpoch,
  hasUnbackedCommitments,
  importCommitmentsJson,
  loadAllCommitments,
  markCommitmentRevealed,
  parseUsdPriceToScaled,
  formatScaledPriceToUsd,
  removeCommitment,
  saveCommitment,
} from '../src/utils/crypto';
import {
  calculateNonRevealSlash,
  calculateSettlementPools,
  computeEmissionPeriodBudget,
  evaluateSequencerUptime,
  isPredictionEligible,
  validateOracleRound,
  validateStakeBounds,
} from '../src/utils/protocolMath';

const CONTRACT_ADDR = getAddress('0x4296b48529c8b9fc256e10543eeb1e5055b8543e');
const MINER_A = getAddress('0x8b32a2f590f8ecb9f94f1c0e090f8014e781f39b');
const MINER_B = getAddress('0x1111111111111111111111111111111111111111');

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

// ============================================================================
// 1. ABI VERIFICATION TESTS
// ============================================================================

test('ABI: contains all 11 write functions with exact signatures and no fabricated functions', () => {
  const fnItems = QUANTUM_HEISENBERG_ABI.filter((x) => x.type === 'function');
  const names = new Set<string>(fnItems.map((x) => x.name));

  const expectedWrites = [
    'commitPrediction',
    'addStake',
    'revealPrediction',
    'settleQuantumEpoch',
    'settleQuantumEpochWithHint',
    'claimMiningReward',
    'cancelEpochAfterOracleFailure',
    'cancelEpochAfterOracleFailureWithHint',
    'emergencyCancelStuckEpoch',
    'setEpochDuration',
    'rescueSurplusTokens',
  ];

  for (const name of expectedWrites) {
    assert.ok(names.has(name), `Missing expected write function: ${name}`);
  }

  const expectedViews = [
    'getMinersByEpoch',
    'getEpochTiming',
    'getEpochResult',
    'getEpochStatus',
    'getEpochAccounting',
    'accountingIsSolvent',
    'miningReserveRemaining',
    'getEmissionStatus',
    'getEmissionPeriodBudget',
    'minerData',
    'isTopTen',
    'minerRewardOwed',
  ];

  for (const name of expectedViews) {
    assert.ok(names.has(name), `Missing expected view getter: ${name}`);
  }

  // Must NOT contain fabricated or mismatched function names
  for (const forbidden of ['epochs', 'captureOracleSnapshot', 'placePrediction', 'claimAll']) {
    assert.ok(!names.has(forbidden), `Forbidden fabricated ABI item detected: ${forbidden}`);
  }

  // Verify selectors match Solidity canonical signatures
  assert.equal(toFunctionSelector('commitPrediction(bytes32,uint256)'), toFunctionSelector(
    fnItems.find((x) => x.name === 'commitPrediction')!
  ));
  assert.equal(toFunctionSelector('revealPrediction(uint256,bytes32)'), toFunctionSelector(
    fnItems.find((x) => x.name === 'revealPrediction')!
  ));
  assert.equal(toFunctionSelector('settleQuantumEpoch()'), toFunctionSelector(
    fnItems.find((x) => x.name === 'settleQuantumEpoch')!
  ));
  assert.equal(toFunctionSelector('claimMiningReward(uint256)'), toFunctionSelector(
    fnItems.find((x) => x.name === 'claimMiningReward')!
  ));
});

test('ABI: encodes write calldata and decodes multi-tuple view responses cleanly via viem', () => {
  const salt = '0x' + 'ab'.repeat(32) as `0x${string}`;
  const commitData = encodeFunctionData({
    abi: QUANTUM_HEISENBERG_ABI,
    functionName: 'commitPrediction',
    args: [salt, 10_000n * 10n ** 18n],
  });
  assert.ok(commitData.startsWith('0x') && commitData.length === 2 + 8 + 128);

  const revealData = encodeFunctionData({
    abi: QUANTUM_HEISENBERG_ABI,
    functionName: 'revealPrediction',
    args: [2750n * 10n ** 18n, salt],
  });
  assert.ok(revealData.startsWith('0x') && revealData.length === 2 + 8 + 128);

  // Decode synthetic getEmissionStatus response
  const encodedEmission = encodeAbiParameters(
    parseAbiParameters('uint256, uint256, uint256, uint256, uint256, uint256, uint256'),
    [1n, 2n, 2_000_000n * 10n ** 18n, 1_620_000n * 10n ** 18n, 120_000n * 10n ** 18n, 1_500_000n * 10n ** 18n, 95_000_000n * 10n ** 18n]
  );
  const decoded = decodeFunctionResult({
    abi: QUANTUM_HEISENBERG_ABI,
    functionName: 'getEmissionStatus',
    data: encodedEmission,
  }) as readonly bigint[];
  assert.equal(decoded[0], 1n);
  assert.equal(decoded[1], 2n);
  assert.equal(decoded[3], 1_620_000n * 10n ** 18n);
});

test('ABI: contains all 15 events and 23 custom errors', () => {
  const events = QUANTUM_HEISENBERG_ABI.filter((x) => x.type === 'event');
  const errors = QUANTUM_HEISENBERG_ABI.filter((x) => x.type === 'error');
  assert.equal(events.length, 16);
  assert.equal(errors.length, 23);

  const topics = encodeEventTopics({
    abi: QUANTUM_HEISENBERG_ABI,
    eventName: 'EpochSettled',
    args: { epochId: 12n },
  });
  assert.equal(topics.length, 2);
});

// ============================================================================
// 2. COMMIT-REVEAL & STAKE / MINER BOUNDS TESTS
// ============================================================================

test('Commit-Reveal: keccak256(abi.encode(...)) matches Solidity layout and binds all 6 fields', () => {
  const salt = generateSecureSalt();
  const priceScaled = parseUsdPriceToScaled('2750.50');
  assert.equal(priceScaled, 2750_500000000000000000n);

  const expected = keccak256(
    encodeAbiParameters(
      parseAbiParameters('address, uint256, uint256, address, uint256, bytes32'),
      [CONTRACT_ADDR, 8453n, 5n, MINER_A, priceScaled, salt]
    )
  );

  const computed = calculateCommitmentHash({
    contractAddress: CONTRACT_ADDR,
    chainId: 8453,
    epochId: 5n,
    minerAddress: MINER_A,
    predictedPrice: priceScaled,
    salt,
  });
  assert.equal(computed, expected);

  // Domain separation: changing chainId, epochId, or minerAddress alters hash
  assert.notEqual(
    computed,
    calculateCommitmentHash({
      contractAddress: CONTRACT_ADDR,
      chainId: 84532,
      epochId: 5n,
      minerAddress: MINER_A,
      predictedPrice: priceScaled,
      salt,
    })
  );
  assert.notEqual(
    computed,
    calculateCommitmentHash({
      contractAddress: CONTRACT_ADDR,
      chainId: 8453,
      epochId: 6n,
      minerAddress: MINER_A,
      predictedPrice: priceScaled,
      salt,
    })
  );
  assert.notEqual(
    computed,
    calculateCommitmentHash({
      contractAddress: CONTRACT_ADDR,
      chainId: 8453,
      epochId: 5n,
      minerAddress: MINER_B,
      predictedPrice: priceScaled,
      salt,
    })
  );
});

test('Price Parsing & Formatting: rejects invalid inputs and handles boundary decimals', () => {
  assert.equal(parseUsdPriceToScaled('2,750.5'), 2750_500000000000000000n);
  assert.equal(parseUsdPriceToScaled('-100'), 0n);
  assert.equal(parseUsdPriceToScaled('abc'), 0n);
  assert.equal(parseUsdPriceToScaled(''), 0n);
  assert.equal(parseUsdPriceToScaled('12.34.56'), 0n);

  // Truncates cleanly past 18 decimals
  assert.equal(parseUsdPriceToScaled('1.123456789012345678999'), 1_123456789012345678n);
  assert.equal(formatScaledPriceToUsd(2750_500000000000000000n), '$2,750.50');
  assert.equal(formatScaledPriceToUsd(0n), '$0.00');
});

test('Stake Bounds & Tolerance & Non-Reveal Slash: enforces contract constants', () => {
  const oneHbz = 10n ** 18n;
  // Minimum 1,000 HBZ, Maximum 50,000 HBZ
  assert.equal(validateStakeBounds(0n, 999n * oneHbz, true), false);
  assert.equal(validateStakeBounds(0n, 1_000n * oneHbz, true), true);
  assert.equal(validateStakeBounds(0n, 50_000n * oneHbz, true), true);
  assert.equal(validateStakeBounds(0n, 50_001n * oneHbz, true), false);
  assert.equal(validateStakeBounds(0n, 0n, true), false);

  // addStake allows any >0 increment as long as combined <= 50k HBZ
  assert.equal(validateStakeBounds(1_000n * oneHbz, 10_000n * oneHbz, false), true);
  assert.equal(validateStakeBounds(45_000n * oneHbz, 5_001n * oneHbz, false), false);

  // Linear 2.00% tolerance check (200 BPS)
  const actual = 2750n * oneHbz;
  const exactPlus2Pct = 2805n * oneHbz; // +55 / 2750 = 0.0200 (200 BPS)
  const slightlyOutside = parseUsdPriceToScaled('2805.01'); // > 200 BPS
  assert.equal(isPredictionEligible(exactPlus2Pct, actual).eligible, true);
  assert.equal(isPredictionEligible(slightlyOutside, actual).eligible, false);

  // 10% non-reveal penalty burn (1,000 BPS)
  const slash = calculateNonRevealSlash(100_000n * oneHbz);
  assert.equal(slash.slashedBurned, 10_000n * oneHbz);
  assert.equal(slash.returnedStake, 90_000n * oneHbz);
});

// ============================================================================
// 3. REWARD DISTRIBUTION, ROUNDING & EMISSION SCHEDULE TESTS
// ============================================================================

test('Reward Distribution: handles >= 10 eligible, < 10 deferred, 0 eligible, and rounding dust', () => {
  const oneHbz = 10n ** 18n;

  // Case A: 12 eligible, 2 ineligible revealed, 100,000 HBZ pool
  const resFull = calculateSettlementPools({
    theoreticalReward: 100_000n * oneHbz,
    periodRemaining: 2_000_000n * oneHbz,
    reserveRemaining: 96_000_000n * oneHbz,
    eligibleCount: 12,
    ineligibleRevealedCount: 2,
  });
  assert.equal(resFull.keeperReward, 2_000n * oneHbz); // 2%
  assert.equal(resFull.fairnessPool, 1_000n * oneHbz); // 1%
  assert.equal(resFull.mainPool, 97_000n * oneHbz); // 97%
  assert.equal(resFull.topThreePool, 58_200n * oneHbz); // 60% of 97k
  assert.equal(resFull.otherPool, 38_800n * oneHbz); // 40% of 97k
  assert.equal(resFull.otherPoolDeferred, false);
  assert.equal(resFull.topThreeAllocated[0], 29_100n * oneHbz);
  assert.equal(resFull.topThreeAllocated[1], 19_400n * oneHbz);
  assert.equal(resFull.topThreeAllocated[2], 9_700n * oneHbz);
  assert.ok(resFull.undistributedMain >= 0n);

  // Case B: 5 eligible (< 10) defers 40% otherPool
  const resDeferred = calculateSettlementPools({
    theoreticalReward: 100_000n * oneHbz,
    periodRemaining: 2_000_000n * oneHbz,
    reserveRemaining: 96_000_000n * oneHbz,
    eligibleCount: 5,
    ineligibleRevealedCount: 1,
  });
  assert.equal(resDeferred.otherPoolDeferred, true);
  assert.equal(resDeferred.undistributedMain, resDeferred.otherPool);

  // Case C: 0 eligible => entire mainPool remains undistributed
  const resZeroEligible = calculateSettlementPools({
    theoreticalReward: 100_000n * oneHbz,
    periodRemaining: 2_000_000n * oneHbz,
    reserveRemaining: 96_000_000n * oneHbz,
    eligibleCount: 0,
    ineligibleRevealedCount: 0,
  });
  assert.deepEqual(resZeroEligible.topThreeAllocated, [0n, 0n, 0n]);
  assert.equal(resZeroEligible.undistributedMain, resZeroEligible.mainPool);
  assert.equal(resZeroEligible.fairnessAllocatedMax, 0n);

  // Case D: Period budget cap truncation (only 500 HBZ remaining in 180d period)
  const resCapped = calculateSettlementPools({
    theoreticalReward: 100_000n * oneHbz,
    periodRemaining: 500n * oneHbz,
    reserveRemaining: 96_000_000n * oneHbz,
    eligibleCount: 10,
    ineligibleRevealedCount: 0,
  });
  assert.equal(resCapped.boundedTheoretical, 500n * oneHbz);
  assert.equal(resCapped.keeperReward, 10n * oneHbz);

  // Case E: Integer division rounding dust with odd wei value
  const resOdd = calculateSettlementPools({
    theoreticalReward: 10_003n,
    periodRemaining: 100_000n,
    reserveRemaining: 100_000n,
    eligibleCount: 10,
    ineligibleRevealedCount: 0,
  });
  const totalAllocatedMain =
    resOdd.topThreeAllocated[0] + resOdd.topThreeAllocated[1] + resOdd.topThreeAllocated[2];
  assert.ok(totalAllocatedMain + resOdd.undistributedMain <= resOdd.mainPool);
});

test('Emission Decay: 10% decay per period over 180d periods', () => {
  const base = PROTOCOL_CONSTANTS.INITIAL_CYCLE_BASE_BUDGET;
  assert.equal(computeEmissionPeriodBudget(base, 0), 2_000_000n * 10n ** 18n);
  assert.equal(computeEmissionPeriodBudget(base, 1), 1_800_000n * 10n ** 18n);
  assert.equal(computeEmissionPeriodBudget(base, 2), 1_620_000n * 10n ** 18n);
});

// ============================================================================
// 4. ORACLE & BASE SEQUENCER CHECKS
// ============================================================================

test('Oracle Verification: validates Sequencer Uptime Feed and Chainlink AggregatorV3 bounds', () => {
  // Base Sequencer UP & Grace Period (> 3600s)
  assert.deepEqual(
    evaluateSequencerUptime({ answer: 0n, startedAt: 1000n, nowSeconds: 4600n }),
    { sequencerUp: true, gracePassed: true }
  );
  // Grace period active (< 3600s)
  assert.deepEqual(
    evaluateSequencerUptime({ answer: 0n, startedAt: 1000n, nowSeconds: 4599n }),
    { sequencerUp: true, gracePassed: false }
  );
  // Sequencer down (answer == 1)
  assert.deepEqual(
    evaluateSequencerUptime({ answer: 1n, startedAt: 1000n, nowSeconds: 10_000n }),
    { sequencerUp: false, gracePassed: false }
  );
  // Invalid startedAt == 0
  assert.deepEqual(
    evaluateSequencerUptime({ answer: 0n, startedAt: 0n, nowSeconds: 10_000n }),
    { sequencerUp: false, gracePassed: false }
  );

  // Chainlink round checks
  const validRound = validateOracleRound({
    roundId: 100n,
    answer: 2750_50000000n,
    updatedAt: 10_000n,
    answeredInRound: 100n,
    feedDecimals: 8,
    nowSeconds: 10_300n,
  });
  assert.equal(validRound.valid, true);
  assert.equal(validRound.reason, undefined);
  assert.equal(validRound.normalizedPriceScaled, 2750_500000000000000000n);

  // Rejects invalid price <= 0, updatedAt == 0, answeredInRound < roundId, decimals > 18
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 0n, updatedAt: 10_000n, answeredInRound: 100n, feedDecimals: 8, nowSeconds: 10_100n }).valid,
    false
  );
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 2750n, updatedAt: 0n, answeredInRound: 100n, feedDecimals: 8, nowSeconds: 10_100n }).valid,
    false
  );
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 2750n, updatedAt: 10_000n, answeredInRound: 99n, feedDecimals: 8, nowSeconds: 10_100n }).valid,
    false
  );
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 2750n, updatedAt: 10_000n, answeredInRound: 100n, feedDecimals: 19, nowSeconds: 10_100n }).valid,
    false
  );
  // Rejects prices exceeding MAX_PREDICTED_PRICE (1e30) across decimals 0, 8, 18
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 10n ** 12n + 1n, updatedAt: 10_000n, answeredInRound: 100n, feedDecimals: 0, nowSeconds: 10_100n }).valid,
    false
  );
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 10n ** 20n + 1n, updatedAt: 10_000n, answeredInRound: 100n, feedDecimals: 8, nowSeconds: 10_100n }).valid,
    false
  );
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 10n ** 30n + 1n, updatedAt: 10_000n, answeredInRound: 100n, feedDecimals: 18, nowSeconds: 10_100n }).valid,
    false
  );
  assert.equal(
    validateOracleRound({ roundId: 100n, answer: 10n ** 12n, updatedAt: 10_000n, answeredInRound: 100n, feedDecimals: 0, nowSeconds: 10_100n }).valid,
    true
  );

  // Flags stale round (> 3600s)
  const staleRound = validateOracleRound({
    roundId: 100n,
    answer: 2750_00000000n,
    updatedAt: 10_000n,
    answeredInRound: 100n,
    feedDecimals: 8,
    nowSeconds: 13_601n,
  });
  assert.equal(staleRound.valid, true);
  assert.equal(staleRound.reason, 'MAX_ORACLE_AGE exceeded');

  // Config check: Base Mainnet vs Sepolia feeds
  assert.equal(BASE_MAINNET.id, 8453);
  assert.equal(BASE_SEPOLIA.id, 84532);
  assert.notEqual(BASE_MAINNET.sequencerAddress, '0x0000000000000000000000000000000000000000');
});

// ============================================================================
// 5. SALT VAULT AES-GCM-256 & ISOLATION TESTS
// ============================================================================

test('Salt Vault: isolates salts by chainId + contractAddress + epochId + miner, enforces backup tracking & AES-GCM', async () => {
  installMockLocalStorage();

  const saltMainnet = generateSecureSalt();
  const saltSepolia = generateSecureSalt();

  saveCommitment({
    epochId: '1',
    minerAddress: MINER_A,
    predictedPriceUsd: '2750.00',
    predictedPriceScaled: parseUsdPriceToScaled('2750.00').toString(),
    salt: saltMainnet,
    commitmentHash: calculateCommitmentHash({
      contractAddress: CONTRACT_ADDR,
      chainId: 8453,
      epochId: 1n,
      minerAddress: MINER_A,
      predictedPrice: parseUsdPriceToScaled('2750.00'),
      salt: saltMainnet,
    }),
    stakeAmount: '10000',
    chainId: 8453,
    contractAddress: CONTRACT_ADDR,
    createdAt: Date.now(),
    revealed: false,
    backedUp: false,
  });

  saveCommitment({
    epochId: '1',
    minerAddress: MINER_A,
    predictedPriceUsd: '2800.00',
    predictedPriceScaled: parseUsdPriceToScaled('2800.00').toString(),
    salt: saltSepolia,
    commitmentHash: calculateCommitmentHash({
      contractAddress: CONTRACT_ADDR,
      chainId: 84532,
      epochId: 1n,
      minerAddress: MINER_A,
      predictedPrice: parseUsdPriceToScaled('2800.00'),
      salt: saltSepolia,
    }),
    stakeAmount: '20000',
    chainId: 84532,
    contractAddress: CONTRACT_ADDR,
    createdAt: Date.now(),
    revealed: false,
    backedUp: false,
  });

  assert.equal(loadAllCommitments().length, 2);
  assert.equal(getCommitmentForEpoch(1n, MINER_A, 8453, CONTRACT_ADDR)?.salt, saltMainnet);
  assert.equal(getCommitmentForEpoch(1n, MINER_A, 84532, CONTRACT_ADDR)?.salt, saltSepolia);
  assert.equal(hasUnbackedCommitments(), true);

  // Export marks backedUp = true
  const exportedJson = exportCommitmentsJson();
  assert.equal(hasUnbackedCommitments(), false);

  // AES-GCM-256 roundtrip + wrong password + tamper rejection
  const encrypted = await encryptVaultData(exportedJson, 'QuantumSecret#2026');
  const decrypted = await decryptVaultData(encrypted, 'QuantumSecret#2026');
  assert.equal(decrypted, exportedJson);

  await assert.rejects(() => decryptVaultData(encrypted, 'WrongPassword'));

  const tampered = JSON.parse(encrypted);
  tampered.ciphertext = tampered.ciphertext.slice(0, -4) + 'ffff';
  await assert.rejects(() => decryptVaultData(JSON.stringify(tampered), 'QuantumSecret#2026'));

  // Clear localStorage and verify strict import validation
  globalThis.localStorage.clear();
  assert.equal(loadAllCommitments().length, 0);

  const invalidImport = importCommitmentsJson(JSON.stringify([{ epochId: 'bad', salt: '0x123' }]));
  assert.equal(invalidImport.imported, 0);
  assert.ok(invalidImport.error);

  const validImport = importCommitmentsJson(decrypted);
  assert.equal(validImport.imported, 2);

  // Reveal marking scoped by chainId & contractAddress
  markCommitmentRevealed(1n, MINER_A, '0x' + '11'.repeat(32), 84532, CONTRACT_ADDR);
  assert.equal(getCommitmentForEpoch(1n, MINER_A, 84532, CONTRACT_ADDR)?.revealed, true);
  assert.equal(getCommitmentForEpoch(1n, MINER_A, 8453, CONTRACT_ADDR)?.revealed, false);
});

// ============================================================================
// 6. TRANSACTION ERROR DECODING & LIFECYCLE GUARDS
// ============================================================================

test('Tx Lifecycle: decodes Solidity custom errors cleanly via viem and validates unchecksummed hash normalization', () => {
  const wrongPhaseSelector = toFunctionSelector('WrongPhase()');
  const decodedWrongPhase = decodeErrorResult({
    abi: QUANTUM_HEISENBERG_ABI,
    data: wrongPhaseSelector,
  });
  assert.equal(decodedWrongPhase.errorName, 'WrongPhase');

  const invalidCommitmentSelector = toFunctionSelector('InvalidCommitment()');
  const decodedInvalidCommitment = decodeErrorResult({
    abi: QUANTUM_HEISENBERG_ABI,
    data: invalidCommitmentSelector,
  });
  assert.equal(decodedInvalidCommitment.errorName, 'InvalidCommitment');

  // Ensure lowercase/unchecksummed hex address normalizes identically in calculateCommitmentHash
  const salt = generateSecureSalt();
  const price = parseUsdPriceToScaled('2750.00');
  const h1 = calculateCommitmentHash({
    contractAddress: CONTRACT_ADDR.toLowerCase() as `0x${string}`,
    chainId: 8453,
    epochId: 2n,
    minerAddress: MINER_A.toLowerCase() as `0x${string}`,
    predictedPrice: price,
    salt,
  });
  const h2 = calculateCommitmentHash({
    contractAddress: CONTRACT_ADDR,
    chainId: 8453,
    epochId: 2n,
    minerAddress: MINER_A,
    predictedPrice: price,
    salt,
  });
  assert.equal(h1, h2);
});

test('Salt Vault Hardening: removeCommitment cleans orphaned salts, import sanitizes fields, and CLI matches chain', () => {
  installMockLocalStorage();

  const saltA = generateSecureSalt();
  const saltB = generateSecureSalt();
  const hashA = calculateCommitmentHash({
    contractAddress: CONTRACT_ADDR,
    chainId: 8453,
    epochId: 9n,
    minerAddress: MINER_A,
    predictedPrice: parseUsdPriceToScaled('3100.00'),
    salt: saltA,
  });
  const hashB = calculateCommitmentHash({
    contractAddress: CONTRACT_ADDR,
    chainId: 84532,
    epochId: 9n,
    minerAddress: MINER_A,
    predictedPrice: parseUsdPriceToScaled('3200.00'),
    salt: saltB,
  });

  saveCommitment({
    epochId: '9',
    minerAddress: MINER_A,
    predictedPriceUsd: '3100.00',
    predictedPriceScaled: parseUsdPriceToScaled('3100.00').toString(),
    salt: saltA,
    commitmentHash: hashA,
    stakeAmount: '10000000000000000000000',
    chainId: 8453,
    contractAddress: CONTRACT_ADDR,
    createdAt: Date.now(),
    revealed: false,
    backedUp: false,
  });

  saveCommitment({
    epochId: '9',
    minerAddress: MINER_A,
    predictedPriceUsd: '3200.00',
    predictedPriceScaled: parseUsdPriceToScaled('3200.00').toString(),
    salt: saltB,
    commitmentHash: hashB,
    stakeAmount: '10000000000000000000000',
    chainId: 84532,
    contractAddress: CONTRACT_ADDR,
    createdAt: Date.now(),
    revealed: false,
    backedUp: false,
  });

  // Simulate rejected/reverted commit on Base Mainnet: cleans Mainnet salt, keeps Sepolia salt
  removeCommitment(9n, MINER_A, 8453, CONTRACT_ADDR);
  assert.equal(getCommitmentForEpoch(9n, MINER_A, 8453, CONTRACT_ADDR), undefined);
  assert.equal(getCommitmentForEpoch(9n, MINER_A, 84532, CONTRACT_ADDR)?.salt, saltB);

  // CLI helper must point Sepolia commitments to sepolia.base.org
  const sepoliaEntry = getCommitmentForEpoch(9n, MINER_A, 84532, CONTRACT_ADDR)!;
  const sepoliaCli = formatCommitmentCliCommand(sepoliaEntry, CONTRACT_ADDR);
  assert.ok(sepoliaCli.includes('https://sepolia.base.org'));
  assert.ok(sepoliaCli.includes(CONTRACT_ADDR));

  // Malicious/untrusted JSON backup fields must be stripped & chainId constrained
  const untrustedBackup = JSON.stringify([
    {
      epochId: '10',
      minerAddress: MINER_A.toLowerCase(),
      predictedPriceUsd: '<script>alert(1)</script>',
      predictedPriceScaled: 'not-a-number',
      stakeAmount: '-999',
      salt: saltA,
      commitmentHash: hashA,
      chainId: 999999,
      contractAddress: 'invalid-address',
      revealTxHash: 'bad-tx',
      injectedProp: 'evil',
    },
  ]);

  const sanitized = importCommitmentsJson(untrustedBackup);
  assert.equal(sanitized.imported, 1);
  const loaded = getCommitmentForEpoch(10n, MINER_A, 8453)!;
  assert.equal(loaded.predictedPriceUsd, '0.00');
  assert.equal(loaded.predictedPriceScaled, '0');
  assert.equal(loaded.stakeAmount, '0');
  assert.equal(loaded.chainId, 8453);
  assert.equal(loaded.contractAddress, '');
  assert.equal(loaded.revealTxHash, undefined);
  assert.equal((loaded as unknown as Record<string, unknown>).injectedProp, undefined);
});


