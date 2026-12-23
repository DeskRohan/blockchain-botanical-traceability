import { ethers } from 'ethers';
import { blockchainService } from './blockchainService.js';
import { computeCanonicalSha256 } from './cryptoUtils.js';
import { ASHWAGANDHA_TRACEABILITY_JSON_ABI } from '../config/contractAbi.js';
import {
  SEPOLIA_CONFIG,
  getContractAddress,
  getExplorerTxUrl,
  getExplorerAddressUrl,
  normalizeAddress,
} from '../config/blockchain.js';
import { apiService } from './api.js';
import { HerbBatch } from '../types/index.js';

export type TxLifecycleStatus = 'Confirmed' | 'Pending' | 'Failed';

export interface ExplorerTransaction {
  txHash: string;
  batchId: string;
  operation: string;
  initiatedBy: string;
  initiatedByRole?: string;
  status: TxLifecycleStatus;
  blockNumber: number | null;
  timestamp: number | null; // unix seconds
  from: string;
  to: string;
  gasUsed?: string;
  gasPrice?: string;
  nonce?: number;
  networkName: string;
  decodedEvents: {
    name: string;
    args: Record<string, string>;
  }[];
  source: 'on-chain' | 'application';
}

export interface NetworkOverview {
  networkName: string;
  chainId: number;
  connected: boolean;
  contractAddress: string;
  latestBlockNumber: number | null;
  totalTracked: number;
  confirmedCount: number;
  pendingCount: number;
  failedCount: number;
  error?: string;
}

export interface TimelineStage {
  stage: 'Farmer' | 'Collection Center' | 'Laboratory' | 'Manufacturer';
  role: string;
  stakeholderName: string;
  batchId: string;
  operation: string;
  timestamp: number | null;
  txHash: string | null;
  blockNumber: number | null;
  status: TxLifecycleStatus | 'No Blockchain Tx';
  explorerUrl: string | null;
}

export type VerificationState = 'Verified' | 'Tampered' | 'Not Found' | 'Verification Failed';

export interface BatchVerificationResult {
  state: VerificationState;
  batchId: string;
  calculatedHash: string | null;
  anchoredHash: string | null;
  canonicalJson?: string;
  message: string;
  checkedFields: string[];
  txHash?: string;
  blockNumber?: number;
}

const OPERATION_LABELS: Record<string, string> = {
  BatchCreated: 'Herb Batch Registration',
  TransferInitiated: 'Ownership Transfer Request',
  TransferAccepted: 'Ownership Transfer Acceptance',
  TransferRejected: 'Ownership Transfer Rejection',
  RecordHashStored: 'Quality / Lab / Manufacturing Record',
  HARVEST: 'Herb Batch Registration',
  COLLECTION: 'Collection Center Intake',
  LAB_TEST: 'Laboratory Verification',
  MANUFACTURING: 'Manufacturing Record',
};

function getContractInterface(): ethers.Interface {
  return new ethers.Interface(ASHWAGANDHA_TRACEABILITY_JSON_ABI);
}

/**
 * Fetch live network overview and block number from the configured provider.
 */
