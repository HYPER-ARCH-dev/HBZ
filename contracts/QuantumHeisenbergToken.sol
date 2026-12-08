// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// OpenZeppelin Contracts v5
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/math/Math.sol";

interface AggregatorV3Interface {
    function decimals() external view returns (uint8);

    function getRoundData(uint80 _roundId)
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        );

    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        );
}

/**
 * @dev Minimal Chainlink EACAggregatorProxy phase lookup interface.
 */
interface IAggregatorPhaseProxy {
    function phaseAggregators(uint16 _phaseId) external view returns (address);
}

/*
                  ┌─────[ EPOCH // LIVE ]──────┐
                  │         .--[O]--.         │
               .--'      .-'========='-.      '--.
             .'  .----.-' .==========='. '-.----.  '.
           .'  .'  .-'  .'  .=======.  '.  '-.  '.  '.
          /   /   /   .'  .'  .---.  '.  '.   \   \   \
    [O]==|===+===+===|===|===( (●) )===|===|===+===+===|==[O]
          \   \   \   '.  '.  '---'  .'  .'   /   /   /
           '.  '.  '-.  '.  '======='  .'  .-'  .'  .'
             '.  '----'-. '===========' .-'----'  .'
               '--.      '-.,=======,.-'      .--'
                  │         '--[O]--'         │
                  ├───────────────────────────┤
                  │   :: QUANTUM HEISENBERG :: │
                  │ [COMMIT-REVEAL] [ORACLE:OK] │
                  └───────────────────────────┘
*/

/**
 * @title QuantumHeisenbergToken (HBZ)
 * @notice Prediction-based mining protocol using Commit-Reveal.
 *
 * @dev Snapshot policy:
 *      First Valid Round.
 *
 *      The selected snapshot is the earliest sequential Chainlink round
 *      whose updatedAt timestamp is >= the epoch endTime.
 *
 *      The selected round must be published no later than:
 *      endTime + SNAPSHOT_WINDOW.
 *
 *      Phase boundaries (aggRoundId == 1 -> phaseId - 1) are traversed using
 *      phaseAggregators(phaseId - 1) and never by subtracting 1 from a phase
 *      proxy roundId. Unprovable history yields UNKNOWN, blocking cancellation.
 *
 *      Settlement transaction timing does not determine the selected price.
 */
