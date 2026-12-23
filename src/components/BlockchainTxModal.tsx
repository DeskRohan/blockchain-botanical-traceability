import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  X,
  Zap,
} from 'lucide-react';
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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#302D2B]/50 backdrop-blur-[2px]">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          className="bg-white border border-botani-border rounded-2xl p-6 sm:p-7 max-w-md w-full shadow-elevated relative space-y-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66635C]">
                Ethereum Sepolia Testnet
              </span>
            </div>

            {(status.step === 'CONFIRMED' || status.step === 'FAILED') && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#66635C] hover:text-[#302D2B] hover:bg-[#F3F0E9] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="text-center space-y-3">
            <h3 className="text-lg font-serif font-bold text-[#302D2B]">{title}</h3>

            {status.step === 'PROMPTING_METAMASK' && (
              <div className="py-5 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF7DC] border border-[#FFC220]/70 flex items-center justify-center text-[#B45309] animate-pulse">
                  <Zap className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#302D2B]">Confirm in MetaMask</p>
                  <p className="text-xs text-[#66635C]">
                    Review and sign the transaction in your MetaMask wallet.
                  </p>
                </div>
              </div>
            )}

            {status.step === 'PENDING_CONFIRMATION' && (
              <div className="py-5 space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0053E2]/10 border border-[#0053E2]/25 flex items-center justify-center text-[#0053E2]">
                  <Clock className="w-7 h-7 animate-spin" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#302D2B]">
                    Confirming on Sepolia Blockchain...
                  </p>
                  <p className="text-xs text-[#66635C]">
                    Transaction submitted. Waiting for 1 block confirmation.
                  </p>
                </div>
                {status.txHash && (
                  <div className="p-3 rounded-xl bg-[#FCFAF6] border border-botani-border text-left space-y-1">
                    <span className="text-[10px] text-[#66635C] font-semibold uppercase tracking-wider block">
                      Transaction Hash
                    </span>
                    <a
                      href={getExplorerTxUrl(status.txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono text-[#0053E2] hover:underline flex items-center justify-between gap-2 break-all"
                    >
                      <span>
                        {status.txHash.substring(0, 20)}...
                        {status.txHash.substring(status.txHash.length - 8)}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {status.step === 'CONFIRMED' && (
              <div className="py-4 space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0053E2]/10 border border-[#0053E2]/30 flex items-center justify-center text-[#0053E2]">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-[#302D2B]">Confirmed on Sepolia</p>
                  <p className="text-xs text-[#66635C]">
                    Your transaction has been mined and is permanently verified on-chain.
                  </p>
                </div>

                {status.txHash && (
                  <div className="p-3.5 rounded-xl bg-[#FCFAF6] border border-botani-border text-left space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#66635C]">
                      <span>
                        Status: <strong className="text-[#0053E2]">Success</strong>
                      </span>
                      {status.blockNumber ? (
                        <span className="font-mono tabular-nums">
                          Block #{status.blockNumber}
                        </span>
                      ) : null}
                    </div>
                    <div>
                      <span className="text-[10px] text-[#66635C] font-semibold uppercase tracking-wider block">
                        Transaction Hash
                      </span>
                      <a
                        href={getExplorerTxUrl(status.txHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-[#0053E2] hover:underline flex items-center justify-between gap-2 break-all font-semibold"
                      >
                        <span>
                          {status.txHash.substring(0, 16)}...
                          {status.txHash.substring(status.txHash.length - 12)}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSuccessDone?.();
                  }}
                  className="w-full fg-btn-primary text-xs py-2.5"
                >
                  Done &amp; Continue
                </button>
              </div>
            )}

            {status.step === 'FAILED' && (
              <div className="py-4 space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-red-700">Transaction Failed</p>
                  <p className="text-xs text-[#66635C] leading-relaxed">
                    {status.errorMessage || 'An error occurred while broadcasting to Sepolia.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full fg-btn-secondary text-xs py-2.5"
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
