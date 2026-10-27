import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { HerbBatch } from '../types/index.js';
import { apiService } from '../services/api.js';
import { Building2, RefreshCw, Inbox, Leaf, ArrowRight, ShieldCheck, CheckCircle2, ListChecks, ArrowUpRight } from 'lucide-react';

interface CollectionCenterDashboardProps {
  onNavigate: (screen: string) => void;
  onSelectBatch: (batchId: string) => void;
}

export const CollectionCenterDashboard: React.FC<CollectionCenterDashboardProps> = ({ onNavigate, onSelectBatch }) => {
  const { user } = useAuth();
  const [batches, setBatches] = useState<HerbBatch[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBatches = async () => {
    if (!user?.userId) return;
    setLoading(true);
    try {
      const res = await apiService.getBatchesByUserId(user.userId);
      setBatches(res.batches || []);
    } catch (err) {
      console.error('Failed to load center batches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, [user]);

  const isBatchPending = (b: HerbBatch) => {
    const isTargetPending =
      b.pendingOwnerId === user?.userId ||
      Boolean(user?.walletAddress && b.pendingOwnerWallet && b.pendingOwnerWallet.toLowerCase() === user.walletAddress.toLowerCase());
    const isStatusPending =
      b.transferStatus === 'PENDING_ACCEPTANCE' ||
      b.transferStatus === 'WAITING_FOR_RESPONSE';
    return isTargetPending && isStatusPending && b.currentOwnerId !== user?.userId && b.transferStatus !== 'ACCEPTED';
  };

  const isBatchOwned = (b: HerbBatch) => {
    if (isBatchPending(b)) return false;
    const isDirectOwner =
      b.currentOwnerId === user?.userId ||
      Boolean(user?.walletAddress && b.currentOwnerWallet && b.currentOwnerWallet.toLowerCase() === user.walletAddress.toLowerCase());
    const isAcceptedRecipient =
      b.transferStatus === 'ACCEPTED' &&
      (b.currentOwnerId === user?.userId ||
        (b.transfers && b.transfers.some(t => t.toUserId === user?.userId && t.status === 'ACCEPTED')));
    const isLocationMatch =
      b.status === 'AT_COLLECTION_CENTER' &&
      Boolean(b.participantIds?.includes(user?.userId || ''));
    return isDirectOwner || isAcceptedRecipient || isLocationMatch;
  };

  const pendingBatches = batches.filter(isBatchPending);
  const ownedBatches = batches.filter(isBatchOwned);

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 md:px-12 py-6 sm:py-10 space-y-6 sm:space-y-10">
      <div className="bg-botani-surface p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl border border-botani-border shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-terracotta/10 border border-terracotta/20 text-terracotta text-xs font-semibold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>Collection Center Regional Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-forest">
            Welcome, {user?.organization || user?.name}
          </h1>
          <p className="text-stone text-sm leading-relaxed flex items-center gap-2">
            <span>Role: <strong className="text-forest">Collection Center</strong></span>
            <span>•</span>
            <span className="flex items-center gap-1 font-semibold text-botani-green">
              <ShieldCheck className="w-4 h-4" /> KYC Verified Node
            </span>
          </p>
        </div>

        <button
          onClick={fetchBatches}
          className="p-3 rounded-full bg-ivory border border-parchment text-stone hover:text-forest transition-colors shrink-0 shadow-card touch-target"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-serif font-bold text-forest flex items-center gap-2">
          <Inbox className="w-5 h-5 text-terracotta" />
          <span>Incoming Batch Transfers Pending Receipt</span>
        </h2>
        {pendingBatches.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-parchment text-center text-stone bg-soft-white/60">
            No incoming batches pending your acceptance.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingBatches.map(batch => (
              <div key={batch.batchId} onClick={() => onSelectBatch(batch.batchId)} className="bg-soft-white p-6 rounded-2xl border border-parchment shadow-card hover:border-botani-green/50 cursor-pointer transition-all relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-terracotta"></div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-forest">{batch.herbName}</h3>
                    <div className="text-xs text-stone font-mono">{batch.batchId}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-parchment/80 text-forest text-[10px] font-bold uppercase tracking-wider border border-parchment">Pending Acceptance</span>
                </div>
                <div className="text-sm text-stone mb-4">
                  From: <strong className="text-forest">{batch.currentOwnerName}</strong>
                </div>
                <div className="text-xs font-semibold text-terracotta flex items-center justify-between">
                  <span>Review & Accept on Blockchain</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-serif font-bold text-botani-text flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-botani-green" />
          <span>Owned Inventory & Processed Batches</span>
        </h2>
        {ownedBatches.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-botani-border text-center text-botani-muted">
            You do not own any batches currently.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ownedBatches.map(batch => (
              <div key={batch.batchId} onClick={() => onSelectBatch(batch.batchId)} className="group bg-botani-surface p-6 rounded-2xl border border-botani-border shadow-sm hover:border-botani-green/50 cursor-pointer transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-botani-text group-hover:text-botani-green transition-colors">{batch.herbName}</h3>
                    <div className="text-xs text-botani-muted font-mono">{batch.batchId}</div>
                  </div>
                  {batch.collectionRecord ? (
                    <CheckCircle2 className="w-5 h-5 text-botani-green" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse mt-1.5 mr-1.5" title="Requires Collection Record"></span>
                  )}
                </div>
                <div className="text-sm text-botani-muted mb-4">
                  Status: <strong className="text-botani-text">{batch.status}</strong>
                </div>
                <div className="text-xs font-semibold text-botani-green flex items-center justify-between">
                  <span>{batch.collectionRecord ? 'View Collection Record' : 'Add Physical Collection Data'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