contract QuantumHeisenbergToken is
    ERC20,
    ERC20Permit,
    Ownable,
    ReentrancyGuard
{
    // ===================== TOKENOMICS =====================

    uint256 public constant MAX_SUPPLY = 100_000_000 ether;
    uint256 public constant INITIAL_RELEASE = 4_000_000 ether;
    uint256 public constant MINING_RESERVE =
        MAX_SUPPLY - INITIAL_RELEASE;

    uint256 public constant MAX_EPOCH_REWARD = 100_000 ether;

    uint256 public totalMiningMinted;

    // ================= ADAPTIVE EMISSION =================

    uint256 public constant INITIAL_CYCLE_BASE_BUDGET =
        2_000_000 ether;

    uint256 public constant EMISSION_PERIOD = 180 days;
    uint256 public constant EMISSION_CYCLE_DURATION = 5 * 365 days;
    uint256 public constant EMISSION_RETAIN_BPS = 9_000;
    uint256 public constant EMISSION_BPS = 10_000;

    uint256 public emissionStartTime;
    uint256 public currentCycleIndex;
    uint256 public currentPeriodIndex;
    uint256 public currentCycleBaseBudget;
    uint256 public currentPeriodMinted;

    // ===================== PREDICTION RULES =====================

    uint256 public constant MIN_STAKE_PER_MINER = 1_000 ether;
    uint256 public constant MAX_STAKE_PER_MINER = 50_000 ether;
    uint256 public constant MAX_MINERS_PER_EPOCH = 100;

    uint256 public constant MAX_PREDICTED_PRICE = 1e30;
    uint256 public constant RELATIVE_ERROR_SCALE = 1e18;
    uint256 public constant K_RELATIVE_CONSTANT =
        100_000 ether * 1e16;

    uint256 public constant ACCURACY_TOLERANCE_BPS = 200;
    uint256 public constant FAIRNESS_REWARD_BPS = 100;
    uint256 public constant KEEPER_REWARD_BPS = 200;

    uint256 public constant TOP_THREE_POOL_BPS = 6_000;
    uint256 public constant OTHER_POOL_BPS = 4_000;
    uint256 public constant TOP_TEN_WEIGHT_TOTAL = 35;
    uint256 public constant MIN_ELIGIBLE_FOR_TOP_TEN = 10;
    uint256 public constant TOP_REWARD_SLOTS = 10;
    uint256 public constant TOP_THREE_SLOTS = 3;

    uint256 public constant NON_REVEAL_PENALTY_BPS = 1_000;
    uint256 public constant BPS_DENOMINATOR = 10_000;

    // ===================== ORACLE =====================

    uint256 public constant SNAPSHOT_WINDOW = 1 hours;
    uint256 public constant MAX_ORACLE_AGE = 1 hours;
    uint256 public constant ORACLE_FAILURE_GRACE = 6 hours;
    uint256 public constant EMERGENCY_DELAY = 3 days;
    uint256 public constant SEQUENCER_GRACE_PERIOD = 1 hours;
    uint256 public constant MAX_ROUND_LOOKBACK = 100;

    AggregatorV3Interface public immutable priceFeed;
    AggregatorV3Interface public immutable sequencerUptimeFeed;

    uint8 public immutable feedDecimals;
    uint256 private immutable priceScaleFactor;

    enum SnapshotSearchStatus {
        FOUND,
        DEFINITIVELY_NOT_FOUND,
        UNKNOWN
    }

    // ===================== STATE =====================

    uint256 public currentEpoch = 1;
    uint256 public epochDuration = 1 hours;

    uint256 public totalLockedStake;
    uint256 public totalRewardLiability;

    struct EpochData {
        uint256 startTime;
        uint256 commitEndTime;
        uint256 endTime;

        uint256 totalStakedInEpoch;

        uint256 actualPrice;
        uint256 averagePrediction;
        uint256 averageRelativeError;

        uint256 eligibleStake;
        uint256 slashedStake;

        uint256 mainRewardPool;
        uint256 fairnessRewardPool;
        uint256 mainRewardAllocated;
        uint256 fairnessRewardAllocated;
        uint256 keeperRewardAllocated;
        uint256 undistributedMainReward;
        uint256 undistributedFairnessReward;
        uint256 mintedCoins;
        uint256 rewardClaimed;

        uint80 snapshotRoundId;
        uint256 snapshotTimestamp;

        uint32 minerCount;
        uint32 eligibleMinerCount;

        bool snapshotCaptured;
        bool statusCalculated;
        bool cancelled;
    }

    struct MinerData {
        bytes32 commitment;
        uint256 prediction;
        uint256 stake;
        uint256 predictionError;
        uint64 committedAt;
        uint64 revealedAt;
        bool committed;
        bool revealed;
        bool eligible;
    }

    mapping(uint256 => EpochData) private epochs;
    mapping(uint256 => address[]) private epochMiners;
    mapping(uint256 => mapping(address => MinerData)) public minerData;
    mapping(uint256 => mapping(address => bool)) public isTopTen;
    mapping(uint256 => mapping(address => uint256)) public minerRewardOwed;

    // ===================== EVENTS =====================

    event PredictionCommitted(
        uint256 indexed epochId,
        address indexed miner,
        uint256 stake,
        uint256 timestamp
    );
    event StakeAdded(
        uint256 indexed epochId,
        address indexed miner,
        uint256 additionalStake,
        uint256 totalStake
    );
    event PredictionRevealed(
        uint256 indexed epochId,
        address indexed miner,
        uint256 predictedPrice,
        uint256 timestamp
    );
    event OracleSnapshotCaptured(
        uint256 indexed epochId,
        uint80 roundId,
        uint256 price,
        uint256 updatedAt
    );
    event EpochSettled(
        uint256 indexed epochId,
        uint256 actualPrice,
        uint256 theoreticalReward,
        uint256 actualMinted,
        uint256 keeperReward
    );
    event KeeperRewardPaid(
        uint256 indexed epochId,
        address indexed keeper,
        uint256 amount
    );
    event NonRevealSlashed(
        uint256 indexed epochId,
        uint256 amountBurned
    );
    event OtherPoolDeferred(
        uint256 indexed epochId,
        uint256 eligibleCount,
        uint256 deferredAmount
    );
    event EmptyEpochClosed(uint256 indexed epochId);
    event EpochCancelled(uint256 indexed epochId);
    event EpochEmergencyCancelled(uint256 indexed epochId, address indexed caller);
    event RewardClaimed(
        uint256 indexed epochId,
        address indexed miner,
        uint256 returnedStake,
        uint256 reward
    );
    event EpochDurationUpdated(uint256 newDuration);
    event EmissionCycleStarted(
        uint256 indexed cycleIndex,
        uint256 cycleBaseBudget,
        uint256 remainingReserve,
        uint256 startTime
    );
    event EmissionPeriodStarted(
        uint256 indexed cycleIndex,
        uint256 indexed periodIndex,
        uint256 periodBudget,
        uint256 periodDuration,
        uint256 startTime
    );
    event EmissionMinted(
        uint256 indexed cycleIndex,
        uint256 indexed periodIndex,
        uint256 amount,
        uint256 periodMinted,
        uint256 periodBudget,
        uint256 remainingReserve
    );

    // ===================== ERRORS =====================

    error InvalidAddress();
    error InvalidOracle();
    error InvalidSequencer();
    error WrongPhase();
    error AlreadyCommitted();
    error NotCommitted();
    error AlreadyRevealed();
    error InvalidCommitment();
    error InvalidStake();
    error InvalidPrediction();
    error TooManyMiners();
    error SnapshotUnavailable();
    error SnapshotWindowExpired();
    error EpochAlreadySettled();
    error EpochNotSettled();
    error EpochNotCancellable();
    error NothingToClaim();
    error DurationOutOfRange();
    error ActiveEpochHasParticipants();
    error SupplyLimitExceeded();
    error AccountingInvariantFailed();
    error NoSurplus();
    error EmissionBudgetExceeded();

    // ===================== CONSTRUCTOR =====================

    constructor(
        address _priceFeed,
        address _sequencerUptimeFeed,
        address _initialOwner
    )
        ERC20("Quantum Heisenberg", "HBZ")
        ERC20Permit("Quantum Heisenberg")
        Ownable(_initialOwner)
    {
        if (_initialOwner == address(0)) revert InvalidAddress();
        if (_priceFeed == address(0)) revert InvalidOracle();
        if (_sequencerUptimeFeed == address(0)) revert InvalidSequencer();

        priceFeed = AggregatorV3Interface(_priceFeed);
        sequencerUptimeFeed = AggregatorV3Interface(_sequencerUptimeFeed);

        uint8 dec = priceFeed.decimals();
        if (dec > 18) revert InvalidOracle();
        feedDecimals = dec;
        priceScaleFactor = 10 ** (18 - dec);

        _mint(_initialOwner, INITIAL_RELEASE);

        emissionStartTime = block.timestamp;
        currentCycleBaseBudget = INITIAL_CYCLE_BASE_BUDGET;

        emit EmissionCycleStarted(
            0,
            currentCycleBaseBudget,
            MINING_RESERVE,
            block.timestamp
        );
        emit EmissionPeriodStarted(
            0,
            0,
            currentCycleBaseBudget,
            EMISSION_PERIOD,
            block.timestamp
        );

        _startNewEpoch(block.timestamp);
    }

    // ===================== USER ACTIONS =====================

    function commitPrediction(bytes32 commitment, uint256 stakeAmount)
        external
        nonReentrant
    {
        if (commitment == bytes32(0)) revert InvalidCommitment();

        EpochData storage ep = epochs[currentEpoch];
        if (block.timestamp >= ep.commitEndTime) revert WrongPhase();

        MinerData storage md = minerData[currentEpoch][msg.sender];
        if (md.committed) revert AlreadyCommitted();

        if (epochMiners[currentEpoch].length >= MAX_MINERS_PER_EPOCH) {
            revert TooManyMiners();
        }
        if (
            stakeAmount < MIN_STAKE_PER_MINER ||
            stakeAmount > MAX_STAKE_PER_MINER
        ) {
            revert InvalidStake();
        }

        _transfer(msg.sender, address(this), stakeAmount);

        md.commitment = commitment;
        md.stake = stakeAmount;
        md.committedAt = uint64(block.timestamp);
        md.committed = true;

        epochMiners[currentEpoch].push(msg.sender);
        ep.totalStakedInEpoch += stakeAmount;
        ep.minerCount += 1;
        totalLockedStake += stakeAmount;

        emit PredictionCommitted(
            currentEpoch,
            msg.sender,
            stakeAmount,
            block.timestamp
        );
    }

    function addStake(uint256 additionalStake) external nonReentrant {
        EpochData storage ep = epochs[currentEpoch];
        if (block.timestamp >= ep.commitEndTime) revert WrongPhase();

        MinerData storage md = minerData[currentEpoch][msg.sender];
        if (!md.committed) revert NotCommitted();
        if (
            additionalStake == 0 ||
            md.stake + additionalStake > MAX_STAKE_PER_MINER
        ) {
            revert InvalidStake();
        }

        _transfer(msg.sender, address(this), additionalStake);

        md.stake += additionalStake;
        ep.totalStakedInEpoch += additionalStake;
        totalLockedStake += additionalStake;

        emit StakeAdded(
            currentEpoch,
            msg.sender,
            additionalStake,
            md.stake
        );
    }

    function revealPrediction(uint256 predictedPrice, bytes32 salt)
        external
        nonReentrant
    {
        EpochData storage ep = epochs[currentEpoch];
        if (
            block.timestamp < ep.commitEndTime ||
            block.timestamp >= ep.endTime
        ) {
            revert WrongPhase();
        }

        MinerData storage md = minerData[currentEpoch][msg.sender];
        if (!md.committed) revert NotCommitted();
        if (md.revealed) revert AlreadyRevealed();
        if (predictedPrice == 0 || predictedPrice > MAX_PREDICTED_PRICE) {
            revert InvalidPrediction();
        }

        bytes32 expected = keccak256(
            abi.encode(
                address(this),
                block.chainid,
                currentEpoch,
                msg.sender,
                predictedPrice,
                salt
            )
        );
        if (expected != md.commitment) revert InvalidCommitment();

        md.prediction = predictedPrice;
        md.revealedAt = uint64(block.timestamp);
        md.revealed = true;

        emit PredictionRevealed(
            currentEpoch,
            msg.sender,
            predictedPrice,
            block.timestamp
        );
    }

    // ===================== SETTLEMENT & CANCELLATION =====================

    /**
     * @notice Settles the current epoch using automated phase-aware First Valid Round discovery.
     */
    function settleQuantumEpoch() external nonReentrant {
        _settleEpoch(false, 0);
    }

    /**
     * @notice Settles the current epoch using an off-chain supplied candidate round ID hint.
     * @dev Solves MAX_ROUND_LOOKBACK exhaustion (>100 rounds after endTime) in O(1) while
     *      on-chain proving prevRound.updatedAt < endTime <= candidate.updatedAt <= endTime + SNAPSHOT_WINDOW.
     */
    function settleQuantumEpochWithHint(uint80 hintRoundId)
        external
        nonReentrant
    {
        _settleEpoch(true, hintRoundId);
    }

    function _settleEpoch(bool useHint, uint80 hintRoundId) internal {
        uint256 epId = currentEpoch;
        EpochData storage ep = epochs[epId];

        if (block.timestamp < ep.endTime) revert WrongPhase();
        if (ep.statusCalculated || ep.cancelled) revert EpochAlreadySettled();

        address[] storage miners = epochMiners[epId];
        if (miners.length == 0) {
            ep.statusCalculated = true;
            emit EmptyEpochClosed(epId);
            currentEpoch = epId + 1;
            _startNewEpoch(block.timestamp);
            return;
        }

        if (!_isSequencerUp()) revert InvalidSequencer();

        (
            SnapshotSearchStatus status,
            uint80 snapRoundId,
            uint256 snapPrice,
            uint256 snapTimestamp
        ) = useHint
                ? _verifyHintCandidate(hintRoundId, ep.endTime)
                : _searchFirstValidRound(ep.endTime);

        if (status == SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND) {
            revert SnapshotWindowExpired();
        }
        if (status != SnapshotSearchStatus.FOUND) {
            revert SnapshotUnavailable();
        }

        ep.actualPrice = snapPrice;
        ep.snapshotRoundId = snapRoundId;
        ep.snapshotTimestamp = snapTimestamp;
        ep.snapshotCaptured = true;

        emit OracleSnapshotCaptured(
            epId,
            snapRoundId,
            snapPrice,
            snapTimestamp
        );

        _finalizeEpochSettlement(epId, ep, miners, snapPrice);

        if (!accountingIsSolvent()) revert AccountingInvariantFailed();

        currentEpoch = epId + 1;
        _startNewEpoch(block.timestamp);
    }

    struct EvalSummary {
        uint256 eligibleCount;
        uint256 ineligibleCount;
        uint256 theoreticalReward;
        uint256 totalSlashed;
        uint256 sumPrediction;
        uint256 revealedCount;
        uint256 sumEligibleRelError;
        uint256 eligibleStakeSum;
    }

    function _evaluateMiners(
        uint256 epId,
        EpochData storage ep,
        uint256 snapPrice,
        address[] memory eligibleList,
        address[] memory ineligibleRevealed
    ) internal returns (EvalSummary memory summary) {
        address[] storage miners = epochMiners[epId];
        uint256 len = miners.length;

        for (uint256 i = 0; i < len; i++) {
            address m = miners[i];
            MinerData storage md = minerData[epId][m];

            if (!md.revealed) {
                uint256 slash = (md.stake * NON_REVEAL_PENALTY_BPS) /
                    BPS_DENOMINATOR;
                md.stake -= slash;
                summary.totalSlashed += slash;
                continue;
            }

            summary.revealedCount++;
            summary.sumPrediction += md.prediction;

            uint256 delta = md.prediction > snapPrice
                ? md.prediction - snapPrice
                : snapPrice - md.prediction;
            md.predictionError = delta;

            if (delta * BPS_DENOMINATOR <= snapPrice * ACCURACY_TOLERANCE_BPS) {
                md.eligible = true;
                eligibleList[summary.eligibleCount] = m;
                summary.eligibleCount++;
                summary.eligibleStakeSum += md.stake;

                summary.sumEligibleRelError += Math.mulDiv(
                    delta,
                    RELATIVE_ERROR_SCALE,
                    snapPrice
                );
            } else {
                ineligibleRevealed[summary.ineligibleCount] = m;
                summary.ineligibleCount++;
            }
        }

        if (summary.totalSlashed > 0) {
            totalLockedStake -= summary.totalSlashed;
            ep.slashedStake = summary.totalSlashed;
            _burn(address(this), summary.totalSlashed);
            emit NonRevealSlashed(epId, summary.totalSlashed);
        }

        ep.eligibleMinerCount = uint32(summary.eligibleCount);
        ep.eligibleStake = summary.eligibleStakeSum;
        if (summary.revealedCount > 0) {
            ep.averagePrediction = summary.sumPrediction / summary.revealedCount;
        }
        if (summary.eligibleCount > 0) {
            ep.averageRelativeError =
                summary.sumEligibleRelError /
                summary.eligibleCount;
            summary.theoreticalReward = _theoreticalReward(
                ep.averageRelativeError
            );
        }
    }

    function _finalizeEpochSettlement(
        uint256 epId,
        EpochData storage ep,
        address[] storage miners,
        uint256 snapPrice
    ) internal {
        uint256 len = miners.length;
        address[] memory eligibleList = new address[](len);
        address[] memory ineligibleRevealed = new address[](len);
        EvalSummary memory summary = _evaluateMiners(
            epId,
            ep,
            snapPrice,
            eligibleList,
            ineligibleRevealed
        );

        _syncEmissionSchedule();

        (
            uint256 keeperReward,
            uint256 actualMinted
        ) = _allocateAndMintEpochRewards(
                epId,
                ep,
                summary,
                eligibleList,
                ineligibleRevealed
            );

        emit EpochSettled(
            epId,
            snapPrice,
            summary.theoreticalReward,
            actualMinted,
            keeperReward
        );
    }

    struct AllocWork {
        uint256 periodBudget;
        uint256 periodRemaining;
        uint256 reserveRemaining;
        uint256 bounded;
        uint256 fairnessPool;
        uint256 mainPool;
        uint256 mainAllocated;
        uint256 fairnessAllocated;
        uint256 totalMinerLiability;
    }

    function _allocateAndMintEpochRewards(
        uint256 epId,
        EpochData storage ep,
        EvalSummary memory summary,
        address[] memory eligibleList,
        address[] memory ineligibleRevealed
    ) internal returns (uint256 keeperRewardAllocated, uint256 actualMinted) {
        AllocWork memory w;
        (w.periodBudget, w.periodRemaining, w.reserveRemaining) =
            _currentEmissionRemaining();

        w.bounded = summary.theoreticalReward;
        if (w.bounded > MAX_EPOCH_REWARD) w.bounded = MAX_EPOCH_REWARD;
        if (w.bounded > w.periodRemaining) w.bounded = w.periodRemaining;
        if (w.bounded > w.reserveRemaining) w.bounded = w.reserveRemaining;

        // Spread the period budget evenly over the epochs of the period so it
        // cannot be drained within hours. Unspent budget rolls into periodRemaining.
        uint256 epochCap = (w.periodBudget * epochDuration) / EMISSION_PERIOD;
        if (w.bounded > epochCap) w.bounded = epochCap;

        keeperRewardAllocated =
            (w.bounded * KEEPER_REWARD_BPS) /
            BPS_DENOMINATOR;
        w.fairnessPool = (w.bounded * FAIRNESS_REWARD_BPS) / BPS_DENOMINATOR;
        w.mainPool = w.bounded - keeperRewardAllocated - w.fairnessPool;

        ep.mainRewardPool = w.mainPool;
        ep.fairnessRewardPool = w.fairnessPool;

        w.mainAllocated = _distributeMain(
            epId,
            eligibleList,
            summary.eligibleCount,
            w.mainPool
        );
        w.fairnessAllocated = _distributeFairness(
            epId,
            ineligibleRevealed,
            summary.ineligibleCount,
            w.fairnessPool
        );

        ep.mainRewardAllocated = w.mainAllocated;
        ep.fairnessRewardAllocated = w.fairnessAllocated;
        ep.keeperRewardAllocated = w.bounded > 0 ? keeperRewardAllocated : 0;
        ep.undistributedMainReward = w.mainPool - w.mainAllocated;
        ep.undistributedFairnessReward = w.fairnessPool - w.fairnessAllocated;

        w.totalMinerLiability = w.mainAllocated + w.fairnessAllocated;
        actualMinted = ep.keeperRewardAllocated + w.totalMinerLiability;
        ep.mintedCoins = actualMinted;
        ep.statusCalculated = true;

        if (actualMinted > 0) {
            _mintRewards(
                ep.keeperRewardAllocated,
                w.totalMinerLiability,
                w.periodBudget
            );
            if (ep.keeperRewardAllocated > 0) {
                emit KeeperRewardPaid(
                    epId,
                    msg.sender,
                    ep.keeperRewardAllocated
                );
            }
        }
        keeperRewardAllocated = ep.keeperRewardAllocated;
    }

    /**
     * @notice Cancels the active epoch ONLY when oracle outage / missing window
     *         has been proven as DEFINITIVELY_NOT_FOUND after ORACLE_FAILURE_GRACE (6 hours).
     * @dev Reverts with EpochNotCancellable() if status is FOUND or UNKNOWN.
     */
    function cancelEpochAfterOracleFailure() external nonReentrant {
        _cancelEpoch(false, 0);
    }

    /**
     * @notice Hint-assisted cancellation for epochs where >100 rounds occurred after endTime
     *         AND the first round >= endTime strictly exceeded endTime + SNAPSHOT_WINDOW.
     */
    function cancelEpochAfterOracleFailureWithHint(uint80 hintRoundId)
        external
        nonReentrant
    {
        _cancelEpoch(true, hintRoundId);
    }

    function _cancelEpoch(bool useHint, uint80 hintRoundId) internal {
        uint256 epId = currentEpoch;
        EpochData storage ep = epochs[epId];

        if (ep.statusCalculated || ep.cancelled) revert EpochAlreadySettled();
        if (block.timestamp < ep.endTime + ORACLE_FAILURE_GRACE) {
            revert EpochNotCancellable();
        }

        (SnapshotSearchStatus status, , , ) = useHint
            ? _verifyHintCandidate(hintRoundId, ep.endTime)
            : _searchFirstValidRound(ep.endTime);

        // STRICT RULE: Only DEFINITIVELY_NOT_FOUND permits cancellation.
        // FOUND or UNKNOWN (reverts, lookback exhaustion, unprovable phase boundary) MUST reject.
        if (status != SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND) {
            revert EpochNotCancellable();
        }

        ep.cancelled = true;
        emit EpochCancelled(epId);

        currentEpoch = epId + 1;
        _startNewEpoch(block.timestamp);
    }

    /**
     * @notice Escape hatch. Anyone may cancel the current epoch (stakes become
     *         claimable, no rewards, no slashing) once EMERGENCY_DELAY has passed
     *         since endTime AND the epoch still cannot be settled: the oracle
     *         snapshot is not FOUND, or the sequencer feed is not healthy.
     * @dev Prevents permanent freeze when snapshot status stays UNKNOWN forever.
     */
    function emergencyCancelStuckEpoch() external nonReentrant {
        uint256 epId = currentEpoch;
        EpochData storage ep = epochs[epId];

        if (ep.statusCalculated || ep.cancelled) revert EpochAlreadySettled();
        if (block.timestamp < ep.endTime + EMERGENCY_DELAY) {
            revert EpochNotCancellable();
        }

        (SnapshotSearchStatus status, , , ) = _searchFirstValidRound(
            ep.endTime
        );
        if (status == SnapshotSearchStatus.FOUND && _isSequencerUp()) {
            revert EpochNotCancellable();
        }

        ep.cancelled = true;
        emit EpochCancelled(epId);
        emit EpochEmergencyCancelled(epId, msg.sender);

        currentEpoch = epId + 1;
        _startNewEpoch(block.timestamp);
    }

    function claimMiningReward(uint256 epochId) external nonReentrant {
        EpochData storage ep = epochs[epochId];
        if (!ep.statusCalculated && !ep.cancelled) revert EpochNotSettled();

        MinerData storage md = minerData[epochId][msg.sender];
        uint256 stakeToReturn = md.stake;
        uint256 rewardToPay = minerRewardOwed[epochId][msg.sender];

        if (stakeToReturn == 0 && rewardToPay == 0) revert NothingToClaim();

        md.stake = 0;
        minerRewardOwed[epochId][msg.sender] = 0;

        totalLockedStake -= stakeToReturn;
        totalRewardLiability -= rewardToPay;
        ep.rewardClaimed += rewardToPay;

        _transfer(address(this), msg.sender, stakeToReturn + rewardToPay);

        if (!accountingIsSolvent()) revert AccountingInvariantFailed();

        emit RewardClaimed(epochId, msg.sender, stakeToReturn, rewardToPay);
    }

    // ===================== GOVERNANCE =====================

    function setEpochDuration(uint256 newDuration) external onlyOwner {
        if (newDuration < 2 minutes || newDuration > 1 days) {
            revert DurationOutOfRange();
        }
        EpochData storage ep = epochs[currentEpoch];
        if (ep.minerCount > 0 || ep.statusCalculated || ep.cancelled) {
            revert ActiveEpochHasParticipants();
        }

        epochDuration = newDuration;
        ep.commitEndTime = ep.startTime + newDuration / 2;
        ep.endTime = ep.startTime + newDuration;

        emit EpochDurationUpdated(newDuration);
    }

    function rescueSurplusTokens(address recipient, uint256 amount)
        external
        onlyOwner
        nonReentrant
    {
        if (recipient == address(0)) revert InvalidAddress();
        uint256 requiredBacking = totalLockedStake + totalRewardLiability;
        uint256 contractBalance = balanceOf(address(this));
        if (contractBalance <= requiredBacking) revert NoSurplus();

        uint256 surplus = contractBalance - requiredBacking;
        if (amount == 0 || amount > surplus) revert NoSurplus();

        _transfer(address(this), recipient, amount);
    }

    // ===================== ORACLE SNAPSHOT LOGIC =====================

    /**
     * @notice Previews the First Valid Round snapshot for an epoch whose endTime has passed.
     *         Already-settled epochs return their locked snapshot rather than re-searching.
     */
    function previewEpochSnapshot(uint256 epochId)
        external
        view
        returns (
            uint80 roundId,
            uint256 normalizedPrice,
            uint256 updatedAt
        )
    {
        if (epochId == 0 || epochId > currentEpoch) revert WrongPhase();
        EpochData storage ep = epochs[epochId];
        if (ep.cancelled) revert EpochAlreadySettled();
        if (ep.statusCalculated) {
            if (ep.snapshotCaptured) {
                return (
                    ep.snapshotRoundId,
                    ep.actualPrice,
                    ep.snapshotTimestamp
                );
            }
            revert EpochAlreadySettled();
        }
        if (block.timestamp < ep.endTime) revert WrongPhase();

        SnapshotSearchStatus status;
        (status, roundId, normalizedPrice, updatedAt) = _searchFirstValidRound(
            ep.endTime
        );
        if (status == SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND) {
            revert SnapshotWindowExpired();
        }
        if (status != SnapshotSearchStatus.FOUND) {
            revert SnapshotUnavailable();
        }
    }

    /**
     * @notice Non-reverting diagnostic view returning the 3-state search status for an epoch.
     * @dev Intentionally separate from sequencer readiness and does NOT guarantee settlement.
     *      Already-settled or cancelled epochs never trigger a fresh oracle search.
     */
    function previewEpochSnapshotStatus(uint256 epochId)
        external
        view
        returns (
            SnapshotSearchStatus status,
            uint80 roundId,
            uint256 normalizedPrice,
            uint256 updatedAt
        )
    {
        if (epochId == 0 || epochId > currentEpoch) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }
        EpochData storage ep = epochs[epochId];
        if (ep.cancelled) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }
        if (ep.statusCalculated) {
            if (ep.snapshotCaptured) {
                return (
                    SnapshotSearchStatus.FOUND,
                    ep.snapshotRoundId,
                    ep.actualPrice,
                    ep.snapshotTimestamp
                );
            }
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }
        if (block.timestamp < ep.endTime) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }
        return _searchFirstValidRound(ep.endTime);
    }

    /**
     * @notice Exposes exact on-chain sequencer uptime & 1-hour grace readiness
     *         so callers can distinguish snapshot FOUND from settlement readiness.
     */
    function isSequencerReady() external view returns (bool) {
        return _isSequencerUp();
    }

    function _decodeRoundId(uint80 roundId)
        internal
        pure
        returns (uint16 phaseId, uint64 aggRoundId)
    {
        phaseId = uint16(roundId >> 64);
        aggRoundId = uint64(roundId);
    }

    function _packRoundId(uint16 phaseId, uint64 aggRoundId)
        internal
        pure
        returns (uint80)
    {
        return uint80((uint256(phaseId) << 64) | uint256(aggRoundId));
    }

    function _normalizeAnswer(int256 answer) internal view returns (uint256) {
        if (
            answer <= 0 ||
            uint256(answer) > MAX_PREDICTED_PRICE / priceScaleFactor
        ) {
            revert InvalidOracle();
        }
        return uint256(answer) * priceScaleFactor;
    }

    function _validateRoundFields(
        uint80 expectedRoundId,
        uint80 returnedRoundId,
        int256 answer,
        uint256 updatedAt,
        uint80 answeredInRound
    ) internal view returns (bool) {
        if (returnedRoundId == 0 || returnedRoundId != expectedRoundId) {
            return false;
        }
        if (uint64(returnedRoundId) == 0) return false;
        if (answer <= 0) return false;
        if (uint256(answer) > MAX_PREDICTED_PRICE / priceScaleFactor) {
            return false;
        }
        if (updatedAt == 0 || updatedAt > block.timestamp) return false;
        if (answeredInRound < returnedRoundId) return false;
        return true;
    }

    /**
     * @dev Resolves and validates the immediately preceding sequential Chainlink round.
     *      Never performs naive `roundId - 1` across phase boundaries (aggRoundId == 1).
     *      Returns `ok = false` whenever the prior round cannot be validly proven.
     */
    function _tryGetPreviousValidRound(
        uint80 candidateRoundId,
        uint256 candidateUpdatedAt
    )
        internal
        view
        returns (
            bool ok,
            uint80 prevRoundId,
            uint256 prevNormalizedPrice,
            uint256 prevUpdatedAt
        )
    {
        (uint16 phaseId, uint64 aggRoundId) = _decodeRoundId(candidateRoundId);
        if (aggRoundId == 0) {
            return (false, 0, 0, 0);
        }

        if (aggRoundId > 1) {
            prevRoundId = _packRoundId(phaseId, aggRoundId - 1);
        } else {
            // Phase boundary: aggRoundId == 1.
            // Must prove previous phase exists via proxy.phaseAggregators(phaseId - 1).
            if (phaseId <= 1) {
                return (false, 0, 0, 0);
            }

            address prevAggregator;
            try
                IAggregatorPhaseProxy(address(priceFeed)).phaseAggregators(
                    phaseId - 1
                )
            returns (address agg) {
                prevAggregator = agg;
            } catch {
                return (false, 0, 0, 0);
            }

            if (prevAggregator == address(0)) {
                return (false, 0, 0, 0);
            }

            uint80 prevAggLatestId;
            try AggregatorV3Interface(prevAggregator).latestRoundData() returns (
                uint80 rId,
                int256,
                uint256,
                uint256,
                uint80
            ) {
                prevAggLatestId = rId;
            } catch {
                return (false, 0, 0, 0);
            }

            uint64 prevLastAggRound = uint64(prevAggLatestId);
            if (prevLastAggRound == 0) {
                return (false, 0, 0, 0);
            }

            prevRoundId = _packRoundId(phaseId - 1, prevLastAggRound);
        }

        try priceFeed.getRoundData(prevRoundId) returns (
            uint80 retId,
            int256 ans,
            uint256,
            uint256 updAt,
            uint80 ansInRound
        ) {
            if (
                !_validateRoundFields(
                    prevRoundId,
                    retId,
                    ans,
                    updAt,
                    ansInRound
                )
            ) {
                return (false, 0, 0, 0);
            }
            if (updAt > candidateUpdatedAt) {
                return (false, 0, 0, 0);
            }
            return (true, prevRoundId, _normalizeAnswer(ans), updAt);
        } catch {
            return (false, 0, 0, 0);
        }
    }

    /**
     * @dev Bounded phase-aware backwards search from latestRoundData().
     *      Returns:
     *        - FOUND: proven prev.updatedAt < endTime <= cand.updatedAt <= endTime + SNAPSHOT_WINDOW.
     *        - DEFINITIVELY_NOT_FOUND:
     *            (a) latest.updatedAt < endTime AND block.timestamp > endTime + SNAPSHOT_WINDOW, OR
     *            (b) proven prev.updatedAt < endTime AND cand.updatedAt > endTime + SNAPSHOT_WINDOW.
     *        - UNKNOWN: lookback exhausted, unprovable phase boundary, oracle revert/corruption,
     *            or latest.updatedAt < endTime while window is still open.
     */
    function _searchFirstValidRound(uint256 endTime)
        internal
        view
        returns (
            SnapshotSearchStatus status,
            uint80 foundRoundId,
            uint256 foundPrice,
            uint256 foundUpdatedAt
        )
    {
        uint80 candId;
        int256 candAns;
        uint256 candUpd;
        uint80 candAnsInRound;

        try priceFeed.latestRoundData() returns (
            uint80 rId,
            int256 ans,
            uint256,
            uint256 updAt,
            uint80 ansInRound
        ) {
            candId = rId;
            candAns = ans;
            candUpd = updAt;
            candAnsInRound = ansInRound;
        } catch {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        if (
            !_validateRoundFields(
                candId,
                candId,
                candAns,
                candUpd,
                candAnsInRound
            )
        ) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        if (candUpd < endTime) {
            if (block.timestamp > endTime + SNAPSHOT_WINDOW) {
                return (SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND, 0, 0, 0);
            }
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        uint256 candPrice = _normalizeAnswer(candAns);

        for (uint256 step = 0; step < MAX_ROUND_LOOKBACK; step++) {
            (
                bool prevOk,
                uint80 prevId,
                uint256 prevPrice,
                uint256 prevUpd
            ) = _tryGetPreviousValidRound(candId, candUpd);

            if (!prevOk) {
                return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
            }

            if (prevUpd < endTime) {
                if (candUpd <= endTime + SNAPSHOT_WINDOW) {
                    return (
                        SnapshotSearchStatus.FOUND,
                        candId,
                        candPrice,
                        candUpd
                    );
                } else {
                    return (
                        SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND,
                        0,
                        0,
                        0
                    );
                }
            }

            candId = prevId;
            candPrice = prevPrice;
            candUpd = prevUpd;
        }

        // Lookback exhausted without reaching prevUpd < endTime.
        return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
    }

    /**
     * @dev Verifies that `candidateRoundId` is genuinely published by the Chainlink proxy
     *      and does not sit beyond `latestRoundData()` or an unprovable historical phase.
     */
    function _isPublishedCandidateRound(uint80 candidateRoundId)
        internal
        view
        returns (bool ok, uint256 latestUpd)
    {
        (uint16 candPhaseId, uint64 candAggRoundId) = _decodeRoundId(
            candidateRoundId
        );
        if (candAggRoundId == 0) {
            return (false, 0);
        }

        uint80 latestId;
        int256 latestAns;
        uint80 latestAir;

        try priceFeed.latestRoundData() returns (
            uint80 rId,
            int256 ans,
            uint256,
            uint256 updAt,
            uint80 ansInRound
        ) {
            latestId = rId;
            latestAns = ans;
            latestUpd = updAt;
            latestAir = ansInRound;
        } catch {
            return (false, 0);
        }

        if (
            !_validateRoundFields(
                latestId,
                latestId,
                latestAns,
                latestUpd,
                latestAir
            )
        ) {
            return (false, 0);
        }

        (uint16 latestPhaseId, uint64 latestAggRoundId) = _decodeRoundId(
            latestId
        );

        if (candPhaseId > latestPhaseId) {
            return (false, 0);
        }

        if (candPhaseId == latestPhaseId) {
            if (candAggRoundId > latestAggRoundId) {
                return (false, 0);
            }
            return (true, latestUpd);
        }

        // Cross-phase hint (candPhaseId < latestPhaseId):
        // Must prove candPhaseId is registered on proxy.phaseAggregators and
        // candAggRoundId does not exceed that phase's latest published round.
        if (candPhaseId == 0) {
            return (false, 0);
        }

        address candPhaseAgg;
        try
            IAggregatorPhaseProxy(address(priceFeed)).phaseAggregators(
                candPhaseId
            )
        returns (address agg) {
            candPhaseAgg = agg;
        } catch {
            return (false, 0);
        }

        if (candPhaseAgg == address(0)) {
            return (false, 0);
        }

        uint80 phaseLatestId;
        try AggregatorV3Interface(candPhaseAgg).latestRoundData() returns (
            uint80 rId,
            int256,
            uint256,
            uint256,
            uint80
        ) {
            phaseLatestId = rId;
        } catch {
            return (false, 0);
        }

        uint64 phaseLatestAgg = uint64(phaseLatestId);
        if (phaseLatestAgg == 0 || candAggRoundId > phaseLatestAgg) {
            return (false, 0);
        }

        return (true, latestUpd);
    }

    /**
     * @dev O(1) verification of a caller-provided roundId hint against endTime.
     */
    function _verifyHintCandidate(uint80 candidateRoundId, uint256 endTime)
        internal
        view
        returns (
            SnapshotSearchStatus status,
            uint80 foundRoundId,
            uint256 foundPrice,
            uint256 foundUpdatedAt
        )
    {
        if (candidateRoundId == 0 || uint64(candidateRoundId) == 0) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        (bool publishedOk, uint256 latestUpd) = _isPublishedCandidateRound(
            candidateRoundId
        );
        if (!publishedOk) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        uint80 retId;
        int256 candAns;
        uint256 candUpd;
        uint80 candAnsInRound;

        try priceFeed.getRoundData(candidateRoundId) returns (
            uint80 rId,
            int256 ans,
            uint256,
            uint256 updAt,
            uint80 ansInRound
        ) {
            retId = rId;
            candAns = ans;
            candUpd = updAt;
            candAnsInRound = ansInRound;
        } catch {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        if (
            !_validateRoundFields(
                candidateRoundId,
                retId,
                candAns,
                candUpd,
                candAnsInRound
            )
        ) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        if (candUpd < endTime || candUpd > latestUpd) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        (bool prevOk, , , uint256 prevUpd) = _tryGetPreviousValidRound(
            candidateRoundId,
            candUpd
        );
        if (!prevOk || prevUpd >= endTime) {
            return (SnapshotSearchStatus.UNKNOWN, 0, 0, 0);
        }

        if (candUpd <= endTime + SNAPSHOT_WINDOW) {
            return (
                SnapshotSearchStatus.FOUND,
                candidateRoundId,
                _normalizeAnswer(candAns),
                candUpd
            );
        }

        return (SnapshotSearchStatus.DEFINITIVELY_NOT_FOUND, 0, 0, 0);
    }

    function _isSequencerUp() internal view returns (bool) {
        try sequencerUptimeFeed.latestRoundData() returns (
            uint80,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80
        ) {
            if (answer != 0) return false;
            if (startedAt == 0 || startedAt > block.timestamp) return false;
            if (updatedAt == 0 || updatedAt > block.timestamp) return false;
            return block.timestamp >= startedAt + SEQUENCER_GRACE_PERIOD;
        } catch {
            return false;
        }
    }

    // ===================== REWARD & EMISSION INTERNALS =====================

    function _theoreticalReward(uint256 averageRelativeError)
        internal
        pure
        returns (uint256)
    {
        if (averageRelativeError == 0) {
            return MAX_EPOCH_REWARD;
        }
        uint256 r = K_RELATIVE_CONSTANT / averageRelativeError;
        return r > MAX_EPOCH_REWARD ? MAX_EPOCH_REWARD : r;
    }

    function _sortEligibleMiners(
        uint256 epId,
        address[] memory eligibleList,
        uint256 eligibleCount
    ) internal view {
        for (uint256 i = 1; i < eligibleCount; i++) {
            address keyAddr = eligibleList[i];
            MinerData storage keyMd = minerData[epId][keyAddr];
            uint256 j = i;
            while (j > 0) {
                address prevAddr = eligibleList[j - 1];
                MinerData storage prevMd = minerData[epId][prevAddr];
                bool keyBetter = (keyMd.predictionError <
                    prevMd.predictionError) ||
                    (keyMd.predictionError == prevMd.predictionError &&
                        keyMd.revealedAt < prevMd.revealedAt) ||
                    (keyMd.predictionError == prevMd.predictionError &&
                        keyMd.revealedAt == prevMd.revealedAt &&
                        uint160(keyAddr) < uint160(prevAddr));
                if (!keyBetter) break;
                eligibleList[j] = prevAddr;
                j--;
            }
            eligibleList[j] = keyAddr;
        }
    }

    function _distributeMain(
        uint256 epId,
        address[] memory eligibleList,
        uint256 eligibleCount,
        uint256 mainPool
    ) internal returns (uint256 allocated) {
        if (eligibleCount == 0 || mainPool == 0) return 0;

        _sortEligibleMiners(epId, eligibleList, eligibleCount);
        return _distributeTopTen(epId, eligibleList, eligibleCount, mainPool);
    }

    function _distributeTopTen(
        uint256 epId,
        address[] memory eligibleList,
        uint256 eligibleCount,
        uint256 mainPool
    ) internal returns (uint256 allocated) {
        uint256 topThreePool = (mainPool * TOP_THREE_POOL_BPS) /
            BPS_DENOMINATOR;
        uint256 otherPool = mainPool - topThreePool;

        {
            uint256[3] memory topThreeWeights = [uint256(3), 2, 1];
            uint256 topThreeCount = eligibleCount < TOP_THREE_SLOTS
                ? eligibleCount
                : TOP_THREE_SLOTS;

            for (uint256 r = 0; r < topThreeCount; r++) {
                address winner = eligibleList[r];
                uint256 reward = (topThreePool * topThreeWeights[r]) / 6;
                isTopTen[epId][winner] = true;
                if (reward > 0) {
                    minerRewardOwed[epId][winner] += reward;
                    allocated += reward;
                }
            }
        }

        if (eligibleCount < MIN_ELIGIBLE_FOR_TOP_TEN) {
            emit OtherPoolDeferred(epId, eligibleCount, otherPool);
            return allocated;
        }

        uint256 rank3Cap = topThreePool / 6;
        uint256[7] memory otherWeights = [uint256(8), 7, 6, 5, 4, 3, 2];
        uint256 topTenCount = eligibleCount < TOP_REWARD_SLOTS
            ? eligibleCount
            : TOP_REWARD_SLOTS;

        for (uint256 r = TOP_THREE_SLOTS; r < topTenCount; r++) {
            address winner = eligibleList[r];
            uint256 reward = (otherPool * otherWeights[r - TOP_THREE_SLOTS]) /
                TOP_TEN_WEIGHT_TOTAL;
            if (reward > rank3Cap) {
                reward = rank3Cap;
            }
            isTopTen[epId][winner] = true;
            if (reward > 0) {
                minerRewardOwed[epId][winner] += reward;
                allocated += reward;
            }
        }
    }

    function _distributeFairness(
        uint256 epId,
        address[] memory ineligibleRevealed,
        uint256 ineligibleCount,
        uint256 fairnessPool
    ) internal returns (uint256 allocated) {
        if (ineligibleCount == 0 || fairnessPool == 0) return 0;

        uint256 perMiner = fairnessPool / ineligibleCount;
        if (perMiner == 0) return 0;

        for (uint256 i = 0; i < ineligibleCount; i++) {
            minerRewardOwed[epId][ineligibleRevealed[i]] += perMiner;
            allocated += perMiner;
        }
    }

    function _syncEmissionSchedule() internal {
        uint256 elapsed = block.timestamp - emissionStartTime;
        uint256 targetCycle = elapsed / EMISSION_CYCLE_DURATION;
        uint256 cycleElapsed = elapsed % EMISSION_CYCLE_DURATION;
        uint256 targetPeriod = cycleElapsed / EMISSION_PERIOD;

        if (targetCycle > currentCycleIndex) {
            uint256 remainingReserve = miningReserveRemaining();
            uint256 newBase = INITIAL_CYCLE_BASE_BUDGET;
            for (uint256 c = 0; c < targetCycle; c++) {
                newBase = (newBase * EMISSION_RETAIN_BPS) / EMISSION_BPS;
            }
            if (newBase > remainingReserve) {
                newBase = remainingReserve;
            }
            currentCycleIndex = targetCycle;
            currentPeriodIndex = targetPeriod;
            currentCycleBaseBudget = newBase;
            currentPeriodMinted = 0;

            uint256 periodBudget = getEmissionPeriodBudget(
                newBase,
                targetPeriod
            );
            emit EmissionCycleStarted(
                targetCycle,
                newBase,
                remainingReserve,
                block.timestamp
            );
            emit EmissionPeriodStarted(
                targetCycle,
                targetPeriod,
                periodBudget,
                EMISSION_PERIOD,
                block.timestamp
            );
        } else if (targetPeriod > currentPeriodIndex) {
            currentPeriodIndex = targetPeriod;
            currentPeriodMinted = 0;

            uint256 periodBudget = getEmissionPeriodBudget(
                currentCycleBaseBudget,
                targetPeriod
            );
            emit EmissionPeriodStarted(
                currentCycleIndex,
                targetPeriod,
                periodBudget,
                EMISSION_PERIOD,
                block.timestamp
            );
        }
    }

    function _currentEmissionRemaining()
        internal
        view
        returns (
            uint256 periodBudget,
            uint256 periodRemaining,
            uint256 reserveRemaining
        )
    {
        (
            ,
            ,
            ,
            periodBudget,
            ,
            periodRemaining,
            reserveRemaining
        ) = getEmissionStatus();
    }

    function _mintRewards(
        uint256 keeperAmount,
        uint256 minerLiabilityAmount,
        uint256 periodBudget
    ) internal {
        uint256 totalMint = keeperAmount + minerLiabilityAmount;
        if (totalMiningMinted + totalMint > MINING_RESERVE) {
            revert SupplyLimitExceeded();
        }
        if (totalSupply() + totalMint > MAX_SUPPLY) {
            revert SupplyLimitExceeded();
        }
        if (currentPeriodMinted + totalMint > periodBudget) {
            revert EmissionBudgetExceeded();
        }

        totalMiningMinted += totalMint;
        currentPeriodMinted += totalMint;

        if (keeperAmount > 0) {
            _mint(msg.sender, keeperAmount);
        }
        if (minerLiabilityAmount > 0) {
            totalRewardLiability += minerLiabilityAmount;
            _mint(address(this), minerLiabilityAmount);
        }

        emit EmissionMinted(
            currentCycleIndex,
            currentPeriodIndex,
            totalMint,
            currentPeriodMinted,
            periodBudget,
            MINING_RESERVE - totalMiningMinted
        );
    }

    function _startNewEpoch(uint256 startTs) internal {
        EpochData storage ep = epochs[currentEpoch];
        ep.startTime = startTs;
        ep.commitEndTime = startTs + epochDuration / 2;
        ep.endTime = startTs + epochDuration;
    }

    // ===================== VIEW GETTERS =====================

    function getMinersByEpoch(uint256 epochId)
        external
        view
        returns (address[] memory)
    {
        return epochMiners[epochId];
    }

    function getEpochTiming(uint256 epochId)
        external
        view
        returns (
            uint256 startTime,
            uint256 commitEndTime,
            uint256 endTime
        )
    {
        EpochData storage ep = epochs[epochId];
        return (ep.startTime, ep.commitEndTime, ep.endTime);
    }

    function getEpochResult(uint256 epochId)
        external
        view
        returns (
            uint256 actualPrice,
            uint256 averagePrediction,
            uint256 averageRelativeError,
            uint256 totalStakedInEpoch,
            uint256 eligibleStake,
            uint256 slashedStake,
            uint32 minerCount,
            uint32 eligibleMinerCount,
            uint80 snapshotRoundId,
            uint256 snapshotTimestamp
        )
    {
        EpochData storage ep = epochs[epochId];
        return (
            ep.actualPrice,
            ep.averagePrediction,
            ep.averageRelativeError,
            ep.totalStakedInEpoch,
            ep.eligibleStake,
            ep.slashedStake,
            ep.minerCount,
            ep.eligibleMinerCount,
            ep.snapshotRoundId,
            ep.snapshotTimestamp
        );
    }

    function getEpochStatus(uint256 epochId)
        external
        view
        returns (
            bool snapshotCaptured,
            bool statusCalculated,
            bool cancelled,
            uint256 rewardClaimed
        )
    {
        EpochData storage ep = epochs[epochId];
        return (
            ep.snapshotCaptured,
            ep.statusCalculated,
            ep.cancelled,
            ep.rewardClaimed
        );
    }

    function getEpochAccounting(uint256 epochId)
        external
        view
        returns (
            uint256 mainRewardPool,
            uint256 fairnessRewardPool,
            uint256 mainRewardAllocated,
            uint256 fairnessRewardAllocated,
            uint256 keeperRewardAllocated,
            uint256 undistributedMainReward,
            uint256 undistributedFairnessReward,
            uint256 mintedCoins
        )
    {
        EpochData storage ep = epochs[epochId];
        return (
            ep.mainRewardPool,
            ep.fairnessRewardPool,
            ep.mainRewardAllocated,
            ep.fairnessRewardAllocated,
            ep.keeperRewardAllocated,
            ep.undistributedMainReward,
            ep.undistributedFairnessReward,
            ep.mintedCoins
        );
    }

    function accountingIsSolvent() public view returns (bool) {
        return
            balanceOf(address(this)) >=
            totalLockedStake + totalRewardLiability;
    }

    function miningReserveRemaining() public view returns (uint256) {
        return MINING_RESERVE - totalMiningMinted;
    }

    function getEmissionStatus()
        public
        view
        returns (
            uint256 cycleIndex,
            uint256 periodIndex,
            uint256 cycleBaseBudget,
            uint256 periodBudget,
            uint256 periodMinted,
            uint256 periodRemaining,
            uint256 reserveRemaining
        )
    {
        reserveRemaining = miningReserveRemaining();

        uint256 elapsed = block.timestamp - emissionStartTime;
        cycleIndex = elapsed / EMISSION_CYCLE_DURATION;
        periodIndex = (elapsed % EMISSION_CYCLE_DURATION) / EMISSION_PERIOD;

        if (cycleIndex > currentCycleIndex) {
            uint256 newBase = INITIAL_CYCLE_BASE_BUDGET;
            for (uint256 c = 0; c < cycleIndex; c++) {
                newBase = (newBase * EMISSION_RETAIN_BPS) / EMISSION_BPS;
            }
            if (newBase > reserveRemaining) {
                newBase = reserveRemaining;
            }
            cycleBaseBudget = newBase;
            periodMinted = 0;
        } else {
            cycleBaseBudget = currentCycleBaseBudget;
            periodMinted = periodIndex > currentPeriodIndex
                ? 0
                : currentPeriodMinted;
        }

        periodBudget = getEmissionPeriodBudget(cycleBaseBudget, periodIndex);
        if (periodBudget > reserveRemaining) {
            periodBudget = reserveRemaining;
        }
        periodRemaining = periodBudget > periodMinted
            ? periodBudget - periodMinted
            : 0;
    }

    function getEmissionPeriodBudget(
        uint256 cycleBaseBudget,
        uint256 periodIndex
    ) public pure returns (uint256) {
        uint256 budget = cycleBaseBudget;
        for (uint256 i = 0; i < periodIndex; i++) {
            budget = (budget * EMISSION_RETAIN_BPS) / EMISSION_BPS;
        }
        return budget;
    }
}
