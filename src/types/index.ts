export type UserRole =
  | 'Farmer'
  | 'Wild Collector'
  | 'Collection Center'
  | 'Laboratory'
  | 'Manufacturer'
  | 'Quality Assurance Officer'
  | 'KYC Admin'
  | 'System Admin'
  | 'Consumer';

export type UserVerificationStatus = 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export interface User {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  organization?: string;
  walletAddress?: string;
  isAdmin?: boolean;
  verificationStatus?: UserVerificationStatus;
  kisanId?: string; // Aadhaar / Kisan Credit Card / Forest Harvest Permit ID / Lab License ID
  idDocumentUrl?: string;
  landDocumentUrl?: string;
  submittedAt?: string;
  verifiedAt?: string;
  verificationRemarks?: string;
  isSuspended?: boolean;
  suspendedReason?: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | 'KYC_SUBMITTED'
    | 'KYC_APPROVED'
    | 'KYC_REJECTED'
    | 'BATCH_CREATED'
    | 'TRANSFER_INITIATED'
    | 'TRANSFER_ACCEPTED'
    | 'TRANSFER_REJECTED'
    | 'LAB_TEST_COMPLETED'
    | 'QA_INSPECTION_SUBMITTED'
    | 'QA_APPROVED'
    | 'QA_REJECTED'
    | 'MANUFACTURING_STARTED'
    | 'FINISHED_PRODUCT_CREATED'
    | 'FINISHED_PRODUCT_QA_APPROVED';
  read: boolean;
  createdAt: string;
}

export type BatchStatus =
  | 'COLLECTED'
  | 'PENDING_TRANSFER'
  | 'AT_COLLECTION_CENTER'
  | 'AT_LABORATORY'
  | 'TESTED_PASSED'
  | 'TESTED_FAILED'
  | 'AT_MANUFACTURER'
  | 'APPROVED_FOR_MANUFACTURING'
  | 'REJECTED_BY_QA'
  | 'IN_PROCESSING'
  | 'CONSUMED'
  | 'PARTIALLY_CONSUMED';

