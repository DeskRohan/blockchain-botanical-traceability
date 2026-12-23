import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { HerbBatch } from '../types/index.js';
import { apiService } from '../services/api.js';
import {
  Leaf,
  Plus,
  Search,
  MapPin,
  Calendar,
  Tag,
  ShieldCheck,
  RefreshCw,
  ArrowUpRight,
  Clock,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

interface FarmerDashboardProps {
  onNavigate: (screen: string) => void;
  onSelectBatch: (batchId: string) => void;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({
  onNavigate,
  onSelectBatch,
}) => {
  const { user, refreshUser } = useAuth();
  const [batches, setBatches] = useState<HerbBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showKycPrompt, setShowKycPrompt] = useState(false);

  // Reconcile Firestore profile with persistent KYC approvals
  let effectiveStatus = user?.verificationStatus || 'NOT_SUBMITTED';
  try {
    const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
    const kycMap = JSON.parse(kycMapRaw);
    const override =
      (user?.userId && kycMap[user.userId]) ||
      (user?.email && kycMap[user.email.trim().toLowerCase()]);
    if (override?.verificationStatus) {
      effectiveStatus = override.verificationStatus;
    }
  } catch {
    // Ignore storage parse error
  }

  const status = effectiveStatus;

  const fetchBatches = async () => {
    if (!user?.userId) return;
    setLoading(true);
    try {
      if (refreshUser) {
        refreshUser().catch(() => {});
      }
      const res = await apiService.getBatchesByUserId(user.userId);
      setBatches(res.batches || []);
    } catch (err) {
      console.error('Failed to load user batches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
    if (refreshUser) {
      refreshUser().catch(() => {});
    }
  }, [user?.userId]);

  const handleRegisterBatchClick = () => {
    if (status === 'APPROVED') {
      onNavigate('new-batch');
    } else {
      setShowKycPrompt(true);
    }
  };

  const filteredBatches = batches.filter(
    (b) =>
      b.herbName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.species.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.batchId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Verification Banner */}
      {status !== 'APPROVED' && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
            status === 'UNDER_REVIEW'
              ? 'bg-[#FFF7DC] border-[#FFC220]/70 text-[#302D2B]'
              : status === 'REJECTED'
              ? 'bg-red-50 border-red-200 text-red-950'
              : 'bg-white border-botani-border text-[#302D2B]'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                status === 'UNDER_REVIEW'
                  ? 'bg-[#FFC220]/30 text-[#302D2B]'
                  : status === 'REJECTED'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-[#0053E2]/10 text-[#0053E2]'
              }`}
            >
              {status === 'UNDER_REVIEW' ? (
                <Clock className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-0.5">
              <h4 className="font-semibold text-sm text-[#302D2B]">
                {status === 'UNDER_REVIEW'
                  ? 'e-KYC Application Under Manual Review'
                  : status === 'REJECTED'
                  ? 'e-KYC Verification Action Required'
                  : 'Farmer / Collector e-KYC Verification Required'}
              </h4>
              <p className="text-xs text-[#66635C] leading-relaxed">
                {status === 'UNDER_REVIEW'
                  ? 'Your identity documents are under review by Quality Admins. You will be notified once approved.'
                  : status === 'REJECTED'
                  ? `Application remarks: ${user?.verificationRemarks || 'Please resubmit clear ID documents.'}`
                  : 'Complete e-KYC verification to unlock geo-tagged herb batch registration rights.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full md:w-auto fg-btn-primary text-xs py-2 px-4 shrink-0 touch-target"
          >
            <span>{status === 'UNDER_REVIEW' ? 'View Status' : 'Complete e-KYC'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Executive Welcome Header */}
      <div className="fg-card p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="fg-eyebrow">
            <Leaf className="w-3.5 h-3.5" />
            <span>Collector Portal • Source Origin</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B]">
            Welcome, {user?.name || 'Botanical Collector'}
          </h1>
          <div className="text-xs text-[#66635C] flex flex-wrap items-center gap-2">
            <span>
              Role: <strong className="text-[#302D2B]">{user?.role || 'Farmer'}</strong>
            </span>
            <span className="text-[#D4CFC3]">•</span>
            <span className="inline-flex items-center gap-1">
              Status:{' '}
              {status === 'APPROVED' ? (
                <span className="text-[#0053E2] font-semibold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
              ) : (
                <span className="text-[#B45309] font-semibold">{status}</span>
              )}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRegisterBatchClick}
          className="w-full md:w-auto fg-btn-primary shrink-0 touch-target"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Batch</span>
        </button>
      </div>

      {/* Ledger Summary Strip */}
      <div className="bg-white border border-botani-border rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-botani-border">
        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#66635C] font-semibold">
              Total Batches
            </div>
            <div className="text-2xl font-serif font-bold text-[#302D2B] mt-0.5 tabular-nums">
              {batches.length}
            </div>
          </div>
          <Tag className="w-4 h-4 text-[#0053E2]" />
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#66635C] font-semibold">
              Origin Stage
            </div>
            <div className="text-xl font-serif font-bold text-[#0053E2] mt-0.5">COLLECTED</div>
          </div>
          <ShieldCheck className="w-4 h-4 text-[#0053E2]" />
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#66635C] font-semibold">
              Collector Verification
            </div>
            <div className="text-xl font-serif font-bold text-[#302D2B] mt-0.5 uppercase">
              {status === 'APPROVED' ? 'Verified' : status}
            </div>
          </div>
          <MapPin className="w-4 h-4 text-[#0053E2]" />
        </div>
      </div>

      {/* Search & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#827F77]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search herb name, species, batch ID..."
            className="fg-input pl-10 pr-4 py-2.5 bg-white"
          />
        </div>

        <button
          type="button"
          onClick={fetchBatches}
          title="Refresh Batches"
          className="fg-btn-secondary py-2 px-3.5 text-xs self-end sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Batches Grid */}
      {loading ? (
        <div className="fg-card py-16 text-center text-[#66635C] space-y-2.5">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0053E2]" />
          <p className="text-sm font-medium">
            Fetching verified herb collection records from Firestore...
          </p>
        </div>
      ) : filteredBatches.length === 0 ? (
        <div className="bg-white border border-dashed border-botani-parchment-dark p-12 rounded-2xl text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#F3F0E9] text-[#A3AA98] flex items-center justify-center mx-auto">
            <Leaf className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-serif font-bold text-[#302D2B]">No Herb Batches Found</h3>
          <p className="text-xs text-[#66635C] max-w-md mx-auto">
            {searchQuery
              ? `No batches matching "${searchQuery}".`
              : 'You have not registered any botanical herb collections yet.'}
          </p>
          <button
            type="button"
            onClick={handleRegisterBatchClick}
            className="fg-btn-primary text-xs py-2 px-4 mt-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register First Batch</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBatches.map((batch) => (
            <div
              key={batch.batchId}
              onClick={() => onSelectBatch(batch.batchId)}
              className="group fg-card-interactive overflow-hidden cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 w-full overflow-hidden bg-[#F3F0E9]">
                  <img
                    src={batch.imageUrl}
                    alt={batch.herbName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLElement).setAttribute(
                        'src',
                        'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80'
                      );
                    }}
                  />
                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-md border border-botani-border text-[10px] font-bold uppercase tracking-wider text-[#0053E2] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0053E2]" />
                    <span>{batch.status}</span>
                  </div>
                  <div className="absolute bottom-3 right-3 bg-[#302D2B]/85 text-[#FCFAF6] font-mono text-[11px] px-2 py-0.5 rounded-md">
                    {batch.batchId}
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#302D2B] group-hover:text-[#0053E2] transition-colors">
                      {batch.herbName}
                    </h3>
                    <div className="text-xs font-serif italic text-[#66635C]">{batch.species}</div>
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-botani-border-subtle text-xs text-[#66635C]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#0053E2] shrink-0" />
                      <span>Collection Date: {batch.collectionDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#0053E2] shrink-0" />
                      <span className="font-mono text-[11px]">
                        {batch.latitude.toFixed(4)}°, {batch.longitude.toFixed(4)}°
                      </span>
                    </div>
                    {batch.collectorName && (
                      <div className="flex items-center gap-2 text-[#302D2B] font-medium pt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#A3AA98]" />
                        <span>
                          {batch.collectorName} ({batch.collectorRole || 'Farmer'})
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#FCFAF6] border-t border-botani-border flex items-center justify-between text-xs font-semibold text-[#0053E2] group-hover:bg-[#0053E2] group-hover:text-white transition-colors">
                <span>View Full Batch Provenance</span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Unverified e-KYC Modal Prompt */}
      {showKycPrompt && (
        <div className="fixed inset-0 bg-[#302D2B]/45 backdrop-blur-[2px] flex items-center justify-center p-4 z-[200]">
          <div className="bg-white max-w-md w-full rounded-2xl border border-botani-border p-6 sm:p-7 shadow-elevated space-y-5 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#FFC220]/25 text-[#302D2B] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-serif text-xl font-bold text-[#302D2B]">
                e-KYC Verification Required
              </h3>
              <p className="text-xs text-[#66635C] leading-relaxed">
                To issue verified geo-tagged botanical provenance records, your farmer/collector
                identity profile must be verified first.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FCFAF6] border border-botani-border text-xs text-left text-[#302D2B] space-y-1">
              <div className="font-semibold text-[#0053E2]">Current Status: {status}</div>
              {status === 'UNDER_REVIEW' ? (
                <div className="text-[#66635C]">
                  Your e-KYC submission is currently under manual review by Quality Admins.
                </div>
              ) : (
                <div className="text-[#66635C]">
                  Please submit your Kisan Card / Government ID details in your Profile section.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowKycPrompt(false)}
                className="fg-btn-secondary text-xs py-2.5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowKycPrompt(false);
                  onNavigate('profile');
                }}
                className="fg-btn-primary text-xs py-2.5"
              >
                Go to Profile &amp; KYC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
