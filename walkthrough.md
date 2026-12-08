# Security Summary

**Reviewed Files**: 27
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Address Fallback & Non-Scannable QR | `src/components/ReceiveModal.tsx` | 16, 25 | Disconnected state fell back to the Base Mainnet Chainlink ETH/USD aggregator address (`0x7104...Bb70`) and rendered a pseudo-random SVG grid instead of a real scannable QR code. | Critical | Fixed | Removed the Chainlink address fallback, added an explicit "No Wallet Connected" gate with Connect Wallet action, added a Sandbox Demo warning banner, and replaced the decorative SVG with `QRCode.toDataURL()`. |
| Fabricated Balance Display & Live Faucet Exposure | `src/components/MyProtocolPositionModal.tsx` | 26, 91 | Disconnected or unavailable states rendered hardcoded `10,000` locked stake and `2,450` claimable rewards, and the `+100k Sandbox` faucet button was clickable outside Sandbox Mode. | High | Fixed | Bound metrics directly to live `userMinerData` and `userClaimableReward + userClaimableStake` (showing `UNAVAILABLE` when disconnected in LIVE mode), corrected status badges, and gated the faucet button to `isDemoMode` only. |
| Permissive Live ERC-20 Transfer & Balance Reads | `src/context/WalletContext.tsx` | 235, 310 | `transferHbz()` allowed decimal parsing outside `try/catch`, omitted live `contractVerified`, `eth_chainId`, and `receipt.status` checks, and did not block unverified live `balanceOf` reads on unsupported chains. | High | Fixed | Added strict address/decimal regex validation, wrapped `parseEther()` in `try/catch`, enforced `contractAddress`, `contractVerified`, supported chain, live `eth_chainId` parity, and `receipt.status === 'success'`, blocked `claimTestnetAirdrop` outside `isDemoMode`, and added `refreshWalletBalances()`. |
| Orphaned Pre-Commit Salts & Unchecked `parseEther` | `src/context/ProtocolContext.tsx` | 889, 1025, 1127 | Failed/user-rejected `commitPrediction` calls left orphaned unrevealed salts in `localStorage`, dummy address fallback existed in `commitPrediction`/`revealPrediction`, and `addStake` called `parseEther()` before `try/catch`. | High | Fixed | Added `removeCommitment()` cleanup when pre-broadcast signing fails or `receipt.status !== 'success'` (while preserving salts if RPC polling drops after broadcast), removed dummy contract fallback in LIVE mode, validated decimal regex + BigInt bounds inside `try/catch`, and refreshed wallet balances after live txs. |
| Untrusted Object Spread on Vault Import & Stale Export | `src/utils/crypto.ts` | 137, 220, 236, 445 | `importCommitmentsJson()` spread raw parsed JSON properties (`...item`) directly into `localStorage` and allowed arbitrary `chainId`/addresses; `exportCommitmentsJson()` returned stale `backedUp: false` flags; CLI helper hardcoded Mainnet RPC. | High | Fixed | Replaced object spread with explicit field-by-field allowlist normalization (`chainId` constrained to `8453`/`84532`, regex-checked addresses/hashes/decimals), synced `backedUp: true` in exported JSON, added `removeCommitment()`, and routed Sepolia CLI commands to `https://sepolia.base.org`. |
| Unchecked Transfer Form Submission | `src/components/SendModal.tsx` | 20, 45 | Users could attempt live submissions when disconnected, on an unsupported network, or before contract verification, and numeric inputs were not strictly decimal-checked. | Medium | Fixed | Added `canSend` pre-flight check (`isDemoMode` or verified connected Base wallet), decimal regex validation, and available-balance verification before calling `transferHbz()`. |
| Silent Off-Chain Spot Auto-Fill & Unvalidated Commit Modal | `src/views/PredictionMiningView.tsx` | 75, 168 | Prediction input silently auto-filled from off-chain Spot when Chainlink was stale/unavailable, and `handleCommitSubmit` opened the signing modal without checking phase, balance, or valid price/stake bounds. | Medium | Fixed | Restricted initial price auto-fill strictly to verified on-chain Chainlink (`useRef`-guarded single sync) and added phase, balance, and numeric validation with an inline error banner before opening `confirmModal`. |
| Salt Vault Key Collision & Wrong Network CLI Target | `src/components/VaultBackupModal.tsx` | 21, 560 | Salt visibility toggle keys omitted `chainId` and `contractAddress`, causing Base Mainnet and Sepolia entries to collide, and CLI export fell back to placeholder `'0x...'` even when entry held `contractAddress`. | Medium | Fixed | Scoped card toggle keys by `${chainId}_${contractAddress}_${epochId}_${minerAddress}` and passed `c.contractAddress || contractAddress`. |
| Hardcoded Network Label in History Modal | `src/components/HistoryModal.tsx` | 17, 80 | Epoch history rows always displayed `'Base Mainnet / Sepolia'` regardless of active chain or Sandbox Mode. | Low | Fixed | Computed `networkLabel` dynamically from `isDemoMode`, `isLiveOnChain`, and active `chainId`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Client Secret Isolation | `.env.example`, `src/contracts/config.ts` | Only public non-secret `VITE_HBZ_CONTRACT_ADDRESS` is exposed to the client bundle; no private API keys, mnemonics, or admin credentials exist in `src/`. |
| Smart Contract ABI & Bytecode Gate | `src/contracts/abi.ts`, `src/context/WalletContext.tsx` | `abi.ts` matches all 8 write functions, view getters, 15 events, and 23 custom errors 1:1; `verifyContract()` verifies deployed bytecode (`eth_getCode`) and contract view calls before enabling LIVE state. |
| Pre-Transaction Network Parity | `src/context/ProtocolContext.tsx` | `assertLiveWalletMatchesChain()` queries live `eth_chainId` via EIP-1193 provider immediately before every LIVE transaction signature to prevent cross-chain signing mismatches. |
| Salt Vault Encryption | `src/utils/crypto.ts` | Client-side disaster recovery backups use native Web Crypto PBKDF2-SHA256 (100,000 iterations, random 16-byte salt) and AES-GCM-256 with random 12-byte IV. |
| Safe UI Rendering | `src/` | Zero `innerHTML`, `dangerouslySetInnerHTML`, `eval()`, `new Function()`, or `window.open()` sinks across the entire frontend codebase. |
| Dependency Advisory Context | `package.json`, `bun.lock` | `bun audit` flagged one transitive `ws` memory-exhaustion advisory inside `@google/genai` and `viem > isows > ws`. Neither `@google/genai` nor Node `ws` executes in the browser SPA (which uses native browser `WebSocket` and HTTP RPC transports); update `viem` / remove unused `@google/genai` if server-side Node WebSocket transports are introduced later. |

