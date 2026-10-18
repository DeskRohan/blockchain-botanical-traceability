// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AshwagandhaTraceability
 * @notice Decentralized, tamper-evident botanical chain of custody & cryptographic record verification
 * @dev Deployed on Ethereum Sepolia Testnet. All custody transfers require dual-authorization (sender transfers, receiver accepts).
 */
contract AshwagandhaTraceability {
    
    enum TransferStatus {
        NONE,
        PENDING_ACCEPTANCE,
        ACCEPTED,
        REJECTED
    }

    struct RecordProof {
        string recordType; // e.g., "CREATION", "COLLECTION", "LABORATORY"
        bytes32 recordHash; // Canonical SHA-256 hash of the record data
        address storedBy;
        uint256 timestamp;
        uint256 blockNumber;
    }

    struct Batch {
        string batchId;
        address creator;
        address currentOwner;
        address pendingOwner;
        TransferStatus transferStatus;
        uint256 createdAt;
        uint256 lastUpdatedAt;
        bool exists;
    }

    // Storage mappings
    mapping(string => Batch) private batches;
    mapping(string => RecordProof[]) private batchRecordProofs;
    mapping(string => address[]) private batchOwnershipHistory;
    string[] private allBatchIds;

    // Events
    event BatchCreated(
        string indexed batchId,
        address indexed creator,
        uint256 timestamp
    );

    event TransferInitiated(
        string indexed batchId,
        address indexed from,
        address indexed to,
        uint256 timestamp
    );

    event TransferAccepted(
        string indexed batchId,
        address indexed previousOwner,
        address indexed newOwner,
        uint256 timestamp
    );

    event TransferRejected(
        string indexed batchId,
        address indexed rejectedBy,
        uint256 timestamp
    );

    event RecordHashStored(
        string indexed batchId,
        address indexed storedBy,
        string recordType,
        bytes32 recordHash,
        uint256 timestamp
    );

    // Modifiers
    modifier batchExists(string memory _batchId) {
        require(batches[_batchId].exists, "Traceability: Batch does not exist");
        _;
    }

    modifier onlyCurrentOwner(string memory _batchId) {
        require(batches[_batchId].exists, "Traceability: Batch does not exist");
        require(batches[_batchId].currentOwner == msg.sender, "Traceability: Only current owner can perform this action");
        _;
    }

    modifier onlyPendingOwner(string memory _batchId) {
        require(batches[_batchId].exists, "Traceability: Batch does not exist");
        require(batches[_batchId].pendingOwner == msg.sender, "Traceability: Only pending owner can accept or reject this transfer");
        require(batches[_batchId].transferStatus == TransferStatus.PENDING_ACCEPTANCE, "Traceability: No transfer pending acceptance");
        _;
    }

    /**
     * @notice Register a new botanical batch on the blockchain
     * @param _batchId Unique batch identifier (e.g., BTC-2026-1234 or ASH-001)
     */
    function createBatch(string memory _batchId) external {
        require(bytes(_batchId).length > 0, "Traceability: Batch ID cannot be empty");
        require(!batches[_batchId].exists, "Traceability: Batch ID already exists");

        Batch storage newBatch = batches[_batchId];
        newBatch.batchId = _batchId;
        newBatch.creator = msg.sender;
        newBatch.currentOwner = msg.sender;
        newBatch.pendingOwner = address(0);
        newBatch.transferStatus = TransferStatus.NONE;
        newBatch.createdAt = block.timestamp;
        newBatch.lastUpdatedAt = block.timestamp;
        newBatch.exists = true;

        batchOwnershipHistory[_batchId].push(msg.sender);
        allBatchIds.push(_batchId);

        emit BatchCreated(_batchId, msg.sender, block.timestamp);
    }

    /**
     * @notice Initiate custody transfer of a batch to a recipient wallet
     * @param _batchId Batch identifier
     * @param _receiver Wallet address of the recipient (Collection Center or Laboratory)
     */
    function transferBatch(string memory _batchId, address _receiver) external onlyCurrentOwner(_batchId) {
        require(_receiver != address(0), "Traceability: Invalid receiver address");
        require(_receiver != msg.sender, "Traceability: Cannot transfer batch to yourself");

        Batch storage batch = batches[_batchId];
        batch.pendingOwner = _receiver;
        batch.transferStatus = TransferStatus.PENDING_ACCEPTANCE;
        batch.lastUpdatedAt = block.timestamp;

        emit TransferInitiated(_batchId, msg.sender, _receiver, block.timestamp);
    }

    /**
     * @notice Accept incoming custody transfer. Only the pending owner can call this.
     * @param _batchId Batch identifier
     */
    function acceptTransfer(string memory _batchId) external onlyPendingOwner(_batchId) {
        Batch storage batch = batches[_batchId];
        address previousOwner = batch.currentOwner;

        batch.currentOwner = msg.sender;
        batch.pendingOwner = address(0);
        batch.transferStatus = TransferStatus.ACCEPTED;
        batch.lastUpdatedAt = block.timestamp;

        batchOwnershipHistory[_batchId].push(msg.sender);

        emit TransferAccepted(_batchId, previousOwner, msg.sender, block.timestamp);
    }

    /**
     * @notice Reject incoming custody transfer. Only the pending owner can call this.
     * @param _batchId Batch identifier
     */
    function rejectTransfer(string memory _batchId) external onlyPendingOwner(_batchId) {
        Batch storage batch = batches[_batchId];

        batch.pendingOwner = address(0);
        batch.transferStatus = TransferStatus.REJECTED;
        batch.lastUpdatedAt = block.timestamp;

        emit TransferRejected(_batchId, msg.sender, block.timestamp);
    }

    /**
     * @notice Cancel pending transfer. Only current owner can cancel if recipient hasn't accepted yet.
     * @param _batchId Batch identifier
     */
    function cancelTransfer(string memory _batchId) external onlyCurrentOwner(_batchId) {
        Batch storage batch = batches[_batchId];
        require(batch.transferStatus == TransferStatus.PENDING_ACCEPTANCE, "Traceability: No transfer pending");

        batch.pendingOwner = address(0);
        batch.transferStatus = TransferStatus.NONE;
        batch.lastUpdatedAt = block.timestamp;
    }

    /**
     * @notice Store a cryptographic SHA-256 record hash for a batch (e.g. Collection intake, Lab CoA test)
     * @param _batchId Batch identifier
     * @param _recordType Type of record (e.g. "CREATION", "COLLECTION", "LABORATORY")
     * @param _recordHash 32-byte canonical SHA-256 hash of the off-chain record
     */
    function storeRecordHash(
        string memory _batchId,
        string memory _recordType,
        bytes32 _recordHash
    ) external onlyCurrentOwner(_batchId) {
        require(_recordHash != bytes32(0), "Traceability: Record hash cannot be zero");

        batchRecordProofs[_batchId].push(RecordProof({
            recordType: _recordType,
            recordHash: _recordHash,
            storedBy: msg.sender,
            timestamp: block.timestamp,
            blockNumber: block.number
        }));

        batches[_batchId].lastUpdatedAt = block.timestamp;

        emit RecordHashStored(_batchId, msg.sender, _recordType, _recordHash, block.timestamp);
    }

    /**
     * @notice Get current batch status and owners
     * @param _batchId Batch identifier
     */
    function getBatch(string memory _batchId) external view returns (
        string memory batchId,
        address creator,
        address currentOwner,
        address pendingOwner,
        TransferStatus transferStatus,
        uint256 createdAt,
        uint256 lastUpdatedAt,
        bool exists
    ) {
        Batch memory b = batches[_batchId];
        return (
            b.batchId,
            b.creator,
            b.currentOwner,
            b.pendingOwner,
            b.transferStatus,
            b.createdAt,
            b.lastUpdatedAt,
            b.exists
        );
    }

    /**
     * @notice Get all cryptographic record proofs stored for a batch
     * @param _batchId Batch identifier
     */
    function getRecordProofs(string memory _batchId) external view batchExists(_batchId) returns (RecordProof[] memory) {
        return batchRecordProofs[_batchId];
    }

    /**
     * @notice Get the chronological ownership history of a batch
     * @param _batchId Batch identifier
     */
    function getOwnershipHistory(string memory _batchId) external view batchExists(_batchId) returns (address[] memory) {
        return batchOwnershipHistory[_batchId];
    }

    /**
     * @notice Check if a specific SHA-256 hash is recorded on-chain for a batch
     * @param _batchId Batch identifier
     * @param _recordHash SHA-256 hash to verify
     */
    function verifyRecordHash(string memory _batchId, bytes32 _recordHash) external view returns (bool, uint256, address) {
        if (!batches[_batchId].exists) {
            return (false, 0, address(0));
        }

        RecordProof[] memory proofs = batchRecordProofs[_batchId];
        for (uint256 i = 0; i < proofs.length; i++) {
            if (proofs[i].recordHash == _recordHash) {
                return (true, proofs[i].timestamp, proofs[i].storedBy);
            }
        }
        return (false, 0, address(0));
    }

    /**
     * @notice Total registered batches count
     */
    function getTotalBatchesCount() external view returns (uint256) {
        return allBatchIds.length;
    }
}
