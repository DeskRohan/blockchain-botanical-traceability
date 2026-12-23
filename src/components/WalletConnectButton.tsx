import React, { useState, useEffect } from 'react';
import { blockchainService } from '../services/blockchainService.js';
import { SEPOLIA_CONFIG, getExplorerAddressUrl } from '../config/blockchain.js';
import {
  Wallet,
  ExternalLink,
  ChevronDown,
  Check,
  Copy,
  Droplets,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export const WalletConnectButton: React.FC = () => {
  useAuth();
  const [account, setAccount] = useState<string | null>(null);
  const [balance, setBalance] = useState<string>('0.00');
  const [isConnecting, setIsConnecting] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSepolia, setIsSepolia] = useState(true);

  const isMetaMaskAvailable = blockchainService.isMetaMaskInstalled();

  const updateAccountDetails = async (addr: string | null) => {
    if (addr) {
      setAccount(addr);
      try {
        const bal = await blockchainService.getSepoliaBalance(addr);
        setBalance(parseFloat(bal).toFixed(4));
        const correctNet = await blockchainService.ensureSepoliaNetwork().catch(() => false);
        setIsSepolia(Boolean(correctNet));
      } catch {
        // Ignore transient RPC error
      }
    } else {
      setAccount(null);
      setBalance('0.00');
    }
  };

  useEffect(() => {
    blockchainService.getConnectedAccount().then((addr) => {
      updateAccountDetails(addr);
    });

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts && accounts.length > 0) {
        updateAccountDetails(accounts[0].toLowerCase());
      } else {
        updateAccountDetails(null);
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    if (typeof window !== 'undefined' && window.ethereum) {
      window.ethereum.on?.('accountsChanged', handleAccountsChanged);
      window.ethereum.on?.('chainChanged', handleChainChanged);
    }

    return () => {
      if (typeof window !== 'undefined' && window.ethereum) {
        window.ethereum.removeListener?.('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener?.('chainChanged', handleChainChanged);
      }
    };
  }, []);

  const handleConnect = async () => {
    if (!isMetaMaskAvailable) {
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    setIsConnecting(true);
    try {
      const addr = await blockchainService.connectWallet();
      await updateAccountDetails(addr);
    } catch (err: any) {
      alert(err.message || 'Failed to connect MetaMask');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleCopy = () => {
    if (account) {
      navigator.clipboard.writeText(account);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSwitchNetwork = async () => {
    try {
      await blockchainService.ensureSepoliaNetwork();
      setIsSepolia(true);
    } catch (err: any) {
      alert(err.message || 'Could not switch network to Sepolia.');
    }
  };

  if (!isMetaMaskAvailable) {
    const isMobile =
      typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      return (
        <button
          type="button"
          onClick={handleConnect}
          disabled={isConnecting}
          className="px-2.5 sm:px-3 py-1.5 rounded-md bg-white border border-[#0053E2]/30 hover:bg-[#0053E2] hover:text-white text-[#0053E2] text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Wallet className="w-3.5 h-3.5 shrink-0" />
          <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
        </button>
      );
    }

    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 sm:px-3 py-1.5 rounded-md bg-[#FFF7DC] border border-[#FFC220]/70 text-[#302D2B] text-xs font-semibold hover:bg-[#FFC220]/25 transition-colors flex items-center gap-1.5 shrink-0"
      >
        <Wallet className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
        <span className="hidden sm:inline">Install MetaMask</span>
        <span className="sm:hidden">Wallet</span>
      </a>
    );
  }

  if (!account) {
    return (
      <button
        type="button"
        onClick={handleConnect}
        disabled={isConnecting}
        className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white border border-[#0053E2]/30 hover:bg-[#0053E2] hover:text-white text-[#0053E2] text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
      >
        <Wallet className="w-3.5 h-3.5 shrink-0" />
        <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
      </button>
    );
  }

  const truncated = `${account.substring(0, 4)}...${account.substring(account.length - 3)}`;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowMenu(!showMenu)}
        className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white border border-botani-border hover:border-[#0053E2]/50 text-xs text-[#302D2B] font-medium flex items-center gap-1.5 transition-colors shrink-0"
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            isSepolia ? 'bg-[#0053E2]' : 'bg-red-500'
          }`}
        />
        <span className="font-mono text-[11px]">{truncated}</span>
        <span className="hidden xl:inline px-1.5 py-0.5 rounded bg-[#FCFAF6] border border-botani-border text-[10px] text-[#66635C] font-semibold tabular-nums">
          {balance} SEP
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#66635C] shrink-0" />
      </button>

      {showMenu && (
        <div
          className="fixed inset-0 z-40 bg-black/15 sm:bg-transparent"
          onClick={() => setShowMenu(false)}
        />
      )}

      {showMenu && (
        <div className="fixed inset-x-3 top-20 sm:absolute sm:inset-auto sm:right-0 sm:mt-2 sm:w-72 max-w-sm mx-auto sm:mx-0 rounded-2xl bg-white border border-botani-border shadow-elevated p-4 z-50 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-botani-border pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center font-bold text-[10px]">
                ETH
              </div>
              <div>
                <div className="text-xs font-bold text-[#302D2B]">Sepolia Testnet</div>
                <div className="text-[10px] text-[#66635C]">
                  {isSepolia ? 'Connected' : 'Wrong Network'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="p-1.5 rounded-lg hover:bg-[#F3F0E9] text-[#66635C] hover:text-[#302D2B] transition-colors"
              title="Copy Address"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#0053E2]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#FCFAF6] border border-botani-border space-y-0.5">
            <div className="text-[10px] text-[#66635C] font-semibold uppercase tracking-wider">
              Sepolia ETH Balance (Free)
            </div>
            <div className="text-base font-serif font-bold text-[#302D2B] flex items-baseline gap-1.5 tabular-nums">
              <span>{balance}</span>
              <span className="text-xs font-sans text-[#66635C] font-normal">SEP ETH</span>
            </div>
          </div>

          {!isSepolia && (
            <button
              type="button"
              onClick={handleSwitchNetwork}
              className="w-full py-2 px-3 rounded-xl bg-[#FFC220] text-[#302D2B] text-xs font-semibold hover:bg-[#E0A800] transition-colors flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Switch to Sepolia Testnet</span>
            </button>
          )}

          <div className="space-y-1">
            <a
              href={getExplorerAddressUrl(account)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-2.5 rounded-lg hover:bg-[#F3F0E9] text-xs font-medium text-[#302D2B] flex items-center gap-2 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#66635C]" />
              <span>View on Sepolia Etherscan</span>
            </a>

            <a
              href={SEPOLIA_CONFIG.faucets[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-2.5 rounded-lg hover:bg-[#F3F0E9] text-xs font-medium text-[#0053E2] flex items-center gap-2 transition-colors"
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>Get Free Sepolia ETH</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
