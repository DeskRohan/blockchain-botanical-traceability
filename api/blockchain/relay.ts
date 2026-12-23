import { ethers } from 'ethers';

const RELAY_ABI = [
  'function createBatch(string _batchId) external',
  'function transferBatch(string _batchId, address _receiver) external',
  'function acceptTransfer(string _batchId) external',
  'function rejectTransfer(string _batchId) external',
  'function storeRecordHash(string _batchId, string _recordType, bytes32 _recordHash) external',
  'function getBatch(string _batchId) external view returns (string batchId, address creator, address currentOwner, address pendingOwner, uint8 transferStatus, uint256 createdAt, uint256 lastUpdatedAt, bool exists)',
];

const ALLOWED_RELAY_METHODS = new Set([
  'createBatch',
  'transferBatch',
  'acceptTransfer',
  'rejectTransfer',
  'storeRecordHash',
]);

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const privateKey = process.env.RELAYER_PRIVATE_KEY;
    if (!privateKey) {
      return res.status(503).json({
        error: 'Backend relayer not configured (RELAYER_PRIVATE_KEY missing).',
      });
    }

    const { method, args } = (req.body || {}) as { method?: string; args?: any[] };
    if (!method || !ALLOWED_RELAY_METHODS.has(method) || !Array.isArray(args)) {
      return res.status(400).json({ error: 'Invalid relayer method or arguments.' });
    }

    const rpcUrl =
      process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
    const contractAddress =
      process.env.VITE_CONTRACT_ADDRESS || '0x712b26955d9b4e38a184ff5f04a37a9d6e42b234';

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(
      contractAddress,
      RELAY_ABI,
      wallet
    );

    if (method === 'storeRecordHash' && args[0]) {
      try {
        const batchInfo = await contract.getBatch(args[0]);
        if (!batchInfo.exists) {
          const createTx = await contract.createBatch(args[0]);
          await createTx.wait(1);
        }
      } catch {
        // Proceed to storeRecordHash
      }
    }

    const tx = await contract[method](...args);
    const receipt = await tx.wait(1);

    return res.status(200).json({
      txHash: tx.hash,
      blockNumber: receipt?.blockNumber ?? null,
      relayerAddress: wallet.address,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Relayer transaction failed.' });
  }
}