export interface CollectionEvidenceFile {
  id: string;
  category: 'HERB_PHOTO' | 'WEIGHING_PHOTO' | 'PACKAGING_PHOTO' | 'WEIGHING_SLIP' | 'SUPPLIER_DOC';
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  downloadUrl: string;
  storagePath: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface CollectionRecord {
  // Core canonical fields (preserved for 100% SHA-256 & Sepolia compatibility)
  collectionQuantity: string;
  collectionDate: string;
  collectionLocation: string;
  batchCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  packagingCondition: 'AIR_TIGHT' | 'MOISTURE_PROOF' | 'STANDARD_BAG' | 'REQUIRING_REPACK';
  collectorName: string;
  collectorWallet?: string;
  notes?: string;
  recordHash?: string;
  txHash?: string;
  blockNumber?: number;
  recordedAt: string;

  // Extended real-world Collection Intake fields (backward-compatible)
  intakeId?: string;
  herbDetails?: {
    herbName: string;
    botanicalName: string;
    plantPart: 'Root' | 'Leaf' | 'Stem' | 'Flower' | 'Seed' | 'Bark' | 'Other';
    varietyOrGrade?: string;
    harvestDate: string;
    sourceFarmId?: string;
  };
  supplierDetails?: {
    supplierId: string;
    supplierName: string;
    supplierType: string;
    contactNumber?: string;
    farmAddress?: string;
    farmLocation?: string;
    verificationStatus?: string;
  };
  weighingDetails?: {
    grossWeight: number;
    tareWeight: number;
    netQuantity: number;
    unit: 'kg' | 'g' | 'quintal' | 'ton';
    bagCount: number;
    weighingMethod: string;
    weighingSlipRef?: string;
  };
  centerDetails?: {
    centerId: string;
    centerName: string;
    actualLocation: string;
    gpsCoordinates?: {
      latitude: number;
      longitude: number;
    };
    receivedAt: string;
    receivedById: string;
    receivedByName: string;
  };
  inspectionDetails?: {
    visualCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'NOT_ASSESSED';
    moistureCondition: string;
    moistureMeasuredPercent?: number;
    visibleContamination: 'NONE' | 'MINOR' | 'SEVERE' | 'NOT_ASSESSED';
    foreignMatter: 'NONE' | 'TRACE' | 'EXCESSIVE' | 'NOT_ASSESSED';
    pestOrFungalSigns: 'NONE' | 'SUSPECTED' | 'CONFIRMED' | 'NOT_ASSESSED';
    odourAndAppearance: string;
    inspectionRemarks?: string;
  };
  packagingDetails?: {
    packagingType: string;
    packagingMaterial: string;
    packagingCondition: 'AIR_TIGHT' | 'MOISTURE_PROOF' | 'STANDARD_BAG' | 'REQUIRING_REPACK';
    sealStatus: 'SEALED' | 'UNSEALED' | 'TAMPERED';
    storageConditions: string;
    storageLocationRef?: string;
  };
  evidenceFiles?: CollectionEvidenceFile[];
  intakeDecision?: {
    status: 'ACCEPTED' | 'REJECTED' | 'PENDING_INSPECTION';
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason?: string;
    reviewedById: string;
    reviewedByName: string;
    reviewedAt: string;
  };
}

export interface LabTestRecord {
  receivedQuantity: string;
  receivedDate?: string;
  labLocation: string;
  testingDate: string;
  testName: string;
  moisturePercent: number; // e.g. 7.2%
  purityPercent: number; // e.g. 99.4%
  activeCompoundPercent: number; // e.g. 2.85% Withanolides
  activeCompoundName: string; // e.g. Withaferin A & Withanolide A
  heavyMetalsStatus: 'PASSED' | 'BELOW_DETECTION_LIMIT' | 'FAILED';
  microbialContamination: 'SAFE' | 'FAILED';
  testResult: 'APPROVED' | 'REJECTED';
  technicianName?: string;
  certNumber: string;
  labName?: string;
  labWallet?: string;
  notes?: string;
  recordHash?: string;
  txHash?: string;
  blockNumber?: number;
  completedAt?: string;
}

// Module 3: Raw Material Quality Assurance Inspection
export interface RawMaterialQAInspection {
  inspectionId: string;
  batchId: string;
  inspectorId: string;
  inspectorName: string;
  inspectorRole: UserRole;
  inspectorOrg?: string;
  inspectorWallet?: string;
  inspectionDate: string;
  moisturePercent: number;
  purityPercent: number;
  activeCompoundPercent: number;
  foreignMatterPercent: number;
  visualCondition: 'EXCELLENT' | 'GOOD' | 'ACCEPTABLE' | 'DEGRADED';
  packagingCondition: 'SEALED_INTACT' | 'MOISTURE_PROTECTED' | 'TAMPERED' | 'DAMAGED';
  quantityInspectedKg: number;
  criteriaUsed: string; // e.g., "API / IP Pharmacopoeia Ashwagandha Standard 2026"
  decision: 'APPROVED' | 'REJECTED' | 'REQUEST_RETESTING' | 'ON_HOLD';
  rejectionReason?: string;
  notes?: string;
  recordHash: string;
  txHash?: string;
  blockNumber?: number;
  completedAt: string;
}

export interface CustodyTransferEvent {
  transferId: string;
  fromUserId: string;
  fromName: string;
  fromRole: UserRole;
  fromOrg?: string;
  fromWallet: string;
  toUserId: string;
  toName: string;
  toRole: UserRole;
  toOrg?: string;
  toWallet: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  initiatedAt: string;
  acceptedAt?: string;
  txHash?: string;
  blockNumber?: number;
}

export interface BlockchainRecordHash {
  recordType:
    | 'CREATION'
    | 'COLLECTION'
    | 'LABORATORY'
    | 'RAW_MATERIAL_QUALITY'
    | 'QUALITY_INSPECTION'
    | 'MANUFACTURING_CREATED'
    | 'MANUFACTURING_STEP'
    | 'RAW_MATERIAL_CONSUMPTION'
    | 'FINISHED_PRODUCT_CREATED'
    | 'FINISHED_PRODUCT_QUALITY'
    | string;
  recordHash: string;
  storedByWallet: string;
  txHash: string;
  blockNumber: number;
  timestamp: string;
  canonicalDataSummary: string;
}

export interface HerbBatch {
  batchId: string;
  herbName: string;
  species: string;
  quantityKg?: number;
  remainingQuantityKg?: number; // Module 3 unconsumed inventory
  collectorId: string;
  collectorName?: string;
  collectorRole?: UserRole;
  collectorOrg?: string;
  collectorWallet?: string;
  collectionDate: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  status: BatchStatus;
  notes?: string;
  createdAt: string;
  
  // Module 2 Dynamic Ownership Fields
  currentOwnerId?: string;
  currentOwnerName?: string;
  currentOwnerRole?: UserRole;
  currentOwnerOrg?: string;
  currentOwnerWallet?: string;
  
  pendingOwnerId?: string;
  pendingOwnerName?: string;
  pendingOwnerRole?: UserRole;
  pendingOwnerOrg?: string;
  pendingOwnerWallet?: string;
  transferStatus?: 'NONE' | 'PENDING_ACCEPTANCE' | 'WAITING_FOR_RESPONSE' | 'ACCEPTED' | 'REJECTED';
  
