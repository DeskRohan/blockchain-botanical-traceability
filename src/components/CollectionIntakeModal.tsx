import React, { useEffect, useMemo, useState } from 'react';
import {
  CollectionEvidenceFile,
  CollectionRecord,
  HerbBatch,
  User,
} from '../types/index.js';
import { firebaseService } from '../services/firebaseService.js';
import { computeCanonicalSha256 } from '../services/cryptoUtils.js';
import { blockchainService, BlockchainTxStatus } from '../services/blockchainService.js';
import {
  X,
  AlertCircle,
  MapPin,
  Upload,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Trash2,
  FileText,
  Scale,
  Sprout,
  ClipboardCheck,
  Loader2,
} from 'lucide-react';

interface CollectionIntakeModalProps {
  isOpen: boolean;
  batch: HerbBatch;
  user: User;
  onClose: () => void;
  onSuccess: () => void;
  onTxProgress: (title: string, status: BlockchainTxStatus, showModal: boolean) => void;
}

type StepIndex = 1 | 2 | 3 | 4;

export const CollectionIntakeModal: React.FC<CollectionIntakeModalProps> = ({
  isOpen,
  batch,
  user,
  onClose,
  onSuccess,
  onTxProgress,
}) => {
  const [step, setStep] = useState<StepIndex>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Unique Intake ID
  const [intakeId] = useState(
    () => `INT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`
  );

  // Registered suppliers from Firebase
  const [suppliers, setSuppliers] = useState<User[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState(batch.collectorId || '');

  // Section 1: Herb & Supplier
  const [plantPart, setPlantPart] = useState<
    '' | 'Root' | 'Leaf' | 'Stem' | 'Flower' | 'Seed' | 'Bark' | 'Other'
  >('');
  const [varietyOrGrade, setVarietyOrGrade] = useState('');
  const [harvestDate, setHarvestDate] = useState(batch.collectionDate || '');
  const [sourceFarmId, setSourceFarmId] = useState('');

  // Section 2: Quantity & Collection
  const [grossWeight, setGrossWeight] = useState('');
  const [tareWeight, setTareWeight] = useState('');
  const [unit, setUnit] = useState<'' | 'kg' | 'g' | 'quintal' | 'ton'>('');
  const [bagCount, setBagCount] = useState('');
  const [weighingMethod, setWeighingMethod] = useState('');
  const [weighingSlipRef, setWeighingSlipRef] = useState('');

  const [centerName, setCenterName] = useState(user.organization || user.name || '');
  const [actualLocation, setActualLocation] = useState('');
  const [gpsCoords, setGpsCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [fetchingGps, setFetchingGps] = useState(false);
  const [receivedAt, setReceivedAt] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );

  // Section 3: Inspection, Packaging & Evidence (all start unselected / NOT_ASSESSED)
  const [visualCondition, setVisualCondition] = useState<
    '' | 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'NOT_ASSESSED'
  >('');
  const [moistureCondition, setMoistureCondition] = useState('');
  const [moisturePercent, setMoisturePercent] = useState('');
  const [visibleContamination, setVisibleContamination] = useState<
    '' | 'NONE' | 'MINOR' | 'SEVERE' | 'NOT_ASSESSED'
  >('');
  const [foreignMatter, setForeignMatter] = useState<
    '' | 'NONE' | 'TRACE' | 'EXCESSIVE' | 'NOT_ASSESSED'
  >('');
  const [pestOrFungalSigns, setPestOrFungalSigns] = useState<
    '' | 'NONE' | 'SUSPECTED' | 'CONFIRMED' | 'NOT_ASSESSED'
  >('');
  const [odourAndAppearance, setOdourAndAppearance] = useState('');
  const [inspectionRemarks, setInspectionRemarks] = useState('');

  const [packagingType, setPackagingType] = useState('');
  const [packagingMaterial, setPackagingMaterial] = useState('');
  const [packagingCondition, setPackagingCondition] = useState<
    '' | 'AIR_TIGHT' | 'MOISTURE_PROOF' | 'STANDARD_BAG' | 'REQUIRING_REPACK'
  >('');
  const [sealStatus, setSealStatus] = useState<'' | 'SEALED' | 'UNSEALED' | 'TAMPERED'>('');
  const [storageConditions, setStorageConditions] = useState('');
  const [storageLocationRef, setStorageLocationRef] = useState('');

  const [evidenceFiles, setEvidenceFiles] = useState<CollectionEvidenceFile[]>([]);
  const [uploadCategory, setUploadCategory] =
    useState<CollectionEvidenceFile['category']>('HERB_PHOTO');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Section 4: Intake Decision (no auto-approval)
  const [intakeStatus, setIntakeStatus] = useState<
    '' | 'ACCEPTED' | 'REJECTED' | 'PENDING_INSPECTION'
  >('');
  const [acceptedQty, setAcceptedQty] = useState('');
  const [rejectedQty, setRejectedQty] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLoadingSuppliers(true);
    firebaseService
      .getAllUsers()
      .then(({ users }) => {
        const eligible = users.filter(
          (u) => u.role === 'Farmer' || u.role === 'Wild Collector'
        );
        setSuppliers(eligible);
        if (!selectedSupplierId && batch.collectorId) {
          setSelectedSupplierId(batch.collectorId);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSuppliers(false));
  }, [isOpen, batch.collectorId]);

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.userId === selectedSupplierId) || null,
    [suppliers, selectedSupplierId]
  );

  // Calculated Net Quantity
  const netQuantity = useMemo(() => {
    const g = parseFloat(grossWeight);
    const t = parseFloat(tareWeight);
    if (Number.isNaN(g) || Number.isNaN(t)) return null;
    return Number((g - t).toFixed(3));
  }, [grossWeight, tareWeight]);

  if (!isOpen) return null;

  const handleFetchGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Enter location manually.');
      return;
    }
    setFetchingGps(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        };
        setGpsCoords(coords);
        if (!actualLocation.trim()) {
          setActualLocation(`${coords.latitude}° N, ${coords.longitude}° E`);
        }
        setFetchingGps(false);
      },
      () => {
        setError('Location permission denied or unavailable. Please enter location manually.');
        setFetchingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingFile(true);
    setUploadProgress(0);
    try {
      const uploaded = await firebaseService.uploadCollectionEvidence(
        batch.batchId,
        intakeId,
        uploadCategory,
        file,
        user.userId,
        setUploadProgress
      );
      setEvidenceFiles((prev) => [...prev, uploaded]);
    } catch (err: any) {
      setError(err.message || 'Evidence upload failed.');
    } finally {
      setUploadingFile(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const validateStep = (targetStep: StepIndex): string | null => {
    if (targetStep === 1) {
      if (!plantPart) return 'Select the botanical plant part.';
      if (!harvestDate) return 'Enter a valid harvest/collection date.';
      if (!selectedSupplierId) return 'Select a registered farmer or supplier.';
    }
    if (targetStep === 2) {
      const g = parseFloat(grossWeight);
      const t = parseFloat(tareWeight);
      const bags = parseInt(bagCount, 10);
      if (Number.isNaN(g) || g <= 0) return 'Gross weight must be a positive number.';
      if (Number.isNaN(t) || t < 0) return 'Tare weight must be 0 or greater.';
      if (t >= g) return 'Tare weight cannot equal or exceed gross weight.';
      if (!unit) return 'Select a measurement unit.';
      if (Number.isNaN(bags) || bags <= 0) return 'Number of bags/containers must be positive.';
      if (!weighingMethod.trim()) return 'Specify the weighing method.';
      if (!centerName.trim()) return 'Collection centre name is required.';
      if (!actualLocation.trim()) return 'Actual collection location is required.';
      if (!receivedAt) return 'Received date and time are required.';
    }
    if (targetStep === 3) {
      if (!visualCondition) return 'Select visual condition (or Not Assessed).';
      if (!moistureCondition.trim()) return 'Enter moisture condition.';
      if (!visibleContamination) return 'Select visible contamination status.';
      if (!foreignMatter) return 'Select foreign matter status.';
      if (!pestOrFungalSigns) return 'Select pest or fungal signs status.';
      if (!packagingType.trim()) return 'Specify packaging type.';
      if (!packagingMaterial.trim()) return 'Specify packaging material.';
      if (!packagingCondition) return 'Select packaging condition.';
      if (!sealStatus) return 'Select seal status.';
      if (!storageConditions.trim()) return 'Specify actual storage conditions.';
    }
    if (targetStep === 4) {
      if (!intakeStatus) return 'Select an intake decision.';
      if (intakeStatus === 'REJECTED' && !rejectionReason.trim()) {
        return 'A rejection reason is required when rejecting an intake.';
      }
      const acc = parseFloat(acceptedQty || '0');
      const rej = parseFloat(rejectedQty || '0');
      if (acc < 0 || rej < 0) return 'Accepted and rejected quantities cannot be negative.';
      if (netQuantity !== null && acc + rej > netQuantity + 0.001) {
        return 'Accepted + Rejected quantity cannot exceed Net Quantity.';
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(4, s + 1) as StepIndex);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const s of [1, 2, 3, 4] as StepIndex[]) {
      const err = validateStep(s);
      if (err) {
        setError(err);
        setStep(s);
        return;
      }
    }

    if (netQuantity === null || netQuantity <= 0) {
      setError('Calculated Net Quantity must be positive.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const canonicalCondition: CollectionRecord['batchCondition'] =
        visualCondition === 'NOT_ASSESSED' || !visualCondition ? 'FAIR' : visualCondition;
      const canonicalPackaging = packagingCondition as CollectionRecord['packagingCondition'];
      const qtyString = `${netQuantity} ${unit}`;
      const collectionIso = new Date(receivedAt).toISOString();

      // 1. Compute canonical SHA-256 hash using existing canonicalization rules
      const recordSummary = {
        batchId: batch.batchId,
        collectionQuantity: qtyString,
        collectionDate: collectionIso,
        collectionLocation: actualLocation.trim(),
        batchCondition: canonicalCondition,
        packagingCondition: canonicalPackaging,
        collectorName: user.name,
        userWallet: user.walletAddress,
      };
      const { hash: recordHash } = await computeCanonicalSha256(recordSummary);

      // 2. Save real intake record to Firebase Firestore first
      const payload: Omit<
        CollectionRecord,
        'recordedAt' | 'recordHash' | 'txHash' | 'blockNumber'
      > = {
        collectionQuantity: qtyString,
        collectionDate: collectionIso,
        collectionLocation: actualLocation.trim(),
        batchCondition: canonicalCondition,
        packagingCondition: canonicalPackaging,
        collectorName: user.name,
        collectorWallet: user.walletAddress,
        notes: inspectionRemarks.trim() || undefined,
        intakeId,
        herbDetails: {
          herbName: batch.herbName,
          botanicalName: batch.species,
          plantPart: plantPart as any,
          varietyOrGrade: varietyOrGrade.trim() || undefined,
          harvestDate,
          sourceFarmId: sourceFarmId.trim() || undefined,
        },
        supplierDetails: {
          supplierId: selectedSupplier?.userId || selectedSupplierId,
          supplierName: selectedSupplier?.name || batch.collectorName || 'Registered Supplier',
          supplierType: selectedSupplier?.role || batch.collectorRole || 'Farmer',
          contactNumber: selectedSupplier?.phone,
          farmAddress: selectedSupplier?.organization,
          farmLocation: `${batch.latitude.toFixed(4)}°, ${batch.longitude.toFixed(4)}°`,
          verificationStatus: selectedSupplier?.verificationStatus,
        },
        weighingDetails: {
          grossWeight: parseFloat(grossWeight),
          tareWeight: parseFloat(tareWeight),
          netQuantity,
          unit: unit as any,
          bagCount: parseInt(bagCount, 10),
          weighingMethod: weighingMethod.trim(),
          weighingSlipRef: weighingSlipRef.trim() || undefined,
        },
        centerDetails: {
          centerId: user.userId,
          centerName: centerName.trim(),
          actualLocation: actualLocation.trim(),
          gpsCoordinates: gpsCoords || undefined,
          receivedAt: collectionIso,
          receivedById: user.userId,
          receivedByName: user.name,
        },
        inspectionDetails: {
          visualCondition: visualCondition as any,
          moistureCondition: moistureCondition.trim(),
          moistureMeasuredPercent: moisturePercent ? parseFloat(moisturePercent) : undefined,
          visibleContamination: visibleContamination as any,
          foreignMatter: foreignMatter as any,
          pestOrFungalSigns: pestOrFungalSigns as any,
          odourAndAppearance: odourAndAppearance.trim(),
          inspectionRemarks: inspectionRemarks.trim() || undefined,
        },
        packagingDetails: {
          packagingType: packagingType.trim(),
          packagingMaterial: packagingMaterial.trim(),
          packagingCondition: canonicalPackaging,
          sealStatus: sealStatus as any,
          storageConditions: storageConditions.trim(),
          storageLocationRef: storageLocationRef.trim() || undefined,
        },
        evidenceFiles,
        intakeDecision: {
          status: intakeStatus as any,
          acceptedQuantity: parseFloat(acceptedQty || String(netQuantity)),
          rejectedQuantity: parseFloat(rejectedQty || '0'),
          rejectionReason: rejectionReason.trim() || undefined,
          reviewedById: user.userId,
          reviewedByName: user.name,
          reviewedAt: new Date().toISOString(),
        },
      };

      await firebaseService.saveCollectionRecord(batch.batchId, payload, user);

      // 3. Anchor on Ethereum Sepolia via MetaMask if available
      if (blockchainService.isMetaMaskInstalled()) {
        onTxProgress(
          'Recording Collection Intake Hash on Sepolia',
          { step: 'PROMPTING_METAMASK' },
          true
        );
        try {
          await blockchainService.storeRecordHashOnChain(
            batch.batchId,
            'COLLECTION',
            recordHash,
            (status) =>
              onTxProgress('Recording Collection Intake Hash on Sepolia', status, true)
          );
        } catch {
          // Record is already saved in Firestore; user may retry anchoring if MetaMask rejected
          setSubmitting(false);
          onSuccess();
          onClose();
          return;
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save collection intake record.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: 'Herb & Supplier', icon: Sprout },
    { num: 2, label: 'Quantity & Center', icon: Scale },
    { num: 3, label: 'Inspection & Evidence', icon: ClipboardCheck },
    { num: 4, label: 'Review & Anchor', icon: ShieldCheck },
  ];

  return (
    <div className="fixed inset-0 z-[100] bg-[#302D2B]/15 backdrop-blur-[1.5px] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-botani-border rounded-lg max-w-3xl w-full max-h-[92vh] flex flex-col shadow-elevated">
        {/* Header */}
        <div className="px-5 py-4 border-b border-botani-border flex items-center justify-between bg-[#FCFAF6]">
          <div>
            <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#0053E2]">
              Intake Ref: {intakeId} • Batch {batch.batchId}
            </div>
            <h2 className="font-serif text-lg font-bold text-[#302D2B]">
              Collection Intake Record
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[#66635C] hover:text-[#302D2B] hover:bg-[#F3F0E9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 border-b border-botani-border bg-white text-[11px]">
          {steps.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num < step) setStep(s.num as StepIndex);
                }}
                className={`py-2.5 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  active
                    ? 'border-[#0053E2] text-[#0053E2] font-semibold bg-[#0053E2]/[0.03]'
                    : done
                    ? 'border-[#A3AA98] text-[#302D2B] font-medium'
                    : 'border-transparent text-[#827F77]'
                }`}
              >
                <s.icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">{s.label}</span>
                <span className="sm:hidden">{s.num}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Herb & Supplier */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="fg-label">Herb Name (Registered)</label>
                  <input
                    type="text"
                    readOnly
                    value={batch.herbName}
                    className="fg-input px-3 py-2 bg-[#F3F0E9] text-[#66635C] cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="fg-label">Botanical Name</label>
                  <input
                    type="text"
                    readOnly
                    value={batch.species}
                    className="fg-input px-3 py-2 bg-[#F3F0E9] text-[#66635C] italic cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="fg-label">Plant Part *</label>
                  <select
                    value={plantPart}
                    onChange={(e) => setPlantPart(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select plant part...</option>
                    <option value="Root">Root</option>
                    <option value="Leaf">Leaf</option>
                    <option value="Stem">Stem</option>
                    <option value="Flower">Flower</option>
                    <option value="Seed">Seed</option>
                    <option value="Bark">Bark</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Variety / Grade</label>
                  <select
                    value={varietyOrGrade}
                    onChange={(e) => setVarietyOrGrade(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select variety / grade...</option>
                    <option value="Grade A+ (Export Quality)">Grade A+ (Export Quality)</option>
                    <option value="Grade A (Standard Pharmacopoeial)">Grade A (Standard Pharmacopoeial)</option>
                    <option value="Grade B (Commercial)">Grade B (Commercial)</option>
                    <option value="Grade C (Processing / Extraction)">Grade C (Processing / Extraction)</option>
                    <option value="Wild-Harvested / Forest Produce">Wild-Harvested / Forest Produce</option>
                    <option value="Certified Organic">Certified Organic</option>
                    <option value="GAP Certified Cultivated">GAP Certified Cultivated</option>
                    <option value="Whole Dried">Whole Dried</option>
                    <option value="Cut &amp; Sifted (TBC)">Cut &amp; Sifted (TBC)</option>
                    <option value="Coarse Powder / Churna">Coarse Powder / Churna</option>
                    <option value="Fine Powder (80 Mesh)">Fine Powder (80 Mesh)</option>
                    <option value="First Harvest / Young">First Harvest / Young</option>
                    <option value="Mature / Full-Term">Mature / Full-Term</option>
                    <option value="Mixed / Unsorted Lot">Mixed / Unsorted Lot</option>
                    <option value="Not Specified">Not Specified</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Harvest / Collection Date *</label>
                  <input
                    type="date"
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="fg-input px-3 py-2"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-botani-border space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="fg-label">Registered Farmer / Supplier *</label>
                    <select
                      value={selectedSupplierId}
                      onChange={(e) => setSelectedSupplierId(e.target.value)}
                      disabled={loadingSuppliers}
                      className="fg-input px-3 py-2"
                    >
                      <option value="">
                        {loadingSuppliers ? 'Loading suppliers...' : 'Select registered supplier...'}
                      </option>
                      {suppliers.map((s) => (
                        <option key={s.userId} value={s.userId}>
                          {s.name} ({s.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="fg-label">Source Farm ID</label>
                    <input
                      type="text"
                      value={sourceFarmId}
                      onChange={(e) => setSourceFarmId(e.target.value)}
                      placeholder="Optional farm plot ID"
                      className="fg-input px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>

                {selectedSupplier && (
                  <div className="p-3 rounded-md bg-[#FCFAF6] border border-botani-border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-[#66635C] block uppercase">Supplier ID</span>
                      <span className="font-mono text-[#302D2B] truncate block">
                        {selectedSupplier.userId.slice(0, 12)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#66635C] block uppercase">Contact</span>
                      <span className="text-[#302D2B]">{selectedSupplier.phone || 'Not on file'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#66635C] block uppercase">Organization</span>
                      <span className="text-[#302D2B] truncate block">
                        {selectedSupplier.organization || 'Independent'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#66635C] block uppercase">KYC Status</span>
                      <span className="font-semibold text-[#0053E2]">
                        {selectedSupplier.verificationStatus || 'UNVERIFIED'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: Quantity & Collection Centre */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="fg-label">Gross Weight *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    placeholder="0.00"
                    className="fg-input px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="fg-label">Tare Weight *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={tareWeight}
                    onChange={(e) => setTareWeight(e.target.value)}
                    placeholder="0.00"
                    className="fg-input px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="fg-label">Unit *</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="quintal">quintal</option>
                    <option value="ton">ton</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Net Quantity</label>
                  <div className="px-3 py-2 rounded-md bg-[#F3F0E9] border border-botani-border font-mono text-sm font-bold text-[#0053E2]">
                    {netQuantity !== null && netQuantity > 0
                      ? `${netQuantity} ${unit}`
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="fg-label">Number of Bags / Containers *</label>
                  <input
                    type="number"
                    min="1"
                    value={bagCount}
                    onChange={(e) => setBagCount(e.target.value)}
                    placeholder="e.g. 12"
                    className="fg-input px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="fg-label">Weighing Method *</label>
                  <select
                    value={weighingMethod}
                    onChange={(e) => setWeighingMethod(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select weighing method...</option>
                    <option value="Calibrated Digital Platform Scale">Calibrated Digital Platform Scale</option>
                    <option value="Electronic Bench Scale (0.01 kg)">Electronic Bench Scale (0.01 kg)</option>
                    <option value="Heavy-Duty Floor Weighbridge">Heavy-Duty Floor Weighbridge</option>
                    <option value="Truck / Vehicle Weighbridge">Truck / Vehicle Weighbridge</option>
                    <option value="Digital Hanging / Crane Scale">Digital Hanging / Crane Scale</option>
                    <option value="Mechanical Beam Balance">Mechanical Beam Balance</option>
                    <option value="Spring Dial Scale">Spring Dial Scale</option>
                    <option value="Precision Analytical Balance">Precision Analytical Balance</option>
                    <option value="Bag-by-Bag Cumulative Weighing">Bag-by-Bag Cumulative Weighing</option>
                    <option value="Palletized Gross-Minus-Tare">Palletized Gross-Minus-Tare</option>
                    <option value="Automated Conveyor Checkweigher">Automated Conveyor Checkweigher</option>
                    <option value="Portable Field Digital Scale">Portable Field Digital Scale</option>
                    <option value="Cooperative Society Weighment">Cooperative Society Weighment</option>
                    <option value="Third-Party Certified Weighbridge">Third-Party Certified Weighbridge</option>
                    <option value="Estimated / Visual (Pending Re-weigh)">Estimated / Visual (Pending Re-weigh)</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Weighing Slip Ref</label>
                  <input
                    type="text"
                    value={weighingSlipRef}
                    onChange={(e) => setWeighingSlipRef(e.target.value)}
                    placeholder="Optional slip #"
                    className="fg-input px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-botani-border space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="fg-label">Collection Centre Name *</label>
                    <input
                      type="text"
                      value={centerName}
                      onChange={(e) => setCenterName(e.target.value)}
                      className="fg-input px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="fg-label">Received Date &amp; Time *</label>
                    <input
                      type="datetime-local"
                      value={receivedAt}
                      onChange={(e) => setReceivedAt(e.target.value)}
                      className="fg-input px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="fg-label">Actual Collection Location *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={actualLocation}
                      onChange={(e) => setActualLocation(e.target.value)}
                      placeholder="Enter collection address or capture GPS"
                      className="fg-input px-3 py-2 flex-1"
                    />
                    <button
                      type="button"
                      onClick={handleFetchGps}
                      disabled={fetchingGps}
                      className="fg-btn-secondary px-3 py-2 text-xs shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#0053E2]" />
                      <span>{fetchingGps ? 'Locating...' : 'Use GPS'}</span>
                    </button>
                  </div>
                  {gpsCoords && (
                    <div className="text-[11px] font-mono text-[#0053E2] mt-1">
                      GPS: {gpsCoords.latitude}°, {gpsCoords.longitude}°
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Physical Inspection, Packaging & Evidence */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="fg-label">Visual Condition *</label>
                  <select
                    value={visualCondition}
                    onChange={(e) => setVisualCondition(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="EXCELLENT">Excellent</option>
                    <option value="GOOD">Good</option>
                    <option value="FAIR">Fair</option>
                    <option value="POOR">Poor</option>
                    <option value="NOT_ASSESSED">Not Assessed</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Moisture Condition *</label>
                  <select
                    value={moistureCondition}
                    onChange={(e) => setMoistureCondition(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select moisture condition...</option>
                    <option value="Bone Dry (< 6%)">Bone Dry (&lt; 6%)</option>
                    <option value="Optimal Dry (6% - 8%)">Optimal Dry (6% - 8%)</option>
                    <option value="Standard Dry (8% - 10%)">Standard Dry (8% - 10%)</option>
                    <option value="Acceptable Dry (10% - 12%)">Acceptable Dry (10% - 12%)</option>
                    <option value="Slightly Moist (12% - 14%)">Slightly Moist (12% - 14%)</option>
                    <option value="Moderately Moist (14% - 16%)">Moderately Moist (14% - 16%)</option>
                    <option value="Damp / High Moisture (> 16%)">Damp / High Moisture (&gt; 16%)</option>
                    <option value="Sun-Dried">Sun-Dried</option>
                    <option value="Shade-Dried">Shade-Dried</option>
                    <option value="Kiln / Mechanical Dried">Kiln / Mechanical Dried</option>
                    <option value="Surface Condensation Present">Surface Condensation Present</option>
                    <option value="Re-Drying Required">Re-Drying Required</option>
                    <option value="Fresh / Undried Harvest">Fresh / Undried Harvest</option>
                    <option value="Uneven Moisture Distribution">Uneven Moisture Distribution</option>
                    <option value="Not Assessed">Not Assessed</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Measured Moisture (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={moisturePercent}
                    onChange={(e) => setMoisturePercent(e.target.value)}
                    placeholder="Optional"
                    className="fg-input px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="fg-label">Visible Contamination *</label>
                  <select
                    value={visibleContamination}
                    onChange={(e) => setVisibleContamination(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="NONE">None</option>
                    <option value="MINOR">Minor</option>
                    <option value="SEVERE">Severe</option>
                    <option value="NOT_ASSESSED">Not Assessed</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Foreign Matter *</label>
                  <select
                    value={foreignMatter}
                    onChange={(e) => setForeignMatter(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="NONE">None</option>
                    <option value="TRACE">Trace</option>
                    <option value="EXCESSIVE">Excessive</option>
                    <option value="NOT_ASSESSED">Not Assessed</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Pest / Fungal Signs *</label>
                  <select
                    value={pestOrFungalSigns}
                    onChange={(e) => setPestOrFungalSigns(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="NONE">None</option>
                    <option value="SUSPECTED">Suspected</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="NOT_ASSESSED">Not Assessed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="fg-label">Odour &amp; Appearance</label>
                  <select
                    value={odourAndAppearance}
                    onChange={(e) => setOdourAndAppearance(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select odour &amp; appearance...</option>
                    <option value="Characteristic Earthy Aroma, Clean">Characteristic Earthy Aroma, Clean</option>
                    <option value="Fresh Herbal Aroma, Vibrant Colour">Fresh Herbal Aroma, Vibrant Colour</option>
                    <option value="Mild Aromatic, Uniform Cut">Mild Aromatic, Uniform Cut</option>
                    <option value="Strong Pungent Botanical Scent">Strong Pungent Botanical Scent</option>
                    <option value="Sweet Woody Aroma, Intact Roots">Sweet Woody Aroma, Intact Roots</option>
                    <option value="Bitter Herbal Notes, Natural Hue">Bitter Herbal Notes, Natural Hue</option>
                    <option value="Faint Aroma, Slightly Faded">Faint Aroma, Slightly Faded</option>
                    <option value="Dry Brittle Texture, Normal Colour">Dry Brittle Texture, Normal Colour</option>
                    <option value="Slightly Dusty Surface, Normal Odour">Slightly Dusty Surface, Normal Odour</option>
                    <option value="Sun-Bleached Appearance">Sun-Bleached Appearance</option>
                    <option value="Darkened / Discoloured Patches">Darkened / Discoloured Patches</option>
                    <option value="Musty / Stale Odour">Musty / Stale Odour</option>
                    <option value="Sour / Fermented Odour">Sour / Fermented Odour</option>
                    <option value="Foreign / Chemical Odour Detected">Foreign / Chemical Odour Detected</option>
                    <option value="Not Assessed">Not Assessed</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Inspection Remarks</label>
                  <select
                    value={inspectionRemarks}
                    onChange={(e) => setInspectionRemarks(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select inspection remarks...</option>
                    <option value="Passed all visual and physical intake checks">Passed all visual and physical intake checks</option>
                    <option value="Clean lot, ready for laboratory sampling">Clean lot, ready for laboratory sampling</option>
                    <option value="Minor dust present, sieving recommended">Minor dust present, sieving recommended</option>
                    <option value="Requires shade re-drying prior to storage">Requires shade re-drying prior to storage</option>
                    <option value="Requires manual sorting for foreign matter">Requires manual sorting for foreign matter</option>
                    <option value="Packaging damaged in transit, repacked on intake">Packaging damaged in transit, repacked on intake</option>
                    <option value="Seal broken on arrival, escalated to QA">Seal broken on arrival, escalated to QA</option>
                    <option value="Moisture borderline, hold for lab assay">Moisture borderline, hold for lab assay</option>
                    <option value="Quarantined due to suspected pest activity">Quarantined due to suspected pest activity</option>
                    <option value="Quarantined due to visible fungal growth">Quarantined due to visible fungal growth</option>
                    <option value="Mixed plant parts observed, partial acceptance">Mixed plant parts observed, partial acceptance</option>
                    <option value="Weight variance noted against dispatch slip">Weight variance noted against dispatch slip</option>
                    <option value="Requires cold-chain / dehumidified storage">Requires cold-chain / dehumidified storage</option>
                    <option value="Rejected at intake gate — non-compliant">Rejected at intake gate — non-compliant</option>
                    <option value="No additional remarks">No additional remarks</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-botani-border grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="fg-label">Packaging Type *</label>
                  <select
                    value={packagingType}
                    onChange={(e) => setPackagingType(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select packaging type...</option>
                    <option value="HDPE Woven Sack">HDPE Woven Sack</option>
                    <option value="Jute / Gunny Bag">Jute / Gunny Bag</option>
                    <option value="Multi-Wall Kraft Paper Bag">Multi-Wall Kraft Paper Bag</option>
                    <option value="LDPE Lined Woven Bag">LDPE Lined Woven Bag</option>
                    <option value="Vacuum-Sealed Pouch">Vacuum-Sealed Pouch</option>
                    <option value="Food-Grade HDPE Drum">Food-Grade HDPE Drum</option>
                    <option value="Fibreboard Drum">Fibreboard Drum</option>
                    <option value="Corrugated Carton Box">Corrugated Carton Box</option>
                    <option value="FIBC Jumbo / Bulk Bag">FIBC Jumbo / Bulk Bag</option>
                    <option value="Zip-Lock Moisture Barrier Pouch">Zip-Lock Moisture Barrier Pouch</option>
                    <option value="Aluminum Foil Laminated Bag">Aluminum Foil Laminated Bag</option>
                    <option value="Rigid Plastic Crate">Rigid Plastic Crate</option>
                    <option value="Stainless Steel Container">Stainless Steel Container</option>
                    <option value="Double-Lined Polypropylene Sack">Double-Lined Polypropylene Sack</option>
                    <option value="Loose / Unpackaged Lot">Loose / Unpackaged Lot</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Packaging Material *</label>
                  <select
                    value={packagingMaterial}
                    onChange={(e) => setPackagingMaterial(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select packaging material...</option>
                    <option value="Food-Grade HDPE">Food-Grade HDPE</option>
                    <option value="Food-Grade LDPE Liner">Food-Grade LDPE Liner</option>
                    <option value="Virgin Polypropylene (PP)">Virgin Polypropylene (PP)</option>
                    <option value="Natural Jute Fibre">Natural Jute Fibre</option>
                    <option value="Unbleached Kraft Paper">Unbleached Kraft Paper</option>
                    <option value="PET / Aluminum Foil Laminate">PET / Aluminum Foil Laminate</option>
                    <option value="BOPP Laminated Woven Fabric">BOPP Laminated Woven Fabric</option>
                    <option value="Corrugated Kraft Fibreboard">Corrugated Kraft Fibreboard</option>
                    <option value="304 Stainless Steel">304 Stainless Steel</option>
                    <option value="Cotton Muslin Cloth">Cotton Muslin Cloth</option>
                    <option value="Nylon Vacuum Barrier Film">Nylon Vacuum Barrier Film</option>
                    <option value="Biodegradable PLA Film">Biodegradable PLA Film</option>
                    <option value="Recycled HDPE (Non-Food)">Recycled HDPE (Non-Food)</option>
                    <option value="Mixed Plastic / Unknown">Mixed Plastic / Unknown</option>
                    <option value="None (Loose Material)">None (Loose Material)</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Packaging Condition *</label>
                  <select
                    value={packagingCondition}
                    onChange={(e) => setPackagingCondition(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="AIR_TIGHT">Air Tight</option>
                    <option value="MOISTURE_PROOF">Moisture Proof</option>
                    <option value="STANDARD_BAG">Standard Bag</option>
                    <option value="REQUIRING_REPACK">Requiring Repack</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="fg-label">Seal Status *</label>
                  <select
                    value={sealStatus}
                    onChange={(e) => setSealStatus(e.target.value as any)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select...</option>
                    <option value="SEALED">Sealed</option>
                    <option value="UNSEALED">Unsealed</option>
                    <option value="TAMPERED">Tampered</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Storage Conditions *</label>
                  <select
                    value={storageConditions}
                    onChange={(e) => setStorageConditions(e.target.value)}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select storage conditions...</option>
                    <option value="Cool, Dry & Well-Ventilated (15-25°C)">Cool, Dry &amp; Well-Ventilated (15-25°C)</option>
                    <option value="Dehumidified Warehouse (< 50% RH)">Dehumidified Warehouse (&lt; 50% RH)</option>
                    <option value="Ambient Temperature, Elevated Pallets">Ambient Temperature, Elevated Pallets</option>
                    <option value="Climate-Controlled Room (18-22°C)">Climate-Controlled Room (18-22°C)</option>
                    <option value="Cold Storage (2-8°C)">Cold Storage (2-8°C)</option>
                    <option value="Dark / Light-Protected Room">Dark / Light-Protected Room</option>
                    <option value="Airtight Sealed Bin Storage">Airtight Sealed Bin Storage</option>
                    <option value="Quarantine Hold Zone">Quarantine Hold Zone</option>
                    <option value="Drying Rack / Shade-Drying Floor">Drying Rack / Shade-Drying Floor</option>
                    <option value="Pest-Controlled Fumigation Bay">Pest-Controlled Fumigation Bay</option>
                    <option value="Moisture-Barrier Rack System">Moisture-Barrier Rack System</option>
                    <option value="Cleanroom / GMP Staging Area">Cleanroom / GMP Staging Area</option>
                    <option value="Temporary Covered Intake Shed">Temporary Covered Intake Shed</option>
                    <option value="Rejected Material Isolation Zone">Rejected Material Isolation Zone</option>
                    <option value="Pending Assignment">Pending Assignment</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Storage Location / Bay</label>
                  <select
                    value={storageLocationRef}
                    onChange={(e) => setStorageLocationRef(e.target.value)}
                    className="fg-input px-3 py-2 font-mono text-xs"
                  >
                    <option value="">Select storage bay...</option>
                    <option value="BAY-A1 (Intake Staging)">BAY-A1 (Intake Staging)</option>
                    <option value="BAY-A2 (Dry Roots)">BAY-A2 (Dry Roots)</option>
                    <option value="BAY-A3 (Leaf &amp; Aerial)">BAY-A3 (Leaf &amp; Aerial)</option>
                    <option value="BAY-B1 (Dehumidified)">BAY-B1 (Dehumidified)</option>
                    <option value="BAY-B2 (Dehumidified)">BAY-B2 (Dehumidified)</option>
                    <option value="BAY-C1 (Cold Room)">BAY-C1 (Cold Room)</option>
                    <option value="BAY-C2 (Dark Storage)">BAY-C2 (Dark Storage)</option>
                    <option value="RACK-01 (Level 1)">RACK-01 (Level 1)</option>
                    <option value="RACK-02 (Level 2)">RACK-02 (Level 2)</option>
                    <option value="RACK-03 (Level 3)">RACK-03 (Level 3)</option>
                    <option value="QUARANTINE-Q1">QUARANTINE-Q1</option>
                    <option value="QUARANTINE-Q2">QUARANTINE-Q2</option>
                    <option value="QA-HOLD-01">QA-HOLD-01</option>
                    <option value="DISPATCH-D1">DISPATCH-D1</option>
                    <option value="REJECT-ZONE-R1">REJECT-ZONE-R1</option>
                  </select>
                </div>
              </div>

              {/* Firebase Storage Evidence Upload */}
              <div className="pt-3 border-t border-botani-border space-y-2.5">
                <label className="fg-label mb-0">
                  Supporting Evidence (Firebase Storage — JPG, PNG, WEBP, PDF, max 10 MB)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as any)}
                    className="fg-input px-3 py-2 sm:w-52"
                  >
                    <option value="HERB_PHOTO">Received Herb Photo</option>
                    <option value="WEIGHING_PHOTO">Weighing Measurement</option>
                    <option value="PACKAGING_PHOTO">Packaging Photo</option>
                    <option value="WEIGHING_SLIP">Weighing Slip</option>
                    <option value="SUPPLIER_DOC">Supplier Document</option>
                  </select>

                  <label className="fg-btn-secondary px-4 py-2 text-xs cursor-pointer">
                    {uploadingFile ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#0053E2]" />
                    )}
                    <span>
                      {uploadingFile ? `Uploading ${uploadProgress}%...` : 'Upload Evidence File'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileUpload}
                      disabled={uploadingFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {evidenceFiles.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {evidenceFiles.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2 rounded-md bg-[#FCFAF6] border border-botani-border flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-[#0053E2] shrink-0" />
                          <span className="truncate font-medium">{ev.fileName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEvidenceFiles((prev) => prev.filter((x) => x.id !== ev.id))
                          }
                          className="text-[#66635C] hover:text-red-600 p-1"
                          aria-label="Remove file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Intake Decision & Blockchain Anchoring */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="fg-label">Intake Decision *</label>
                  <select
                    value={intakeStatus}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setIntakeStatus(val);
                      if (val === 'ACCEPTED' && netQuantity !== null) {
                        setAcceptedQty(String(netQuantity));
                        setRejectedQty('0');
                      } else if (val === 'REJECTED' && netQuantity !== null) {
                        setAcceptedQty('0');
                        setRejectedQty(String(netQuantity));
                      }
                    }}
                    className="fg-input px-3 py-2"
                  >
                    <option value="">Select decision...</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="PENDING_INSPECTION">Pending Inspection</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="fg-label">Accepted Qty ({unit || 'unit'})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={acceptedQty}
                    onChange={(e) => setAcceptedQty(e.target.value)}
                    className="fg-input px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="fg-label">Rejected Qty ({unit || 'unit'})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={rejectedQty}
                    onChange={(e) => setRejectedQty(e.target.value)}
                    className="fg-input px-3 py-2 font-mono"
                  />
                </div>
              </div>

              {intakeStatus === 'REJECTED' && (
                <div>
                  <label className="fg-label">Rejection Reason *</label>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide specific reason for rejecting this batch"
                    className="fg-input px-3 py-2"
                  />
                </div>
              )}

              <div className="p-4 rounded-md bg-[#FCFAF6] border border-botani-border space-y-2 text-xs">
                <div className="font-semibold text-[#302D2B] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0053E2]" />
                  <span>Intake Summary</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[#66635C]">
                  <div>
                    Herb: <strong className="text-[#302D2B]">{batch.herbName}</strong> ({plantPart})
                  </div>
                  <div>
                    Net Qty:{' '}
                    <strong className="text-[#0053E2] font-mono">
                      {netQuantity} {unit}
                    </strong>
                  </div>
                  <div>
                    Centre: <strong className="text-[#302D2B]">{centerName}</strong>
                  </div>
                  <div>
                    Condition: <strong className="text-[#302D2B]">{visualCondition}</strong>
                  </div>
                  <div>
                    Evidence: <strong className="text-[#302D2B]">{evidenceFiles.length} files</strong>
                  </div>
                  <div>
                    Reviewed By: <strong className="text-[#302D2B]">{user.name}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-botani-border bg-[#FCFAF6] flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((s) => (s - 1) as StepIndex);
              }}
              className="fg-btn-secondary py-2 px-4 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
          ) : (
            <button type="button" onClick={onClose} className="fg-btn-secondary py-2 px-4 text-xs">
              Cancel
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="fg-btn-primary py-2 px-5 text-xs"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="fg-btn-primary py-2 px-5 text-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{submitting ? 'Saving & Anchoring...' : 'Sign & Anchor On-Chain'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