export async function fetchNetworkOverview(
  trackedTxs: ExplorerTransaction[]
): Promise<NetworkOverview> {
  const contractAddress = getContractAddress();
  try {
    const provider = blockchainService.getReadProvider();
    const [network, latestBlockNumber] = await Promise.all([
      provider.getNetwork(),
      provider.getBlockNumber(),
    ]);

    const confirmedCount = trackedTxs.filter((t) => t.status === 'Confirmed').length;
    const pendingCount = trackedTxs.filter((t) => t.status === 'Pending').length;
    const failedCount = trackedTxs.filter((t) => t.status === 'Failed').length;

    return {
      networkName:
        Number(network.chainId) === SEPOLIA_CONFIG.chainId
          ? SEPOLIA_CONFIG.chainName
          : network.name || `Chain ${network.chainId}`,
      chainId: Number(network.chainId),
      connected: true,
      contractAddress,
      latestBlockNumber,
      totalTracked: trackedTxs.length,
      confirmedCount,
      pendingCount,
      failedCount,
    };
  } catch (err: any) {
    return {
      networkName: SEPOLIA_CONFIG.chainName,
      chainId: SEPOLIA_CONFIG.chainId,
      connected: false,
      contractAddress,
      latestBlockNumber: null,
      totalTracked: trackedTxs.length,
      confirmedCount: trackedTxs.filter((t) => t.status === 'Confirmed').length,
      pendingCount: trackedTxs.filter((t) => t.status === 'Pending').length,
      failedCount: trackedTxs.filter((t) => t.status === 'Failed').length,
      error: err?.message || 'Unable to connect to blockchain RPC provider.',
    };
  }
}

/**
 * Collect application-tracked transaction hashes from existing batches & records,
 * then validate each against actual blockchain receipts.
 */
export async function fetchTrackedTransactions(): Promise<ExplorerTransaction[]> {
  const provider = blockchainService.getReadProvider();
  const contractAddress = getContractAddress();
  const iface = getContractInterface();

  let batches: HerbBatch[] = [];
  try {
    const res = await apiService.getAllBatches();
    batches = Array.isArray(res) ? res : (res as any)?.batches || [];
  } catch {
    batches = [];
  }

  // Collect unique txHashes with their application context
  const txContextMap = new Map<
    string,
    { batchId: string; operation: string; initiatedBy: string; initiatedByRole?: string }
  >();

  for (const b of batches) {
    if (b.creationTxHash) {
      txContextMap.set(b.creationTxHash, {
        batchId: b.batchId,
        operation: 'Herb Batch Registration',
        initiatedBy: b.collectorName || b.collectorId || 'Farmer',
        initiatedByRole: b.collectorRole || 'Farmer',
      });
    }
    if (b.transfers) {
      for (const t of b.transfers) {
        if (t.txHash) {
          txContextMap.set(t.txHash, {
            batchId: b.batchId,
            operation:
              t.status === 'ACCEPTED'
                ? 'Ownership Transfer Acceptance'
                : 'Ownership Transfer Request',
            initiatedBy: t.fromName || t.toName || 'Stakeholder',
            initiatedByRole: t.fromRole || t.toRole,
          });
        }
      }
    }
    if (b.recordHashes) {
      for (const rh of b.recordHashes) {
        if (rh.txHash) {
          txContextMap.set(rh.txHash, {
            batchId: b.batchId,
            operation: OPERATION_LABELS[rh.recordType] || rh.recordType,
            initiatedBy: b.currentOwnerName || b.collectorName || 'Stakeholder',
          });
        }
      }
    }
  }

  const results: ExplorerTransaction[] = [];

  // Validate each txHash against the actual blockchain
  const entries = Array.from(txContextMap.entries());
  await Promise.all(
    entries.map(async ([txHash, ctx]) => {
      try {
        const [tx, receipt] = await Promise.all([
          provider.getTransaction(txHash).catch(() => null),
          provider.getTransactionReceipt(txHash).catch(() => null),
        ]);

        let status: TxLifecycleStatus = 'Pending';
        let blockNumber: number | null = null;
        let timestamp: number | null = null;
        let gasUsed: string | undefined;

        if (receipt) {
          status = receipt.status === 1 ? 'Confirmed' : 'Failed';
          blockNumber = receipt.blockNumber;
          gasUsed = receipt.gasUsed?.toString();
          try {
            const block = await provider.getBlock(receipt.blockNumber);
            timestamp = block ? Number(block.timestamp) : null;
          } catch {
            timestamp = null;
          }
        }

        const decodedEvents: { name: string; args: Record<string, string> }[] = [];
        if (receipt?.logs) {
          for (const log of receipt.logs) {
            try {
              const parsed = iface.parseLog({
                topics: log.topics as string[],
                data: log.data,
              });
              if (parsed) {
                const argsObj: Record<string, string> = {};
                parsed.fragment.inputs.forEach((input, idx) => {
                  argsObj[input.name || `arg${idx}`] = String(parsed.args[idx]);
                });
                decodedEvents.push({
                  name: parsed.name,
                  args: argsObj,
                });
              }
            } catch {
              // Log from another contract or unparsed
            }
          }
        }

        results.push({
          txHash,
          batchId: ctx.batchId,
          operation:
            decodedEvents[0]?.name && OPERATION_LABELS[decodedEvents[0].name]
              ? OPERATION_LABELS[decodedEvents[0].name]
              : ctx.operation,
          initiatedBy: ctx.initiatedBy,
          initiatedByRole: ctx.initiatedByRole,
          status,
          blockNumber,
          timestamp,
          from: tx?.from ? normalizeAddress(tx.from) : 'Unknown',
          to: tx?.to ? normalizeAddress(tx.to) : contractAddress,
          gasUsed,
          gasPrice: tx?.gasPrice ? ethers.formatUnits(tx.gasPrice, 'gwei') + ' Gwei' : undefined,
          nonce: tx?.nonce,
          networkName: SEPOLIA_CONFIG.chainName,
          decodedEvents,
          source: 'application',
        });
      } catch {
        results.push({
          txHash,
          batchId: ctx.batchId,
          operation: ctx.operation,
          initiatedBy: ctx.initiatedBy,
          initiatedByRole: ctx.initiatedByRole,
          status: 'Pending',
          blockNumber: null,
          timestamp: null,
          from: 'Unknown',
          to: contractAddress,
          networkName: SEPOLIA_CONFIG.chainName,
          decodedEvents: [],
          source: 'application',
        });
      }
    })
  );

  // Sort newest first
  results.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  return results;
}

