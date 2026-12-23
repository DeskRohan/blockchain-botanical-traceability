import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { HerbBatch } from '../types/index.js';
import { apiService } from '../services/api.js';
import {
  Building2,
  RefreshCw,
  Inbox,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  ListChecks,
  ArrowUpRight,
} from 'lucide-react';

interface CollectionCenterDashboardProps {
  onNavigate: (screen: string) => void;
  onSelectBatch: (batchId: string) => void;
}

export const CollectionCenterDashboard: React.FC<CollectionCenterDashboardProps> = ({
  onSelectBatch,
}) => {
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
      Boolean(
        user?.walletAddress &&
          b.pendingOwnerWallet &&
          b.pendingOwnerWallet.toLowerCase() === user.walletAddress.toLowerCase()
      );
    const isStatusPending =
      b.transferStatus === 'PENDING_ACCEPTANCE' ||
      b.transferStatus === 'WAITING_FOR_RESPONSE';
    return (
      isTargetPending &&
      isStatusPending &&
      b.currentOwnerId !== user?.userId &&
      b.transferStatus !== 'ACCEPTED'
    );
  };

  const isBatchOwned = (b: HerbBatch) => {
    if (isBatchPending(b)) return false;
    const isDirectOwner =
      b.currentOwnerId === user?.userId ||
      Boolean(
        user?.walletAddress &&
          b.currentOwnerWallet &&
          b.currentOwnerWallet.toLowerCase() === user.walletAddress.toLowerCase()
      );
    const isAcceptedRecipient =
      b.transferStatus === 'ACCEPTED' &&
      (b.currentOwnerId === user?.userId ||
        (b.transfers &&
          b.transfers.some((t) => t.toUserId === user?.userId && t.status === 'ACCEPTED')));
    const isLocationMatch =
      b.status === 'AT_COLLECTION_CENTER' &&
      Boolean(b.participantIds?.includes(user?.userId || ''));
    return isDirectOwner || isAcceptedRecipient || isLocationMatch;
  };

  const pendingBatches = batches.filter(isBatchPending);
  const ownedBatches = batches.filter(isBatchOwned);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="fg-card p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="fg-eyebrow">
            <Building2 className="w-3.5 h-3.5" />
            <span>Collection Center Regional Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B]">
            Welcome, {user?.organization || user?.name}
          </h1>
          <div className="text-xs text-[#66635C] flex flex-wrap items-center gap-2">
            <span>
              Role: <strong className="text-[#302D2B]">Collection Center</strong>
            </span>
            <span className="text-[#D4CFC3]">•</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#0053E2]">
              <ShieldCheck className="w-3.5 h-3.5" /> KYC Verified Node
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchBatches}
          className="fg-btn-secondary text-xs py-2 px-3.5 shrink-0 touch-target"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="fg-card p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635C]">
              Pending Incoming
            </div>
            <div className="text-3xl font-serif font-bold text-[#B45309] mt-1 tabular-nums">
              {pendingBatches.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FFF7DC] text-[#B45309] flex items-center justify-center">
            <Inbox className="w-5 h-5" />
          </div>
        </div>

        <div className="fg-card p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635C]">
              Owned Inventory
            </div>
            <div className="text-3xl font-serif font-bold text-[#0053E2] mt-1 tabular-nums">
              {ownedBatches.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center">
            <ListChecks className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Incoming */}
      <section className="space-y-3">
        <h2 className="text-lg font-serif font-bold text-[#302D2B] flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[#B45309]" />
          <span>Incoming Batch Transfers Pending Receipt</span>
        </h2>

        {pendingBatches.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-botani-parchment-dark text-center text-xs text-[#66635C] bg-white">
            No incoming batches pending your acceptance.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pendingBatches.map((batch) => (
              <div
                key={batch.batchId}
                onClick={() => onSelectBatch(batch.batchId)}
                className="fg-card-interactive p-5 cursor-pointer border-l-4 border-l-[#FFC220] space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-serif font-bold text-base text-[#302D2B]">
                      {batch.herbName}
                    </h3>
                    <div className="text-[11px] text-[#66635C] font-mono">{batch.batchId}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#FFF7DC] border border-[#FFC220]/60 text-[#302D2B] text-[10px] font-semibold uppercase tracking-wider shrink-0">
                    Pending
                  </span>
                </div>
                <div className="text-xs text-[#66635C]">
                  From: <strong className="text-[#302D2B]">{batch.currentOwnerName}</strong>
                </div>
                <div className="pt-2 border-t border-botani-border-subtle text-xs font-semibold text-[#0053E2] flex items-center justify-between">
                  <span>Review &amp; Accept on Blockchain</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Owned Inventory */}
      <section className="space-y-3">
        <h2 className="text-lg font-serif font-bold text-[#302D2B] flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-[#0053E2]" />
          <span>Owned Inventory &amp; Processed Batches</span>
        </h2>

        {ownedBatches.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-botani-parchment-dark text-center text-xs text-[#66635C] bg-white">
            You do not own any batches currently.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ownedBatches.map((batch) => (
              <div
                key={batch.batchId}
                onClick={() => onSelectBatch(batch.batchId)}
                className="group fg-card-interactive p-5 cursor-pointer space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-serif font-bold text-base text-[#302D2B] group-hover:text-[#0053E2] transition-colors">
                      {batch.herbName}
                    </h3>
                    <div className="text-[11px] text-[#66635C] font-mono">{batch.batchId}</div>
                  </div>
                  {batch.collectionRecord ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0053E2] shrink-0" />
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-[#FFC220] mt-1 shrink-0"
                      title="Requires Collection Record"
                    />
                  )}
                </div>
                <div className="text-xs text-[#66635C]">
                  Status: <strong className="text-[#302D2B]">{batch.status}</strong>
                </div>
                <div className="pt-2 border-t border-botani-border-subtle text-xs font-semibold text-[#0053E2] flex items-center justify-between">
                  <span>
                    {batch.collectionRecord
                      ? 'View Collection Record'
                      : 'Add Physical Collection Data'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
