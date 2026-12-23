import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { HerbBatch, User } from '../types/index.js';
import { apiService } from '../services/api.js';
import { firebaseService } from '../services/firebaseService.js';
import { blockchainService, BlockchainTxStatus, OnChainBatchInfo } from '../services/blockchainService.js';
import { BlockchainTxModal } from '../components/BlockchainTxModal.js';
import { CollectionIntakeModal } from '../components/CollectionIntakeModal.js';
import { computeCanonicalSha256 } from '../services/cryptoUtils.js';
import { verifyBatchOnBlockchain, BatchVerificationResult } from '../services/blockchainExplorerService.js';
import { getExplorerTxUrl } from '../config/blockchain.js';
import { MapView } from '../components/MapView.js';
import { ArrowLeft, MapPin, Calendar, UserCheck, ShieldCheck, Tag, Copy, Check, Clock, ExternalLink, ArrowRight, Zap, Beaker, Leaf, X, CheckCircle2, ShieldAlert, Building2, FlaskConical, Factory } from 'lucide-react';

interface BatchDetailsScreenProps {
  batchId: string;
  onNavigate: (screen: string) => void;
}

export const BatchDetailsScreen: React.FC<BatchDetailsScreenProps> = ({ batchId, onNavigate }) => {
  const { user } = useAuth();
  const [batch, setBatch] = useState<HerbBatch | null>(null);
  const [onChainBatch, setOnChainBatch] = useState<OnChainBatchInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Blockchain Transaction Modal State
  const [showTxModal, setShowTxModal] = useState(false);
  const [txModalTitle, setTxModalTitle] = useState('Signing Blockchain Transaction');
  const [txStatus, setTxStatus] = useState<BlockchainTxStatus>({ step: 'IDLE' });

  // Transfer State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferRole, setTransferRole] = useState<'Collection Center' | 'Laboratory' | 'Manufacturer'>('Collection Center');
  const [availableStakeholders, setAvailableStakeholders] = useState<User[]>([]);
  const [selectedStakeholderId, setSelectedStakeholderId] = useState<string>('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientUser, setRecipientUser] = useState<User | null>(null);
  const [verifyingRecipient, setVerifyingRecipient] = useState(false);
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);

  // Accept Transfer State
  const [accepting, setAccepting] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  // Verify on Blockchain State
  const [verifyingChain, setVerifyingChain] = useState(false);
  const [chainVerifyResult, setChainVerifyResult] = useState<BatchVerificationResult | null>(null);

  // Add Record State
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [submittingRecord, setSubmittingRecord] = useState(false);

  // Record Form States
  const [qty, setQty] = useState('');
  const [location, setLocation] = useState('');
  const [condition, setCondition] = useState('EXCELLENT');
  const [packaging, setPackaging] = useState('AIR_TIGHT');
  const [testResult, setTestResult] = useState('APPROVED');
  const [activeCompound, setActiveCompound] = useState('5.2');
  const [labMoisture, setLabMoisture] = useState('7.4');
  const [labPurity, setLabPurity] = useState('99.2');
  const [labHeavyMetals, setLabHeavyMetals] = useState<'PASSED' | 'BELOW_DETECTION_LIMIT' | 'FAILED'>('PASSED');
  const [labMicrobial, setLabMicrobial] = useState<'SAFE' | 'FAILED'>('SAFE');
  const [labTestName, setLabTestName] = useState('High Performance Liquid Chromatography (HPLC) Botanical Assay');

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await apiService.getBatchById(batchId);
      setBatch(res.batch);

      // Also query Ethereum Sepolia directly
      try {
        const onChainInfo = await blockchainService.getBatchFromBlockchain(batchId);
        setOnChainBatch(onChainInfo);
      } catch (e) {
        console.warn('Could not query Sepolia directly:', e);
      }
    } catch (err: any) {
      setError(err.message || 'Batch not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [batchId]);

  // Load eligible stakeholders dynamically from Firebase whenever transfer modal opens or role changes
  useEffect(() => {
    if (showTransferModal) {
      firebaseService.getUsersByRole(transferRole as any).then((users) => {
        setAvailableStakeholders(users.filter(u => u.userId !== user?.userId));
      });
    }
  }, [showTransferModal, transferRole, user?.userId]);

  const handleCopyId = () => {
    if (batch?.batchId) {
      navigator.clipboard.writeText(batch.batchId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSelectStakeholder = (stakeholderId: string) => {
    setSelectedStakeholderId(stakeholderId);
    const found = availableStakeholders.find(u => u.userId === stakeholderId);
    if (found) {
      setRecipientUser(found);
      setRecipientEmail(found.email);
      setRecipientError(null);
    }
  };

  const handleVerifyRecipient = async () => {
    if (!recipientEmail) return;
    setVerifyingRecipient(true);
    setRecipientError(null);
    try {
      const { user: fetchedUser } = await apiService.getUserByEmail(recipientEmail);
      if (!fetchedUser) {
        setRecipientError('No registered user found with this email.');
        setRecipientUser(null);
        return;
      }
      if (fetchedUser.role !== transferRole) {
        setRecipientError(`Hierarchy Mismatch: Recipient is a ${fetchedUser.role}, but must be a ${transferRole}.`);
        setRecipientUser(null);
        return;
      }
      setRecipientUser(fetchedUser);
    } catch (e: any) {
      setRecipientError(e.message || 'Verification failed');
      setRecipientUser(null);
    } finally {
      setVerifyingRecipient(false);
    }
  };

  const handleInitiateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch || !user || !recipientUser) return;
    
    setTransferring(true);
    let realTxHash: string | undefined = undefined;

    try {
      // 1. Sign on-chain transfer on Ethereum Sepolia via MetaMask if installed
      if (blockchainService.isMetaMaskInstalled()) {
        const receiverWallet = recipientUser.walletAddress || user.walletAddress || '0x0000000000000000000000000000000000000001';
        setTxModalTitle(`Transferring Batch #${batch.batchId} to ${recipientUser.name}`);
        setShowTxModal(true);

        try {
          const blockchainRes = await blockchainService.transferBatchOnChain(
            batch.batchId,
            receiverWallet,
            (status) => setTxStatus(status)
          );
          realTxHash = blockchainRes.txHash;
        } catch (chainErr: any) {
          console.warn('On-chain transfer canceled or failed:', chainErr);
          setTransferring(false);
          return;
        }
      }

      // 2. Save transfer in Firebase
      await firebaseService.initiateTransfer(batch.batchId, user, recipientUser, realTxHash);

      setShowTransferModal(false);
      setRecipientEmail('');
      setRecipientUser(null);
      fetchDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to initiate transfer');
    } finally {
      setTransferring(false);
    }
  };

  const handleAcceptTransfer = async () => {
    if (!batch || !user) return;
    setAccepting(true);
    let realTxHash: string | undefined = undefined;

    try {
      // 1. Sign acceptTransfer on Ethereum Sepolia via MetaMask
      if (blockchainService.isMetaMaskInstalled()) {
        setTxModalTitle(`Accepting Custody of Batch #${batch.batchId}`);
        setShowTxModal(true);

        try {
          const blockchainRes = await blockchainService.acceptTransferOnChain(
            batch.batchId,
            (status) => setTxStatus(status)
          );
          realTxHash = blockchainRes.txHash;
        } catch (chainErr: any) {
          console.warn('On-chain acceptance canceled or failed:', chainErr);
          setAccepting(false);
          return;
        }
      }

      // 2. Update Firestore and state immediately
      const updated = await firebaseService.acceptTransfer(batch.batchId, user, realTxHash);
      setBatch(updated);
      await fetchDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to accept transfer');
    } finally {
      setAccepting(false);
    }
  };

  const handleRejectTransfer = async () => {
    if (!batch || !user) return;
    setRejecting(true);
    let realTxHash: string | undefined = undefined;

    try {
      if (blockchainService.isMetaMaskInstalled()) {
        setTxModalTitle(`Rejecting Custody Transfer of Batch #${batch.batchId}`);
        setShowTxModal(true);

        try {
          const blockchainRes = await blockchainService.rejectTransferOnChain(
            batch.batchId,
            (status) => setTxStatus(status)
          );
          realTxHash = blockchainRes.txHash;
        } catch (chainErr: any) {
          console.warn('On-chain rejection canceled:', chainErr);
          setRejecting(false);
          return;
        }
      }

      await apiService.rejectCustodyTransfer({
        batchId: batch.batchId,
        rejectingUserId: user.userId
      });
      fetchDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to reject transfer');
    } finally {
      setRejecting(false);
    }
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch || !user) return;
    setSubmittingRecord(true);

    try {
      if (user.role === 'Collection Center') {
        const recordSummary = {
          batchId: batch.batchId,
          collectionQuantity: qty || '500',
          collectionDate: new Date().toISOString(),
          collectionLocation: location || 'Verified Regional Collection Center Hub',
          batchCondition: condition as any,
          packagingCondition: packaging as any,
          collectorName: user.name,
          userWallet: user.walletAddress,
        };
        const { hash: recordHash } = await computeCanonicalSha256(recordSummary);

        // Prompt MetaMask to store hash on Sepolia
        let txHash: string | undefined = undefined;
        if (blockchainService.isMetaMaskInstalled()) {
          setTxModalTitle('Recording Intake Hash Proof on Sepolia');
          setShowTxModal(true);
          try {
            const chainRes = await blockchainService.storeRecordHashOnChain(
              batch.batchId,
              'COLLECTION',
              recordHash,
              (status) => setTxStatus(status)
            );
            txHash = chainRes.txHash;
          } catch (e) {
            setSubmittingRecord(false);
            return;
          }
        }

        await firebaseService.saveCollectionRecord(batch.batchId, {
          collectionQuantity: qty || '500',
          collectionDate: recordSummary.collectionDate,
          collectionLocation: recordSummary.collectionLocation,
          batchCondition: recordSummary.batchCondition,
          packagingCondition: recordSummary.packagingCondition,
          collectorName: user.name,
          collectorWallet: user.walletAddress,
          notes: 'Standard collection center verification protocol passed.',
        }, user);
      } else if (user.role === 'Laboratory') {
        const labSummary = {
          batchId: batch.batchId,
          receivedQuantity: qty || '50',
          testingDate: new Date().toISOString(),
          labLocation: location || 'NABL Accredited Phytochemical Laboratory',
          testName: labTestName,
          moisturePercent: Number(labMoisture) || 7.4,
          purityPercent: Number(labPurity) || 99.2,
          activeCompoundPercent: Number(activeCompound) || 5.2,
          activeCompoundName: 'Withanolides A & Withaferin A',
          heavyMetalsStatus: labHeavyMetals,
          microbialContamination: labMicrobial,
          testResult: testResult === 'APPROVED' ? ('APPROVED' as const) : ('REJECTED' as const),
          certNumber: `COA-${Date.now()}`,
          labWallet: user.walletAddress,
        };
        const { hash: recordHash } = await computeCanonicalSha256(labSummary);

        let txHash: string | undefined = undefined;
        if (blockchainService.isMetaMaskInstalled()) {
          setTxModalTitle('Recording Certificate of Analysis Hash on Sepolia');
          setShowTxModal(true);
          try {
            const chainRes = await blockchainService.storeRecordHashOnChain(
              batch.batchId,
              'LABORATORY',
              recordHash,
              (status) => setTxStatus(status)
            );
            txHash = chainRes.txHash;
          } catch (e) {
            setSubmittingRecord(false);
            return;
          }
        }

        await firebaseService.saveLabTestRecord(batch.batchId, {
          receivedQuantity: labSummary.receivedQuantity,
          testingDate: labSummary.testingDate,
          labLocation: labSummary.labLocation,
          testName: labSummary.testName,
          moisturePercent: labSummary.moisturePercent,
          purityPercent: labSummary.purityPercent,
          activeCompoundPercent: labSummary.activeCompoundPercent,
          activeCompoundName: labSummary.activeCompoundName,
          heavyMetalsStatus: labSummary.heavyMetalsStatus,
          microbialContamination: labSummary.microbialContamination,
          testResult: labSummary.testResult,
          technicianName: user.name,
          certNumber: labSummary.certNumber,
          labWallet: user.walletAddress,
          notes: 'Standard HPLC Withanolide quantification completed.',
        }, user);
      }

      setShowRecordModal(false);
      fetchDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to add record');
    } finally {
      setSubmittingRecord(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center text-botani-muted space-y-3">
        <Clock className="w-8 h-8 animate-spin mx-auto text-botani-green" />
        <p className="text-sm font-medium">Loading batch provenance record...</p>
      </div>
    );
  }

  if (error || !batch) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h2 className="text-2xl font-serif font-bold text-botani-text">Batch Not Found</h2>
        <p className="text-botani-muted text-sm">{error || 'Requested batch ID does not exist.'}</p>
        <button
          onClick={() => onNavigate('dashboard')}
          className="px-6 py-2.5 rounded-md bg-botani-text text-white text-sm font-medium hover:bg-botani-green-dark transition-colors inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Dashboard</span>
        </button>
      </div>
    );
  }

  const isCurrentOwner = user?.userId === batch.currentOwnerId;
  const isPendingOwner = user?.userId === batch.pendingOwnerId && (batch.transferStatus === 'PENDING_ACCEPTANCE' || batch.transferStatus === 'WAITING_FOR_RESPONSE');
  
  const canTransfer =
    isCurrentOwner &&
    (user?.role === 'Farmer' ||
      user?.role === 'Wild Collector' ||
      user?.role === 'Collection Center' ||
      user?.role === 'Laboratory');
  const needsCollectionRecord = isCurrentOwner && user?.role === 'Collection Center' && !batch.collectionRecord;
  const needsLabRecord = isCurrentOwner && user?.role === 'Laboratory' && !batch.labRecord;

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <button
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-botani-muted hover:text-botani-text transition-colors touch-target"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="bg-botani-surface px-3 sm:px-4 py-1.5 rounded-md border border-botani-border text-[11px] sm:text-xs font-bold tracking-wider text-botani-green flex items-center gap-1.5 sm:gap-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-botani-green animate-pulse"></span>
            <span>STATUS: {batch.status}</span>
          </div>

          <button
            onClick={handleCopyId}
            className="px-3 sm:px-3.5 py-1.5 rounded-md bg-botani-surface border border-botani-border text-xs text-botani-muted hover:text-botani-text flex items-center gap-1.5 transition-colors touch-target"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-botani-green" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied ID' : 'Copy ID'}</span>
          </button>
        </div>
      </div>

      {/* Main Hero Card */}
      <div className="bg-botani-surface p-5 sm:p-8 md:p-10 rounded-lg sm:rounded-lg border border-botani-border shadow-elevated grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        
        {/* Left Info */}
        <div className="lg:col-span-2 space-y-5 sm:space-y-6">
          <div>
            <div className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-botani-muted mb-1 break-anywhere">
              Batch Provenance Record • {batch.batchId}
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif font-bold text-botani-text">
              {batch.herbName}
            </h1>
            <p className="text-base sm:text-lg font-serif italic text-botani-muted mt-1">
              Species: {batch.species}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 py-4 border-y border-botani-border">
            <div className="flex-1">
              <div className="text-xs text-botani-muted uppercase tracking-wider mb-1 font-semibold">Current Custodian Owner</div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-md bg-botani-green/10 border border-botani-green/20 text-botani-green flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-botani-text text-base sm:text-lg">{batch.currentOwnerName || 'Unknown'}</div>
                  <div className="text-xs text-botani-muted">{batch.currentOwnerRole} • {batch.currentOwnerOrg}</div>
                </div>
              </div>
            </div>
            
            {(batch.transferStatus === 'PENDING_ACCEPTANCE' || batch.transferStatus === 'WAITING_FOR_RESPONSE') && (
              <div className="w-full sm:w-auto sm:flex-1 pt-3 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-botani-border">
                <div className="text-xs text-amber-600 uppercase tracking-wider mb-1 font-semibold animate-pulse">Waiting for Response From</div>
                <div className="font-medium text-botani-text text-xs sm:text-sm break-anywhere">{batch.pendingOwnerId}</div>
              </div>
            )}
          </div>

          {/* Action Bar based on Role */}
          {(canTransfer || isPendingOwner || needsCollectionRecord || needsLabRecord) && (
            <div className="p-4 bg-botani-bg rounded-lg border border-botani-border shadow-inner flex flex-wrap items-center gap-4">
              {isPendingOwner && (
                <>
                  <button
                    onClick={handleAcceptTransfer}
                    disabled={accepting || rejecting}
                    className="px-6 py-2.5 bg-botani-green hover:bg-botani-green-dark text-white rounded-md font-medium text-sm transition-colors shadow-card flex items-center gap-2"
                  >
                    {accepting ? <Clock className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>Sign & Accept Custody</span>
                  </button>
                  <button
                    onClick={handleRejectTransfer}
                    disabled={accepting || rejecting}
                    className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-md font-medium text-sm transition-colors shadow-card flex items-center gap-2"
                  >
                    {rejecting ? <Clock className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                    <span>Reject Batch</span>
                  </button>
                </>
              )}

              {canTransfer && !isPendingOwner && (
                <button
                  onClick={() => {
                    const defaultRole =
                      user?.role === 'Laboratory'
                        ? 'Manufacturer'
                        : user?.role === 'Collection Center'
                        ? 'Laboratory'
                        : 'Collection Center';
                    setTransferRole(defaultRole as any);
                    setShowTransferModal(true);
                  }}
                  className="px-6 py-2.5 bg-botani-text hover:bg-black text-white rounded-md font-medium text-sm transition-colors shadow-card flex items-center gap-2"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>Initiate Blockchain Transfer</span>
                </button>
              )}

              {needsCollectionRecord && (
                <button
                  onClick={() => setShowRecordModal(true)}
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md font-medium text-sm transition-colors shadow-card flex items-center gap-2"
                >
                  <Tag className="w-4 h-4" />
                  <span>Add Physical Collection Record</span>
                </button>
              )}

              {needsLabRecord && (
                <button
                  onClick={() => setShowRecordModal(true)}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-medium text-sm transition-colors shadow-card flex items-center gap-2"
                >
                  <Beaker className="w-4 h-4" />
                  <span>Run Quality Assay (Add CoA)</span>
                </button>
              )}
            </div>
          )}

          {/* Verify on Blockchain (Read-Only Integrity Check) */}
          <div className="pt-2">
            <button
              type="button"
              disabled={verifyingChain}
              onClick={async () => {
                setVerifyingChain(true);
                try {
                  const res = await verifyBatchOnBlockchain(batch);
                  setChainVerifyResult(res);
                } finally {
                  setVerifyingChain(false);
                }
              }}
              className="px-4 py-2 bg-white hover:bg-[#F7F4EE] text-[#2E6B4E] border border-[#2E6B4E]/30 rounded-md font-medium text-xs transition-colors inline-flex items-center gap-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{verifyingChain ? 'Verifying on Blockchain...' : 'Verify on Blockchain'}</span>
            </button>

            {chainVerifyResult && (
              <div
                className={`mt-3 p-3.5 rounded-lg border text-xs space-y-1.5 ${
                  chainVerifyResult.state === 'Verified'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : chainVerifyResult.state === 'Tampered'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {chainVerifyResult.state === 'Verified' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                  )}
                  <span>Blockchain Integrity: {chainVerifyResult.state}</span>
                </div>
                <p>{chainVerifyResult.message}</p>
                {chainVerifyResult.calculatedHash && (
                  <div className="font-mono text-[11px] break-all opacity-80">
                    Calculated: {chainVerifyResult.calculatedHash}
                  </div>
                )}
                {chainVerifyResult.anchoredHash && (
                  <div className="font-mono text-[11px] break-all opacity-80">
                    Anchored: {chainVerifyResult.anchoredHash}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Photo */}
        <div className="relative h-64 lg:h-full min-h-[300px] rounded-lg overflow-hidden border border-botani-border shadow-card bg-botani-bg">
          <img
            src={batch.imageUrl}
            alt={batch.herbName}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLElement).setAttribute(
                'src',
                'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80'
              );
            }}
          />
          <div className="absolute bottom-3 left-3 right-3 bg-botani-surface/90 backdrop-blur-md px-4 py-2 rounded-xl border border-botani-border text-xs text-botani-text flex items-center justify-between">
            <span className="font-semibold">Harvest Visual Verification</span>
            <ShieldCheck className="w-4 h-4 text-botani-green" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Origin Data */}
        <div className="bg-botani-surface p-8 rounded-lg border border-botani-border shadow-card space-y-6">
          <h2 className="font-serif text-2xl font-bold text-botani-text flex items-center gap-2 border-b border-botani-border pb-4">
            <Leaf className="w-5 h-5 text-botani-green" />
            <span>Origin Information</span>
          </h2>
          
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <div className="text-botani-muted flex items-center gap-2"><UserCheck className="w-4 h-4" /> Original Collector</div>
              <div className="font-medium">{batch.collectorName || 'Farmer'} ({batch.collectorRole})</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-botani-muted flex items-center gap-2"><Calendar className="w-4 h-4" /> Harvest Date</div>
              <div className="font-medium">{batch.collectionDate}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-botani-muted flex items-center gap-2"><MapPin className="w-4 h-4" /> GPS Geo-Coordinates</div>
              <div className="font-mono text-botani-green font-medium">
                {batch.latitude.toFixed(6)}° N, {batch.longitude.toFixed(6)}° E
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-botani-border">
            <MapView
              latitude={batch.latitude}
              longitude={batch.longitude}
              interactive={false}
              title={batch.herbName}
              subtitle="Harvest Origin"
              height="200px"
            />
          </div>
        </div>

        {/* Custody Timeline */}
        <div className="bg-botani-surface p-8 rounded-lg border border-botani-border shadow-card space-y-6">
          <h2 className="font-serif text-2xl font-bold text-botani-text flex items-center gap-2 border-b border-botani-border pb-4">
            <Clock className="w-5 h-5 text-botani-green" />
            <span>Custody & Processing Timeline</span>
          </h2>
          
          <div className="relative pl-6 space-y-6 pt-2">
            <div className="absolute left-[11px] top-4 bottom-4 w-0.5 bg-botani-border"></div>

            <div className="relative z-10">
              <div className="absolute -left-[29px] top-1 w-5 h-5 rounded-md bg-teal-100 border border-teal-500 text-teal-600 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-teal-500"></div>
              </div>
              <div className="text-sm font-semibold text-botani-text">Batch Origin Created</div>
              <div className="text-xs text-botani-muted mt-0.5">By {batch.collectorName}</div>
              {batch.creationTxHash && (
                <div className="font-mono text-[10px] text-teal-600 mt-1 flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Tx: {batch.creationTxHash.substring(0, 16)}...
                </div>
              )}
            </div>

            {(batch.transfers || []).map((trf, idx) => (
              <div key={idx} className="relative z-10">
                <div className="absolute -left-[29px] top-1 w-5 h-5 rounded-md bg-white border border-botani-border flex items-center justify-center">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${trf.status === 'ACCEPTED' ? 'text-teal-500' : 'text-amber-500'}`} />
                </div>
                <div className="text-sm font-semibold text-botani-text">Transfer to {trf.toRole}</div>
                <div className="text-xs text-botani-muted mt-0.5">
                  {trf.fromName} → {trf.toName}
                </div>
                <div className="text-xs font-medium mt-1">
                  Status: <span className={trf.status === 'ACCEPTED' ? 'text-teal-600' : 'text-amber-600'}>{trf.status}</span>
                </div>
                {trf.txHash && (
                  <a
                    href={getExplorerTxUrl(trf.txHash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[10px] text-teal-600 hover:text-teal-700 hover:underline mt-1 inline-flex items-center gap-1"
                  >
                    <Zap className="w-3 h-3" /> Tx: {trf.txHash.substring(0, 16)}...
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
            ))}

            {batch.collectionRecord && (
              <div className="relative z-10">
                <div className="absolute -left-[29px] top-1 w-5 h-5 rounded-md bg-white border border-amber-500 flex items-center justify-center">
                  <Tag className="w-3 h-3 text-amber-600" />
                </div>
                <div className="text-sm font-semibold text-botani-text">Physical Collection Record Added</div>
                <div className="text-xs text-botani-muted mt-0.5">Quantity: {batch.collectionRecord.collectionQuantity} kg</div>
              </div>
            )}

            {batch.labRecord && (
              <div className="relative z-10">
                <div className="absolute -left-[29px] top-1 w-5 h-5 rounded-md bg-white border border-indigo-500 flex items-center justify-center">
                  <Beaker className="w-3 h-3 text-indigo-600" />
                </div>
                <div className="text-sm font-semibold text-botani-text">Laboratory CoA Issued</div>
                <div className="text-xs text-botani-muted mt-0.5">Test: {batch.labRecord.testName} • Result: {batch.labRecord.testResult}</div>
              </div>
            )}

            {batch.qaInspection && (
              <div className="relative z-10">
                <div className="absolute -left-[29px] top-1 w-5 h-5 rounded-md bg-white border border-blue-500 flex items-center justify-center">
                  <ShieldCheck className="w-3 h-3 text-blue-600" />
                </div>
                <div className="text-sm font-semibold text-botani-text">Raw-Material QA Inspection</div>
                <div className="text-xs text-botani-muted mt-0.5">
                  Decision: <strong className="text-botani-text">{batch.qaInspection.decision}</strong> • By {batch.qaInspection.inspectorName}
                </div>
                {batch.qaInspection.recordHash && (
                  <div className="font-mono text-[10px] text-blue-600 mt-1 flex items-center gap-1">
                    <Zap className="w-3 h-3" /> QA Proof: {batch.qaInspection.recordHash.substring(0, 16)}...
                  </div>
                )}
              </div>
            )}

            {batch.consumedByMfgBatches && batch.consumedByMfgBatches.length > 0 && (
              <div className="relative z-10">
                <div className="absolute -left-[29px] top-1 w-5 h-5 rounded-md bg-white border border-emerald-500 flex items-center justify-center">
                  <Factory className="w-3 h-3 text-emerald-600" />
                </div>
                <div className="text-sm font-semibold text-botani-text">Consumed in Manufacturing</div>
                <div className="text-xs text-botani-muted mt-0.5">
                  Linked Mfg Batches: {batch.consumedByMfgBatches.join(', ')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-3.5 sm:p-6 z-[200] animate-fadeIn">
          <div className="bg-botani-surface max-w-lg w-full rounded-lg sm:rounded-lg border border-botani-border p-5 sm:p-8 shadow-elevated space-y-5 max-h-[90dvh] overflow-y-auto custom-scrollbar">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl font-bold text-botani-text">Initiate Custody Transfer</h3>
                <span className="px-2.5 py-1 rounded-md bg-botani-green/10 text-botani-green border border-botani-green/20 text-xs font-semibold">
                  Ethereum Sepolia
                </span>
              </div>
              <p className="text-xs text-botani-muted mt-1">
                Creates an on-chain transfer on Ethereum Sepolia. The recipient must accept to become the new verified owner.
              </p>
            </div>
            
            <form onSubmit={handleInitiateTransfer} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Target Recipient Role
                </label>
                <div className="flex gap-2">
                  {(user?.role === 'Collection Center'
                    ? ['Laboratory', 'Manufacturer']
                    : user?.role === 'Laboratory'
                    ? ['Manufacturer']
                    : ['Collection Center']
                  ).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setTransferRole(r as any);
                        setSelectedStakeholderId('');
                        setRecipientUser(null);
                        setRecipientError(null);
                      }}
                      className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                        transferRole === r
                          ? 'bg-botani-green text-white border-botani-green shadow-sm'
                          : 'bg-botani-bg border-botani-border text-botani-muted hover:text-botani-text'
                      }`}
                    >
                      {r === 'Collection Center' && <Building2 className="w-3.5 h-3.5" />}
                      {r === 'Laboratory' && <FlaskConical className="w-3.5 h-3.5" />}
                      {r === 'Manufacturer' && <Factory className="w-3.5 h-3.5" />}
                      <span>{r}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Stakeholder Selector from Firebase */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Select Registered {transferRole} *
                </label>
                {availableStakeholders.length > 0 ? (
                  <select
                    value={selectedStakeholderId}
                    onChange={(e) => handleSelectStakeholder(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm text-botani-text outline-none"
                  >
                    <option value="">-- Choose from {availableStakeholders.length} registered {transferRole}s --</option>
                    {availableStakeholders.map((s) => (
                      <option key={s.userId} value={s.userId}>
                        {s.organization ? `${s.organization} (${s.name})` : s.name} • {s.email}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs text-amber-600 p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
                    No other {transferRole} accounts found yet. You can manually enter an email below.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Or Enter Recipient Email Directly
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => {
                      setRecipientEmail(e.target.value);
                      setSelectedStakeholderId('');
                      setRecipientUser(null);
                      setRecipientError(null);
                    }}
                    placeholder={`e.g. name@farmsgo.in`}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm outline-none transition-all"
                  />
                  {!recipientUser && (
                    <button
                      type="button"
                      onClick={handleVerifyRecipient}
                      disabled={verifyingRecipient || !recipientEmail}
                      className="px-4 py-2.5 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white font-medium text-xs transition-colors disabled:opacity-50 flex items-center justify-center min-w-[90px]"
                    >
                      {verifyingRecipient ? <Clock className="w-4 h-4 animate-spin" /> : 'Verify User'}
                    </button>
                  )}
                </div>
                {recipientError && (
                  <div className="mt-2 text-xs text-red-500 font-medium">
                    {recipientError}
                  </div>
                )}
              </div>
              
              {recipientUser && (
                <div className="p-4 bg-botani-green/5 border border-botani-green/20 rounded-lg space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-botani-green flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verified Stakeholder Profile</span>
                  </div>
                  <div className="text-sm font-bold text-botani-text">{recipientUser.name}</div>
                  {recipientUser.organization && (
                    <div className="text-xs text-botani-muted">{recipientUser.organization}</div>
                  )}
                  <div className="text-[11px] font-mono text-botani-text bg-botani-bg p-2 rounded-lg border border-botani-border truncate">
                    <span className="text-botani-muted">Sepolia Wallet: </span>
                    <span className="font-semibold text-botani-green">{recipientUser.walletAddress || '0x...'}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowTransferModal(false);
                    setRecipientUser(null);
                    setRecipientError(null);
                    setRecipientEmail('');
                    setSelectedStakeholderId('');
                  }}
                  className="flex-1 py-3 rounded-md border border-botani-border text-botani-text font-medium text-xs hover:bg-botani-bg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferring || !recipientUser}
                  className="flex-1 py-3 rounded-md bg-botani-text hover:bg-botani-green-dark text-white font-medium text-xs flex justify-center items-center gap-2 shadow-card transition-all disabled:opacity-50"
                >
                  {transferring ? <Clock className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Sign Transfer with MetaMask</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collection Center Real-Data Intake Modal */}
      {['Collection Center'].includes(user?.role || '') && batch && (
        <CollectionIntakeModal
          isOpen={showRecordModal}
          batch={batch}
          user={user!}
          onClose={() => setShowRecordModal(false)}
          onSuccess={() => {
            fetchDetail();
          }}
          onTxProgress={(title, status, show) => {
            setTxModalTitle(title);
            setTxStatus(status);
            setShowTxModal(show);
          }}
        />
      )}

      {/* Laboratory Record Modal */}
      {showRecordModal && !['Collection Center'].includes(user?.role || '') && (
        <div className="fixed inset-0 bg-botani-text/60 backdrop-blur-sm flex items-center justify-center p-3.5 sm:p-6 z-[200] animate-fadeIn">
          <div className="bg-botani-surface max-w-md w-full rounded-lg sm:rounded-lg border border-botani-border p-5 sm:p-8 shadow-elevated max-h-[90dvh] overflow-y-auto custom-scrollbar">
            <h3 className="font-serif text-2xl font-bold text-botani-text mb-2">
              {user?.role === 'Collection Center' ? 'Add Collection Intake Record' : 'Issue Quality Assay & CoA'}
            </h3>
            <p className="text-xs text-botani-muted mb-6">
              This record will be canonically SHA-256 hashed and anchored on the Ethereum Sepolia smart contract.
            </p>
            
            <form onSubmit={handleAddRecord} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-botani-text mb-1">
                  {user?.role === 'Collection Center' ? 'Collected Quantity (kg) *' : 'Received Sample Quantity (g/kg) *'}
                </label>
                <input
                  type="number"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-botani-text mb-1">Location Details</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Regional Collection Center Hub #4"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.geolocation) {
                        setLocation('Fetching GPS...');
                        navigator.geolocation.getCurrentPosition(
                          (position) => {
                            setLocation(`${position.coords.latitude.toFixed(6)}° N, ${position.coords.longitude.toFixed(6)}° E`);
                          },
                          (error) => {
                            setLocation('Error fetching GPS.');
                          }
                        );
                      } else {
                        setLocation('GPS not supported by browser.');
                      }
                    }}
                    className="px-3 py-2.5 rounded-xl bg-botani-green/10 text-botani-green hover:bg-botani-green hover:text-white transition-colors flex items-center justify-center border border-botani-green/20"
                    title="Get Current GPS Location"
                  >
                    <MapPin className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {user?.role === 'Collection Center' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-botani-text mb-1">Batch Condition</label>
                      <select value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm outline-none transition-all">
                        <option value="EXCELLENT">Excellent</option>
                        <option value="GOOD">Good</option>
                        <option value="FAIR">Fair</option>
                        <option value="POOR">Poor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-botani-text mb-1">Packaging</label>
                      <select value={packaging} onChange={(e) => setPackaging(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm outline-none transition-all">
                        <option value="AIR_TIGHT">Air Tight</option>
                        <option value="MOISTURE_PROOF">Moisture Proof</option>
                        <option value="STANDARD_BAG">Standard Bag</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {user?.role === 'Laboratory' && (
                <div className="space-y-3">
                  <div>
                    <label className="fg-label">Test Method / Assay Protocol</label>
                    <select
                      value={labTestName}
                      onChange={(e) => setLabTestName(e.target.value)}
                      className="fg-input px-3 py-2"
                    >
                      <option value="High Performance Liquid Chromatography (HPLC) Botanical Assay">HPLC Botanical Assay</option>
                      <option value="HPTLC Fingerprint & Marker Quantification">HPTLC Fingerprint &amp; Marker Quantification</option>
                      <option value="ICP-MS Heavy Metals & Trace Element Screening">ICP-MS Heavy Metals Screening</option>
                      <option value="USP/API Pharmacopoeial Moisture & Ash Analysis">Pharmacopoeial Moisture &amp; Ash Analysis</option>
                      <option value="Total Aerobic Microbial & Fungal Count (TAMC/TYMC)">Microbial &amp; Fungal Count (TAMC/TYMC)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="fg-label">Withanolides (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={activeCompound}
                        onChange={(e) => setActiveCompound(e.target.value)}
                        className="fg-input px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="fg-label">Moisture (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={labMoisture}
                        onChange={(e) => setLabMoisture(e.target.value)}
                        className="fg-input px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="fg-label">Purity (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={labPurity}
                        onChange={(e) => setLabPurity(e.target.value)}
                        className="fg-input px-3 py-2 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="fg-label">Heavy Metals</label>
                      <select
                        value={labHeavyMetals}
                        onChange={(e) => setLabHeavyMetals(e.target.value as any)}
                        className="fg-input px-3 py-2"
                      >
                        <option value="PASSED">Passed (Within Limits)</option>
                        <option value="BELOW_DETECTION_LIMIT">Below Detection Limit</option>
                        <option value="FAILED">Failed (Exceeds Limit)</option>
                      </select>
                    </div>
                    <div>
                      <label className="fg-label">Microbial</label>
                      <select
                        value={labMicrobial}
                        onChange={(e) => setLabMicrobial(e.target.value as any)}
                        className="fg-input px-3 py-2"
                      >
                        <option value="SAFE">Safe (Compliant)</option>
                        <option value="FAILED">Failed (Contaminated)</option>
                      </select>
                    </div>
                    <div>
                      <label className="fg-label">Assay Result</label>
                      <select
                        value={testResult}
                        onChange={(e) => setTestResult(e.target.value)}
                        className="fg-input px-3 py-2"
                      >
                        <option value="APPROVED">Pass / Approved</option>
                        <option value="REJECTED">Fail / Rejected</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="flex-1 py-2.5 rounded-md border border-botani-border text-botani-text font-medium text-xs hover:bg-botani-bg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRecord}
                  className={`flex-1 py-2.5 rounded-md text-white font-medium text-xs flex justify-center items-center gap-1.5 shadow-card ${
                    user?.role === 'Collection Center' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {submittingRecord ? <Clock className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Sign & Anchor On-Chain</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Real-time Blockchain Transaction Modal */}
      <BlockchainTxModal
        isOpen={showTxModal}
        status={txStatus}
        title={txModalTitle}
        onClose={() => {
          setShowTxModal(false);
          fetchDetail();
        }}
        onSuccessDone={() => {
          fetchDetail();
        }}
      />

    </div>
  );
};

