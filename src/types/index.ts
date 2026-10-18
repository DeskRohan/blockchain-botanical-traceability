export type UserRole =
  | 'Farmer'
  | 'Wild Collector'
  | 'Collection Center'
  | 'Laboratory'
  | 'Manufacturer'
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
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'KYC_SUBMITTED' | 'KYC_APPROVED' | 'KYC_REJECTED' | 'BATCH_CREATED' | 'TRANSFER_INITIATED' | 'TRANSFER_ACCEPTED' | 'TRANSFER_REJECTED' | 'LAB_TEST_COMPLETED';
  read: boolean;
  createdAt: string;
}

export type BatchStatus = 'COLLECTED' | 'PENDING_TRANSFER' | 'AT_COLLECTION_CENTER' | 'AT_LABORATORY' | 'TESTED_PASSED' | 'TESTED_FAILED';

export interface CollectionRecord {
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
  recordType: 'CREATION' | 'COLLECTION' | 'LABORATORY';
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
  transfers?: CustodyTransferEvent[];
  recordHashes?: BlockchainRecordHash[];
  creationTxHash?: string;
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
