import { ethers } from 'ethers';
import EthereumProvider from '@walletconnect/ethereum-provider';
import { ASHWAGANDHA_TRACEABILITY_JSON_ABI } from '../config/contractAbi.js';
import { SEPOLIA_CONFIG, getContractAddress, setContractAddress, normalizeAddress } from '../config/blockchain.js';

export interface BlockchainTxStatus {
  step: 'IDLE' | 'PROMPTING_METAMASK' | 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'FAILED';
  txHash?: string;
  blockNumber?: number;
  errorMessage?: string;
}

export interface OnChainBatchInfo {
  batchId: string;
  creator: string;
  currentOwner: string;
  pendingOwner: string;
  transferStatus: number; // 0: NONE, 1: PENDING_ACCEPTANCE, 2: ACCEPTED, 3: REJECTED
  createdAt: number;
  lastUpdatedAt: number;
  exists: boolean;
}

export interface OnChainRecordProof {
  recordType: string;
  recordHash: string;
  storedBy: string;
  timestamp: number;
  blockNumber: number;
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

class BlockchainService {
  private fallbackProvider: ethers.JsonRpcProvider | null = null;
  private wcProvider: any = null;

  constructor() {
    this.initFallbackProvider();
  }

  private getWalletConnectProjectId(): string {
    const envId = (import.meta as any).env?.VITE_WALLETCONNECT_PROJECT_ID;
    if (envId && String(envId).trim()) return String(envId).trim();
    try {
      const saved = localStorage.getItem('farmsgo_wc_project_id');
      if (saved && saved.trim()) return saved.trim();
    } catch {}
    return '';
  }

  private async getOrInitWalletConnect(): Promise<any> {
    if (this.wcProvider) return this.wcProvider;
    const projectId = this.getWalletConnectProjectId();
    if (!projectId) {
      throw new Error(
        'WalletConnect Project ID not configured. Add VITE_WALLETCONNECT_PROJECT_ID in .env (free from cloud.reown.com).'
      );
    }
    this.wcProvider = await EthereumProvider.init({
      projectId,
      chains: [SEPOLIA_CONFIG.chainId],
      showQrModal: true,
      rpcMap: {
        [SEPOLIA_CONFIG.chainId]: SEPOLIA_CONFIG.rpcUrls[0],
      },
      metadata: {
        name: 'FarmsGo',
        description: 'Blockchain-Based Herbal Supply Chain Traceability',
        url: typeof window !== 'undefined' ? window.location.origin : 'https://farmsgo.in',
        icons: [],
      },
    });
    return this.wcProvider;
  }

  private initFallbackProvider(): ethers.JsonRpcProvider {
    if (!this.fallbackProvider) {
      // Pick first responsive public Sepolia RPC endpoint
      this.fallbackProvider = new ethers.JsonRpcProvider(SEPOLIA_CONFIG.rpcUrls[0]);
    }
    return this.fallbackProvider;
  }

  /**
   * Check if MetaMask or WalletConnect provider is available
   */
  public isMetaMaskInstalled(): boolean {
    return (typeof window !== 'undefined' && Boolean(window.ethereum)) || Boolean(this.wcProvider);
  }

  /**
   * Get Web3 BrowserProvider connected to MetaMask or WalletConnect
   */
  public getBrowserProvider(): ethers.BrowserProvider | null {
    if (typeof window !== 'undefined' && window.ethereum) {
      return new ethers.BrowserProvider(window.ethereum);
    }
    if (this.wcProvider) {
      return new ethers.BrowserProvider(this.wcProvider);
    }
    return null;
  }

  /**
   * Get either MetaMask Provider or Free Sepolia Public RPC provider for read-only queries
   */
  public getReadProvider(): ethers.Provider {
    const browserProvider = this.getBrowserProvider();
    if (browserProvider) {
      return browserProvider;
    }
    return this.initFallbackProvider();
  }

