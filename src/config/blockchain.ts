import { ethers } from 'ethers';

export interface BlockchainConfig {
  chainId: number;
  chainIdHex: string;
  chainName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls: string[];
  defaultContractAddress: string;
  faucets: { name: string; url: string; note: string }[];
}

export const normalizeAddress = (addr: string): string => {
  if (!addr) return '';
  const clean = addr.trim().toLowerCase();
  try {
    if (ethers.isAddress(clean)) {
      return ethers.getAddress(clean);
    }
  } catch (e) {}
  return clean;
};

// Safe default address formatted with EIP-55 checksum
const RAW_ENV_ADDRESS = (import.meta as any).env?.VITE_CONTRACT_ADDRESS || '0x712b26955d9b4e38a184ff5f04a37a9d6e42b234';
const DEFAULT_CONTRACT = normalizeAddress(RAW_ENV_ADDRESS);

export const SEPOLIA_CONFIG: BlockchainConfig = {
  chainId: 11155111,
  chainIdHex: '0xaa36a7',
  chainName: 'Ethereum Sepolia Testnet',
  nativeCurrency: {
    name: 'Sepolia Ether',
    symbol: 'SEP',
    decimals: 18,
  },
  rpcUrls: [
    'https://ethereum-sepolia-rpc.publicnode.com',
    'https://rpc.sepolia.org',
    'https://1rpc.io/sepolia',
    'https://sepolia.drpc.org',
  ],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
  defaultContractAddress: DEFAULT_CONTRACT,
  faucets: [
    {
      name: 'Google Cloud Web3 Faucet (Free)',
      url: 'https://cloud.google.com/application/web3/faucet/ethereum/sepolia',
      note: 'Instant 0.05 Sepolia ETH without signup or balance requirement.',
    },
    {
      name: 'Alchemy Sepolia Faucet',
      url: 'https://sepoliafaucet.com/',
      note: 'Fast testnet ETH for development.',
    },
    {
      name: 'Sepolia PoW Faucet',
      url: 'https://sepolia-faucet.pk910.de/',
      note: 'Mine free Sepolia ETH directly in your browser without any account.',
    },
    {
      name: 'Infura Sepolia Faucet',
      url: 'https://www.infura.io/faucet/sepolia',
      note: 'Free testnet ETH distribution.',
    },
  ],
};

export const getContractAddress = (): string => {
  try {
    const saved = localStorage.getItem('farmsgo_contract_address');
    if (saved && saved.startsWith('0x') && saved.length === 42) {
      return normalizeAddress(saved);
    }
  } catch (e) {}
  return normalizeAddress(SEPOLIA_CONFIG.defaultContractAddress);
};

export const setContractAddress = (address: string): void => {
  try {
    if (address && address.startsWith('0x') && address.length === 42) {
      const normalized = normalizeAddress(address);
      localStorage.setItem('farmsgo_contract_address', normalized);
    }
  } catch (e) {}
};

export const getExplorerTxUrl = (txHash: string): string => {
  return `${SEPOLIA_CONFIG.blockExplorerUrls[0]}/tx/${txHash}`;
};

export const getExplorerAddressUrl = (address: string): string => {
  const norm = normalizeAddress(address);
  return `${SEPOLIA_CONFIG.blockExplorerUrls[0]}/address/${norm || address}`;
};

