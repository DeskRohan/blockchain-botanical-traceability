/**
 * ABI definition for AshwagandhaTraceability Solidity contract
 * Used with ethers.js for interacting with the contract on Ethereum Sepolia Testnet
 */

export const ASHWAGANDHA_TRACEABILITY_ABI = [
  // Read Functions
  "function getBatch(string memory _batchId) external view returns (string memory batchId, address creator, address currentOwner, address pendingOwner, uint8 transferStatus, uint256 createdAt, uint256 lastUpdatedAt, bool exists)",
  "function getRecordProofs(string memory _batchId) external view returns (tuple(string recordType, bytes32 recordHash, address storedBy, uint256 timestamp, uint256 blockNumber)[])",
  "function getOwnershipHistory(string memory _batchId) external view returns (address[] memory)",
  "function verifyRecordHash(string memory _batchId, bytes32 _recordHash) external view returns (bool matched, uint256 timestamp, address storedBy)",
  "function getTotalBatchesCount() external view returns (uint256)",

  // Write Functions
  "function createBatch(string memory _batchId) external",
  "function transferBatch(string memory _batchId, address _receiver) external",
  "function acceptTransfer(string memory _batchId) external",
  "function rejectTransfer(string memory _batchId) external",
  "function cancelTransfer(string memory _batchId) external",
  "function storeRecordHash(string memory _batchId, string memory _recordType, bytes32 _recordHash) external",

  // Events
  "event BatchCreated(string indexed batchId, address indexed creator, uint256 timestamp)",
  "event TransferInitiated(string indexed batchId, address indexed from, address indexed to, uint256 timestamp)",
  "event TransferAccepted(string indexed batchId, address indexed previousOwner, address indexed newOwner, uint256 timestamp)",
  "event TransferRejected(string indexed batchId, address indexed rejectedBy, uint256 timestamp)",
  "event RecordHashStored(string indexed batchId, address indexed storedBy, string recordType, bytes32 recordHash, uint256 timestamp)"
];

// Full JSON ABI format for maximum compatibility with all ethers / web3 tools
export const ASHWAGANDHA_TRACEABILITY_JSON_ABI = [
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "string", "name": "batchId", "type": "string" },
      { "indexed": true, "internalType": "address", "name": "creator", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
    ],
    "name": "BatchCreated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "string", "name": "batchId", "type": "string" },
      { "indexed": true, "internalType": "address", "name": "from", "type": "address" },
      { "indexed": true, "internalType": "address", "name": "to", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
    ],
    "name": "TransferInitiated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "string", "name": "batchId", "type": "string" },
      { "indexed": true, "internalType": "address", "name": "previousOwner", "type": "address" },
      { "indexed": true, "internalType": "address", "name": "newOwner", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
    ],
    "name": "TransferAccepted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "string", "name": "batchId", "type": "string" },
      { "indexed": true, "internalType": "address", "name": "rejectedBy", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
    ],
    "name": "TransferRejected",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "string", "name": "batchId", "type": "string" },
      { "indexed": true, "internalType": "address", "name": "storedBy", "type": "address" },
      { "indexed": false, "internalType": "string", "name": "recordType", "type": "string" },
      { "indexed": false, "internalType": "bytes32", "name": "recordHash", "type": "bytes32" },
      { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
    ],
    "name": "RecordHashStored",
    "type": "event"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "createBatch",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "_batchId", "type": "string" },
      { "internalType": "address", "name": "_receiver", "type": "address" }
    ],
    "name": "transferBatch",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "acceptTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "rejectTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "cancelTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "_batchId", "type": "string" },
      { "internalType": "string", "name": "_recordType", "type": "string" },
      { "internalType": "bytes32", "name": "_recordHash", "type": "bytes32" }
    ],
    "name": "storeRecordHash",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "getBatch",
    "outputs": [
      { "internalType": "string", "name": "batchId", "type": "string" },
      { "internalType": "address", "name": "creator", "type": "address" },
      { "internalType": "address", "name": "currentOwner", "type": "address" },
      { "internalType": "address", "name": "pendingOwner", "type": "address" },
      { "internalType": "uint8", "name": "transferStatus", "type": "uint8" },
      { "internalType": "uint256", "name": "createdAt", "type": "uint256" },
      { "internalType": "uint256", "name": "lastUpdatedAt", "type": "uint256" },
      { "internalType": "bool", "name": "exists", "type": "bool" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "getRecordProofs",
    "outputs": [
      {
        "components": [
          { "internalType": "string", "name": "recordType", "type": "string" },
          { "internalType": "bytes32", "name": "recordHash", "type": "bytes32" },
          { "internalType": "address", "name": "storedBy", "type": "address" },
          { "internalType": "uint256", "name": "timestamp", "type": "uint256" },
          { "internalType": "uint256", "name": "blockNumber", "type": "uint256" }
        ],
        "internalType": "struct AshwagandhaTraceability.RecordProof[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "_batchId", "type": "string" }],
    "name": "getOwnershipHistory",
    "outputs": [{ "internalType": "address[]", "name": "", "type": "address[]" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "_batchId", "type": "string" },
      { "internalType": "bytes32", "name": "_recordHash", "type": "bytes32" }
    ],
    "name": "verifyRecordHash",
    "outputs": [
      { "internalType": "bool", "name": "matched", "type": "bool" },
      { "internalType": "uint256", "name": "timestamp", "type": "uint256" },
      { "internalType": "address", "name": "storedBy", "type": "address" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTotalBatchesCount",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  }
];