/**
 * Build chronological supply-chain timeline for a specific batch.
 */
export async function buildBatchTimeline(batchId: string): Promise<TimelineStage[]> {
  let batch: HerbBatch | null = null;
  try {
    const res = await apiService.getAllBatches();
    const list: HerbBatch[] = Array.isArray(res) ? res : (res as any)?.batches || [];
    batch = list.find((b) => b.batchId.toLowerCase() === batchId.trim().toLowerCase()) || null;
  } catch {
    batch = null;
  }

  if (!batch) return [];

  const provider = blockchainService.getReadProvider();

  const resolveStage = async (
    stage: TimelineStage['stage'],
    role: string,
    stakeholderName: string,
    operation: string,
    txHash?: string
  ): Promise<TimelineStage> => {
    if (!txHash) {
      return {
        stage,
        role,
        stakeholderName,
        batchId: batch!.batchId,
        operation,
        timestamp: null,
        txHash: null,
        blockNumber: null,
        status: 'No Blockchain Tx',
        explorerUrl: null,
      };
    }

    try {
      const receipt = await provider.getTransactionReceipt(txHash).catch(() => null);
      if (!receipt) {
        return {
          stage,
          role,
          stakeholderName,
          batchId: batch!.batchId,
          operation,
          timestamp: null,
          txHash,
          blockNumber: null,
          status: 'Pending',
          explorerUrl: getExplorerTxUrl(txHash),
        };
      }
      const block = await provider.getBlock(receipt.blockNumber).catch(() => null);
      return {
        stage,
        role,
        stakeholderName,
        batchId: batch!.batchId,
        operation,
        timestamp: block ? Number(block.timestamp) : null,
        txHash,
        blockNumber: receipt.blockNumber,
        status: receipt.status === 1 ? 'Confirmed' : 'Failed',
        explorerUrl: getExplorerTxUrl(txHash),
      };
    } catch {
      return {
        stage,
        role,
        stakeholderName,
        batchId: batch!.batchId,
        operation,
        timestamp: null,
        txHash,
        blockNumber: null,
        status: 'Pending',
        explorerUrl: getExplorerTxUrl(txHash),
      };
    }
  };

  const collectionHash = batch.recordHashes?.find((r) => r.recordType === 'COLLECTION')?.txHash;
  const labHash = batch.recordHashes?.find((r) => r.recordType === 'LAB_TEST')?.txHash;
  const mfgHash = batch.recordHashes?.find((r) => r.recordType === 'MANUFACTURING')?.txHash;

  return Promise.all([
    resolveStage(
      'Farmer',
      'Farmer / Wild Collector',
      batch.collectorName || batch.collectorId || 'Farmer',
      'Herb Batch Registration',
      batch.creationTxHash
    ),
    resolveStage(
      'Collection Center',
      'Collection Center',
      batch.currentOwnerName || 'Collection Center',
      'Ownership Transfer & Intake',
      collectionHash
    ),
    resolveStage(
      'Laboratory',
      'Laboratory',
      batch.labRecord?.labName || 'Laboratory',
      'Quality & Lab Verification',
      labHash
    ),
    resolveStage(
      'Manufacturer',
      'Manufacturer',
      'Manufacturer',
      'Manufacturing Record',
      mfgHash
    ),
  ]);
}

