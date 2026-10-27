import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import {
  HerbBatch,
  ManufacturingBatch,
  FinishedProductBatch,
  ManufacturingStep,
  MaterialConsumptionRecord,
} from '../types/index.js';
import { apiService } from '../services/api.js';
import { firebaseService } from '../services/firebaseService.js';
import { blockchainService, BlockchainTxStatus } from '../services/blockchainService.js';
import { BlockchainTxModal } from '../components/BlockchainTxModal.js';
import { getExplorerTxUrl } from '../config/blockchain.js';
import {
  Factory,
  Boxes,
  PackageCheck,
  FlaskConical,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowUpRight,
  Plus,
  RefreshCw,
  AlertCircle,
  FileText,
  ExternalLink,
  Zap,
  Layers,
  Inbox,
  Sparkles,
  Search,
  Scale,
  Activity,
  Check,
  ChevronRight,
  ShieldAlert,
  QrCode,
} from 'lucide-react';
import { ProductQrLabelModal } from '../components/ProductQrLabelModal.js';

interface ManufacturerDashboardProps {
  onNavigate: (screen: string) => void;
  onSelectBatch: (batchId: string) => void;
}

export const ManufacturerDashboard: React.FC<ManufacturerDashboardProps> = ({
  onNavigate,
  onSelectBatch,
}) => {
  const { user } = useAuth();

  // Data states
  const [loading, setLoading] = useState(true);
  const [allBatches, setAllBatches] = useState<HerbBatch[]>([]);
  const [mfgBatches, setMfgBatches] = useState<ManufacturingBatch[]>([]);
  const [finishedProducts, setFinishedProducts] = useState<FinishedProductBatch[]>([]);
  const [selectedMfgBatch, setSelectedMfgBatch] = useState<ManufacturingBatch | null>(null);

  // Active tab
  const [activeTab, setActiveTab] = useState<
    'incoming' | 'inventory' | 'mfg-batches' | 'stages' | 'finished-products' | 'genealogy'
  >('inventory');

  // Blockchain Transaction Modal state
  const [showTxModal, setShowTxModal] = useState(false);
  const [txModalTitle, setTxModalTitle] = useState('Signing Blockchain Transaction');
  const [txStatus, setTxStatus] = useState<BlockchainTxStatus>({ step: 'IDLE' });

  // Acceptance state
  const [processingAcceptId, setProcessingAcceptId] = useState<string | null>(null);

  // Create Manufacturing Batch Modal state
  const [showCreateMfgModal, setShowCreateMfgModal] = useState(false);
  const [mfgProductName, setMfgProductName] = useState('Ashwagandha KSM-66 Standardized Capsules');
  const [mfgCategory, setMfgCategory] = useState('Capsules');
  const [mfgDescription, setMfgDescription] = useState('Standardized 5% Withanolides full-spectrum root extract capsules.');
  const [facilityLocation, setFacilityLocation] = useState(user?.organization ? `${user.organization} GMP Facility, Unit 2` : 'AyurPharma GMP Plant, Sector 4');
  const [manufacturingProcess, setManufacturingProcess] = useState('Hydroalcoholic Extraction, Spray Drying & Encapsulation');
  const [targetBatchSize, setTargetBatchSize] = useState('1000');
  const [mfgUnit, setMfgUnit] = useState('Bottles (60 Capsules)');
  const [expectedYield, setExpectedYield] = useState('980');
  const [responsibleOperator, setResponsibleOperator] = useState(user?.name || 'Production Lead');
  const [mfgNotes, setMfgNotes] = useState('Manufactured in compliance with Schedule T GMP norms.');
  const [selectedRawBatchId, setSelectedRawBatchId] = useState<string>('');
  const [consumeKg, setConsumeKg] = useState<string>('200');
  const [createMfgError, setCreateMfgError] = useState<string | null>(null);
  const [submittingMfg, setSubmittingMfg] = useState(false);

  // Add Step Modal state
  const [showAddStepModal, setShowAddStepModal] = useState(false);
  const [stepName, setStepName] = useState('Hydroalcoholic Extraction & Filtration');
  const [stepEquipment, setStepEquipment] = useState('SS-316 Stainless Extraction Tank #2');
  const [stepInputQty, setStepInputQty] = useState('200');
  const [stepOutputQty, setStepOutputQty] = useState('190');
  const [stepParamKey, setStepParamKey] = useState('Temperature');
  const [stepParamVal, setStepParamVal] = useState('65°C');
  const [stepObservations, setStepObservations] = useState('Clean extract obtained, optimal withanolide solubility observed.');
  const [submittingStep, setSubmittingStep] = useState(false);

  // Create Finished Product Modal state
  const [showCreateFpModal, setShowCreateFpModal] = useState(false);
  const [fpMfgId, setFpMfgId] = useState<string>('');
  const [fpName, setFpName] = useState('Pure Ashwagandha Root Extract 500mg');
  const [fpCategory, setFpCategory] = useState('Herbal Supplements');
  const [fpSku, setFpSku] = useState('ASH-KSM66-60CAPS');
  const [fpQuantity, setFpQuantity] = useState('950');
  const [fpUnit, setFpUnit] = useState('Bottles');
  const [fpPackagingDate, setFpPackagingDate] = useState(new Date().toISOString().split('T')[0]);
  const [fpExpiryDate, setFpExpiryDate] = useState(
    new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [submittingFp, setSubmittingFp] = useState(false);

  // Genealogy Search
  const [genealogySearch, setGenealogySearch] = useState('');
  const [genealogyResult, setGenealogyResult] = useState<{
    rawMaterials: HerbBatch[];
    manufacturingBatch?: ManufacturingBatch;
    finishedProducts: FinishedProductBatch[];
  } | null>(null);
  const [genealogyLoading, setGenealogyLoading] = useState(false);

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

      if (mfgBatchesRes.batches && mfgBatchesRes.batches.length > 0 && !selectedMfgBatch) {
        setSelectedMfgBatch(mfgBatchesRes.batches[0]);
      }
    } catch (err) {
      console.error('Failed to load manufacturer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Computed subsets
  const incomingTransfers = allBatches.filter(
    (b) =>
      b.pendingOwnerId === user?.userId &&
      (b.transferStatus === 'PENDING_ACCEPTANCE' || b.transferStatus === 'WAITING_FOR_RESPONSE')
  );

  const ownedRawMaterials = allBatches.filter((b) => b.currentOwnerId === user?.userId);

  // Eligible raw materials: owned by manufacturer, passed lab or QA, and has remaining quantity > 0
  const eligibleRawMaterials = ownedRawMaterials.filter((b) => {
    const remaining = b.remainingQuantityKg ?? b.quantityKg ?? 0;
    const isTested =
      b.status === 'TESTED_PASSED' ||
      b.status === 'APPROVED_FOR_MANUFACTURING' ||
      b.status === 'PARTIALLY_CONSUMED' ||
      b.status === 'AT_MANUFACTURER';
    return isTested && remaining > 0;
  });

  // Overview stats
  const totalApprovedKg = eligibleRawMaterials.reduce(
    (sum, b) => sum + (b.remainingQuantityKg ?? b.quantityKg ?? 0),
    0
  );
  const pendingQaFpCount = finishedProducts.filter((p) => p.qualityStatus === 'PENDING_QA_REVIEW').length;
  const approvedFpCount = finishedProducts.filter((p) => p.qualityStatus === 'APPROVED').length;

  // Handle Accept Transfer on Sepolia
  const handleAcceptTransfer = async (batch: HerbBatch) => {
    if (!user) return;
    setProcessingAcceptId(batch.batchId);
    let realTxHash: string | undefined = undefined;

    try {
      if (blockchainService.isMetaMaskInstalled()) {
        setTxModalTitle(`Accepting Custody of Batch #${batch.batchId}`);
        setShowTxModal(true);
        try {
          const res = await blockchainService.acceptTransferOnChain(batch.batchId, (status) =>
            setTxStatus(status)
          );
          realTxHash = res.txHash;
        } catch (chainErr: any) {
          console.warn('On-chain accept cancelled or failed:', chainErr);
          setProcessingAcceptId(null);
          return;
        }
      }

      await firebaseService.acceptTransfer(batch.batchId, user, realTxHash);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to accept transfer.');
    } finally {
      setProcessingAcceptId(null);
    }
  };

  // Handle Create Manufacturing Batch
  const handleCreateMfgBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedRawBatchId) {
      setCreateMfgError('Please select a raw material batch to consume.');
      return;
    }

    const consumeNum = parseFloat(consumeKg);
    if (isNaN(consumeNum) || consumeNum <= 0) {
      setCreateMfgError('Please enter a valid consumption quantity.');
      return;
    }

    setSubmittingMfg(true);
    setCreateMfgError(null);

    try {
      const createdBatch = await apiService.createManufacturingBatch({
        productName: mfgProductName,
        productCategory: mfgCategory,
        description: mfgDescription,
        manufacturer: user,
        facilityLocation,
        manufacturingProcess,
        targetBatchSize: parseFloat(targetBatchSize) || 1000,
        unit: mfgUnit,
        rawMaterialInputs: [{ rawBatchId: selectedRawBatchId, quantityConsumedKg: consumeNum }],
        expectedYield: parseFloat(expectedYield) || 980,
        responsibleOperator,
        notes: mfgNotes,
      });

      // Optionally anchor on-chain proof if MetaMask available
      if (blockchainService.isMetaMaskInstalled() && createdBatch.recordHash) {
        try {
          setTxModalTitle(`Anchoring Manufacturing Batch #${createdBatch.manufacturingBatchId} On-Chain`);
          setShowTxModal(true);
          await blockchainService.storeRecordHashOnChain(
            selectedRawBatchId,
            'MANUFACTURING_CREATED',
            createdBatch.recordHash,
            (status) => setTxStatus(status)
          );
        } catch (chainErr) {
          console.warn('Optional on-chain anchoring deferred:', chainErr);
        }
      }

      setShowCreateMfgModal(false);
      setSelectedMfgBatch(createdBatch);
      await fetchData();
      setActiveTab('mfg-batches');
    } catch (err: any) {
      setCreateMfgError(err.message || 'Failed to create manufacturing batch.');
    } finally {
      setSubmittingMfg(false);
    }
  };

  // Handle Add Manufacturing Step
  const handleAddStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedMfgBatch) return;

    setSubmittingStep(true);
    try {
      const updated = await apiService.addManufacturingStep(
        selectedMfgBatch.manufacturingBatchId,
        {
          stepName,
          sequenceNumber: (selectedMfgBatch.steps?.length || 0) + 1,
          startDate: new Date().toISOString(),
          completionDate: new Date().toISOString(),
          inputQuantity: parseFloat(stepInputQty) || 0,
          outputQuantity: parseFloat(stepOutputQty) || 0,
          equipmentUsed: stepEquipment,
          parameters: { [stepParamKey]: stepParamVal },
          observations: stepObservations,
          status: 'COMPLETED',
        },
        user
      );

      // On-chain proof anchoring
      const lastStep = updated.steps[updated.steps.length - 1];
      if (blockchainService.isMetaMaskInstalled() && lastStep?.recordHash && updated.rawMaterialInputs[0]) {
        try {
          setTxModalTitle(`Anchoring Step Proof (${stepName}) On-Chain`);
          setShowTxModal(true);
          await blockchainService.storeRecordHashOnChain(
            updated.rawMaterialInputs[0].rawBatchId,
            'MANUFACTURING_STEP',
            lastStep.recordHash,
            (status) => setTxStatus(status)
          );
        } catch (e) {
          console.warn('Step proof blockchain anchoring skipped/deferred:', e);
        }
      }

      setSelectedMfgBatch(updated);
      setShowAddStepModal(false);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to record processing step.');
    } finally {
      setSubmittingStep(false);
    }
  };

  // Handle Create Finished Product
  const handleCreateFinishedProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !fpMfgId) return;

    setSubmittingFp(true);
    try {
      const createdFp = await apiService.createFinishedProductBatch({
        manufacturingBatchId: fpMfgId,
        productName: fpName,
        productCategory: fpCategory,
        sku: fpSku,
        productionQuantity: parseFloat(fpQuantity) || 0,
        unit: fpUnit,
        packagingDate: fpPackagingDate,
        expiryDate: fpExpiryDate,
        manufacturer: user,
      });

      // Optionally anchor on-chain proof
      const linkedMfg = mfgBatches.find((m) => m.manufacturingBatchId === fpMfgId);
      const rawId = linkedMfg?.rawMaterialInputs[0]?.rawBatchId;
      if (blockchainService.isMetaMaskInstalled() && createdFp.recordHash && rawId) {
        try {
          setTxModalTitle(`Anchoring Finished Product #${createdFp.finishedProductBatchId} On-Chain`);
          setShowTxModal(true);
          await blockchainService.storeRecordHashOnChain(
            rawId,
            'FINISHED_PRODUCT_CREATED',
            createdFp.recordHash,
            (status) => setTxStatus(status)
          );
        } catch (e) {
          console.warn('Finished product on-chain proof skipped/deferred:', e);
        }
      }

      setShowCreateFpModal(false);
      await fetchData();
      setActiveTab('finished-products');
    } catch (err: any) {
      alert(err.message || 'Failed to create finished product.');
    } finally {
      setSubmittingFp(false);
    }
  };

  // Handle Traceability Genealogy Lookup
  const handleGenealogySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genealogySearch.trim()) return;

    setGenealogyLoading(true);
    try {
      const res = await apiService.getBatchTraceabilityGenealogy(genealogySearch.trim());
      setGenealogyResult(res);
    } catch (err: any) {
      alert(err.message || 'Traceability record not found.');
      setGenealogyResult(null);
    } finally {
      setGenealogyLoading(false);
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
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-botani-green/10 via-transparent to-transparent pointer-events-none rounded-full blur-3xl"></div>

        <div className="space-y-3 max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-xs font-semibold uppercase tracking-wider">
            <Factory className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ayurvedic Manufacturing & Quality Operations Unit</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-botani-text">
            Welcome, {user?.organization || user?.name}
          </h1>
          <p className="text-botani-muted text-xs sm:text-sm leading-relaxed">
            Manage incoming raw materials, register production batches, track real-time processing stages, and release verified pharmaceutical-grade Ayurvedic finished products with immutable cryptographic audit trails on Ethereum Sepolia.
          </p>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-botani-muted pt-1">
            <span className="flex items-center gap-1 font-semibold text-botani-green">
              <ShieldCheck className="w-4 h-4" /> Schedule T GMP Certified
            </span>
            <span>•</span>
            <span className="font-mono text-[11px] sm:text-xs">Owner Wallet: {user?.walletAddress ? `${user.walletAddress.substring(0, 6)}...${user.walletAddress.substring(user.walletAddress.length - 4)}` : 'Connected'}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto shrink-0 relative z-10">
          <button
            onClick={() => {
              if (eligibleRawMaterials.length > 0) {
                setSelectedRawBatchId(eligibleRawMaterials[0].batchId);
              }
              setShowCreateMfgModal(true);
            }}
            disabled={eligibleRawMaterials.length === 0}
            className="w-full sm:w-auto px-4 sm:px-5 py-3 rounded-full bg-botani-green hover:bg-botani-green-dark text-white font-medium text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed touch-target"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Register Manufacturing Batch</span>
          </button>

          <button
            onClick={fetchData}
            title="Refresh Data"
            className="p-3 rounded-full bg-botani-bg border border-botani-border text-botani-muted hover:text-botani-green transition-colors self-center touch-target"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stat Cards (PRD Section 7) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Eligible Raw</span>
            <Boxes className="w-4 h-4 text-botani-green" />
          </div>
          <div className="text-2xl font-serif font-bold text-forest mt-2">{eligibleRawMaterials.length}</div>
          <div className="text-[11px] text-botani-green font-medium mt-1">Available for use</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Incoming</span>
            <Inbox className="w-4 h-4 text-terracotta" />
          </div>
          <div className="text-2xl font-serif font-bold text-forest mt-2">{incomingTransfers.length}</div>
          <div className="text-[11px] text-terracotta font-medium mt-1">Pending accept</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Total Stock</span>
            <Scale className="w-4 h-4 text-gold" />
          </div>
          <div className="text-2xl font-serif font-bold text-forest mt-2">{totalApprovedKg} <span className="text-xs font-sans text-stone">kg</span></div>
          <div className="text-[11px] text-gold font-medium mt-1">Unconsumed weight</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Mfg Batches</span>
            <Factory className="w-4 h-4 text-forest" />
          </div>
          <div className="text-2xl font-serif font-bold text-forest mt-2">{mfgBatches.length}</div>
          <div className="text-[11px] text-forest font-medium mt-1">In processing</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>QA Pending</span>
            <Clock className="w-4 h-4 text-stone" />
          </div>
          <div className="text-2xl font-serif font-bold text-forest mt-2">{pendingQaFpCount}</div>
          <div className="text-[11px] text-stone font-medium mt-1">Awaiting certificate</div>
        </div>

        <div className="bg-botani-surface p-5 rounded-2xl border border-botani-border shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-botani-muted flex items-center justify-between">
            <span>Approved FP</span>
            <PackageCheck className="w-4 h-4 text-botani-green" />
          </div>
          <div className="text-2xl font-serif font-bold text-forest mt-2">{approvedFpCount}</div>
          <div className="text-[11px] text-botani-green font-medium mt-1">Released products</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-botani-border overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'inventory'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Raw Material Inventory ({eligibleRawMaterials.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('incoming')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'incoming'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Incoming Transfers ({incomingTransfers.length})</span>
          {incomingTransfers.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('mfg-batches')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'mfg-batches'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Factory className="w-4 h-4" />
          <span>Manufacturing Batches ({mfgBatches.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('stages')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'stages'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Processing Stages & Controls</span>
        </button>

        <button
          onClick={() => setActiveTab('finished-products')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'finished-products'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          <span>Finished Products ({finishedProducts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('genealogy')}
          className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'genealogy'
              ? 'border-botani-green text-botani-green'
              : 'border-transparent text-botani-muted hover:text-botani-text'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>360° Traceability Tree</span>
        </button>
      </div>

      {/* TAB 1: INVENTORY & ELIGIBLE RAW MATERIALS */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-botani-text">Approved Raw Material Inventory</h2>
              <p className="text-xs text-botani-muted mt-0.5">
                Botanical raw materials tested and verified with active Withanolide potency. Available for manufacturing consumption.
              </p>
            </div>
            {eligibleRawMaterials.length > 0 && (
              <button
                onClick={() => {
                  setSelectedRawBatchId(eligibleRawMaterials[0].batchId);
                  setShowCreateMfgModal(true);
                }}
                className="px-4 py-2 rounded-full bg-botani-green text-white text-xs font-semibold flex items-center gap-2 shadow-sm hover:bg-botani-green-dark transition-all self-start"
              >
                <Plus className="w-3.5 h-3.5" /> Use in Manufacturing Batch
              </button>
            )}
          </div>

          {eligibleRawMaterials.length === 0 ? (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-4">
              <Boxes className="w-12 h-12 mx-auto text-botani-muted opacity-40" />
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-bold text-botani-text">No Eligible Raw Materials Found</h3>
                <p className="text-xs text-botani-muted max-w-md mx-auto">
                  To begin manufacturing, accept an incoming batch from a Testing Laboratory and ensure it has passed laboratory assays.
                </p>
              </div>
              {incomingTransfers.length > 0 && (
                <button
                  onClick={() => setActiveTab('incoming')}
                  className="px-4 py-2 rounded-full bg-botani-bg border border-botani-border text-xs font-semibold text-botani-green hover:bg-botani-green hover:text-white transition-all inline-flex items-center gap-1.5"
                >
                  <span>View {incomingTransfers.length} Incoming Transfer(s)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {eligibleRawMaterials.map((batch) => {
                const remaining = batch.remainingQuantityKg ?? batch.quantityKg ?? 0;
                const total = batch.quantityKg ?? 500;
                const percentLeft = Math.round((remaining / total) * 100);

                return (
                  <div
                    key={batch.batchId}
                    className="bg-botani-surface p-6 rounded-3xl border border-botani-border shadow-card hover:border-botani-green/50 transition-all flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-[11px] font-mono text-botani-muted uppercase tracking-wider">{batch.batchId}</div>
                          <h3 className="text-lg font-serif font-bold text-botani-text">{batch.herbName}</h3>
                          <div className="text-xs font-serif italic text-botani-muted">{batch.species}</div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                          Ready for Mfg
                        </span>
                      </div>

                      {/* Remaining Quantity Bar */}
                      <div className="space-y-1.5 p-3 rounded-2xl bg-botani-bg border border-botani-border">
                        <div className="flex justify-between text-xs">
                          <span className="text-botani-muted">Unconsumed Stock:</span>
                          <span className="font-bold text-botani-text">{remaining} kg / {total} kg</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-botani-border overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              percentLeft > 40 ? 'bg-botani-green' : percentLeft > 15 ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${percentLeft}%` }}
                          ></div>
                        </div>
                        <div className="text-[10px] text-right text-botani-muted">{percentLeft}% available</div>
                      </div>

                      {/* Lab Test Highlights */}
                      {batch.labRecord ? (
                        <div className="text-xs space-y-1 pt-1 text-botani-muted">
                          <div className="flex items-center justify-between">
                            <span>Active Assay:</span>
                            <span className="font-semibold text-botani-text">{batch.labRecord.activeCompoundPercent}% Withanolides</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Lab Certificate:</span>
                            <span className="font-mono text-botani-green">{batch.labRecord.certNumber}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-amber-600 font-medium">Standard QA verification pending</div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-botani-border">
                      <button
                        onClick={() => onSelectBatch(batch.batchId)}
                        className="flex-1 py-2 rounded-xl bg-botani-bg border border-botani-border hover:bg-botani-border text-xs font-semibold text-botani-text transition-colors flex items-center justify-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" /> Details
                      </button>
                      <button
                        onClick={() => {
                          setSelectedRawBatchId(batch.batchId);
                          setShowCreateMfgModal(true);
                        }}
                        className="flex-1 py-2 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1 shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" /> Consume
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INCOMING TRANSFERS */}
      {activeTab === 'incoming' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Incoming Raw Material Transfers</h2>
            <p className="text-xs text-botani-muted mt-0.5">
              Batches dispatched to your manufacturing facility on Ethereum Sepolia. Click "Accept Ownership" to sign MetaMask and transfer on-chain custody.
            </p>
          </div>

          {incomingTransfers.length === 0 ? (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-2">
              <Inbox className="w-10 h-10 mx-auto text-botani-muted opacity-40" />
              <div className="font-serif text-lg font-bold text-botani-text">No Incoming Custody Transfers</div>
              <p className="text-xs text-botani-muted">When laboratories dispatch tested raw materials to you, they will appear here for signature.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {incomingTransfers.map((batch) => (
                <div
                  key={batch.batchId}
                  className="bg-botani-surface p-6 rounded-3xl border border-amber-500/30 shadow-card flex flex-col justify-between space-y-5 relative overflow-hidden"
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
                        Pending Accept
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-botani-bg border border-botani-border space-y-1 text-xs">
                      <div className="text-botani-muted">From Sender:</div>
                      <div className="font-bold text-botani-text">{batch.currentOwnerName}</div>
                      <div className="text-[11px] text-botani-muted">{batch.currentOwnerRole} • {batch.currentOwnerOrg}</div>
                    </div>

                    <div className="text-xs text-botani-muted flex items-center justify-between">
                      <span>Quantity:</span>
                      <strong className="text-botani-text">{batch.quantityKg || 500} kg</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => handleAcceptTransfer(batch)}
                    disabled={processingAcceptId === batch.batchId}
                    className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {processingAcceptId === batch.batchId ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        <span>Accepting on Sepolia...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accept Ownership on Blockchain</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MANUFACTURING BATCHES */}
      {activeTab === 'mfg-batches' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-botani-text">Manufacturing Batches</h2>
              <p className="text-xs text-botani-muted mt-0.5">
                Active and completed manufacturing batches registered with cryptographic material consumption proofs.
              </p>
            </div>
            <button
              onClick={() => {
                if (eligibleRawMaterials.length > 0) {
                  setSelectedRawBatchId(eligibleRawMaterials[0].batchId);
                }
                setShowCreateMfgModal(true);
              }}
              disabled={eligibleRawMaterials.length === 0}
              className="px-4 py-2 rounded-full bg-botani-green text-white text-xs font-semibold flex items-center gap-2 shadow-sm hover:bg-botani-green-dark transition-all self-start disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Register New Batch
            </button>
          </div>

          {mfgBatches.length === 0 ? (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-2">
              <Factory className="w-10 h-10 mx-auto text-botani-muted opacity-40" />
              <div className="font-serif text-lg font-bold text-botani-text">No Manufacturing Batches Created</div>
              <p className="text-xs text-botani-muted">Click "Register Manufacturing Batch" to convert verified raw herbs into Ayurvedic formulations.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mfgBatches.map((mfg) => (
                <div
                  key={mfg.manufacturingBatchId}
                  onClick={() => {
                    setSelectedMfgBatch(mfg);
                    setActiveTab('stages');
                  }}
                  className={`bg-botani-surface p-6 rounded-3xl border shadow-card cursor-pointer transition-all flex flex-col justify-between space-y-4 ${
                    selectedMfgBatch?.manufacturingBatchId === mfg.manufacturingBatchId
                      ? 'border-botani-green ring-2 ring-botani-green/20'
                      : 'border-botani-border hover:border-botani-green/50'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-[11px] font-mono text-botani-muted uppercase tracking-wider">{mfg.manufacturingBatchId}</div>
                        <h3 className="text-lg font-serif font-bold text-botani-text">{mfg.productName}</h3>
                        <div className="text-xs text-botani-muted font-medium">{mfg.productCategory}</div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        mfg.status === 'COMPLETED' ? 'bg-teal-500/10 text-teal-700 border border-teal-500/20' : 'bg-blue-500/10 text-blue-700 border border-blue-500/20'
                      }`}>
                        {mfg.status}
                      </span>
                    </div>

                    <p className="text-xs text-botani-muted line-clamp-2">{mfg.description}</p>

                    <div className="p-3 rounded-2xl bg-botani-bg border border-botani-border space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Target Batch Size:</span>
                        <strong className="text-botani-text">{mfg.targetBatchSize} {mfg.unit}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Raw Material Inputs:</span>
                        <strong className="text-botani-green">
                          {mfg.rawMaterialInputs.map((r) => `${r.quantityConsumedKg}kg (${r.herbName})`).join(', ')}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Process:</span>
                        <span className="text-botani-text truncate max-w-[180px]">{mfg.manufacturingProcess}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-botani-border text-xs">
                    <div className="text-botani-muted font-medium flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" />
                      <span>{mfg.steps?.length || 0} Stages Logged</span>
                    </div>
                    <span className="text-botani-green font-semibold flex items-center gap-1">
                      Manage Stages <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PROCESSING STAGES & QUALITY CONTROLS */}
      {activeTab === 'stages' && (
        <div className="space-y-6">
          {selectedMfgBatch ? (
            <div className="bg-botani-surface p-8 rounded-3xl border border-botani-border shadow-card space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-botani-border">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-botani-muted">Active Production Batch</div>
                  <h2 className="text-2xl font-serif font-bold text-botani-text">{selectedMfgBatch.productName}</h2>
                  <div className="text-xs text-botani-muted flex items-center gap-2 mt-1">
                    <span className="font-mono text-botani-green font-semibold">{selectedMfgBatch.manufacturingBatchId}</span>
                    <span>•</span>
                    <span>Facility: {selectedMfgBatch.facilityLocation}</span>
                    <span>•</span>
                    <span>Operator: {selectedMfgBatch.responsibleOperator}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowAddStepModal(true)}
                    className="px-4 py-2.5 rounded-full bg-botani-green hover:bg-botani-green-dark text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Log Next Stage
                  </button>

                  <button
                    onClick={() => {
                      setFpMfgId(selectedMfgBatch.manufacturingBatchId);
                      setFpName(selectedMfgBatch.productName);
                      setFpCategory(selectedMfgBatch.productCategory);
                      setShowCreateFpModal(true);
                    }}
                    className="px-4 py-2.5 rounded-full bg-botani-text hover:bg-botani-green text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
                  >
                    <PackageCheck className="w-3.5 h-3.5" /> Pack into Finished Product
                  </button>
                </div>
              </div>

              {/* Step Timeline */}
              <div className="space-y-4">
                <h3 className="font-serif text-lg font-bold text-botani-text flex items-center gap-2">
                  <Layers className="w-4 h-4 text-botani-green" />
                  <span>Sequential Manufacturing Stages & Quality Checkpoints</span>
                </h3>

                <div className="relative pl-6 space-y-6 pt-2">
                  <div className="absolute left-[11px] top-4 bottom-4 w-0.5 bg-botani-border"></div>

                  {(selectedMfgBatch.steps || []).map((step, idx) => (
                    <div key={step.stepId || idx} className="relative z-10 bg-botani-bg p-5 rounded-2xl border border-botani-border space-y-3">
                      <div className="absolute -left-[30px] top-5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white text-white flex items-center justify-center text-[10px] font-bold">
                        {step.sequenceNumber || idx + 1}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-botani-text">{step.stepName}</h4>
                          <div className="text-xs text-botani-muted">
                            Responsible: <strong className="text-botani-text">{step.responsibleUserName}</strong> • Equipment: {step.equipmentUsed}
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 text-[10px] font-bold uppercase self-start">
                          {step.status}
                        </span>
                      </div>

                      {step.observations && (
                        <p className="text-xs text-botani-muted bg-botani-surface p-3 rounded-xl border border-botani-border">
                          {step.observations}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 text-botani-muted">
                        <div>
                          Input: <strong className="text-botani-text">{step.inputQuantity} kg</strong> ➔ Output: <strong className="text-botani-text">{step.outputQuantity} kg</strong>
                        </div>
                        {step.recordHash && (
                          <div className="font-mono text-[10px] text-botani-green flex items-center gap-1">
                            <Zap className="w-3 h-3" /> Hash: {step.recordHash.substring(0, 16)}...
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-2">
              <Layers className="w-10 h-10 mx-auto text-botani-muted opacity-40" />
              <div className="font-serif text-lg font-bold text-botani-text">No Batch Selected</div>
              <p className="text-xs text-botani-muted">Select a manufacturing batch from the Manufacturing Batches tab to view and advance its production stages.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FINISHED PRODUCTS */}
      {activeTab === 'finished-products' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-botani-text">Released Finished Products</h2>
              <p className="text-xs text-botani-muted mt-0.5">
                Formulated Ayurvedic products packaged and sent for independent Quality Assurance Certification.
              </p>
            </div>
            {mfgBatches.length > 0 && (
              <button
                onClick={() => {
                  setFpMfgId(mfgBatches[0].manufacturingBatchId);
                  setFpName(mfgBatches[0].productName);
                  setFpCategory(mfgBatches[0].productCategory);
                  setShowCreateFpModal(true);
                }}
                className="px-4 py-2 rounded-full bg-botani-green text-white text-xs font-semibold flex items-center gap-2 shadow-sm hover:bg-botani-green-dark transition-all self-start"
              >
                <Plus className="w-3.5 h-3.5" /> Pack New Product Batch
              </button>
            )}
          </div>

          {finishedProducts.length === 0 ? (
            <div className="p-12 rounded-3xl border border-dashed border-botani-border text-center bg-botani-surface space-y-2">
              <PackageCheck className="w-10 h-10 mx-auto text-botani-muted opacity-40" />
              <div className="font-serif text-lg font-bold text-botani-text">No Finished Product Batches Registered</div>
              <p className="text-xs text-botani-muted">After completing manufacturing processing, pack the formulation into a finished product batch.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {finishedProducts.map((fp) => (
                <div
                  key={fp.finishedProductBatchId}
                  className="bg-botani-surface p-6 rounded-3xl border border-botani-border shadow-card flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-[11px] font-mono text-botani-muted uppercase tracking-wider">{fp.finishedProductBatchId}</div>
                        <h3 className="text-lg font-serif font-bold text-botani-text">{fp.productName}</h3>
                        <div className="text-xs text-botani-muted font-medium">{fp.productCategory} • SKU: {fp.sku}</div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        fp.qualityStatus === 'APPROVED'
                          ? 'bg-emerald-500/10 text-emerald-800 border border-emerald-500/20'
                          : fp.qualityStatus === 'REJECTED'
                          ? 'bg-red-500/10 text-red-700 border border-red-500/20'
                          : 'bg-amber-500/10 text-amber-800 border border-amber-500/20'
                      }`}>
                        {fp.qualityStatus === 'APPROVED' ? 'QA Certified' : fp.qualityStatus}
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-botani-bg border border-botani-border space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Production Quantity:</span>
                        <strong className="text-botani-text">{fp.productionQuantity} {fp.unit}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Source Mfg Batch:</span>
                        <span className="font-mono text-botani-green">{fp.manufacturingBatchId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-botani-muted">Expiry Date:</span>
                        <span className="text-botani-text">{fp.expiryDate}</span>
                      </div>
                    </div>

                    {fp.qaRecord ? (
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-1">
                        <div className="font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>QA Certificate #{fp.qaRecord.certNumber}</span>
                        </div>
                        <div className="text-[11px]">
                          Assay: {fp.qaRecord.assayActiveCompoundPercent}% Withanolides • Inspector: {fp.qaRecord.inspectorName}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Submitted for independent QA review. Distribution pending approval.</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-botani-border flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      onClick={() => handleOpenQrModal(fp)}
                      disabled={qrLoadingId === fp.finishedProductBatchId}
                      className="px-3 py-1.5 rounded-full bg-botani-green/10 hover:bg-botani-green/20 text-botani-green font-semibold flex items-center gap-1.5 transition-colors border border-botani-green/20"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>{qrLoadingId === fp.finishedProductBatchId ? 'Generating...' : 'Packaging QR Label'}</span>
                    </button>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setGenealogySearch(fp.finishedProductBatchId);
                          setActiveTab('genealogy');
                        }}
                        className="text-botani-green font-semibold hover:underline flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Provenance
                      </button>
                      {fp.txHash && (
                        <a
                          href={getExplorerTxUrl(fp.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-botani-muted hover:text-botani-text flex items-center gap-1"
                        >
                          <span>Explorer</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: 360° TRACEABILITY GENEALOGY TREE */}
      {activeTab === 'genealogy' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Botanical-to-Bottle Traceability Tree</h2>
            <p className="text-xs text-botani-muted mt-0.5">
              Trace forward from raw harvested roots to packaged formulations, or backward from finished product barcodes back to the origin farm.
            </p>
          </div>

          <form onSubmit={handleGenealogySearch} className="flex gap-2 max-w-xl">
            <input
              type="text"
              value={genealogySearch}
              onChange={(e) => setGenealogySearch(e.target.value)}
              placeholder="Enter Batch ID (e.g. BTC-2026-..., MFG-2026-..., FP-2026-...)"
              className="flex-1 px-4 py-3 rounded-2xl bg-botani-surface border border-botani-border focus:border-botani-green text-sm outline-none transition-all"
            />
            <button
              type="submit"
              disabled={genealogyLoading}
              className="px-6 py-3 rounded-2xl bg-botani-green hover:bg-botani-green-dark text-white font-medium text-xs transition-colors flex items-center gap-2"
            >
              {genealogyLoading ? <Clock className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Trace Provenance</span>
            </button>
          </form>

          {genealogyResult && (
            <div className="bg-botani-surface p-8 rounded-3xl border border-botani-border shadow-elevated space-y-8">
              <div className="flex items-center justify-between pb-4 border-b border-botani-border">
                <h3 className="font-serif text-xl font-bold text-botani-text">Complete Provenance Genealogy</h3>
                <span className="px-3 py-1 rounded-full bg-botani-green/10 text-botani-green text-xs font-semibold">
                  Multi-Tier Parent-Child Linkage
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
                {/* Stage 1: Agricultural Raw Material */}
                <div className="p-5 rounded-2xl bg-botani-bg border border-botani-border space-y-3">
                  <div className="text-xs font-mono uppercase text-emerald-800 font-bold">1. Botanical Raw Harvest</div>
                  {genealogyResult.rawMaterials.map((raw) => (
                    <div key={raw.batchId} className="space-y-1.5 text-xs">
                      <div className="font-bold text-botani-text text-sm">{raw.herbName}</div>
                      <div className="text-botani-muted font-mono">{raw.batchId}</div>
                      <div className="text-botani-muted">Cultivator: {raw.collectorName}</div>
                      <div className="text-botani-muted">Total Harvest: {raw.quantityKg} kg</div>
                      {raw.labRecord && (
                        <div className="text-emerald-800 font-medium">Assay: {raw.labRecord.activeCompoundPercent}% Withanolides</div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Stage 2: Manufacturing Batch */}
                <div className="p-5 rounded-2xl bg-botani-bg border border-botani-border space-y-3">
                  <div className="text-xs font-mono uppercase text-blue-700 font-bold">2. Manufacturing Processing</div>
                  {genealogyResult.manufacturingBatch ? (
                    <div className="space-y-1.5 text-xs">
                      <div className="font-bold text-botani-text text-sm">{genealogyResult.manufacturingBatch.productName}</div>
                      <div className="text-botani-muted font-mono">{genealogyResult.manufacturingBatch.manufacturingBatchId}</div>
                      <div className="text-botani-muted">Manufacturer: {genealogyResult.manufacturingBatch.manufacturerOrg}</div>
                      <div className="text-botani-muted">Process: {genealogyResult.manufacturingBatch.manufacturingProcess}</div>
                      <div className="text-blue-700 font-medium">{genealogyResult.manufacturingBatch.steps?.length || 0} stages recorded</div>
                    </div>
                  ) : (
                    <div className="text-xs text-botani-muted">No manufacturing batch linked yet.</div>
                  )}
                </div>

                {/* Stage 3: Finished Products */}
                <div className="p-5 rounded-2xl bg-botani-bg border border-botani-border space-y-3">
                  <div className="text-xs font-mono uppercase text-teal-700 font-bold">3. Packaged Finished Product</div>
                  {genealogyResult.finishedProducts.length > 0 ? (
                    genealogyResult.finishedProducts.map((fp) => (
                      <div key={fp.finishedProductBatchId} className="space-y-1.5 text-xs">
                        <div className="font-bold text-botani-text text-sm">{fp.productName}</div>
                        <div className="text-botani-muted font-mono">{fp.finishedProductBatchId}</div>
                        <div className="text-botani-muted">Production: {fp.productionQuantity} {fp.unit}</div>
                        <div className="text-teal-700 font-medium">Status: {fp.qualityStatus}</div>
                        {fp.qaRecord && (
                          <div className="text-emerald-800 font-bold">CoA #{fp.qaRecord.certNumber}</div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-botani-muted">No finished products packaged from this batch yet.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: REGISTER MANUFACTURING BATCH */}
      {showCreateMfgModal && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-6 z-[200]">
          <div className="bg-botani-surface max-w-xl w-full rounded-3xl border border-botani-border p-8 shadow-elevated space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-botani-text">Register Manufacturing Batch</h3>
                <p className="text-xs text-botani-muted mt-0.5">Formulate Ayurvedic products using lab-verified raw materials.</p>
              </div>
              <button
                onClick={() => setShowCreateMfgModal(false)}
                className="p-2 rounded-full hover:bg-botani-bg text-botani-muted"
              >
                ✕
              </button>
            </div>

            {createMfgError && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{createMfgError}</span>
              </div>
            )}

            <form onSubmit={handleCreateMfgBatch} className="space-y-4">
              {/* Product Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">
                    Finished Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={mfgProductName}
                    onChange={(e) => setMfgProductName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm outline-none focus:border-botani-green"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">
                    Product Category *
                  </label>
                  <select
                    value={mfgCategory}
                    onChange={(e) => setMfgCategory(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm outline-none focus:border-botani-green"
                  >
                    <option value="Capsules">Vegetarian Capsules</option>
                    <option value="Standardized Extract">Standardized Extract (Powder)</option>
                    <option value="Churna">Churna (Traditional Root Powder)</option>
                    <option value="Syrup / Arishta">Syrup / Arishta Formulation</option>
                    <option value="Tablets">Tablets / Vati</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">
                  Product Description
                </label>
                <textarea
                  rows={2}
                  value={mfgDescription}
                  onChange={(e) => setMfgDescription(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs outline-none focus:border-botani-green"
                />
              </div>

              {/* Raw Material Selection & Consumption Validation (PRD Section 11) */}
              <div className="p-4 rounded-2xl bg-botani-bg border border-botani-border space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-botani-green flex items-center gap-1.5">
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Select Input Raw Material to Consume *</span>
                </div>

                <div>
                  <select
                    value={selectedRawBatchId}
                    onChange={(e) => setSelectedRawBatchId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-surface border border-botani-border text-xs outline-none focus:border-botani-green font-medium"
                  >
                    {eligibleRawMaterials.map((r) => {
                      const avail = r.remainingQuantityKg ?? r.quantityKg ?? 0;
                      return (
                        <option key={r.batchId} value={r.batchId}>
                          {r.batchId} • {r.herbName} ({avail} kg available)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-botani-muted mb-1">
                    Quantity to Consume (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    required
                    value={consumeKg}
                    onChange={(e) => setConsumeKg(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-surface border border-botani-border text-xs font-bold text-botani-text outline-none focus:border-botani-green"
                  />
                </div>
              </div>

              {/* Process & Facility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">
                    Manufacturing Process *
                  </label>
                  <input
                    type="text"
                    required
                    value={manufacturingProcess}
                    onChange={(e) => setManufacturingProcess(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs outline-none focus:border-botani-green"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">
                    Facility Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={facilityLocation}
                    onChange={(e) => setFacilityLocation(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs outline-none focus:border-botani-green"
                  />
                </div>
              </div>

              {/* Yield & Operator */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-botani-muted mb-1">Batch Size</label>
                  <input
                    type="number"
                    value={targetBatchSize}
                    onChange={(e) => setTargetBatchSize(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-botani-muted mb-1">Unit</label>
                  <input
                    type="text"
                    value={mfgUnit}
                    onChange={(e) => setMfgUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-botani-muted mb-1">Operator</label>
                  <input
                    type="text"
                    value={responsibleOperator}
                    onChange={(e) => setResponsibleOperator(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingMfg}
                className="w-full py-3.5 rounded-2xl bg-botani-green hover:bg-botani-green-dark text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingMfg ? <Clock className="w-4 h-4 animate-spin" /> : <Factory className="w-4 h-4" />}
                <span>Register Batch & Record Consumption</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD MANUFACTURING STEP */}
      {showAddStepModal && selectedMfgBatch && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-6 z-[200]">
          <div className="bg-botani-surface max-w-lg w-full rounded-3xl border border-botani-border p-8 shadow-elevated space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-botani-text">Record Processing Stage</h3>
                <p className="text-xs text-botani-muted mt-0.5">Batch #{selectedMfgBatch.manufacturingBatchId}</p>
              </div>
              <button onClick={() => setShowAddStepModal(false)} className="p-2 rounded-full hover:bg-botani-bg">✕</button>
            </div>

            <form onSubmit={handleAddStep} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Step Name *</label>
                <select
                  value={stepName}
                  onChange={(e) => setStepName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm outline-none focus:border-botani-green"
                >
                  <option value="Raw-Material Receipt & Quality Verification">Raw-Material Receipt & Quality Verification</option>
                  <option value="Cleaning, Sorting & Foreign Matter Removal">Cleaning, Sorting & Foreign Matter Removal</option>
                  <option value="Drying & Moisture Control">Drying & Moisture Control</option>
                  <option value="Grinding, Pulverization & Mesh Sieving">Grinding, Pulverization & Mesh Sieving</option>
                  <option value="Hydroalcoholic Extraction & Filtration">Hydroalcoholic Extraction & Filtration</option>
                  <option value="Concentration & Spray Drying">Concentration & Spray Drying</option>
                  <option value="Blending & Active Compound Standardization">Blending & Active Compound Standardization</option>
                  <option value="Encapsulation / Tableting">Encapsulation / Tableting</option>
                  <option value="Final In-Process Quality Check">Final In-Process Quality Check</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Equipment Used *</label>
                <input
                  type="text"
                  required
                  value={stepEquipment}
                  onChange={(e) => setStepEquipment(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm outline-none focus:border-botani-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Input Qty (kg)</label>
                  <input
                    type="number"
                    value={stepInputQty}
                    onChange={(e) => setStepInputQty(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Output Qty (kg)</label>
                  <input
                    type="number"
                    value={stepOutputQty}
                    onChange={(e) => setStepOutputQty(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Process Observations & Deviations</label>
                <textarea
                  rows={2}
                  value={stepObservations}
                  onChange={(e) => setStepObservations(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs outline-none focus:border-botani-green"
                />
              </div>

              <button
                type="submit"
                disabled={submittingStep}
                className="w-full py-3.5 rounded-2xl bg-botani-green hover:bg-botani-green-dark text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingStep ? <Clock className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Sign & Save Step Proof</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CREATE FINISHED PRODUCT */}
      {showCreateFpModal && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-6 z-[200]">
          <div className="bg-botani-surface max-w-lg w-full rounded-3xl border border-botani-border p-8 shadow-elevated space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-botani-text">Create Finished Product Batch</h3>
                <p className="text-xs text-botani-muted mt-0.5">Package manufactured batch for final QA release.</p>
              </div>
              <button onClick={() => setShowCreateFpModal(false)} className="p-2 rounded-full hover:bg-botani-bg">✕</button>
            </div>

            <form onSubmit={handleCreateFinishedProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={fpName}
                  onChange={(e) => setFpName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm outline-none focus:border-botani-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Category</label>
                  <input
                    type="text"
                    value={fpCategory}
                    onChange={(e) => setFpCategory(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Product SKU *</label>
                  <input
                    type="text"
                    required
                    value={fpSku}
                    onChange={(e) => setFpSku(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Packaged Quantity</label>
                  <input
                    type="number"
                    value={fpQuantity}
                    onChange={(e) => setFpQuantity(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Unit</label>
                  <input
                    type="text"
                    value={fpUnit}
                    onChange={(e) => setFpUnit(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Packaging Date</label>
                  <input
                    type="date"
                    value={fpPackagingDate}
                    onChange={(e) => setFpPackagingDate(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={fpExpiryDate}
                    onChange={(e) => setFpExpiryDate(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-botani-bg border border-botani-border text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingFp}
                className="w-full py-3.5 rounded-2xl bg-botani-green hover:bg-botani-green-dark text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingFp ? <Clock className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
                <span>Create & Submit for QA Review</span>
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
