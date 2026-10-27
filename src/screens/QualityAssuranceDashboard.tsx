import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import {
  HerbBatch,
  ManufacturingBatch,
  FinishedProductBatch,
  RawMaterialQAInspection,
  FinishedProductQARecord,
} from '../types/index.js';
import { apiService } from '../services/api.js';
import { firebaseService } from '../services/firebaseService.js';
import { blockchainService, BlockchainTxStatus } from '../services/blockchainService.js';
import { BlockchainTxModal } from '../components/BlockchainTxModal.js';
import { getExplorerTxUrl } from '../config/blockchain.js';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  FileText,
  ExternalLink,
  Zap,
  Beaker,
  PackageCheck,
  Factory,
  Search,
  Scale,
  Check,
  ShieldAlert,
  Sliders,
  Award,
  Layers,
  FileCheck,
  QrCode,
} from 'lucide-react';
import { ProductQrLabelModal } from '../components/ProductQrLabelModal.js';

interface QualityAssuranceDashboardProps {
  onNavigate: (screen: string) => void;
  onSelectBatch: (batchId: string) => void;
}

export const QualityAssuranceDashboard: React.FC<QualityAssuranceDashboardProps> = ({
  onNavigate,
  onSelectBatch,
}) => {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [allBatches, setAllBatches] = useState<HerbBatch[]>([]);
  const [mfgBatches, setMfgBatches] = useState<ManufacturingBatch[]>([]);
  const [finishedProducts, setFinishedProducts] = useState<FinishedProductBatch[]>([]);

  // Active tab
  const [activeTab, setActiveTab] = useState<'raw-inspections' | 'mfg-reviews' | 'fp-approvals' | 'certificates'>(
    'raw-inspections'
  );

  // Blockchain Transaction Modal state
  const [showTxModal, setShowTxModal] = useState(false);
  const [txModalTitle, setTxModalTitle] = useState('Signing Blockchain Transaction');
  const [txStatus, setTxStatus] = useState<BlockchainTxStatus>({ step: 'IDLE' });

  // Raw Material Inspection Modal
  const [inspectingRawBatch, setInspectingRawBatch] = useState<HerbBatch | null>(null);
  const [rawMoisture, setRawMoisture] = useState('6.8');
  const [rawPurity, setRawPurity] = useState('99.6');
  const [rawActiveCompound, setRawActiveCompound] = useState('3.2');
  const [rawForeignMatter, setRawForeignMatter] = useState('0.4');
  const [rawVisualCondition, setRawVisualCondition] = useState<'EXCELLENT' | 'GOOD' | 'ACCEPTABLE' | 'DEGRADED'>('EXCELLENT');
  const [rawPackagingCondition, setRawPackagingCondition] = useState<'SEALED_INTACT' | 'MOISTURE_PROTECTED' | 'TAMPERED' | 'DAMAGED'>('SEALED_INTACT');
  const [rawInspectedQty, setRawInspectedQty] = useState('25');
  const [rawCriteria, setRawCriteria] = useState('API / IP Pharmacopoeia Ashwagandha Standard 2026');
  const [rawDecision, setRawDecision] = useState<'APPROVED' | 'REJECTED' | 'REQUEST_RETESTING' | 'ON_HOLD'>('APPROVED');
  const [rawRejectionReason, setRawRejectionReason] = useState('');
  const [rawInspectionNotes, setRawInspectionNotes] = useState('Organoleptic and TLC tests meet Ayurvedic Pharmacopoeia of India (API) monographic specifications.');
  const [submittingRawInspection, setSubmittingRawInspection] = useState(false);

  // Finished Product QA Modal
  const [inspectingFp, setInspectingFp] = useState<FinishedProductBatch | null>(null);
  const [fpAssay, setFpAssay] = useState('5.15');
  const [fpHeavyMetals, setFpHeavyMetals] = useState<'PASSED' | 'FAILED'>('PASSED');
  const [fpMicrobial, setFpMicrobial] = useState<'SAFE' | 'FAILED'>('SAFE');
  const [fpPackagingIntegrity, setFpPackagingIntegrity] = useState<'INTACT' | 'DEFECTIVE'>('INTACT');
  const [fpLabeling, setFpLabeling] = useState<'COMPLIANT' | 'NON_COMPLIANT'>('COMPLIANT');
  const [fpDecision, setFpDecision] = useState<'APPROVED' | 'REJECTED' | 'ON_HOLD'>('APPROVED');
  const [fpRemarks, setFpRemarks] = useState('Passed dissolution, assay uniformity, and tamper-evident seal verification. Authorized for clinical and consumer release.');
  const [submittingFpQa, setSubmittingFpQa] = useState(false);

  // Module 4: QR Code Label Preview Modal
  const [selectedQrProduct, setSelectedQrProduct] = useState<FinishedProductBatch | null>(null);
  const [qrLoadingId, setQrLoadingId] = useState<string | null>(null);

  const handleOpenQrModal = async (fp: FinishedProductBatch) => {
    setQrLoadingId(fp.finishedProductBatchId);
    try {
      const verif = await apiService.generateOrGetPublicVerification(fp.finishedProductBatchId, user);
      setSelectedQrProduct({ ...fp, verificationCode: verif.verificationCode });
    } catch (e: any) {
      alert(`Failed to generate public verification QR: ${e.message}`);
    } finally {
      setQrLoadingId(null);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [allBatchesRes, mfgBatchesRes, fpRes] = await Promise.all([
        apiService.getAllBatches(),
        apiService.getAllManufacturingBatches(),
        apiService.getAllFinishedProducts(),
      ]);

      setAllBatches(allBatchesRes.batches || []);
      setMfgBatches(mfgBatchesRes.batches || []);
      setFinishedProducts(fpRes.products || []);
    } catch (err) {
      console.error('Failed to load QA data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Raw Materials Needing Inspection or Already Inspected
  const rawNeedingInspection = allBatches.filter(
    (b) =>
      (b.status === 'TESTED_PASSED' || b.status === 'AT_MANUFACTURER') &&
      !b.qaInspection
  );

  const rawInspected = allBatches.filter((b) => Boolean(b.qaInspection));

  // Finished products needing QA review
  const fpNeedingReview = finishedProducts.filter((p) => p.qualityStatus === 'PENDING_QA_REVIEW');
  const fpReviewed = finishedProducts.filter((p) => p.qualityStatus !== 'PENDING_QA_REVIEW');

  // Submit Raw Material Inspection
  const handleSubmitRawInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inspectingRawBatch) return;

    setSubmittingRawInspection(true);
    try {
      const updatedBatch = await apiService.saveRawMaterialQAInspection(
        inspectingRawBatch.batchId,
        {
          inspectionDate: new Date().toISOString().split('T')[0],
          moisturePercent: parseFloat(rawMoisture) || 0,
          purityPercent: parseFloat(rawPurity) || 0,
          activeCompoundPercent: parseFloat(rawActiveCompound) || 0,
          foreignMatterPercent: parseFloat(rawForeignMatter) || 0,
          visualCondition: rawVisualCondition,
          packagingCondition: rawPackagingCondition,
          quantityInspectedKg: parseFloat(rawInspectedQty) || 0,
          criteriaUsed: rawCriteria,
          decision: rawDecision,
          rejectionReason: rawRejectionReason,
          notes: rawInspectionNotes,
        },
        user
      );

      // Anchor on-chain proof if MetaMask available
      if (blockchainService.isMetaMaskInstalled() && updatedBatch.qaInspection?.recordHash) {
        try {
          setTxModalTitle(`Anchoring QA Inspection Proof On-Chain`);
          setShowTxModal(true);
          await blockchainService.storeRecordHashOnChain(
            inspectingRawBatch.batchId,
            'RAW_MATERIAL_QUALITY',
            updatedBatch.qaInspection.recordHash,
            (status) => setTxStatus(status)
          );
        } catch (chainErr) {
          console.warn('QA inspection blockchain anchoring skipped/deferred:', chainErr);
        }
      }

      setInspectingRawBatch(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to submit QA inspection.');
    } finally {
      setSubmittingRawInspection(false);
    }
  };

  // Submit Finished Product QA Certificate
  const handleSubmitFpQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inspectingFp) return;

    setSubmittingFpQa(true);
    try {
      const certNumber = `CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const updatedFp = await apiService.submitFinishedProductQA(
        inspectingFp.finishedProductBatchId,
        {
          finishedProductBatchId: inspectingFp.finishedProductBatchId,
          manufacturingBatchId: inspectingFp.manufacturingBatchId,
          reviewDate: new Date().toISOString().split('T')[0],
          assayActiveCompoundPercent: parseFloat(fpAssay) || 0,
          heavyMetalsStatus: fpHeavyMetals,
          microbialLimitsStatus: fpMicrobial,
          packagingIntegrityStatus: fpPackagingIntegrity,
          labelingCompliance: fpLabeling,
          decision: fpDecision,
          remarks: fpRemarks,
          certNumber,
        },
        user
      );

      // Anchor on-chain proof under the Finished Product Batch ID
      if (blockchainService.isMetaMaskInstalled() && updatedFp.qaRecord?.recordHash) {
        try {
          setTxModalTitle(`Anchoring QA Release Certificate #${certNumber} On-Chain`);
          setShowTxModal(true);
          const anchorRes = await blockchainService.storeRecordHashOnChain(
            inspectingFp.finishedProductBatchId,
            'FINISHED_PRODUCT_QUALITY',
            updatedFp.qaRecord.recordHash,
            (status) => setTxStatus(status)
          );
          if (anchorRes?.txHash) {
            updatedFp.txHash = anchorRes.txHash;
            if (updatedFp.qaRecord) {
              updatedFp.qaRecord.txHash = anchorRes.txHash;
            }
          }
        } catch (e) {
          console.warn('QA Certificate on-chain proof skipped/deferred:', e);
        }
      }

      // Immediately regenerate public verification projection so /verify screen reflects QA approval
      try {
        await firebaseService.generateOrGetPublicVerification(inspectingFp.finishedProductBatchId, user, true);
      } catch (pvErr) {
        console.warn('Could not regenerate public verification:', pvErr);
      }

      setInspectingFp(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to submit finished product QA review.');
    } finally {
      setSubmittingFpQa(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 md:px-12 py-6 sm:py-10 space-y-6 sm:space-y-10">
      {/* Blockchain Modal */}
      <BlockchainTxModal
        isOpen={showTxModal}
        status={txStatus}
        title={txModalTitle}
        onClose={() => setShowTxModal(false)}
      />

      {/* Hero Welcome Card */}
      <div className="bg-botani-surface p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl border border-botani-border shadow-elevated flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-3 max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-botani-green/10 border border-botani-green/20 text-forest text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-botani-green" />
            <span>Independent Quality Assurance & Regulatory Compliance Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-forest">
            Welcome, {user?.organization || user?.name}
          </h1>
          <p className="text-stone text-sm leading-relaxed">
            Verify laboratory test assays, conduct pre-manufacturing raw material quality inspections, audit in-process manufacturing checkpoints, and issue cryptographic Finished-Product Release Certificates on Ethereum Sepolia.
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-stone pt-1">
            <span className="flex items-center gap-1 font-semibold text-botani-green">
              <Award className="w-4 h-4 text-gold" /> Authorized Pharmacopoeial Auditor
            </span>
            <span>•</span>
            <span className="font-mono">Inspector Wallet: {user?.walletAddress ? `${user.walletAddress.substring(0, 8)}...${user.walletAddress.substring(user.walletAddress.length - 6)}` : 'Connected'}</span>
          </div>
        </div>

        <button
          onClick={fetchData}
          title="Refresh Data"
          className="p-3 rounded-full bg-ivory border border-parchment text-stone hover:text-forest transition-colors shrink-0 shadow-card touch-target"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Raw Inspections Pending</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-botani-text mt-2">{rawNeedingInspection.length}</div>
          <div className="text-[11px] text-amber-600 font-medium mt-1">Awaiting QA audit</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Raw Batches Approved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-botani-text mt-2">
            {rawInspected.filter((b) => b.qaInspection?.decision === 'APPROVED').length}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-1">Cleared for manufacture</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Products in QA Review</span>
            <PackageCheck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-botani-text mt-2">{fpNeedingReview.length}</div>
          <div className="text-[11px] text-purple-600 font-medium mt-1">Pending release certificate</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Release Certificates Issued</span>
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-botani-text mt-2">
            {fpReviewed.filter((p) => p.qualityStatus === 'APPROVED').length}
          </div>
          <div className="text-[11px] text-blue-600 font-medium mt-1">Anchored on Ethereum</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-botani-border overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab('raw-inspections')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'raw-inspections'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Beaker className="w-4 h-4" />
          <span>Raw-Material Quality Inspections ({rawNeedingInspection.length} Pending)</span>
        </button>

        <button
          onClick={() => setActiveTab('mfg-reviews')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'mfg-reviews'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Factory className="w-4 h-4" />
          <span>In-Process Manufacturing Audits ({mfgBatches.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('fp-approvals')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'fp-approvals'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          <span>Finished-Product Release Approvals ({fpNeedingReview.length} Pending)</span>
        </button>

        <button
          onClick={() => setActiveTab('certificates')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'certificates'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Issued QA Certificates & Audit Trail</span>
        </button>
      </div>

      {/* TAB 1: RAW MATERIAL INSPECTIONS */}
      {activeTab === 'raw-inspections' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Raw-Material Quality Inspections</h2>
            <p className="text-xs text-botani-muted mt-0.5">
              Review chemical assays, moisture, active Withanolides, and foreign matter before approving raw materials for pharmaceutical formulation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rawNeedingInspection.map((batch) => (
              <div
                key={batch.batchId}
                className="bg-botani-surface p-6 rounded-3xl border border-amber-500/30 shadow-card flex flex-col justify-between space-y-4 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500"></div>

                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[11px] font-mono text-botani-muted uppercase tracking-wider">{batch.batchId}</div>
                      <h3 className="text-lg font-serif font-bold text-botani-text">{batch.herbName}</h3>
                      <div className="text-xs text-botani-muted font-serif italic">{batch.species}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                      Needs QA Audit
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-botani-bg border border-botani-border space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Available Weight:</span>
                      <strong className="text-botani-text">{batch.remainingQuantityKg ?? batch.quantityKg ?? 500} kg</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Current Custodian:</span>
                      <strong className="text-botani-text">{batch.currentOwnerName || 'Unknown'}</strong>
                    </div>
                    {batch.labRecord && (
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Lab Active Assay:</span>
                        <strong className="text-botani-green">{batch.labRecord.activeCompoundPercent}% Withanolides</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-botani-border">
                  <button
                    onClick={() => onSelectBatch(batch.batchId)}
                    className="flex-1 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs font-semibold text-botani-text transition-colors flex items-center justify-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" /> Details
                  </button>
                  <button
                    onClick={() => setInspectingRawBatch(batch)}
                    className="flex-1 py-2 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1 shadow-sm"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Inspect & Decide
                  </button>
                </div>
              </div>
            ))}
          </div>

          {rawNeedingInspection.length === 0 && (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-2">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 opacity-80" />
              <div className="font-serif text-lg font-bold text-botani-text">All Raw Materials Inspected</div>
              <p className="text-xs text-botani-muted">All active lab-tested raw materials have completed quality inspection.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: IN-PROCESS MANUFACTURING AUDITS */}
      {activeTab === 'mfg-reviews' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Manufacturing Processing Audits</h2>
            <p className="text-xs text-botani-muted mt-0.5">
              Audit equipment logs, operating parameters, and extraction yield controls for active manufacturing batches.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mfgBatches.map((mfg) => (
              <div
                key={mfg.manufacturingBatchId}
                className="bg-botani-surface p-6 rounded-3xl border border-botani-border shadow-card space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[11px] font-mono text-botani-muted uppercase tracking-wider">{mfg.manufacturingBatchId}</div>
                    <h3 className="text-lg font-serif font-bold text-botani-text">{mfg.productName}</h3>
                    <div className="text-xs text-botani-muted">{mfg.manufacturerOrg}</div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    mfg.status === 'COMPLETED' ? 'bg-teal-500/10 text-teal-700' : 'bg-blue-500/10 text-blue-700'
                  }`}>
                    {mfg.status}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-botani-bg border border-botani-border space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-botani-muted">Batch Size:</span>
                    <strong className="text-botani-text">{mfg.targetBatchSize} {mfg.unit}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-botani-muted">Stages Recorded:</span>
                    <strong className="text-botani-green">{mfg.steps?.length || 0} stages</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-botani-muted">Operator:</span>
                    <span className="text-botani-text">{mfg.responsibleOperator}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-botani-border">
                  <div className="text-xs font-semibold text-botani-muted">Logged Stage Proofs:</div>
                  {(mfg.steps || []).slice(0, 3).map((st, i) => (
                    <div key={i} className="text-xs flex items-center justify-between text-botani-text">
                      <span className="truncate max-w-[200px]">• {st.stepName}</span>
                      <span className="text-[10px] text-emerald-600 font-bold font-mono">OK</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FINISHED PRODUCT RELEASE APPROVALS */}
      {activeTab === 'fp-approvals' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Finished-Product Release Approvals</h2>
            <p className="text-xs text-botani-muted mt-0.5">
              Review packaged Ayurvedic formulations. Conduct assay verification, packaging inspection, and issue release certificates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {fpNeedingReview.map((fp) => (
              <div
                key={fp.finishedProductBatchId}
                className="bg-botani-surface p-6 rounded-3xl border border-purple-500/30 shadow-card flex flex-col justify-between space-y-4 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-1.5 h-full bg-purple-500"></div>

                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[11px] font-mono text-botani-muted uppercase tracking-wider">{fp.finishedProductBatchId}</div>
                      <h3 className="text-lg font-serif font-bold text-botani-text">{fp.productName}</h3>
                      <div className="text-xs text-botani-muted">{fp.productCategory} • SKU: {fp.sku}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-800 text-[10px] font-bold uppercase tracking-wider">
                      Pending QA
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-botani-bg border border-botani-border space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Production Qty:</span>
                      <strong className="text-botani-text">{fp.productionQuantity} {fp.unit}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Manufacturer:</span>
                      <strong className="text-botani-text">{fp.manufacturerOrg}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Source Mfg Batch:</span>
                      <span className="font-mono text-botani-green">{fp.manufacturingBatchId}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setInspectingFp(fp)}
                  className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Award className="w-4 h-4" />
                  <span>Review & Issue Release Certificate</span>
                </button>
              </div>
            ))}
          </div>

          {fpNeedingReview.length === 0 && (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-2">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 opacity-80" />
              <div className="font-serif text-lg font-bold text-botani-text">No Finished Products Pending Review</div>
              <p className="text-xs text-botani-muted">All packaged batches have been audited and certified.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ISSUED CERTIFICATES & AUDIT TRAIL */}
      {activeTab === 'certificates' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Issued Quality Certificates & Audit Trail</h2>
            <p className="text-xs text-botani-muted mt-0.5">
              Immutable quality certificates cryptographically verified and anchored on Ethereum Sepolia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {fpReviewed.map((fp) => (
              <div
                key={fp.finishedProductBatchId}
                className="bg-botani-surface p-6 rounded-3xl border border-botani-border shadow-card space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-mono text-botani-green font-bold">Certificate #{fp.qaRecord?.certNumber || 'PENDING'}</div>
                    <h3 className="text-lg font-serif font-bold text-botani-text mt-0.5">{fp.productName}</h3>
                    <div className="text-xs text-botani-muted">Batch #{fp.finishedProductBatchId}</div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    fp.qualityStatus === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-800' : 'bg-red-500/10 text-red-800'
                  }`}>
                    {fp.qualityStatus}
                  </span>
                </div>

                {fp.qaRecord && (
                  <div className="p-4 rounded-2xl bg-botani-bg border border-botani-border space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Assay Potency:</span>
                      <strong className="text-botani-text">{fp.qaRecord.assayActiveCompoundPercent}% Withanolides</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Heavy Metals & Microbes:</span>
                      <strong className="text-emerald-600">PASSED & SAFE</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-botani-muted">Auditing Officer:</span>
                      <span className="text-botani-text">{fp.qaRecord.inspectorName} ({fp.qaRecord.inspectorOrg || 'QA Dept'})</span>
                    </div>
                    <div className="text-[11px] text-botani-muted italic pt-1 border-t border-botani-border">
                      "{fp.qaRecord.remarks}"
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-botani-border">
                  <button
                    onClick={() => handleOpenQrModal(fp)}
                    disabled={qrLoadingId === fp.finishedProductBatchId}
                    className="px-3 py-1.5 rounded-full bg-botani-green/10 hover:bg-botani-green/20 text-botani-green font-semibold flex items-center gap-1.5 transition-colors border border-botani-green/20 text-[11px]"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{qrLoadingId === fp.finishedProductBatchId ? 'Generating...' : 'Product QR Label'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <div className="font-mono text-[10px] text-botani-muted truncate max-w-[140px]">
                      Hash: {fp.qaRecord?.recordHash?.slice(0, 10)}...
                    </div>
                    {fp.txHash && (
                      <a
                        href={getExplorerTxUrl(fp.txHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-botani-green hover:underline flex items-center gap-1 font-semibold text-[11px]"
                      >
                        <span>Sepolia Proof</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: RAW MATERIAL QA INSPECTION */}
      {inspectingRawBatch && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-6 z-[200]">
          <div className="bg-botani-surface max-w-lg w-full rounded-3xl border border-botani-border p-8 shadow-elevated space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-botani-text">Raw-Material QA Inspection</h3>
                <p className="text-xs text-botani-muted mt-0.5">Batch #{inspectingRawBatch.batchId} ({inspectingRawBatch.herbName})</p>
              </div>
              <button onClick={() => setInspectingRawBatch(null)} className="p-2 rounded-full hover:bg-botani-bg">✕</button>
            </div>

            <form onSubmit={handleSubmitRawInspection} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Moisture (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={rawMoisture}
                    onChange={(e) => setRawMoisture(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Purity (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={rawPurity}
                    onChange={(e) => setRawPurity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Active Withanolides (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={rawActiveCompound}
                    onChange={(e) => setRawActiveCompound(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Foreign Matter (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={rawForeignMatter}
                    onChange={(e) => setRawForeignMatter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Visual Condition</label>
                  <select
                    value={rawVisualCondition}
                    onChange={(e) => setRawVisualCondition(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  >
                    <option value="EXCELLENT">Excellent</option>
                    <option value="GOOD">Good</option>
                    <option value="ACCEPTABLE">Acceptable</option>
                    <option value="DEGRADED">Degraded</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Packaging Condition</label>
                  <select
                    value={rawPackagingCondition}
                    onChange={(e) => setRawPackagingCondition(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  >
                    <option value="SEALED_INTACT">Sealed & Intact</option>
                    <option value="MOISTURE_PROTECTED">Moisture Protected</option>
                    <option value="TAMPERED">Tampered</option>
                    <option value="DAMAGED">Damaged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Pharmacopoeia Criteria</label>
                <input
                  type="text"
                  value={rawCriteria}
                  onChange={(e) => setRawCriteria(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Audit Decision *</label>
                <select
                  value={rawDecision}
                  onChange={(e) => setRawDecision(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm font-bold text-botani-text"
                >
                  <option value="APPROVED">APPROVE - Certified for Manufacturing</option>
                  <option value="REJECTED">REJECT - Fails Monographic Limits</option>
                  <option value="ON_HOLD">ON HOLD - Pending Retesting</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Inspection Notes</label>
                <textarea
                  rows={2}
                  value={rawInspectionNotes}
                  onChange={(e) => setRawInspectionNotes(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submittingRawInspection}
                className="w-full py-3.5 rounded-2xl bg-botani-green hover:bg-botani-green-dark text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingRawInspection ? <Clock className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>Sign QA Inspection Record on Sepolia</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: FINISHED PRODUCT RELEASE CERTIFICATE */}
      {inspectingFp && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-6 z-[200]">
          <div className="bg-botani-surface max-w-lg w-full rounded-3xl border border-botani-border p-8 shadow-elevated space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-botani-text">Finished-Product Release Audit</h3>
                <p className="text-xs text-botani-muted mt-0.5">{inspectingFp.productName} (#{inspectingFp.finishedProductBatchId})</p>
              </div>
              <button onClick={() => setInspectingFp(null)} className="p-2 rounded-full hover:bg-botani-bg">✕</button>
            </div>

            <form onSubmit={handleSubmitFpQa} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Finished Product Active Assay (%) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={fpAssay}
                  onChange={(e) => setFpAssay(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Heavy Metals Status</label>
                  <select
                    value={fpHeavyMetals}
                    onChange={(e) => setFpHeavyMetals(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  >
                    <option value="PASSED">PASSED (Below Detection Limit)</option>
                    <option value="FAILED">FAILED (Exceeds Limit)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Microbial Limits</label>
                  <select
                    value={fpMicrobial}
                    onChange={(e) => setFpMicrobial(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  >
                    <option value="SAFE">SAFE (Zero Pathogens)</option>
                    <option value="FAILED">FAILED (Contaminated)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Packaging Integrity</label>
                  <select
                    value={fpPackagingIntegrity}
                    onChange={(e) => setFpPackagingIntegrity(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  >
                    <option value="INTACT">INTACT (Induction Sealed)</option>
                    <option value="DEFECTIVE">DEFECTIVE (Seal Compromised)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Labeling Compliance</label>
                  <select
                    value={fpLabeling}
                    onChange={(e) => setFpLabeling(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  >
                    <option value="COMPLIANT">COMPLIANT (Ayush / FSSAI)</option>
                    <option value="NON_COMPLIANT">NON-COMPLIANT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Release Decision *</label>
                <select
                  value={fpDecision}
                  onChange={(e) => setFpDecision(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm font-bold text-botani-text"
                >
                  <option value="APPROVED">APPROVE - Release to Market / Distribution</option>
                  <option value="REJECTED">REJECT - Quarantine & Destroy</option>
                  <option value="ON_HOLD">ON HOLD - Further Stability Testing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Certificate Remarks</label>
                <textarea
                  rows={2}
                  value={fpRemarks}
                  onChange={(e) => setFpRemarks(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submittingFpQa}
                className="w-full py-3.5 rounded-2xl bg-botani-green hover:bg-botani-green-dark text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingFpQa ? <Clock className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
                <span>Issue Certificate & Anchor on Sepolia</span>
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Module 4: Product QR Packaging Label Modal */}
      {selectedQrProduct && (
        <ProductQrLabelModal
          isOpen={Boolean(selectedQrProduct)}
          onClose={() => setSelectedQrProduct(null)}
          finishedProduct={selectedQrProduct}
          verificationCode={selectedQrProduct.verificationCode}
        />
      )}
    </div>
  );
};
