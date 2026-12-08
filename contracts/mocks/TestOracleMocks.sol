// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MockSequencerUptimeFeed {
    uint80 public roundId = 1;
    int256 public answer = 0; // 0 = UP, 1 = DOWN
    uint256 public startedAt;
    uint256 public updatedAt;
    bool public shouldRevert;

    constructor(int256 _answer, uint256 _startedAt) {
        answer = _answer;
        startedAt = _startedAt;
        updatedAt = _startedAt;
    }

    function setStatus(int256 _answer, uint256 _startedAt, uint256 _updatedAt) external {
        roundId++;
        answer = _answer;
        startedAt = _startedAt;
        updatedAt = _updatedAt;
    }

    function setRevert(bool _revert) external {
        shouldRevert = _revert;
    }

    function latestRoundData()
        external
        view
        returns (
            uint80,
            int256,
            uint256,
            uint256,
            uint80
        )
    {
        if (shouldRevert) revert("SequencerFeed reverted");
        return (roundId, answer, startedAt, updatedAt, roundId);
    }
}

contract MockPhaseAggregator {
    struct Round {
        int256 answer;
        uint256 startedAt;
        uint256 updatedAt;
        uint80 answeredInRound;
        bool revertOnRead;
    }

    uint8 public immutable decimals;
    uint64 public latestAggRoundId;
    mapping(uint64 => Round) public rounds;
    bool public revertLatest;

    constructor(uint8 _decimals) {
        decimals = _decimals;
    }

    function setRevertLatest(bool _rev) external {
        revertLatest = _rev;
    }

    function pushRound(
        int256 answer,
        uint256 updatedAt
    ) external returns (uint64) {
        latestAggRoundId++;
        uint64 id = latestAggRoundId;
        rounds[id] = Round({
            answer: answer,
            startedAt: updatedAt,
            updatedAt: updatedAt,
            answeredInRound: uint80(id),
            revertOnRead: false
        });
        return id;
    }

    function setRound(
        uint64 aggRoundId,
        int256 answer,
        uint256 updatedAt,
        uint80 answeredInRound,
        bool revertOnRead
    ) external {
        if (aggRoundId > latestAggRoundId) {
            latestAggRoundId = aggRoundId;
        }
        rounds[aggRoundId] = Round({
            answer: answer,
            startedAt: updatedAt,
            updatedAt: updatedAt,
            answeredInRound: answeredInRound,
            revertOnRead: revertOnRead
        });
    }

    function setUnpublishedRound(
        uint64 aggRoundId,
        int256 answer,
        uint256 updatedAt
    ) external {
        rounds[aggRoundId] = Round({
            answer: answer,
            startedAt: updatedAt,
            updatedAt: updatedAt,
            answeredInRound: uint80(aggRoundId),
            revertOnRead: false
        });
    }

    function getRoundData(uint80 _roundId)
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        uint64 id = uint64(_roundId);
        Round storage r = rounds[id];
        if (r.revertOnRead || id == 0 || (r.updatedAt == 0 && id > latestAggRoundId)) {
            revert("No data present");
        }
        return (uint80(id), r.answer, r.startedAt, r.updatedAt, r.answeredInRound);
    }

    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        if (revertLatest || latestAggRoundId == 0) revert("Latest unavailable");
        Round storage r = rounds[latestAggRoundId];
        if (r.revertOnRead) revert("Latest round reverted");
        return (
            uint80(latestAggRoundId),
            r.answer,
            r.startedAt,
            r.updatedAt,
            r.answeredInRound
        );
    }
}

