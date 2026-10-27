import React, { useState, useEffect } from 'react';
import { blockchainService } from '../services/blockchainService.js';
import { SEPOLIA_CONFIG, getExplorerAddressUrl } from '../config/blockchain.js';
import { ShieldCheck, Wallet, ExternalLink, ChevronDown, Check, Copy, AlertCircle, Droplets, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export const WalletConnectButton: React.FC = () => {
  const { user } = useAuth();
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
      } catch (e) {}
    } else {
      setAccount(null);
      setBalance('0.00');
    }
  };

  useEffect(() => {
    // Check initial connected account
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
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 text-xs font-semibold hover:bg-amber-500/20 transition-all flex items-center gap-1.5 shrink-0"
      >
        <Wallet className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden xs:inline sm:inline">Install MetaMask</span>
        <span className="xs:hidden sm:hidden">Wallet</span>
      </a>
    );
  }

  if (!account) {
    return (
      <button
        onClick={handleConnect}
        disabled={isConnecting}
        className="px-2.5 sm:px-3.5 py-1.5 rounded-full bg-botani-green/10 border border-botani-green/30 hover:bg-botani-green hover:text-white text-botani-green text-xs font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shadow-sm shrink-0"
      >
        <Wallet className="w-3.5 h-3.5 shrink-0" />
        <span>{isConnecting ? 'Connecting...' : 'MetaMask'}</span>
      </button>
    );
  }

  const truncated = `${account.substring(0, 4)}...${account.substring(account.length - 3)}`;

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="px-2.5 sm:px-3 py-1.5 rounded-full bg-botani-surface border border-botani-border hover:border-botani-green/50 text-xs text-botani-text font-medium flex items-center gap-1.5 sm:gap-2 transition-all shadow-sm shrink-0"
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${isSepolia ? 'bg-botani-green animate-pulse' : 'bg-red-500'}`}></span>
        <span className="font-mono text-[11px] sm:text-xs">{truncated}</span>
        <span className="hidden md:inline px-1.5 py-0.5 rounded bg-botani-bg text-[10px] text-botani-muted font-bold">
          {balance} SEP
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-botani-muted shrink-0" />
      </button>

      {/* Backdrop overlay on mobile */}
      {showMenu && (
        <div
          className="fixed inset-0 z-40 bg-black/20 sm:bg-transparent"
          onClick={() => setShowMenu(false)}
        />
      )}

      {/* Dropdown Menu */}
      {showMenu && (
        <div className="fixed inset-x-3 top-20 sm:absolute sm:inset-auto sm:right-0 sm:mt-2 sm:w-72 max-w-sm mx-auto sm:mx-0 rounded-2xl bg-botani-surface border border-botani-border shadow-2xl p-4 z-50 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-botani-border pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-botani-green/15 text-botani-green flex items-center justify-center font-bold text-xs">
                ETH
              </div>
              <div>
                <div className="text-xs font-bold text-botani-text">Sepolia Testnet</div>
                <div className="text-[10px] text-botani-muted">{isSepolia ? 'Connected' : 'Wrong Network'}</div>
              </div>
            </div>
            
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg hover:bg-botani-bg text-botani-muted hover:text-botani-text text-xs flex items-center gap-1 transition-colors"
              title="Copy Address"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-botani-green" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-botani-bg border border-botani-border space-y-1">
            <div className="text-[10px] text-botani-muted font-semibold uppercase tracking-wider">
              Sepolia ETH Balance (Free)
            </div>
            <div className="text-base font-serif font-bold text-botani-text flex items-baseline gap-1">
              <span>{balance}</span>
              <span className="text-xs font-sans text-botani-muted font-normal">SEP ETH</span>
            </div>
          </div>

          {!isSepolia && (
            <button
              onClick={handleSwitchNetwork}
              className="w-full py-2 px-3 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 transition-colors flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Switch to Sepolia Testnet</span>
            </button>
          )}

          <div className="space-y-1 pt-1">
            <a
              href={getExplorerAddressUrl(account)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-3 rounded-xl hover:bg-botani-bg text-xs font-medium text-botani-text hover:text-botani-green flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View on Sepolia Etherscan</span>
              </span>
            </a>

            <a
              href={SEPOLIA_CONFIG.faucets[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-3 rounded-xl hover:bg-botani-bg text-xs font-medium text-botani-green flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <Droplets className="w-3.5 h-3.5 text-botani-green" />
                <span>Get Free Sepolia ETH</span>
              </span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
