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

  const pendingBatches = batches.filter(b => b.pendingOwnerId === user?.userId && (b.transferStatus === 'PENDING_ACCEPTANCE' || b.transferStatus === 'WAITING_FOR_RESPONSE'));
  const ownedBatches = batches.filter(b => b.pendingOwnerId !== user?.userId);

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-10 space-y-10">
      <div className="bg-botani-surface p-8 md:p-10 rounded-3xl border border-botani-border shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 text-xs font-semibold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>Collection Center Portal</span>
          </div>
          <h1 className="text-4xl font-serif font-bold text-botani-text">
            Welcome, {user?.organization || user?.name}
          </h1>
          <p className="text-botani-muted text-sm leading-relaxed flex items-center gap-2">
            <span>Role: <strong className="text-botani-text">Collection Center</strong></span>
            <span>•</span>
            <span className="flex items-center gap-1 font-semibold text-botani-green">
              <ShieldCheck className="w-4 h-4" /> KYC Verified
            </span>
          </p>
        </div>

        <button
          onClick={fetchBatches}
          className="p-3 rounded-full bg-botani-bg border border-botani-border text-botani-muted hover:text-botani-green transition-colors shrink-0"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-serif font-bold text-botani-text flex items-center gap-2">
          <Inbox className="w-5 h-5 text-amber-600" />
          <span>Incoming Pending Transfers</span>
        </h2>
        {pendingBatches.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-botani-border text-center text-botani-muted">
            No incoming batches pending your acceptance.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingBatches.map(batch => (
              <div key={batch.batchId} onClick={() => onSelectBatch(batch.batchId)} className="bg-botani-surface p-6 rounded-2xl border border-amber-500/30 shadow-sm hover:shadow-md cursor-pointer transition-all relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-botani-text">{batch.herbName}</h3>
                    <div className="text-xs text-botani-muted font-mono">{batch.batchId}</div>
                  </div>
                  <span className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider">Pending</span>
                </div>
                <div className="text-sm text-botani-muted mb-4">
                  From: <strong className="text-botani-text">{batch.currentOwnerName}</strong>
                </div>
                <div className="text-xs font-semibold text-amber-600 flex items-center justify-between">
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