contract MockChainlinkProxy {
    uint8 public immutable decimals;
    uint16 public currentPhaseId;
    mapping(uint16 => MockPhaseAggregator) private _phaseAggregators;

    bool public revertLatest;
    bool public revertPhaseLookup;
    bool public hidePrevPhaseAggregator;

    constructor(uint8 _decimals) {
        decimals = _decimals;
        currentPhaseId = 1;
        _phaseAggregators[1] = new MockPhaseAggregator(_decimals);
    }

    function setRevertLatest(bool _rev) external {
        revertLatest = _rev;
    }

    function setRevertPhaseLookup(bool _rev) external {
        revertPhaseLookup = _rev;
    }

    function setHidePrevPhaseAggregator(bool _hide) external {
        hidePrevPhaseAggregator = _hide;
    }

    function startNewPhase() external returns (uint16 newPhaseId, address newAgg) {
        currentPhaseId++;
        MockPhaseAggregator agg = new MockPhaseAggregator(decimals);
        _phaseAggregators[currentPhaseId] = agg;
        return (currentPhaseId, address(agg));
    }

    function pushRound(int256 answer, uint256 updatedAt) external returns (uint80 proxyRoundId) {
        uint64 aggId = _phaseAggregators[currentPhaseId].pushRound(answer, updatedAt);
        return uint80((uint256(currentPhaseId) << 64) | uint256(aggId));
    }

    function setRound(
        uint16 phaseId,
        uint64 aggRoundId,
        int256 answer,
        uint256 updatedAt,
        bool customAnsweredInRound,
        uint80 answeredInRoundVal,
        bool revertOnRead
    ) external {
        MockPhaseAggregator agg = _phaseAggregators[phaseId];
        require(address(agg) != address(0), "Phase missing");
        uint80 air = customAnsweredInRound ? answeredInRoundVal : uint80(aggRoundId);
        agg.setRound(aggRoundId, answer, updatedAt, air, revertOnRead);
    }

    function setUnpublishedRound(
        uint16 phaseId,
        uint64 aggRoundId,
        int256 answer,
        uint256 updatedAt
    ) external {
        MockPhaseAggregator agg = _phaseAggregators[phaseId];
        require(address(agg) != address(0), "Phase missing");
        agg.setUnpublishedRound(aggRoundId, answer, updatedAt);
    }

    function phaseAggregators(uint16 phaseId) external view returns (address) {
        if (revertPhaseLookup) revert("Phase lookup disabled");
        if (hidePrevPhaseAggregator && phaseId < currentPhaseId) return address(0);
        return address(_phaseAggregators[phaseId]);
    }

    function getRoundData(uint80 _roundId)
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        uint16 phaseId = uint16(_roundId >> 64);
        uint64 aggRoundId = uint64(_roundId);
        MockPhaseAggregator agg = _phaseAggregators[phaseId];
        if (address(agg) == address(0)) revert("Phase missing");

        (, int256 ans, uint256 sa, uint256 ua, uint80 rawAir) = agg.getRoundData(aggRoundId);
        uint80 proxyAir = uint80((uint256(phaseId) << 64) | uint256(uint64(rawAir)));
        return (_roundId, ans, sa, ua, proxyAir);
    }

    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        if (revertLatest) revert("Oracle unavailable");
        MockPhaseAggregator agg = _phaseAggregators[currentPhaseId];
        if (address(agg) == address(0)) revert("Phase missing");

        (uint80 rawId, int256 ans, uint256 sa, uint256 ua, uint80 rawAir) = agg.latestRoundData();
        uint80 proxyId = uint80((uint256(currentPhaseId) << 64) | uint256(uint64(rawId)));
        uint80 proxyAir = uint80((uint256(currentPhaseId) << 64) | uint256(uint64(rawAir)));
        return (proxyId, ans, sa, ua, proxyAir);
    }
}

/**
 * @dev Bare aggregator WITHOUT phaseAggregators(uint16) to verify unprovable phase boundary -> UNKNOWN.
 */
contract MockBareAggregator {
    uint8 public immutable decimals;
    uint80 public latestId;
    struct R {
        int256 answer;
        uint256 updatedAt;
    }
    mapping(uint80 => R) public rounds;

    constructor(uint8 _decimals) {
        decimals = _decimals;
    }

    function setRound(uint80 roundId, int256 answer, uint256 updatedAt) external {
        latestId = roundId;
        rounds[roundId] = R(answer, updatedAt);
    }

    function getRoundData(uint80 _roundId)
        external
        view
        returns (uint80, int256, uint256, uint256, uint80)
    {
        R memory r = rounds[_roundId];
        require(r.updatedAt > 0, "Missing");
        return (_roundId, r.answer, r.updatedAt, r.updatedAt, _roundId);
    }

    function latestRoundData()
        external
        view
        returns (uint80, int256, uint256, uint256, uint80)
    {
        R memory r = rounds[latestId];
        require(r.updatedAt > 0, "Missing");
        return (latestId, r.answer, r.updatedAt, r.updatedAt, latestId);
    }
}