  // Records & Proofs
  participantIds?: string[];
  collectionRecord?: CollectionRecord;
  labRecord?: LabTestRecord;
  qaInspection?: RawMaterialQAInspection; // Module 3 QA Inspection
  consumedByMfgBatches?: string[]; // Module 3 Child manufacturing batches
  transfers?: CustodyTransferEvent[];
  recordHashes?: BlockchainRecordHash[];
  creationTxHash?: string;
}

// Module 3: Raw Material Consumption Record
export interface MaterialConsumptionRecord {
  consumptionId: string;
  manufacturingBatchId: string;
  rawMaterialBatchId: string;
  herbName: string;
  quantityConsumedKg: number;
  priorRemainingKg: number;
  remainingKgAfter: number;
  recordedByUserId: string;
  recordedByName: string;
  recordedByWallet?: string;
  timestamp: string;
  recordHash: string;
  txHash?: string;
  blockNumber?: number;
}

// Module 3: Manufacturing Process Stage / Step
export interface ManufacturingStep {
  stepId: string;
  manufacturingBatchId: string;
  stepName: string; // e.g. "Receipt & Sorting", "Drying", "Pulverization", "Hydroalcoholic Extraction", "Standardization", "Blending", "Encapsulation", "Tamper-Proof Packaging"
  sequenceNumber: number;
  startDate: string;
  completionDate: string;
  responsibleUserId: string;
  responsibleUserName: string;
  responsibleWallet?: string;
  inputQuantity: number;
  outputQuantity: number;
  equipmentUsed: string;
  parameters: Record<string, string | number>; // e.g. { temperatureC: 45, durationHrs: 8, meshSize: 80 }
  observations?: string;
  deviations?: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'FLAGGED';
  recordHash?: string;
  txHash?: string;
  blockNumber?: number;
  completedAt?: string;
}

// Module 3: Manufacturing Batch
export interface ManufacturingBatch {
  manufacturingBatchId: string; // e.g. "MFG-2026-4819"
  productName: string; // e.g. "Ashwagandha KSM-66 Full-Spectrum Capsules"
  productCategory: string; // e.g. "Capsules", "Standardized Extract", "Churna (Powder)", "Arishta (Syrup)"
  description: string;
  manufacturerId: string;
  manufacturerName: string;
  manufacturerOrg: string;
  manufacturerWallet?: string;
  manufacturingDate: string;
  facilityLocation: string;
  manufacturingProcess: string; // e.g. "Aqueous Extraction & Spray Drying"
  targetBatchSize: number;
  unit: string; // e.g. "Bottles (60 count)", "kg", "Pouches"
  rawMaterialInputs: {
    rawBatchId: string;
    herbName: string;
    quantityConsumedKg: number;
  }[];
  expectedYield: number;
  actualYield?: number;
  wasteLossQuantity?: number;
  responsibleOperator: string;
  notes?: string;
  status: 'PLANNED' | 'IN_PROCESSING' | 'COMPLETED' | 'CANCELLED';
  steps: ManufacturingStep[];
  recordHash?: string;
  creationTxHash?: string;
  createdAt: string;
  updatedAt: string;
}

// Module 3: Finished-Product Quality Assurance Certificate
export interface FinishedProductQARecord {
  qaCertificateId: string;
  finishedProductBatchId: string;
  manufacturingBatchId: string;
  inspectorId: string;
  inspectorName: string;
  inspectorOrg?: string;
  inspectorWallet?: string;
  reviewDate: string;
  assayActiveCompoundPercent: number; // e.g. 5.12% Withanolides
  heavyMetalsStatus: 'PASSED' | 'FAILED';
  microbialLimitsStatus: 'SAFE' | 'FAILED';
  packagingIntegrityStatus: 'INTACT' | 'DEFECTIVE';
  labelingCompliance: 'COMPLIANT' | 'NON_COMPLIANT';
  decision: 'APPROVED' | 'REJECTED' | 'ON_HOLD';
  remarks?: string;
  certNumber: string;
  recordHash: string;
  txHash?: string;
  blockNumber?: number;
  completedAt: string;
}

// Module 3: Finished-Product Batch
export interface FinishedProductBatch {
  finishedProductBatchId: string; // e.g. "FP-2026-9214"
  productName: string;
  productCategory: string;
  sku: string;
  manufacturingBatchId: string;
  sourceRawMaterialBatchIds: string[];
  totalRawMaterialKg: number;
  productionQuantity: number;
  unit: string;
  manufacturingDate: string;
  packagingDate: string;
  expiryDate: string;
  manufacturerId: string;
  manufacturerName: string;
  manufacturerOrg: string;
  manufacturerWallet?: string;
  currentOwnerId: string;
  currentOwnerName: string;
  currentOwnerWallet?: string;
  qualityStatus: 'PENDING_QA_REVIEW' | 'APPROVED' | 'REJECTED' | 'ON_HOLD' | 'RECALLED';
  holdOrRecallReason?: string;
  holdPlacedAt?: string;
  holdPlacedBy?: string;
  verificationCode?: string;
  qrStatus?: 'ACTIVE' | 'REVOKED' | 'REPLACED';
  qaRecord?: FinishedProductQARecord;
  recordHash?: string;
  txHash?: string;
  blockNumber?: number;
  createdAt: string;
}

// Module 4: Public Product Verification Allowlist Projection
export interface PublicProductVerification {
  verificationCode: string; // e.g. "VRF-8924-1038"
  finishedProductBatchId: string;
  productName: string;
  productCategory: string;
  sku: string;
  description: string;
  manufacturerName: string;
  manufacturerOrg?: string;
  facilityLocation: string; // District / State privacy-safe
  packagingDetails: {
    productionQuantity: number;
    unit: string;
    packagingDate: string;
  };
  manufacturingDate: string;
  expiryDate: string;
  qualityStatus: 'APPROVED' | 'PENDING_QA_REVIEW' | 'REJECTED' | 'ON_HOLD' | 'RECALLED';
  holdOrRecallReason?: string;
  holdPlacedAt?: string;
  holdPlacedBy?: string;
  qrStatus: 'ACTIVE' | 'REVOKED' | 'REPLACED';
  revocationReason?: string;
  verificationStatus: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'MISMATCH_DETECTED' | 'UNAVAILABLE' | 'NOT_ANCHORED';
  qaCertificate?: {
    certNumber: string;
    reviewDate: string;
    assayActiveCompoundPercent: number;
    heavyMetalsStatus: 'PASSED' | 'FAILED';
    microbialLimitsStatus: 'SAFE' | 'FAILED';
    packagingIntegrityStatus: 'INTACT' | 'DEFECTIVE';
    labelingCompliance: 'COMPLIANT' | 'NON_COMPLIANT';
    inspectorOrganization?: string;
    inspectorName?: string;
    recordHash: string;
    txHash?: string;
  };
  sourceBotanicals: {
    rawBatchId: string;
    herbName: string;
    species: string;
    originRegion: string;
    collectionDate: string;
    batchCondition?: string;
    packagingCondition?: string;
    isTestedPassed?: boolean;
    labName?: string;
    labAssayPercent?: number;
  }[];
  timelineEvents: {
    eventId: string;
    stage: 'COLLECTION' | 'TRANSFER' | 'LAB_TEST' | 'QA_RAW_INSPECTION' | 'MANUFACTURING' | 'FINISHED_QA' | 'PACKAGING' | 'ADMIN_ACTION';
    title: string;
    date: string;
    role: string;
    organization?: string;
    status: string;
    txHash?: string;
    blockNumber?: number;
    recordHash?: string;
    isAnchoredOnChain: boolean;
    description?: string;
  }[];
  reconciliationStatus?: {
    lastCheckedAt: string;
    onChainMatches: number;
    totalAnchors: number;
    isReconciled: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

// Module 4: Administrative Audit History (Append-only)
export interface AdminAuditLog {
  logId: string;
  actionType:
    | 'ROLE_CHANGE'
    | 'ACCOUNT_SUSPENSION'
    | 'ACCOUNT_REACTIVATION'
    | 'HOLD_PLACED'
    | 'HOLD_RELEASED'
    | 'RECALL_ISSUED'
    | 'CORRECTION_RECORDED'
    | 'QR_GENERATED'
    | 'QR_REVOKED'
    | 'QR_REPLACED'
    | 'BLOCKCHAIN_RECONCILIATION';
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  actorEmail: string;
  actorWallet?: string;
  targetEntityId: string;
  targetEntityType: 'USER' | 'BATCH' | 'FINISHED_PRODUCT' | 'QR_CODE' | 'BLOCKCHAIN';
  reason: string;
  safeSummary: string;
  previousState?: any;
  newState?: any;
  txHash?: string;
  timestamp: string;
}

// Module 4: Traceability Correction / Addendum Record
export interface BatchCorrection {
  correctionId: string;
  batchId: string;
  targetStage: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  reason: string;
  correctionNote: string;
  createdAt: string;
}

export interface RegisterDTO {
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  organization?: string;
  walletAddress?: string;
  password?: string;
}

export interface LoginDTO {
  email: string;
  password?: string;
}

export interface CreateBatchDTO {
  herbName: string;
  species: string;
  quantityKg?: number;
  collectorId: string;
  collectionDate: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  notes?: string;
}

export interface EkycSubmissionDTO {
  userId: string;
  kisanId: string;
  idDocumentUrl: string;
  landDocumentUrl?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