/**
 * Read-only verification of a batch's off-chain record against its blockchain-anchored hash.
 */
export async function verifyBatchOnBlockchain(batch: HerbBatch): Promise<BatchVerificationResult> {
  const checkedFields = [
    'batchId',
    'herbName',
    'species',
    'quantityKg',
    'collectionDate',
    'collectorId',
  ];

  const payload: Record<string, any> = {
    batchId: batch.batchId,
    herbName: batch.herbName,
    species: batch.species,
    quantityKg: batch.quantityKg,
    collectionDate: batch.collectionDate,
    collectorId: batch.collectorId,
  };

  try {
    const { hash: calculatedHash, canonicalJson } = await computeCanonicalSha256(payload);

    // Query on-chain records via existing blockchainService or contract
    const provider = blockchainService.getReadProvider();
    const contract = new ethers.Contract(
      getContractAddress(),
      ASHWAGANDHA_TRACEABILITY_JSON_ABI,
      provider
    );

    let anchoredHash: string | null = null;
    try {
      const proofs = await contract.getRecordProofs(batch.batchId);
      if (Array.isArray(proofs) && proofs.length > 0) {
        anchoredHash = proofs[0].recordHash;
      }
    } catch {
      // Fallback to stored hash if contract call not available
      anchoredHash = batch.recordHashes?.[0]?.recordHash || null;
    }

    if (!anchoredHash) {
      return {
        state: 'Not Found',
        batchId: batch.batchId,
        calculatedHash,
        anchoredHash: null,
        canonicalJson,
        message: 'No blockchain-anchored hash found for this batch.',
        checkedFields,
        txHash: batch.creationTxHash,
      };
    }

    const matches = calculatedHash.toLowerCase() === anchoredHash.toLowerCase();
    return {
      state: matches ? 'Verified' : 'Tampered',
      batchId: batch.batchId,
      calculatedHash,
      anchoredHash,
      canonicalJson,
      message: matches
        ? 'Protected batch fields match the blockchain-anchored SHA-256 hash.'
        : 'Hash mismatch detected! Off-chain protected fields differ from the blockchain-anchored hash.',
      checkedFields,
      txHash: batch.creationTxHash,
    };
  } catch (err: any) {
    return {
      state: 'Verification Failed',
      batchId: batch.batchId,
      calculatedHash: null,
      anchoredHash: null,
      message: err?.message || 'Unable to complete blockchain verification due to RPC or data error.',
      checkedFields,
    };
  }
}

export { getExplorerTxUrl, getExplorerAddressUrl, getContractAddress };
