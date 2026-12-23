import React, { useState, useEffect } from 'react';
import { blockchainService } from '../services/blockchainService.js';
import { getExplorerAddressUrl } from '../config/blockchain.js';
import { Wallet, ExternalLink, RefreshCw, Check, Copy } from 'lucide-react';

const RELAYER_WALLET = '0xEE294f32eFdE0B1C8D2E85D450369C1c87788582';

export const WalletConnectButton: React.FC = () => {
  const [balance, setBalance] = useState<string>('...');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchRelayerBalance = async () => {
    setLoading(true);
    try {
      const bal = await blockchainService.getSepoliaBalance(RELAYER_WALLET);
      setBalance(parseFloat(bal).toFixed(4));
    } catch {
      setBalance('—');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRelayerBalance();
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(RELAYER_WALLET);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FCFAF6] border border-botani-border text-xs">
      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Backend Relayer Active" />
      <Wallet className="w-3.5 h-3.5 text-[#2E6B4E] shrink-0" />
      <span className="font-mono font-medium text-[#302D2B]">
        {RELAYER_WALLET.slice(0, 4)}...{RELAYER_WALLET.slice(-4)}
      </span>
      <span className="text-[#66635C]">•</span>
      <span className="font-semibold text-[#2E6B4E]">{balance} SepoliaETH</span>

      <button
        type="button"
        onClick={handleCopy}
        title="Copy relayer wallet address"
        className="p-0.5 text-[#66635C] hover:text-[#302D2B]"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
      </button>

      <button
        type="button"
        onClick={fetchRelayerBalance}
        title="Refresh gas balance"
        className="p-0.5 text-[#66635C] hover:text-[#302D2B]"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
      </button>

      <a
        href={getExplorerAddressUrl(RELAYER_WALLET)}
        target="_blank"
        rel="noopener noreferrer"
        title="View on Sepolia Etherscan"
        className="p-0.5 text-[#0053E2] hover:text-blue-700"
      >
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};
