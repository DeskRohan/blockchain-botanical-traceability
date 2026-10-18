import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Clock, CheckCircle2, AlertTriangle, ExternalLink, X, Zap } from 'lucide-react';
import { BlockchainTxStatus } from '../services/blockchainService.js';
import { getExplorerTxUrl } from '../config/blockchain.js';

interface BlockchainTxModalProps {
  isOpen: boolean;
  status: BlockchainTxStatus;
  title: string;
  onClose: () => void;
  onSuccessDone?: () => void;
}

export const BlockchainTxModal: React.FC<BlockchainTxModalProps> = ({
  isOpen,
  status,
  title,
  onClose,
  onSuccessDone,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-botani-surface border border-botani-border rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative space-y-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-botani-green/10 text-botani-green flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-botani-muted">
                Ethereum Sepolia Testnet
              </span>
            </div>
            
            {(status.step === 'CONFIRMED' || status.step === 'FAILED') && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-botani-muted hover:text-botani-text hover:bg-botani-bg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="text-center space-y-3">
            <h3 className="text-xl font-serif font-bold text-botani-text">{title}</h3>

            {/* Step: Prompting MetaMask */}
            {status.step === 'PROMPTING_METAMASK' && (
              <div className="py-6 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center animate-pulse text-amber-600">
                  <Zap className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-botani-text">Confirm in MetaMask</p>
                  <p className="text-xs text-botani-muted">
                    Please review and sign the transaction in your MetaMask wallet.
                  </p>
                </div>
              </div>
            )}

            {/* Step: Pending Confirmation on Sepolia */}
            {status.step === 'PENDING_CONFIRMATION' && (
              <div className="py-6 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-botani-green/10 border-2 border-botani-green/30 flex items-center justify-center text-botani-green">
                  <Clock className="w-8 h-8 animate-spin" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-botani-text">Mining on Sepolia Blockchain...</p>
                  <p className="text-xs text-botani-muted">
                    Transaction submitted. Waiting for 1 block confirmation.
                  </p>
                </div>
                {status.txHash && (
                  <div className="p-3 rounded-xl bg-botani-bg border border-botani-border text-left space-y-1">
                    <span className="text-[10px] text-botani-muted font-bold uppercase tracking-wider block">
                      Transaction Hash
                    </span>
                    <a
                      href={getExplorerTxUrl(status.txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono text-botani-green hover:underline flex items-center justify-between gap-1 break-all"
                    >
                      <span>{status.txHash.substring(0, 20)}...{status.txHash.substring(status.txHash.length - 8)}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Step: Confirmed */}
            {status.step === 'CONFIRMED' && (
              <div className="py-6 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-botani-green/20 border-2 border-botani-green flex items-center justify-center text-botani-green">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-botani-text">✓ Confirmed on Sepolia!</p>
                  <p className="text-xs text-botani-muted">
                    Your transaction has been mined and is permanently verified on-chain.
                  </p>
                </div>

                {status.txHash && (
                  <div className="p-3.5 rounded-xl bg-botani-bg border border-botani-border text-left space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-botani-muted">
                      <span>Status: <strong className="text-botani-green">Success</strong></span>
                      {status.blockNumber ? <span>Block: #{status.blockNumber}</span> : null}
                    </div>
                    <div>
                      <span className="text-[10px] text-botani-muted font-bold uppercase tracking-wider block">
                        Transaction Hash
                      </span>
                      <a
                        href={getExplorerTxUrl(status.txHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-botani-green hover:underline flex items-center justify-between gap-1 break-all font-semibold"
                      >
                        <span>{status.txHash.substring(0, 16)}...{status.txHash.substring(status.txHash.length - 12)}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  </div>
                )}

                <button
                  onClick={() => {
                    onClose();
                    onSuccessDone?.();
                  }}
                  className="w-full py-3 rounded-full bg-botani-text hover:bg-botani-green-dark text-white font-medium text-xs transition-colors"
                >
                  Done & Continue
                </button>
              </div>
            )}

            {/* Step: Failed */}
            {status.step === 'FAILED' && (
              <div className="py-6 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center text-red-600">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-red-600">Transaction Failed</p>
                  <p className="text-xs text-botani-muted leading-relaxed">
                    {status.errorMessage || 'An error occurred while broadcasting to Sepolia.'}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-full py-2.5 rounded-full bg-botani-bg border border-botani-border hover:bg-botani-surface text-botani-text font-medium text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