---

## PoC Verification

### Disconnected Deposit Modal Chainlink Address Exposure

#### Summary
| Field | Value |
|---|---|
| Issue Type | Misdirected Asset Address Fallback |
| Impact | Critical |
| Affected File | `src/components/ReceiveModal.tsx:16` |
| Test Scenario | Open `ReceiveModal` while no wallet is connected (`address === null`) and Sandbox Mode is off (`isDemoMode === false`). |

#### How It Was Fixed
Removed the fallback to the Base Mainnet Chainlink ETH/USD Aggregator address (`0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70`), replaced the pseudo-random SVG grid with `QRCode.toDataURL()`, and gated the deposit QR view behind an active connected address or explicit Sandbox Mode banner.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User opens `ReceiveModal` with `address = null` and `isDemoMode = false` | Enters component render at `src/components/ReceiveModal.tsx:11` |
| 2 | `activeAddr` evaluates `address \|\| (isDemoMode ? demoAddress : null)` at `src/components/ReceiveModal.tsx:16` | Resolves to `null` instead of Chainlink aggregator address |
| 3 | `!activeAddr` branch renders at `src/components/ReceiveModal.tsx:77-98` | **Handled Safely** — Displays "No Wallet Connected" and Connect Wallet button with zero deposit address or QR rendered |

#### Conclusion
**Fix Verified** - Disconnected users can never be shown a Chainlink oracle contract address or non-scannable SVG as their HBZ deposit address.

---

### Live ERC-20 Transfer Without Network or Verification Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Pre-Flight Chain & Contract Verification Guard |
| Impact | High |
| Affected File | `src/context/WalletContext.tsx:310` |
| Test Scenario | Call `transferHbz("0x1111111111111111111111111111111111111111", "100")` in LIVE mode (`isDemoMode = false`) when `contractVerified = false` or wallet `eth_chainId` mismatches `chainId`. |