  /**
   * Connect MetaMask (browser) or WalletConnect (mobile app / PWA) and return active address
   */
  public async connectWallet(): Promise<string> {
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: 'eth_requestAccounts',
        });

        if (!accounts || accounts.length === 0) {
          throw new Error('No accounts authorized in MetaMask.');
        }

        await this.ensureSepoliaNetwork();
        return normalizeAddress(accounts[0]);
      } catch (err: any) {
        if (err.code === 4001) {
          throw new Error('MetaMask connection request was rejected by user.');
        }
        throw new Error(err.message || 'Failed to connect MetaMask wallet.');
      }
    }

    // Mobile PWA / APK fallback via WalletConnect v2
    const wc = await this.getOrInitWalletConnect();
    await wc.connect();
    const accounts: string[] = wc.accounts || (await wc.request({ method: 'eth_accounts' }));
    if (!accounts || accounts.length === 0) {
      throw new Error('No accounts authorized via WalletConnect.');
    }
    return normalizeAddress(accounts[0]);
  }

  /**
   * Get the currently selected account without prompting
   */
  public async getConnectedAccount(): Promise<string | null> {
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        return accounts && accounts.length > 0 ? normalizeAddress(accounts[0]) : null;
      } catch {
        return null;
      }
    }
    if (this.wcProvider?.accounts?.length > 0) {
      return normalizeAddress(this.wcProvider.accounts[0]);
    }
    return null;
  }

  /**
   * Ensure the connected wallet is on Ethereum Sepolia Testnet (Chain ID 11155111)
   */
  public async ensureSepoliaNetwork(): Promise<boolean> {
    if (!this.isMetaMaskInstalled()) return false;

    try {
      const currentChainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (currentChainId === SEPOLIA_CONFIG.chainIdHex || parseInt(currentChainId, 16) === SEPOLIA_CONFIG.chainId) {
        return true;
      }

      // Try switching network
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: SEPOLIA_CONFIG.chainIdHex }],
        });
        return true;
      } catch (switchError: any) {
        // Error code 4902 means the chain has not been added to MetaMask
        if (switchError.code === 4902 || switchError.data?.originalError?.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: SEPOLIA_CONFIG.chainIdHex,
                chainName: SEPOLIA_CONFIG.chainName,
                nativeCurrency: SEPOLIA_CONFIG.nativeCurrency,
                rpcUrls: SEPOLIA_CONFIG.rpcUrls,
                blockExplorerUrls: SEPOLIA_CONFIG.blockExplorerUrls,
              },
            ],
          });
          return true;
        }
        throw switchError;
      }
    } catch (err: any) {
      console.warn('Network switch warning:', err);
      throw new Error('Please switch MetaMask network to Ethereum Sepolia Testnet.');
    }
  }

  /**
   * Get balance of native Sepolia ETH for a wallet
   */
  public async getSepoliaBalance(address: string): Promise<string> {
    try {
      const normalized = normalizeAddress(address);
      const provider = this.getReadProvider();
      const balanceBigInt = await provider.getBalance(normalized);
      return ethers.formatEther(balanceBigInt);
    } catch (e) {
      console.warn('getBalance error:', e);
      return '0.00';
    }
  }

  /**
   * Get an instance of the AshwagandhaTraceability smart contract
   */
  public async getContract(withSigner: boolean = false): Promise<ethers.Contract> {
    const rawContractAddress = getContractAddress();
    const contractAddress = normalizeAddress(rawContractAddress);
    if (!contractAddress || !contractAddress.startsWith('0x') || contractAddress.length !== 42) {
      throw new Error('No valid Sepolia smart contract address configured.');
    }

    if (withSigner) {
      const browserProvider = this.getBrowserProvider();
      if (!browserProvider) {
        throw new Error('MetaMask is required to sign transactions.');
      }
      await this.ensureSepoliaNetwork();
      const signer = await browserProvider.getSigner();
      return new ethers.Contract(contractAddress, ASHWAGANDHA_TRACEABILITY_JSON_ABI, signer);
    } else {
      const readProvider = this.getReadProvider();
      return new ethers.Contract(contractAddress, ASHWAGANDHA_TRACEABILITY_JSON_ABI, readProvider);
    }
  }

  private async tryBackendRelay(
    method: string,
    args: any[],
    onProgress?: (status: BlockchainTxStatus) => void
  ): Promise<{ txHash: string; blockNumber: number } | null> {
    try {
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      const apiBase =
        (import.meta as any).env?.VITE_API_URL || (isLocalhost ? 'http://localhost:5000' : '');
      onProgress?.({ step: 'PENDING_CONFIRMATION' });
      const res = await fetch(`${apiBase}/api/blockchain/relay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, args }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.txHash) {
        const result = { txHash: data.txHash, blockNumber: data.blockNumber || 0 };
        onProgress?.({ step: 'CONFIRMED', txHash: result.txHash, blockNumber: result.blockNumber });
        return result;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * 1. Register a new batch on the Sepolia smart contract
   */
  public async createBatchOnChain(
    batchId: string,
    onProgress?: (status: BlockchainTxStatus) => void
  ): Promise<{ txHash: string; blockNumber: number }> {
    const relayed = await this.tryBackendRelay('createBatch', [batchId], onProgress);
    if (relayed) return relayed;

    onProgress?.({ step: 'PROMPTING_METAMASK' });

    try {
      const contract = await this.getContract(true);
      
      const tx = await contract.createBatch(batchId);
      onProgress?.({ step: 'PENDING_CONFIRMATION', txHash: tx.hash });

      const receipt = await tx.wait(1);
      const result = {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber || 0,
      };

      onProgress?.({ step: 'CONFIRMED', txHash: tx.hash, blockNumber: receipt.blockNumber });
      return result;
    } catch (err: any) {
      const msg = this.parseErrorMessage(err);
      onProgress?.({ step: 'FAILED', errorMessage: msg });
      throw new Error(msg);
    }
  }

  /**
   * 2. Initiate custody transfer on Sepolia smart contract
   */
  public async transferBatchOnChain(
    batchId: string,
    receiverAddress: string,
    onProgress?: (status: BlockchainTxStatus) => void
  ): Promise<{ txHash: string; blockNumber: number }> {
    const relayed = await this.tryBackendRelay('transferBatch', [batchId, receiverAddress], onProgress);
    if (relayed) return relayed;

    onProgress?.({ step: 'PROMPTING_METAMASK' });

    try {
      const normalizedReceiver = normalizeAddress(receiverAddress);
      if (!ethers.isAddress(normalizedReceiver)) {
        throw new Error(`Invalid receiver wallet address: ${receiverAddress}`);
      }

      const contract = await this.getContract(true);
      const tx = await contract.transferBatch(batchId, normalizedReceiver);
      onProgress?.({ step: 'PENDING_CONFIRMATION', txHash: tx.hash });

      const receipt = await tx.wait(1);
      const result = {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber || 0,
      };

      onProgress?.({ step: 'CONFIRMED', txHash: tx.hash, blockNumber: receipt.blockNumber });
      return result;
    } catch (err: any) {
      const msg = this.parseErrorMessage(err);
      onProgress?.({ step: 'FAILED', errorMessage: msg });
      throw new Error(msg);
    }
  }

  /**

   * 3. Accept custody transfer on Sepolia smart contract
   */
  public async acceptTransferOnChain(
    batchId: string,
    onProgress?: (status: BlockchainTxStatus) => void
  ): Promise<{ txHash: string; blockNumber: number }> {
    const relayed = await this.tryBackendRelay('acceptTransfer', [batchId], onProgress);
    if (relayed) return relayed;

    onProgress?.({ step: 'PROMPTING_METAMASK' });

    try {
      const contract = await this.getContract(true);
      const tx = await contract.acceptTransfer(batchId);
      onProgress?.({ step: 'PENDING_CONFIRMATION', txHash: tx.hash });

      const receipt = await tx.wait(1);
      const result = {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber || 0,
      };

      onProgress?.({ step: 'CONFIRMED', txHash: tx.hash, blockNumber: receipt.blockNumber });
      return result;
    } catch (err: any) {
      const msg = this.parseErrorMessage(err);
      onProgress?.({ step: 'FAILED', errorMessage: msg });
      throw new Error(msg);
    }
  }

  /**
   * 4. Reject custody transfer on Sepolia smart contract
   */
  public async rejectTransferOnChain(
    batchId: string,
    onProgress?: (status: BlockchainTxStatus) => void
  ): Promise<{ txHash: string; blockNumber: number }> {
    const relayed = await this.tryBackendRelay('rejectTransfer', [batchId], onProgress);
    if (relayed) return relayed;

    onProgress?.({ step: 'PROMPTING_METAMASK' });

    try {
      const contract = await this.getContract(true);
      const tx = await contract.rejectTransfer(batchId);
      onProgress?.({ step: 'PENDING_CONFIRMATION', txHash: tx.hash });

      const receipt = await tx.wait(1);
      const result = {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber || 0,
      };

      onProgress?.({ step: 'CONFIRMED', txHash: tx.hash, blockNumber: receipt.blockNumber });
      return result;
    } catch (err: any) {
      const msg = this.parseErrorMessage(err);
      onProgress?.({ step: 'FAILED', errorMessage: msg });
      throw new Error(msg);
    }
  }

  /**
   * 5. Store cryptographic SHA-256 record hash on Sepolia smart contract
   */
  public async storeRecordHashOnChain(
    batchId: string,
    recordType:
      | 'CREATION'
      | 'COLLECTION'
      | 'LABORATORY'
      | 'RAW_MATERIAL_QUALITY'
      | 'QUALITY_INSPECTION'
      | 'MANUFACTURING_CREATED'
      | 'MANUFACTURING_STEP'
      | 'RAW_MATERIAL_CONSUMPTION'
      | 'FINISHED_PRODUCT_CREATED'
      | 'FINISHED_PRODUCT_QUALITY'
      | string,
    recordHashHex: string,
    onProgress?: (status: BlockchainTxStatus) => void
  ): Promise<{ txHash: string; blockNumber: number }> {
    onProgress?.({ step: 'PROMPTING_METAMASK' });

    try {
      // Format 0x... 32-byte hex hash
      let formattedHash = recordHashHex;
      if (!formattedHash.startsWith('0x')) {
        formattedHash = '0x' + formattedHash;
      }

      const relayed = await this.tryBackendRelay(
        'storeRecordHash',
        [batchId, recordType, formattedHash],
        onProgress
      );
      if (relayed) return relayed;

      onProgress?.({ step: 'PROMPTING_METAMASK' });

      const contract = await this.getContract(true);

      // Check if batch exists on-chain; if not, create it first so the caller is registered owner
      try {
        const batchInfo = await contract.getBatch(batchId);
        if (!batchInfo.exists) {
          onProgress?.({ step: 'PROMPTING_METAMASK' });
          const createTx = await contract.createBatch(batchId);
          await createTx.wait(1);
        }
      } catch (checkErr) {
        try {
          const createTx = await contract.createBatch(batchId);
          await createTx.wait(1);
        } catch (createErr) {}
      }

      const tx = await contract.storeRecordHash(batchId, recordType, formattedHash);
      onProgress?.({ step: 'PENDING_CONFIRMATION', txHash: tx.hash });

      const receipt = await tx.wait(1);
      const result = {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber || 0,
      };

      onProgress?.({ step: 'CONFIRMED', txHash: tx.hash, blockNumber: receipt.blockNumber });
      return result;
    } catch (err: any) {
      const msg = this.parseErrorMessage(err);
      onProgress?.({ step: 'FAILED', errorMessage: msg });
      throw new Error(msg);
    }
  }

  /**
   * 6. Query authoritative batch state directly from Sepolia blockchain
   */
  public async getBatchFromBlockchain(batchId: string): Promise<OnChainBatchInfo | null> {
    try {
      const contract = await this.getContract(false);
      const res = await contract.getBatch(batchId);
      
      if (!res.exists) {
        return null;
      }

      return {
        batchId: res.batchId,
        creator: res.creator.toLowerCase(),
        currentOwner: res.currentOwner.toLowerCase(),
        pendingOwner: res.pendingOwner.toLowerCase(),
        transferStatus: Number(res.transferStatus),
        createdAt: Number(res.createdAt),
        lastUpdatedAt: Number(res.lastUpdatedAt),
        exists: Boolean(res.exists),
      };
    } catch (err) {
      console.warn(`Blockchain getBatch(${batchId}) query failed:`, err);
      return null;
    }
  }

  /**
   * 7. Query all on-chain record proofs for a batch
   */
  public async getRecordProofsFromBlockchain(batchId: string): Promise<OnChainRecordProof[]> {
    try {
      const contract = await this.getContract(false);
      const proofs = await contract.getRecordProofs(batchId);
      
      return proofs.map((p: any) => ({
        recordType: p.recordType,
        recordHash: p.recordHash,
        storedBy: p.storedBy.toLowerCase(),
        timestamp: Number(p.timestamp),
        blockNumber: Number(p.blockNumber),
      }));
    } catch (err) {
      console.warn(`Blockchain getRecordProofs(${batchId}) query failed:`, err);
      return [];
    }
  }

  /**
   * 8. Query on-chain ownership history for a batch
   */
  public async getOwnershipHistoryFromBlockchain(batchId: string): Promise<string[]> {
    try {
      const contract = await this.getContract(false);
      const history = await contract.getOwnershipHistory(batchId);
      return history.map((addr: string) => addr.toLowerCase());
    } catch (err) {
      console.warn(`Blockchain getOwnershipHistory(${batchId}) query failed:`, err);
      return [];
    }
  }

  /**
   * 9. Verify if a SHA-256 hash exists on the Sepolia smart contract for a batch
   */
  public async verifyRecordHashOnChain(
    batchId: string,
    recordHashHex: string
  ): Promise<{ matched: boolean; timestamp?: number; storedBy?: string }> {
    try {
      let formattedHash = recordHashHex;
      if (!formattedHash.startsWith('0x')) formattedHash = '0x' + formattedHash;

      const contract = await this.getContract(false);
      const res = await contract.verifyRecordHash(batchId, formattedHash);
      
      return {
        matched: Boolean(res.matched),
        timestamp: Number(res.timestamp),
        storedBy: res.storedBy ? res.storedBy.toLowerCase() : undefined,
      };
    } catch (err) {
      console.warn(`Blockchain verifyRecordHash(${batchId}) failed:`, err);
      return { matched: false };
    }
  }

  /**
   * Parse user-friendly error messages from MetaMask / EVM exceptions
   */
  private parseErrorMessage(err: any): string {
    if (err?.code === 4001 || err?.message?.includes('user rejected action') || err?.message?.includes('User rejected')) {
      return 'Transaction rejected in MetaMask.';
    }
    if (err?.message?.includes('insufficient funds') || err?.data?.message?.includes('insufficient funds')) {
      return 'Insufficient Sepolia ETH for gas fee. Please request free Sepolia ETH from the faucet in your profile.';
    }
    if (err?.reason) {
      return err.reason;
    }
    if (err?.message?.includes('execution reverted:')) {
      const match = err.message.match(/execution reverted: (.*?)(?:\"|$)/);
      if (match && match[1]) return match[1];
    }
    return err?.message || 'An unexpected blockchain error occurred.';
  }
}

export const blockchainService = new BlockchainService();
