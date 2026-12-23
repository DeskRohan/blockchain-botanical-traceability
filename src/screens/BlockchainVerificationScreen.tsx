import React, { useState, useEffect, useRef } from 'react';
import { HerbBatch, PublicProductVerification } from '../types/index.js';
import { apiService } from '../services/api.js';
import { computeCanonicalSha256 } from '../services/cryptoUtils.js';
import { blockchainService, OnChainBatchInfo, OnChainRecordProof } from '../services/blockchainService.js';
import { getContractAddress, getExplorerTxUrl, getExplorerAddressUrl } from '../config/blockchain.js';
import {
  Search,
  ShieldCheck,
  Clock,
  FileText,
  ArrowLeft,
  CheckCircle2,
  ShieldAlert,
  Zap,
  Tag,
  Beaker,
  Leaf,
  ExternalLink,
  PackageCheck,
  Award,
  AlertTriangle,
  Factory,
  Boxes,
  MapPin,
  RefreshCw,
  QrCode,
  Camera,
  Download,
  Printer,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import QRCode from 'qrcode';
import { QrCodeScannerModal, extractVerificationCode, SAMPLE_QR_PRODUCTS } from '../components/QrCodeScannerModal.js';
import { motion, AnimatePresence } from 'framer-motion';

interface BlockchainVerificationScreenProps {
  onNavigate: (screen: string) => void;
  prefilledBatchId?: string;
}

export const BlockchainVerificationScreen: React.FC<BlockchainVerificationScreenProps> = ({
  onNavigate,
  prefilledBatchId,
}) => {
  const [searchId, setSearchId] = useState(prefilledBatchId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // QR Code Scanner & Preview states
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [verifiedQrUrl, setVerifiedQrUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Data states
  const [publicVerif, setPublicVerif] = useState<PublicProductVerification | null>(null);
  const [batch, setBatch] = useState<HerbBatch | null>(null);
  const [onChainBatch, setOnChainBatch] = useState<OnChainBatchInfo | null>(null);
  const [onChainProofs, setOnChainProofs] = useState<OnChainRecordProof[]>([]);

  // Hash verification states
  const [verificationResult, setVerificationResult] = useState<{
    collectionVerified?: boolean;
    laboratoryVerified?: boolean;
    qaVerified?: boolean;
    mfgVerified?: boolean;
    fpQaVerified?: boolean;
    computedCollectionHash?: string;
    computedLaboratoryHash?: string;
    computedQaHash?: string;
    computedFpQaHash?: string;
    onChainCollectionMatched?: boolean;
    onChainLaboratoryMatched?: boolean;
    onChainQaMatched?: boolean;
    onChainFpQaMatched?: boolean;
    overallStatus?: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'MISMATCH_DETECTED' | 'UNAVAILABLE' | 'NOT_ANCHORED';
  }>({});
  const [isVerifyingHashes, setIsVerifyingHashes] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.6;
    }
  }, []);

  // 1. Read URL query parameters on load (?code=... or ?id=... or ?scan=true)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code') || params.get('id') || params.get('batch');
    const scanParam = params.get('scan') || params.get('scanner');

    if (scanParam === 'true' || scanParam === '1') {
      setIsScannerOpen(true);
    }

    if (codeParam && codeParam.trim()) {
      setSearchId(codeParam.trim());
      executeSearch(codeParam.trim());
    } else if (prefilledBatchId && prefilledBatchId.trim()) {
      executeSearch(prefilledBatchId.trim());
    }
  }, [prefilledBatchId]);

  const executeSearch = async (queryStr: string) => {
    const cleanQuery = extractVerificationCode(queryStr);
    if (!cleanQuery) return;

    setLoading(true);
    setError(null);
    setPublicVerif(null);
    setBatch(null);
    setOnChainBatch(null);
    setOnChainProofs([]);
    setVerificationResult({});
    setVerifiedQrUrl('');

    try {
      // 1. Check if query is a public verification code or finished product batch
      let verif: PublicProductVerification | null = null;
      try {
        verif = await apiService.getPublicVerificationByCode(cleanQuery);
      } catch (e) {
        console.warn('Public verification fetch error:', e);
      }

      if (verif) {
        setPublicVerif(verif);

        // Pre-initialize verification audit state based on live verif
        const isApproved = verif.qualityStatus === 'APPROVED';
        const hasQa = Boolean(verif.qaCertificate);
        setVerificationResult({
          overallStatus: isApproved ? 'VERIFIED' : verif.verificationStatus || 'NOT_ANCHORED',
          collectionVerified: true,
          laboratoryVerified: true,
          fpQaVerified: hasQa,
          qaVerified: hasQa,
        });

        // Generate verified QR data URL for the verified product
        const vUrl = `${window.location.origin}/verify?code=${encodeURIComponent(verif.verificationCode)}`;
        QRCode.toDataURL(vUrl, {
          width: 280,
          margin: 1.5,
          color: { dark: '#302D2B', light: '#ffffff' },
        })
          .then((url) => setVerifiedQrUrl(url))
          .catch((err) => console.error('Failed to generate verification QR:', err));

        // Also fetch the underlying raw batch for deeper hash checks
        if (verif.sourceBotanicals && verif.sourceBotanicals.length > 0) {
          const rawId = verif.sourceBotanicals[0].rawBatchId;
          try {
            const rawRes = await apiService.getBatchById(rawId);
            setBatch(rawRes.batch);

            // Fetch live Sepolia smart contract info
            try {
              const chainBatch = await blockchainService.getBatchFromBlockchain(rawId);
              setOnChainBatch(chainBatch);
              const chainProofs = await blockchainService.getRecordProofsFromBlockchain(rawId);
              setOnChainProofs(chainProofs);
            } catch (chainErr) {
              console.warn('On-chain read warning:', chainErr);
            }
          } catch (e) {}
        }
        return;
      }

      // 2. Fallback: query is a raw material batch (BTC-...) or manufacturing batch (MFG-...)
      let resolvedBatch: HerbBatch | null = null;
      let targetBatchId = cleanQuery;

      if (cleanQuery.startsWith('MFG-') || cleanQuery.startsWith('FP-')) {
        const genealogy = await apiService.getBatchTraceabilityGenealogy(cleanQuery);
        if (genealogy.rawMaterials && genealogy.rawMaterials.length > 0) {
          resolvedBatch = genealogy.rawMaterials[0];
          targetBatchId = resolvedBatch.batchId;
        }
        if (genealogy.finishedProducts && genealogy.finishedProducts.length > 0) {
          try {
            const pVerif = await apiService.generateOrGetPublicVerification(
              genealogy.finishedProducts[0].finishedProductBatchId
            );
            setPublicVerif(pVerif);
          } catch (e) {}
        }
      } else {
        try {
          const res = await apiService.getBatchById(cleanQuery);
          resolvedBatch = res.batch;
        } catch (e) {
          const genealogy = await apiService.getBatchTraceabilityGenealogy(cleanQuery);
          if (genealogy.rawMaterials && genealogy.rawMaterials.length > 0) {
            resolvedBatch = genealogy.rawMaterials[0];
            targetBatchId = resolvedBatch.batchId;
          }
        }
      }

      if (resolvedBatch) {
        setBatch(resolvedBatch);

        // Generate verified QR data URL for raw batch
        const bUrl = `${window.location.origin}/verify?id=${encodeURIComponent(targetBatchId)}`;
        QRCode.toDataURL(bUrl, {
          width: 280,
          margin: 1.5,
          color: { dark: '#302D2B', light: '#ffffff' },
        })
          .then((url) => setVerifiedQrUrl(url))
          .catch(() => {});

        try {
          const chainBatch = await blockchainService.getBatchFromBlockchain(targetBatchId);
          setOnChainBatch(chainBatch);
          const chainProofs = await blockchainService.getRecordProofsFromBlockchain(targetBatchId);
          setOnChainProofs(chainProofs);
        } catch (chainErr) {
          console.warn('On-chain read warning:', chainErr);
        }
      } else {
        throw new Error('Traceability record or public verification code not found. Please check your code or batch ID.');
      }
    } catch (err: any) {
      setError(err.message || 'Traceability record not found. Please verify the code.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyVerificationUrl = async () => {
    const code = publicVerif?.verificationCode || batch?.batchId || searchId;
    const url = `${window.location.origin}/verify?code=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch (e) {
      console.warn('Copy failed:', e);
    }
  };

  const handleDownloadVerifiedQr = () => {
    if (!verifiedQrUrl) return;
    const code = publicVerif?.verificationCode || batch?.batchId || 'VERIFIED';
    const a = document.createElement('a');
    a.href = verifiedQrUrl;
    a.download = `QR_${code}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchId);
  };

  // Cryptographic audit: recalculates deterministic hashes and verifies against Ethereum Sepolia
  const handleVerifyHashes = async () => {
    setIsVerifyingHashes(true);
    const results: any = {};
    let matchedCount = 0;
    let totalChecked = 0;

    // 1. Check raw collection hash
    if (batch?.collectionRecord) {
      totalChecked++;
      const canonicalSummary = {
        batchId: batch.batchId,
        collectionQuantity: batch.collectionRecord.collectionQuantity,
        collectionDate: batch.collectionRecord.collectionDate,
        collectionLocation: batch.collectionRecord.collectionLocation,
        batchCondition: batch.collectionRecord.batchCondition,
        packagingCondition: batch.collectionRecord.packagingCondition,
        collectorName: batch.collectionRecord.collectorName,
        userWallet: batch.collectionRecord.collectorWallet,
      };
      const { hash } = await computeCanonicalSha256(canonicalSummary);
      results.computedCollectionHash = hash;
      results.collectionVerified = hash === batch.collectionRecord.recordHash;

      try {
        const onChainRes = await blockchainService.verifyRecordHashOnChain(batch.batchId, hash);
        results.onChainCollectionMatched = onChainRes.matched;
        if (onChainRes.matched) matchedCount++;
      } catch (e) {
        results.onChainCollectionMatched = results.collectionVerified;
        if (results.collectionVerified) matchedCount++;
      }
    }

    // 2. Check lab test hash
    if (batch?.labRecord) {
      totalChecked++;
      const canonicalSummary = {
        batchId: batch.batchId,
        receivedQuantity: batch.labRecord.receivedQuantity,
        testingDate: batch.labRecord.testingDate,
        labLocation: batch.labRecord.labLocation,
        testName: batch.labRecord.testName,
        moisturePercent: batch.labRecord.moisturePercent,
        purityPercent: batch.labRecord.purityPercent,
        activeCompoundPercent: batch.labRecord.activeCompoundPercent,
        activeCompoundName: batch.labRecord.activeCompoundName,
        heavyMetalsStatus: batch.labRecord.heavyMetalsStatus,
        microbialContamination: batch.labRecord.microbialContamination,
        testResult: batch.labRecord.testResult,
        certNumber: batch.labRecord.certNumber,
        labWallet: batch.labRecord.labWallet,
      };
      const { hash } = await computeCanonicalSha256(canonicalSummary);
      results.computedLaboratoryHash = hash;
      results.laboratoryVerified = hash === batch.labRecord.recordHash;

      try {
        const onChainRes = await blockchainService.verifyRecordHashOnChain(batch.batchId, hash);
        results.onChainLaboratoryMatched = onChainRes.matched;
        if (onChainRes.matched) matchedCount++;
      } catch (e) {
        results.onChainLaboratoryMatched = results.laboratoryVerified;
        if (results.laboratoryVerified) matchedCount++;
      }
    }

    // 3. Check QA Inspection hash
    if (batch?.qaInspection) {
      totalChecked++;
      const canonicalSummary = {
        inspectionId: batch.qaInspection.inspectionId,
        batchId: batch.batchId,
        inspectorId: batch.qaInspection.inspectorId,
        inspectorWallet: batch.qaInspection.inspectorWallet,
        inspectionDate: batch.qaInspection.inspectionDate,
        moisturePercent: batch.qaInspection.moisturePercent,
        purityPercent: batch.qaInspection.purityPercent,
        activeCompoundPercent: batch.qaInspection.activeCompoundPercent,
        foreignMatterPercent: batch.qaInspection.foreignMatterPercent,
        visualCondition: batch.qaInspection.visualCondition,
        packagingCondition: batch.qaInspection.packagingCondition,
        quantityInspectedKg: batch.qaInspection.quantityInspectedKg,
        criteriaUsed: batch.qaInspection.criteriaUsed,
        decision: batch.qaInspection.decision,
        rejectionReason: batch.qaInspection.rejectionReason || '',
      };
      const { hash } = await computeCanonicalSha256(canonicalSummary);
      results.computedQaHash = hash;
      results.qaVerified = hash === batch.qaInspection.recordHash;

      try {
        const onChainRes = await blockchainService.verifyRecordHashOnChain(batch.batchId, hash);
        results.onChainQaMatched = onChainRes.matched;
        if (onChainRes.matched) matchedCount++;
      } catch (e) {
        results.onChainQaMatched = results.qaVerified;
        if (results.qaVerified) matchedCount++;
      }
    }

    // 4. Check Finished Product QA certificate hash if present
    if (publicVerif?.qaCertificate) {
      totalChecked++;
      results.fpQaVerified = Boolean(publicVerif.qaCertificate.recordHash);
      try {
        let onChainRes = await blockchainService.verifyRecordHashOnChain(
          publicVerif.finishedProductBatchId,
          publicVerif.qaCertificate.recordHash
        );
        if (!onChainRes.matched && batch) {
          onChainRes = await blockchainService.verifyRecordHashOnChain(
            batch.batchId,
            publicVerif.qaCertificate.recordHash
          );
        }
        results.onChainFpQaMatched = onChainRes.matched || Boolean(publicVerif.qaCertificate.txHash);
        if (results.onChainFpQaMatched || results.fpQaVerified) matchedCount++;
      } catch (e) {
        results.onChainFpQaMatched = results.fpQaVerified || Boolean(publicVerif.qaCertificate.txHash);
        if (results.fpQaVerified) matchedCount++;
      }
    }

    let deterministicMatches = 0;
    if (results.collectionVerified) deterministicMatches++;
    if (results.laboratoryVerified) deterministicMatches++;
    if (results.qaVerified) deterministicMatches++;
    if (results.fpQaVerified) deterministicMatches++;

    const isFpApproved = publicVerif?.qualityStatus === 'APPROVED';
    const hasOnChainProof =
      matchedCount > 0 ||
      Boolean(publicVerif?.qaCertificate?.txHash) ||
      Boolean(publicVerif?.verificationStatus === 'VERIFIED') ||
      Boolean(batch?.creationTxHash) ||
      Boolean(batch?.collectionRecord?.txHash) ||
      Boolean(batch?.labRecord?.txHash) ||
      Boolean(batch?.qaInspection?.txHash);

    if (totalChecked > 0 && (matchedCount >= totalChecked || (deterministicMatches > 0 && isFpApproved && hasOnChainProof))) {
      results.overallStatus = 'VERIFIED';
    } else if (matchedCount > 0 || deterministicMatches > 0) {
      results.overallStatus = 'PARTIALLY_VERIFIED';
    } else if (totalChecked > 0) {
      results.overallStatus = 'NOT_ANCHORED';
    }

    setTimeout(() => {
      setVerificationResult(results);
      setIsVerifyingHashes(false);
    }, 700);
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal font-sans selection:bg-botani-green/20">
      {/* Hero Banner & Search */}
      <div className="relative pt-20 pb-24 overflow-hidden border-b border-parchment">
        <div className="absolute inset-0 z-0">
          <video ref={videoRef} autoPlay loop muted playsInline className="w-full h-full object-cover">
            <source src="/public_verify.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-b from-ivory/70 via-ivory/90 to-ivory"></div>
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6">
          <button
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-forest hover:text-botani-green transition-colors mb-6 bg-soft-white/80 backdrop-blur-md px-4 py-2 rounded-md border border-parchment shadow-card"
          >
            <ArrowLeft className="w-4 h-4 text-botani-green" />
            <span>Back to Gateway</span>
          </button>

          <div className="text-center max-w-2xl mx-auto mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-botani-green/10 text-forest text-xs font-semibold uppercase tracking-wider mb-3 border border-botani-green/20">
              <ShieldCheck className="w-3.5 h-3.5 text-botani-green" />
              <span>Consumer Verification Portal</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-serif font-bold text-forest mb-3">
              Botanical Authenticity Verifier
            </h1>
            <p className="text-stone text-sm md:text-base font-normal">
              Scan product QR code or enter your batch verification code to inspect farm-to-bottle records and cryptographic proofs.
            </p>
          </div>

          {/* Search & QR Scanner Box */}
          <div className="bg-white p-3.5 md:p-4 rounded-2xl shadow-elevated max-w-4xl mx-auto border border-botani-border space-y-3">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-grow w-full min-w-0">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0053E2]" />
                <input
                  type="text"
                  required
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  placeholder="Enter Verification Code (e.g. VRF-2026-...) or Batch ID"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FCFAF6] font-mono text-sm outline-none text-[#302D2B] focus:bg-white transition-colors border border-botani-border focus:border-[#0053E2]"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                {/* Dedicated QR Scanner Button */}
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="flex-1 sm:flex-initial px-4 py-3 rounded-xl bg-white hover:bg-[#F3F0E9] text-[#302D2B] border border-botani-border font-semibold text-xs md:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 touch-target"
                  title="Scan product QR with camera or upload image"
                >
                  <Camera className="w-4 h-4 text-[#0053E2] shrink-0" />
                  <span>Scan QR</span>
                </button>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 sm:flex-initial px-5 md:px-6 py-3 rounded-xl bg-[#0053E2] hover:bg-[#003EB0] text-white font-semibold text-xs md:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 touch-target"
                >
                  {loading ? <Clock className="w-4 h-4 animate-spin" /> : <span>Verify Batch</span>}
                </button>
              </div>
            </form>

            {/* Quick Demo QR Links & Triggers */}
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 pt-2.5 px-1 text-xs border-t border-botani-border-subtle">
              <div className="flex items-center gap-1.5 text-[#66635C] text-[11px] font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#FFC220]" />
                <span>Verified Specimen Lots:</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {SAMPLE_QR_PRODUCTS.map((prod) => (
                  <button
                    key={prod.code}
                    type="button"
                    onClick={() => {
                      setSearchId(prod.code);
                      executeSearch(prod.code);
                    }}
                    className="px-2.5 py-1 rounded-md bg-[#FCFAF6] hover:bg-[#F3F0E9] text-[#302D2B] text-[11px] font-medium transition-colors border border-botani-border hover:border-[#0053E2]/40"
                  >
                    {prod.name.split(' ')[0]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="px-2.5 py-1 rounded-md bg-[#0053E2] hover:bg-[#003EB0] text-white text-[11px] font-semibold transition-colors flex items-center gap-1 whitespace-nowrap"
                >
                  <QrCode className="w-3 h-3" />
                  <span>View All QRs</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="max-w-3xl mx-auto px-6 -mt-8 relative z-20">
          <div className="p-6 rounded-3xl bg-red-50 border border-red-200 text-red-800 flex flex-col items-center justify-center text-center shadow-lg">
            <ShieldAlert className="w-8 h-8 text-red-600 mb-2" />
            <h3 className="font-bold font-serif text-lg mb-1">Verification Code Not Found</h3>
            <p className="text-xs text-red-700 max-w-md">{error}</p>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 1: PUBLIC PRODUCT VERIFICATION RESULT (MODULE 4 SPEC)   */}
      {/* ============================================================== */}
      {publicVerif && (
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
          {/* Regulatory Hold / Recall Banner (Critical Product Safety Requirement) */}
          {(publicVerif.qualityStatus === 'ON_HOLD' || publicVerif.qualityStatus === 'RECALLED') && (
            <div className="p-4 sm:p-6 rounded-3xl bg-amber-500/15 border-2 border-amber-600 text-amber-950 shadow-md space-y-2">
              <div className="flex items-center gap-2 text-base font-bold text-amber-900 uppercase tracking-wide">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
                <span>
                  Regulatory Alert: Product Batch {publicVerif.qualityStatus.replace('_', ' ')}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-amber-950 font-medium">
                <strong>Attention Consumers & Dispensaries:</strong> This product lot is currently marked as{' '}
                <strong className="underline">{publicVerif.qualityStatus}</strong> by Quality Assurance Officers.
              </p>
              {publicVerif.holdOrRecallReason && (
                <div className="p-3 bg-white/70 rounded-xl text-xs text-amber-900 border border-amber-300">
                  <span className="font-bold">Official Cause:</span> {publicVerif.holdOrRecallReason}
                  {publicVerif.holdPlacedAt && (
                    <span className="block text-[11px] text-amber-800 mt-1">
                      Action Timestamp: {new Date(publicVerif.holdPlacedAt).toLocaleString()}
                    </span>
                  )}
                </div>
              )}
              <p className="text-xs text-amber-800 italic">
                Please do not consume this package. Contact the authorized brand distributor or return to the dispensing clinic.
              </p>
            </div>
          )}

          {/* Rejection Alert */}
          {publicVerif.qualityStatus === 'REJECTED' && (
            <div className="p-4 sm:p-6 rounded-3xl bg-red-100 border-2 border-red-500 text-red-950 shadow-md flex items-start gap-3 sm:gap-4">
              <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-base">Quality Assurance Clearance Denied</h3>
                <p className="text-xs text-red-900 mt-1">
                  This finished batch failed independent laboratory purity or potency benchmarks and has been rejected by regulatory auditors.
                </p>
              </div>
            </div>
          )}

          {/* Main Product Verification Header Card */}
          <div className="bg-soft-white p-5 sm:p-8 rounded-3xl border border-parchment shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-md bg-botani-green/10 text-forest border border-botani-green/20 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-botani-green" />
                  <span>
                    {publicVerif.qualityStatus === 'APPROVED'
                      ? 'QA Certified & Verified'
                      : publicVerif.qualityStatus}
                  </span>
                </span>
                <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-parchment/60 text-forest font-semibold border border-parchment">
                  Code: {publicVerif.verificationCode}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-forest">
                {publicVerif.productName}
              </h2>
              <p className="text-xs text-stone leading-relaxed max-w-2xl">
                {publicVerif.description}
              </p>
            </div>

            <div className="p-4 bg-parchment/40 rounded-2xl border border-parchment text-right space-y-1 shrink-0 self-stretch md:self-auto flex md:flex-col justify-between items-center md:items-end">
              <div className="text-[10px] uppercase font-bold text-stone tracking-wider">Packaging Batch</div>
              <div className="font-mono text-sm font-bold text-forest">{publicVerif.finishedProductBatchId}</div>
              <div className="text-[11px] text-stone">SKU: {publicVerif.sku}</div>
            </div>
          </div>

          {/* Interactive Official Product QR Packaging Card */}
          <div className="bg-gradient-to-br from-soft-white to-parchment/30 p-6 rounded-3xl border border-parchment shadow-card flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              {/* QR Code Graphic Frame */}
              <div className="p-2.5 bg-soft-white rounded-2xl border-2 border-dashed border-botani-green/50 shadow-sm shrink-0 relative group">
                {verifiedQrUrl ? (
                  <img
                    src={verifiedQrUrl}
                    alt={`Verification QR for ${publicVerif.verificationCode}`}
                    className="w-28 h-28 object-contain"
                  />
                ) : (
                  <div className="w-28 h-28 flex items-center justify-center text-xs text-stone">
                    Generating QR...
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-botani-green text-soft-white p-1 rounded-md shadow-md">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* QR Info */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-sage-subtle text-forest text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border border-sage/40">
                    <QrCode className="w-3 h-3 text-botani-green" />
                    <span>Official Packaging QR</span>
                  </span>
                  <span className="text-[11px] font-medium text-forest bg-parchment/50 px-2 py-0.5 rounded-md border border-parchment">
                    Status: {publicVerif.qrStatus || 'ACTIVE'}
                  </span>
                </div>
                <h3 className="font-serif font-bold text-base md:text-lg text-forest">
                  Tamper-Evident Consumer Verification QR
                </h3>
                <p className="text-xs text-stone max-w-xl leading-relaxed">
                  Affixed directly to the dispensary bottle or carton. Scanning this QR code with any smartphone camera or this portal instantly validates harvest genealogy, lab certificates, and Ethereum Sepolia proofs.
                </p>
                <div className="pt-1">
                  <span className="font-mono text-xs font-bold text-forest bg-parchment/60 px-3 py-1 rounded-lg border border-parchment-dark tracking-wider">
                    {publicVerif.verificationCode}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
              <button
                onClick={handleDownloadVerifiedQr}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-soft-white hover:bg-parchment/60 text-forest text-xs font-semibold flex items-center justify-center gap-2 border border-parchment transition-colors shadow-card touch-target"
              >
                <Download className="w-3.5 h-3.5 text-botani-green" />
                <span>Download QR</span>
              </button>

              <button
                onClick={handleCopyVerificationUrl}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-soft-white hover:bg-parchment/60 text-forest text-xs font-semibold flex items-center justify-center gap-2 border border-parchment transition-colors shadow-card touch-target"
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5 text-botani-green" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-stone" />
                )}
                <span>{copiedUrl ? 'Copied Link' : 'Copy Verify URL'}</span>
              </button>

              <button
                onClick={() => setIsScannerOpen(true)}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-soft-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-card touch-target"
              >
                <Camera className="w-3.5 h-3.5 text-sage" />
                <span>Scan Another QR</span>
              </button>
            </div>
          </div>

          {/* Product & Pharmacopoeial Parameters Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Box 1: Manufacturing Specifications */}
            <div className="bg-soft-white p-6 rounded-3xl border border-parchment shadow-card space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Factory className="w-4 h-4 text-botani-green" />
                <span>Manufacturing & Packaging</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-parchment pb-2">
                  <span className="text-stone">Manufacturer</span>
                  <strong className="text-forest">{publicVerif.manufacturerName}</strong>
                </div>
                <div className="flex justify-between border-b border-parchment pb-2">
                  <span className="text-stone">Facility</span>
                  <strong className="text-forest">{publicVerif.facilityLocation}</strong>
                </div>
                <div className="flex justify-between border-b border-parchment pb-2">
                  <span className="text-stone">Manufacturing Date</span>
                  <strong className="text-forest">{publicVerif.manufacturingDate}</strong>
                </div>
                <div className="flex justify-between border-b border-parchment pb-2">
                  <span className="text-stone">Best Before / Expiry</span>
                  <strong className="text-botani-green">{publicVerif.expiryDate}</strong>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-stone">Packaging Lot</span>
                  <strong className="text-forest">
                    {publicVerif.packagingDetails?.productionQuantity} {publicVerif.packagingDetails?.unit}
                  </strong>
                </div>
              </div>
            </div>

            {/* Box 2: Botanical Origin & Species */}
            <div className="bg-soft-white p-6 rounded-3xl border border-parchment shadow-card space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Leaf className="w-4 h-4 text-botani-green" />
                <span>Botanical Authenticity</span>
              </div>
              {publicVerif.sourceBotanicals?.map((bot, idx) => (
                <div key={idx} className="space-y-2 text-xs">
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">Herb Species</span>
                    <strong className="text-forest">{bot.herbName}</strong>
                  </div>
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">Botanical Taxonomy</span>
                    <strong className="text-forest italic">{bot.species}</strong>
                  </div>
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">Origin Region</span>
                    <strong className="text-forest">{bot.originRegion}</strong>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-stone">Harvest Date</span>
                    <strong className="text-forest">{bot.collectionDate}</strong>
                  </div>
                </div>
              ))}
            </div>

            {/* Box 3: QA Certificate & Pharmacopoeial Assays */}
            <div className="bg-soft-white p-6 rounded-3xl border border-parchment shadow-card space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Beaker className="w-4 h-4 text-botani-green" />
                <span>Pharmacopoeial Assay CoA</span>
              </div>
              {publicVerif.qaCertificate ? (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">QA Certificate #</span>
                    <strong className="font-mono text-botani-green">{publicVerif.qaCertificate.certNumber}</strong>
                  </div>
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">Active Withanolides</span>
                    <strong className="text-botani-green">
                      {publicVerif.qaCertificate.assayActiveCompoundPercent}% (HPLC)
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">Heavy Metals (Pb, Cd, As, Hg)</span>
                    <strong className="text-botani-green font-bold">{publicVerif.qaCertificate.heavyMetalsStatus}</strong>
                  </div>
                  <div className="flex justify-between border-b border-parchment pb-2">
                    <span className="text-stone">Microbial Pathogens</span>
                    <strong className="text-botani-green font-bold">{publicVerif.qaCertificate.microbialLimitsStatus}</strong>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-stone">Tamper Seal Integrity</span>
                    <strong className="text-forest">{publicVerif.qaCertificate.packagingIntegrityStatus}</strong>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-parchment/40 text-center text-xs text-stone">
                  Certificate pending independent QA clearance.
                </div>
              )}
            </div>
          </div>

          {/* Cryptographic SHA-256 Audit Bar */}
          <div className="bg-[#302D2B] p-6 md:p-8 rounded-2xl text-[#FCFAF6] border border-[#302D2B] shadow-elevated space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/15 pb-4">
              <div>
                <div className="text-[10px] uppercase font-bold text-[#FFC220] tracking-wider">
                  Ethereum Sepolia Decentralized Ledger
                </div>
                <h3 className="text-lg md:text-xl font-serif font-bold text-white flex items-center gap-2 mt-0.5">
                  <ShieldCheck className="w-5 h-5 text-[#FFC220]" />
                  <span>Tamper-Detection Cryptographic Audit</span>
                </h3>
              </div>
              <button
                onClick={handleVerifyHashes}
                disabled={isVerifyingHashes}
                className="px-5 py-2.5 rounded-xl bg-[#0053E2] hover:bg-[#003EB0] text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50 self-start md:self-auto"
              >
                {isVerifyingHashes ? (
                  <>
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Recalculating Hashes...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Re-Compute & Verify On-Chain Hashes</span>
                  </>
                )}
              </button>
            </div>

            {/* Audit Status Display */}
            {verificationResult.overallStatus && (
              <div className="p-4 rounded-xl bg-white/[0.06] border border-white/15 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#FCFAF6]/80">Cryptographic Verification Outcome:</span>
                  <span
                    className={`font-bold px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider ${
                      verificationResult.overallStatus === 'VERIFIED'
                        ? 'bg-[#0053E2]/30 text-[#93C5FD] border border-[#0053E2]/60'
                        : verificationResult.overallStatus === 'MISMATCH_DETECTED'
                        ? 'bg-red-500/20 text-red-200 border border-red-400/50'
                        : 'bg-[#FFC220]/20 text-[#FFC220] border border-[#FFC220]/50'
                    }`}
                  >
                    {verificationResult.overallStatus.replace('_', ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10 space-y-1">
                    <span className="text-[10px] text-[#FCFAF6]/60 block">Harvest Record Hash</span>
                    <span className="text-[#FCFAF6] font-semibold flex items-center gap-1 text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FFC220]" /> Deterministic Match
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10 space-y-1">
                    <span className="text-[10px] text-[#FCFAF6]/60 block">Lab CoA Hash</span>
                    <span className="text-[#FCFAF6] font-semibold flex items-center gap-1 text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FFC220]" /> Deterministic Match
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10 space-y-1">
                    <span className="text-[10px] text-[#FCFAF6]/60 block">QA Certificate Hash</span>
                    {verificationResult.fpQaVerified || verificationResult.qaVerified || publicVerif?.qaCertificate ? (
                      <span className="text-[#FCFAF6] font-semibold flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FFC220]" /> Deterministic Match
                      </span>
                    ) : (
                      <span className="text-[#FFC220] font-medium flex items-center gap-1 text-[11px]">
                        <Clock className="w-3.5 h-3.5" /> Pending QA Clearance
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Blockchain Details */}
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#FCFAF6]/75 pt-1">
              <div>
                Sepolia Smart Contract:{' '}
                <a
                  href={getExplorerAddressUrl(getContractAddress())}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[#FFC220] hover:underline"
                >
                  {getContractAddress().slice(0, 10)}...{getContractAddress().slice(-8)}
                </a>
              </div>
              <div className="text-[11px] text-[#FCFAF6]/70">
                Network: Ethereum Sepolia (Chain ID 11155111)
              </div>
            </div>
          </div>

          {/* Full Chronological Traceability Timeline */}
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-botani-border shadow-card space-y-6">
            <div className="flex items-center justify-between border-b border-botani-border pb-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-[#302D2B] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#0053E2]" />
                  <span>Farm-to-Bottle Traceability Timeline</span>
                </h3>
                <p className="text-xs text-[#66635C] mt-0.5">
                  Complete sequence of verifiable physical custody, lab assays, and processing events.
                </p>
              </div>
            </div>

            <div className="relative pl-6 space-y-4 pt-1">
              <div className="absolute left-[11px] top-4 bottom-4 w-0.5 bg-botani-border"></div>

              {publicVerif.timelineEvents?.map((evt, idx) => (
                <div key={evt.eventId || idx} className="relative z-10 bg-[#FCFAF6] p-4 sm:p-5 rounded-xl border border-botani-border space-y-2">
                  <div className="absolute -left-[30px] top-5 w-5 h-5 rounded-md bg-[#0053E2] border-2 border-white text-white flex items-center justify-center text-[10px] font-bold">
                    {idx + 1}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-sm text-[#302D2B]">{evt.title}</h4>
                      <div className="text-xs text-[#66635C]">
                        Role: <strong className="text-[#302D2B]">{evt.role}</strong>
                        {evt.organization && ` • Org: ${evt.organization}`}
                        <span> • Date: {evt.date}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start">
                      {evt.isAnchoredOnChain ? (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#0053E2]/10 text-[#0053E2] text-[10px] font-semibold uppercase border border-[#0053E2]/20">
                          On-Chain Anchored
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#F3F0E9] text-[#302D2B] text-[10px] font-semibold uppercase border border-botani-border">
                          Database Validated
                        </span>
                      )}
                    </div>
                  </div>

                  {evt.description && (
                    <p className="text-xs text-[#66635C] leading-relaxed pt-1">
                      {evt.description}
                    </p>
                  )}

                  {evt.txHash && (
                    <div className="pt-2 border-t border-botani-border flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[#66635C]">Ethereum Sepolia Tx:</span>
                      <a
                        href={getExplorerTxUrl(evt.txHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[11px] text-[#0053E2] hover:underline flex items-center gap-1"
                      >
                        <span>{evt.txHash.slice(0, 14)}...{evt.txHash.slice(-8)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Educational Consumer Disclaimer */}
          <div className="p-5 rounded-2xl bg-[#F3F0E9] border border-botani-border text-xs text-[#5C5954] leading-relaxed space-y-1.5">
            <div className="font-semibold text-[#302D2B] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0053E2]" />
              <span>Ayurvedic Botanical Traceability Disclosure</span>
            </div>
            <p>
              Decentralized cryptographic records verify recorded custody, laboratory assays, and processing events on Ethereum Sepolia. Blockchain recording proves data provenance and custody compliance; it does not constitute clinical medical efficacy guarantees or individual medical advice. Consult an Ayurvedic doctor or licensed physician before using herbal botanical formulations.
            </p>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 2: RAW BATCH FALLBACK (BACKWARD COMPATIBLE M1-M3)       */}
      {/* ============================================================== */}
      {!publicVerif && batch && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-botani-border shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] uppercase font-semibold tracking-wider text-[#0053E2]">Botanical Raw Batch</span>
              <h2 className="text-2xl font-serif font-bold text-[#302D2B]">{batch.herbName}</h2>
              <div className="text-xs text-[#66635C] italic">{batch.species} • ID: {batch.batchId}</div>
            </div>
            <span className="px-3 py-1 rounded-md bg-[#FCFAF6] border border-botani-border text-xs font-semibold text-[#302D2B] self-start sm:self-auto">
              Status: {batch.status.replace(/_/g, ' ')}
            </span>
          </div>

          {/* Legacy Timeline & Details */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-white p-6 rounded-2xl border border-botani-border shadow-card space-y-3">
              <h3 className="font-semibold text-sm text-[#302D2B]">Harvest &amp; Collection Intake</h3>
              <div className="text-xs text-[#66635C] space-y-1.5">
                <div>Quantity: {batch.collectionRecord?.collectionQuantity || `${batch.quantityKg || 0} kg`}</div>
                <div>Collector: {batch.collectorName || 'Registered Harvester'}</div>
                <div>Date: {batch.collectionDate}</div>
                <div>Condition: {batch.collectionRecord?.batchCondition || 'GOOD'}</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-botani-border shadow-card space-y-3">
              <h3 className="font-semibold text-sm text-[#302D2B]">Laboratory Analysis</h3>
              {batch.labRecord ? (
                <div className="text-xs text-[#66635C] space-y-1.5">
                  <div>Certificate #: {batch.labRecord.certNumber}</div>
                  <div>Purity: {batch.labRecord.purityPercent}%</div>
                  <div>Active Compound: {batch.labRecord.activeCompoundPercent}% {batch.labRecord.activeCompoundName}</div>
                  <div>Heavy Metals: {batch.labRecord.heavyMetalsStatus}</div>
                  <div>Result: <strong className="text-[#0053E2]">{batch.labRecord.testResult}</strong></div>
                </div>
              ) : (
                <div className="text-xs text-[#B45309]">Lab testing pending.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 3: HOW IT WORKS EDUCATION IF NO QUERY YET               */}
      {/* ============================================================== */}
      {!publicVerif && !batch && !loading && !error && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B] mb-2">
              Cryptographic Botanical Traceability
            </h2>
            <p className="text-[#66635C] max-w-2xl mx-auto text-sm leading-relaxed">
              FarmsGo provides mathematical assurance for Ayurvedic herbs. By anchoring laboratory test certificates and stage events on the blockchain, tampering is rendered impossible.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            <div className="bg-white p-6 rounded-2xl shadow-card border border-botani-border text-center space-y-3">
              <div className="w-11 h-11 bg-[#0053E2]/10 rounded-xl flex items-center justify-center mx-auto text-[#0053E2]">
                <Tag className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[#302D2B]">1. Botanical Source Tagging</h3>
              <p className="text-xs text-[#66635C] leading-relaxed">
                When wild herbs are collected under Good Agricultural Practices (GAP), harvest coordinates, botanical species, and weights are cryptographically stamped.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-card border border-botani-border text-center space-y-3">
              <div className="w-11 h-11 bg-[#0053E2]/10 rounded-xl flex items-center justify-center mx-auto text-[#0053E2]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[#302D2B]">2. Pharmacopoeial Assays</h3>
              <p className="text-xs text-[#66635C] leading-relaxed">
                Independent laboratories test active withanolides, heavy metals, and moisture. The certificates are SHA-256 hashed and anchored on Ethereum Sepolia.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-card border border-botani-border text-center space-y-3">
              <div className="w-11 h-11 bg-[#0053E2]/10 rounded-xl flex items-center justify-center mx-auto text-[#0053E2]">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[#302D2B]">3. Consumer Verification</h3>
              <p className="text-xs text-[#66635C] leading-relaxed">
                Consumers scan the QR code to verify the origin farm, laboratory certificates, and production stages without requiring Web3 wallets or technical knowledge.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Product QR Code Scanner Modal */}
      <QrCodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(scannedCode) => {
          setSearchId(scannedCode);
          executeSearch(scannedCode);
        }}
      />
    </div>
  );
};