#### How It Was Fixed
Added strict validation for recipient hex format and 18-decimal string formatting, moved `parseEther()` inside `try/catch`, enforced `address`, `contractAddress`, `contractVerified`, `SUPPORTED_CHAINS`, live `eth_chainId` parity, and `receipt.status === 'success'`, and removed all simulated `[DEMO]` fallbacks from the `!isDemoMode` branch.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `transferHbz` receives recipient & amount string | Enters validation at `src/context/WalletContext.tsx:312-327` |
| 2 | `!isDemoMode` branch checks `address`, `contractAddress`, `contractVerified`, `isWrongNetwork`, and `eth_chainId === chainId` at `src/context/WalletContext.tsx:329-354` | Immediately halts unverified or wrong-network calls with `setFailedTx` and returns `false` |
| 3 | If verified, broadcasts `writeContract` and awaits receipt check (`receipt.status !== 'success'`) at `src/context/WalletContext.tsx:373-376` | **Handled Safely** — Reverted txs throw instead of reporting confirmation |

#### Conclusion
**Fix Verified** - LIVE ERC-20 transfers cannot bypass contract bytecode verification, cross-chain checks, or transaction receipt confirmation.

---

### Untrusted JSON Property Injection in Salt Vault Restore

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Storage Deserialization |
| Impact | High |
| Affected File | `src/utils/crypto.ts:236` |
| Test Scenario | Pass crafted backup JSON containing extra keys, script strings in `predictedPriceUsd`, negative `stakeAmount`, and unsupported `chainId: 999999` to `importCommitmentsJson()`. |

#### How It Was Fixed
Eliminated `...item` object spreading and reconstructed each `StoredCommitment` entry through strict schema checks (`epochId`, address/bytes32 hex regexes, numeric decimal regexes, `chainId` constrained to `8453` or `84532`, and checksummed addresses via `getAddress`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Crafted JSON array enters `importCommitmentsJson(jsonStr)` at `src/utils/crypto.ts:236` | Parsed and type-checked as non-array object |
| 2 | Field sanitizer at `src/utils/crypto.ts:256-292` validates each property individually without copying unknown keys | `predictedPriceUsd` defaults to `'0.00'`, `stakeAmount` to `'0'`, `chainId` to `8453`, and `injectedProp` is dropped |
| 3 | Normalized entry is written to `localStorage` (`tests/protocol.test.ts:628-655`) | **Handled Safely** — Verified by automated unit test |

#### Conclusion
**Fix Verified** - Restoring untrusted or tampered vault JSON files can no longer inject arbitrary properties, invalid chains, or malformed numeric values into browser storage.

---

### Rejected or Reverted Commit Leaving Orphaned Vault Salt

#### Summary
| Field | Value |
|---|---|
| Issue Type | Desynchronized Local Vault State on Failed Commitment |
| Impact | High |
| Affected File | `src/context/ProtocolContext.tsx:889` |
| Test Scenario | User initiates `commitPrediction("2750.00", "10000")` in LIVE mode and rejects the signature in MetaMask (or the tx reverts on-chain with `receipt.status !== 'success'`). |

#### How It Was Fixed
Tracked `commitmentSaved` and `txBroadcasted` flags around `saveCommitment()` and `writeContract()`. When a commit fails before broadcast or reverts on-chain (`receipt.status !== 'success'`), the `catch` handler calls `removeCommitment()` scoped by `(epochId, minerAddress, chainId, contractAddress)`, while preserving salts if RPC polling drops after a broadcast tx hash is already obtained.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `commitPrediction` validates numeric/BigInt stake bounds (`MIN_STAKE..MAX_STAKE`) and saves pre-commit salt at `src/context/ProtocolContext.tsx:948-961` | `commitmentSaved = true`, `txBroadcasted = false` |
| 2 | User rejects wallet signature in `writeContract` (or receipt returns reverted status where `txBroadcasted` resets to `false`) at `src/context/ProtocolContext.tsx:969-984` | Throws into `catch` block |
| 3 | `catch` checks `commitmentSaved && !txBroadcasted && targetContract` at `src/context/ProtocolContext.tsx:1018-1020` and calls `removeCommitment()` | **Handled Safely** — Orphaned unrevealed salt warning is cleared automatically |

#### Conclusion
**Fix Verified** - Rejected or on-chain reverted commits no longer leave phantom unrevealed salts in the Salt Vault, while broadcasted commitments remain safely backed up across RPC timeouts.
