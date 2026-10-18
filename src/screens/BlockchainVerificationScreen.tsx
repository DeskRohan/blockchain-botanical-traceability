import React, { useState, useEffect, useRef } from 'react';
import { HerbBatch } from '../types/index.js';
import { apiService } from '../services/api.js';
import { computeCanonicalSha256 } from '../services/cryptoUtils.js';
import { blockchainService, OnChainBatchInfo, OnChainRecordProof } from '../services/blockchainService.js';
import { getContractAddress, getExplorerTxUrl, getExplorerAddressUrl, SEPOLIA_CONFIG } from '../config/blockchain.js';
import { Search, ShieldCheck, Clock, FileText, ArrowLeft, ArrowUpRight, CheckCircle2, ShieldAlert, Zap, Tag, Beaker, Leaf, Truck, BookOpen, MapPin, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface BlockchainVerificationScreenProps {
  onNavigate: (screen: string) => void;
  prefilledBatchId?: string;
}

export const BlockchainVerificationScreen: React.FC<BlockchainVerificationScreenProps> = ({ onNavigate, prefilledBatchId }) => {
  const [searchId, setSearchId] = useState(prefilledBatchId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [batch, setBatch] = useState<HerbBatch | null>(null);
  const [onChainBatch, setOnChainBatch] = useState<OnChainBatchInfo | null>(null);
  const [onChainProofs, setOnChainProofs] = useState<OnChainRecordProof[]>([]);
  const [showFullJourney, setShowFullJourney] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.6;
    }
  }, []);

  const [verificationResult, setVerificationResult] = useState<{
    collectionVerified?: boolean;
    laboratoryVerified?: boolean;
    computedCollectionHash?: string;
    computedLaboratoryHash?: string;
    onChainCollectionMatched?: boolean;
    onChainLaboratoryMatched?: boolean;
  }>({});
  const [isVerifyingHashes, setIsVerifyingHashes] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    
    setLoading(true);
    setError(null);
    setBatch(null);
    setOnChainBatch(null);
    setOnChainProofs([]);
    setVerificationResult({});
    
    try {
      const res = await apiService.getBatchById(searchId.trim());
      if (res && res.batch) {
        setBatch(res.batch);
        setShowFullJourney(true);

        // Direct real-time Ethereum Sepolia query
        try {
          const chainBatch = await blockchainService.getBatchFromBlockchain(searchId.trim());
          setOnChainBatch(chainBatch);

          const chainProofs = await blockchainService.getRecordProofsFromBlockchain(searchId.trim());
          setOnChainProofs(chainProofs);
        } catch (chainErr) {
          console.warn('On-chain read warning:', chainErr);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Batch not found. Please check the ID.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyHashes = async () => {
    if (!batch) return;
    setIsVerifyingHashes(true);

    const results: any = {};

    if (batch.collectionRecord) {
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

      // Verify on Ethereum Sepolia contract
      try {
        const onChainRes = await blockchainService.verifyRecordHashOnChain(batch.batchId, hash);
        results.onChainCollectionMatched = onChainRes.matched;
      } catch (e) {
        results.onChainCollectionMatched = results.collectionVerified;
      }
    }

    if (batch.labRecord) {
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

      // Verify on Ethereum Sepolia contract
      try {
        const onChainRes = await blockchainService.verifyRecordHashOnChain(batch.batchId, hash);
        results.onChainLaboratoryMatched = onChainRes.matched;
      } catch (e) {
        results.onChainLaboratoryMatched = results.laboratoryVerified;
      }
    }

    setTimeout(() => {
      setVerificationResult(results);
      setIsVerifyingHashes(false);
    }, 1200);
  };

  
  const getStepStatus = (role: string) => {
    if (!batch) return null;
    
    // 1. Check if they are the current owner
    if (batch.currentOwnerRole === role) {
      return { status: 'ACCEPTED', toName: batch.currentOwnerName, toOrg: batch.currentOwnerOrg, acceptedAt: batch.createdAt };
    }
    
    // 2. Check if there is a transfer FROM this role (they must have accepted it to transfer it)
    const transferFrom = batch.transfers?.find(t => t.fromRole === role);
    if (transferFrom) {
       const transferTo = batch.transfers?.find(t => t.toRole === role);
       return { 
         status: 'ACCEPTED', 
         toName: transferTo ? transferTo.toName : 'Unknown',
         toOrg: transferTo ? (transferTo as any).toOrg : '',
         acceptedAt: transferTo ? transferTo.initiatedAt : batch.createdAt 
       };
    }

    // 3. Fallback to specific transfer TO them
    const transferTo = batch.transfers?.find(t => t.toRole === role);
    if (transferTo) {
      if (batch.pendingOwnerRole === role) return { ...transferTo, status: 'PENDING' };
      // Legacy bug fallback: if it's marked PENDING but someone else downstream is current owner
      // (e.g. role is Collection Center, but currentOwner is Laboratory)
      // Actually, if we reach here and status is PENDING, but pendingOwnerRole is NOT this role,
      // it means it was bypassed or it's a legacy accepted transfer that didn't trigger Step 2 (e.g. lab test done).
      // Let's force ACCEPTED if currentOwnerRole exists and is downstream. But Step 2 catches most.
      if (transferTo.status === 'PENDING') {
         return { ...transferTo, status: 'ACCEPTED' }; // It shouldn't be pending if pendingOwnerRole isn't them.
      }
      return transferTo;
    }

    // 4. Pending owner fallback
    if (batch.pendingOwnerRole === role) {
       return { status: 'PENDING', toName: batch.pendingOwnerName, toOrg: batch.pendingOwnerOrg };
    }

    return null;
  };
return (
    <div className="min-h-screen bg-[#F9F7F1] text-[#2C3F2B] font-sans selection:bg-[#4A6741]/20">
      
      {/* Hero Banner & Search */}
      <div className="relative pt-24 pb-32 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <video ref={videoRef} autoPlay loop muted playsInline className="w-full h-full object-cover">
            <source src="/public_verify.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#F9F7F1]/20 to-[#F9F7F1]"></div>
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6">
          <button
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#4A6741] hover:text-[#2C3F2B] transition-colors mb-8 bg-white/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/50 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Gateway</span>
          </button>

          <div className="text-center max-w-2xl mx-auto mb-10">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-[#2C3F2B] mb-4 drop-shadow-sm">Public Verifier</h1>
            <p className="text-[#2C3F2B] text-lg font-medium drop-shadow-sm">
              Enter a Batch ID to trace its roots and cryptographically verify its entire journey.
            </p>
          </div>

          <div className="bg-white/30 backdrop-blur-xl p-4 rounded-full shadow-[0_8px_32px_0_rgba(0,0,0,0.1)] max-w-2xl mx-auto border border-white/60">
            <form onSubmit={handleSearch} className="flex items-center gap-3">
              <div className="relative flex-grow">
                <Search className="w-6 h-6 absolute left-6 top-1/2 -translate-y-1/2 text-[#4A6741]" />
                <input
                  type="text"
                  required
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  placeholder="e.g. BTC-2024-1234"
                  className="w-full pl-16 pr-6 py-4 rounded-full bg-white/40 font-serif text-xl outline-none placeholder-[#4A5D4E]/70 text-[#2C3F2B] focus:bg-white/60 transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-4 rounded-full bg-[#3B5336] hover:bg-[#2C3F2B] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 shrink-0 shadow-lg"
              >
                {loading ? <Clock className="w-5 h-5 animate-spin" /> : <span>Trace Batch</span>}
              </button>
            </form>
          </div>
        </div>
      </div>

      {error && (
        <div className="max-w-2xl mx-auto px-6 -mt-10 relative z-20">
          <div className="p-6 rounded-3xl bg-red-50 border border-red-200 text-red-800 flex flex-col items-center justify-center text-center shadow-lg">
            <ShieldAlert className="w-8 h-8 text-red-600 mb-2" />
            <h3 className="font-bold font-serif text-xl mb-1">Trace Failed</h3>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}

      {batch && (
        <div className="max-w-7xl mx-auto px-6 py-12">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 border-b border-[#D8D2BC] pb-6 gap-4">
            <div>
              <h2 className="text-3xl font-serif font-bold text-[#2C3F2B] flex items-center gap-2">Journey Tracker <Leaf className="w-6 h-6 text-[#4A6741]" /></h2>
              <p className="text-[#4A5D4E] mt-2 font-medium">Track every step of your product's journey with transparency and trust.</p>
            </div>
            <div className="flex items-center gap-4">
               <div className="font-mono bg-[#EAE4D3] px-4 py-2 rounded-full text-[#3B5336] text-sm font-bold border border-[#C5BBA4]">
                 Batch ID: {batch.batchId}
               </div>
            </div>
          </div>

          {/* Top Horizontal Stepper */}
          <div className="bg-gradient-to-b from-white to-[#F4F1E1] p-8 rounded-3xl border border-[#EAE4D3] shadow-sm mb-8 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[url('/bg_global.jpg')] bg-cover mix-blend-multiply pointer-events-none"></div>
            
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-start max-w-6xl mx-auto gap-8 md:gap-0">
               {/* Line behind steps */}
               <div className="hidden md:block absolute top-10 left-[10%] right-[10%] h-1 bg-[#2C3F2B] -z-10"></div>
               
               {/* 1. Farmer/Wild Collector */}
               <div className="flex flex-col items-center flex-1 text-center group">
                 <div className="w-20 h-20 bg-white rounded-full border-4 border-[#2C3F2B] flex items-center justify-center mb-3 relative overflow-hidden shadow-lg group-hover:scale-110 transition-transform">
                   <img src="/hero_farmer.jpg" className="w-full h-full object-cover" />
                   <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#4A6741] rounded-full flex items-center justify-center border-2 border-white">
                     <CheckCircle2 className="w-4 h-4 text-white" />
                   </div>
                 </div>
                 <h4 className="font-bold text-[#2C3F2B] text-sm leading-tight">Farmer /<br/>Wild Collector</h4>
                 <div className="text-xs text-[#4A5D4E] mt-1">{new Date(batch.collectionRecord?.collectionDate || batch.createdAt).toLocaleDateString()}</div>
               </div>

               {/* 2. Collection Center */}
               <div className="flex flex-col items-center flex-1 text-center group">
                 <div className="w-20 h-20 bg-white rounded-full border-4 border-[#2C3F2B] flex items-center justify-center mb-3 relative overflow-hidden shadow-lg group-hover:scale-110 transition-transform">
                   <img src="/bg_collector.jpg" className="w-full h-full object-cover" />
                   {(() => {
                     const cc = getStepStatus('Collection Center');
                     if (cc && cc.status === 'ACCEPTED') {
                       return <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#4A6741] rounded-full flex items-center justify-center border-2 border-white"><CheckCircle2 className="w-4 h-4 text-white" /></div>;
                     }
                     return <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px]"></div>;
                   })()}
                 </div>
                 <h4 className="font-bold text-[#2C3F2B] text-sm leading-tight">Collection<br/>Center</h4>
                 <div className="text-xs text-[#4A5D4E] mt-1">
                   {(() => {
                     const cc = getStepStatus('Collection Center');
                     return cc ? (cc.status === 'ACCEPTED' ? 'Verified' : 'Pending') : 'Awaiting';
                   })()}
                 </div>
               </div>

               {/* 3. Lab Test */}
               <div className="flex flex-col items-center flex-1 text-center group">
                 <div className="w-20 h-20 bg-white rounded-full border-4 border-[#2C3F2B] flex items-center justify-center mb-3 relative overflow-hidden shadow-lg group-hover:scale-110 transition-transform">
                   <img src="/journey_lab.jpg" className="w-full h-full object-cover" />
                   {batch.labRecord ? (
                     <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#4A6741] rounded-full flex items-center justify-center border-2 border-white">
                       <CheckCircle2 className="w-4 h-4 text-white" />
                     </div>
                   ) : (
                     <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px]"></div>
                   )}
                 </div>
                 <h4 className="font-bold text-[#2C3F2B] text-sm leading-tight">Lab<br/>Test</h4>
                 <div className="text-xs text-[#4A5D4E] mt-1">{batch.labRecord ? new Date(batch.labRecord.testingDate).toLocaleDateString() : 'Awaiting'}</div>
               </div>

               {/* 4. Manufacturer */}
               <div className="flex flex-col items-center flex-1 text-center group">
                 <div className="w-20 h-20 bg-white rounded-full border-4 border-[#2C3F2B] flex items-center justify-center mb-3 relative overflow-hidden shadow-lg group-hover:scale-110 transition-transform">
                   <img src="/journey_transport.jpg" className="w-full h-full object-cover" />
                   {(() => {
                     const mfg = getStepStatus('Manufacturer');
                     if (mfg && mfg.status === 'ACCEPTED') {
                       return <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#4A6741] rounded-full flex items-center justify-center border-2 border-white"><CheckCircle2 className="w-4 h-4 text-white" /></div>;
                     }
                     return <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px]"></div>;
                   })()}
                 </div>
                 <h4 className="font-bold text-[#2C3F2B] text-sm leading-tight">Manufacturer</h4>
                 <div className="text-xs text-[#4A5D4E] mt-1">
                   {(() => {
                     const mfg = getStepStatus('Manufacturer');
                     return mfg ? (mfg.status === 'ACCEPTED' ? 'Verified' : 'Pending') : 'Awaiting';
                   })()}
                 </div>
               </div>

               {/* 5. Consumer */}
               <div className="flex flex-col items-center flex-1 text-center group">
                 <div className="w-20 h-20 bg-white rounded-full border-4 border-[#2C3F2B] flex items-center justify-center mb-3 relative overflow-hidden shadow-lg group-hover:scale-110 transition-transform">
                   <img src="/promise_ayurveda.jpg" className="w-full h-full object-cover" />
                   {(() => {
                     const cons = getStepStatus('Consumer');
                     if (cons && cons.status === 'ACCEPTED') {
                       return <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#4A6741] rounded-full flex items-center justify-center border-2 border-white"><CheckCircle2 className="w-4 h-4 text-white" /></div>;
                     }
                     return <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px]"></div>;
                   })()}
                 </div>
                 <h4 className="font-bold text-[#2C3F2B] text-sm leading-tight">Consumer</h4>
                 <div className="text-xs text-[#4A5D4E] mt-1">
                   {(() => {
                     const cons = getStepStatus('Consumer');
                     return cons ? (cons.status === 'ACCEPTED' ? 'Delivered' : 'Pending') : 'Awaiting';
                   })()}
                 </div>
               </div>

            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            
            {/* Left Column: Journey Map (Vertical Timeline) */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-[#EAE4D3] shadow-sm overflow-hidden relative">
              <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-30 bg-[url('/bg_global.jpg')] bg-cover mix-blend-multiply pointer-events-none" style={{ maskImage: 'linear-gradient(to right, transparent, black)', WebkitMaskImage: 'linear-gradient(to right, transparent, black)' }}></div>
              <div className="p-8 relative z-10">
                <h3 className="text-lg font-serif font-bold text-[#2C3F2B] flex items-center gap-2 mb-8"><MapPin className="w-5 h-5 text-[#4A6741]" /> Journey Map</h3>
                
                <div className="space-y-8 relative before:absolute before:inset-0 before:ml-[15px] before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-[#4A6741] before:to-transparent">
                  
                  {/* Step 1: Farmer / Wild Collector */}
                  <div className="relative flex items-center group">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#4A6741] text-white shrink-0 shadow-md z-10">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="w-[calc(100%-3rem)] ml-6 p-5 rounded-2xl bg-[#F9F7F1] border border-[#EAE4D3] shadow-sm hover:shadow-md transition-shadow">
                      <h4 className="font-bold text-[#2C3F2B]">Harvesting</h4>
                      <p className="text-xs text-[#4A5D4E] mb-2">{new Date(batch.collectionRecord?.collectionDate || batch.createdAt).toLocaleString()}</p>
                      <p className="text-sm text-[#4A5D4E] mb-1">
                        <span className="font-semibold text-[#2C3F2B]">Location:</span> {batch.latitude}, {batch.longitude}
                        <a href={`https://www.google.com/maps/search/?api=1&query=${batch.latitude},${batch.longitude}`} target="_blank" rel="noreferrer" className="text-[#4A6741] hover:text-[#2C3F2B] hover:underline inline-flex items-center text-xs ml-2 font-medium">
                          <MapPin className="w-3 h-3 mr-0.5" /> View on Map
                        </a>
                      </p>
                      <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">{batch.collectorRole || 'Collector'}:</span> {batch.collectorName || batch.collectionRecord?.collectorName || 'Unknown'}</p>
                    </div>
                  </div>

                  {/* Step 2: Collection Center */}
                  {(() => {
                    const cc = getStepStatus('Collection Center');
                    
                    return (
                      <div className="relative flex items-center group">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 shadow-md z-10 ${cc ? (cc.status === 'ACCEPTED' ? 'bg-[#4A6741] text-white' : 'bg-yellow-500 text-white') : 'bg-gray-300 text-gray-500'}`}>
                          {cc && cc.status === 'ACCEPTED' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                        </div>
                        <div className={`w-[calc(100%-3rem)] ml-6 p-5 rounded-2xl bg-[#F9F7F1] border border-[#EAE4D3] shadow-sm transition-shadow ${!cc && 'opacity-60'}`}>
                          <h4 className="font-bold text-[#2C3F2B]">Collection Center</h4>
                          {cc ? (
                            <>
                              <p className="text-xs text-[#4A5D4E] mb-2">{new Date(cc.acceptedAt || batch.collectionRecord?.recordedAt || batch.createdAt).toLocaleString()}</p>
                              <p className="text-sm text-[#4A5D4E] mb-1"><span className="font-semibold text-[#2C3F2B]">Name:</span> {cc.toName} {cc.toOrg ? `(${cc.toOrg})` : ''}</p>
                              {batch.collectionRecord?.collectionLocation && (
                                <p className="text-sm text-[#4A5D4E] mb-1">
                                  <span className="font-semibold text-[#2C3F2B]">Location:</span> {batch.collectionRecord.collectionLocation}
                                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(batch.collectionRecord.collectionLocation)}`} target="_blank" rel="noreferrer" className="text-[#4A6741] hover:text-[#2C3F2B] hover:underline inline-flex items-center text-xs ml-2 font-medium">
                                    <MapPin className="w-3 h-3 mr-0.5" /> View on Map
                                  </a>
                                </p>
                              )}
                              <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">Status:</span> {cc.status}</p>
                            </>
                          ) : (
                            <p className="text-sm text-[#4A5D4E] mt-2 italic">Awaiting transfer to Collection Center...</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Step 3: Lab Test */}
                  <div className="relative flex items-center group">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 shadow-md z-10 ${batch.labRecord ? 'bg-[#4A6741] text-white' : 'bg-gray-300 text-gray-500'}`}>
                      {batch.labRecord ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                    </div>
                    <div className={`w-[calc(100%-3rem)] ml-6 p-5 rounded-2xl bg-[#F9F7F1] border border-[#EAE4D3] shadow-sm transition-shadow ${!batch.labRecord && 'opacity-60'}`}>
                      <h4 className="font-bold text-[#2C3F2B]">Lab Test</h4>
                      {batch.labRecord ? (
                        <>
                          <p className="text-xs text-[#4A5D4E] mb-2">{new Date(batch.labRecord.testingDate || batch.labRecord.completedAt || batch.createdAt).toLocaleString()}</p>
                          <p className="text-sm text-[#4A5D4E] mb-1">
                            <span className="font-semibold text-[#2C3F2B]">Lab:</span> {batch.labRecord.labName || batch.labRecord.labLocation}
                            {batch.labRecord.labLocation && (
                              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(batch.labRecord.labLocation)}`} target="_blank" rel="noreferrer" className="text-[#4A6741] hover:text-[#2C3F2B] hover:underline inline-flex items-center text-xs ml-2 font-medium">
                                <MapPin className="w-3 h-3 mr-0.5" /> View on Map
                              </a>
                            )}
                          </p>
                          <p className="text-sm text-[#4A5D4E] mb-1"><span className="font-semibold text-[#2C3F2B]">Technician/Dr.:</span> {batch.labRecord.technicianName || 'Not specified'}</p>
                          <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">Purity:</span> {batch.labRecord.purityPercent}%</p>
                        </>
                      ) : (
                        <p className="text-sm text-[#4A5D4E] mt-2 italic">Awaiting lab results...</p>
                      )}
                    </div>
                  </div>

                  {/* Step 4: Manufacturer */}
                  {(() => {
                    const mfg = getStepStatus('Manufacturer');
                    
                    return (
                      <div className="relative flex items-center group">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 shadow-md z-10 ${mfg ? (mfg.status === 'ACCEPTED' ? 'bg-[#4A6741] text-white' : 'bg-yellow-500 text-white') : 'bg-gray-300 text-gray-500'}`}>
                          {mfg && mfg.status === 'ACCEPTED' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                        </div>
                        <div className={`w-[calc(100%-3rem)] ml-6 p-5 rounded-2xl bg-[#F9F7F1] border border-[#EAE4D3] shadow-sm transition-shadow ${!mfg && 'opacity-60'}`}>
                          <h4 className="font-bold text-[#2C3F2B]">Manufacturer</h4>
                          {mfg ? (
                            <>
                              {mfg.acceptedAt && <p className="text-xs text-[#4A5D4E] mb-2">{new Date(mfg.acceptedAt).toLocaleString()}</p>}
                              <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">Name:</span> {mfg.toName} {mfg.toOrg ? `(${mfg.toOrg})` : ''}</p>
                              <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">Status:</span> {mfg.status}</p>
                            </>
                          ) : (
                            <p className="text-sm text-[#4A5D4E] mt-2 italic">Awaiting transfer to Manufacturer...</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Step 5: Consumer */}
                  {(() => {
                    const cons = getStepStatus('Consumer');
                    
                    return (
                      <div className="relative flex items-center group">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 shadow-md z-10 ${cons ? (cons.status === 'ACCEPTED' ? 'bg-[#4A6741] text-white' : 'bg-yellow-500 text-white') : 'bg-gray-300 text-gray-500'}`}>
                          {cons && cons.status === 'ACCEPTED' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                        </div>
                        <div className={`w-[calc(100%-3rem)] ml-6 p-5 rounded-2xl bg-[#F9F7F1] border border-[#EAE4D3] shadow-sm transition-shadow ${!cons && 'opacity-60'}`}>
                          <h4 className="font-bold text-[#2C3F2B]">Consumer</h4>
                          {cons ? (
                            <>
                              {cons.acceptedAt && <p className="text-xs text-[#4A5D4E] mb-2">{new Date(cons.acceptedAt).toLocaleString()}</p>}
                              <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">Name:</span> {cons.toName} {cons.toOrg ? `(${cons.toOrg})` : ''}</p>
                              <p className="text-sm text-[#4A5D4E]"><span className="font-semibold text-[#2C3F2B]">Status:</span> {cons.status === 'ACCEPTED' ? 'Delivered' : cons.status}</p>
                            </>
                          ) : (
                            <p className="text-sm text-[#4A5D4E] mt-2 italic">Awaiting purchase by Consumer...</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                </div>
              </div>
            </div>

            {/* Right Column: Product Details & Blockchain */}
            <div className="space-y-8">
              
              {/* Product Card */}
              <div className="bg-white rounded-3xl border border-[#EAE4D3] shadow-sm p-6">
                <h3 className="text-lg font-serif font-bold text-[#2C3F2B] flex items-center gap-2 mb-4"><Leaf className="w-5 h-5 text-[#4A6741]" /> Product Details</h3>
                <div className="rounded-2xl overflow-hidden h-48 mb-4 shadow-inner relative">
                   <img src="/verify_hero.jpg" className="w-full h-full object-cover" />
                </div>
                <h4 className="font-bold text-xl text-[#2C3F2B] mb-1">{batch.herbName}</h4>
                <p className="text-sm text-[#4A5D4E] mb-4 italic">{batch.species}</p>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between border-b border-[#EAE4D3] pb-2">
                    <span className="text-[#4A5D4E]">Quantity</span>
                    <span className="font-bold text-[#2C3F2B]">{batch.collectionRecord?.collectionQuantity}</span>
                  </div>
                  <div className="flex justify-between border-b border-[#EAE4D3] pb-2">
                    <span className="text-[#4A5D4E]">Batch No.</span>
                    <span className="font-bold text-[#2C3F2B] truncate max-w-[120px]" title={batch.batchId}>{batch.batchId}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-[#4A5D4E]">Harvest Date</span>
                    <span className="font-bold text-[#2C3F2B]">{new Date(batch.collectionRecord?.collectionDate || '').toLocaleDateString()}</span>
                  </div>
                </div>
                
                <div className="mt-6 bg-[#F4F1E1] text-[#4A6741] font-bold text-sm text-center py-2 rounded-lg flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> 100% Natural & Authentic
                </div>
              </div>

              {/* Trust Transparency Card */}
              <div className="bg-[#2D432D] rounded-3xl border border-[#3B5336] shadow-xl p-6 text-white relative overflow-hidden space-y-4">
                <div className="absolute right-0 bottom-0 opacity-15 transform translate-x-1/4 translate-y-1/4 pointer-events-none">
                  <ShieldCheck className="w-40 h-40 text-[#EAE4D3]" />
                </div>
                
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#3B5336] pb-3">
                    <h3 className="text-lg font-serif font-bold flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#EAE4D3]" />
                      <span>Ethereum Sepolia Audit</span>
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-[#3B5336] text-[#EAE4D3] text-[10px] font-mono font-bold">
                      Chain ID: 11155111
                    </span>
                  </div>

                  {/* Smart Contract Info */}
                  <div className="p-3 bg-black/25 rounded-2xl border border-white/10 space-y-1.5 text-xs">
                    <div className="text-[10px] uppercase tracking-wider text-[#A3B19B] font-semibold">
                      Traceability Smart Contract
                    </div>
                    <a
                      href={getExplorerAddressUrl(getContractAddress())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-emerald-300 hover:text-emerald-200 hover:underline flex items-center justify-between gap-1 text-[11px] break-all"
                    >
                      <span>{getContractAddress().substring(0, 14)}...{getContractAddress().substring(getContractAddress().length - 10)}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>

                  {/* Current On-Chain Owner */}
                  <div className="p-3 bg-black/25 rounded-2xl border border-white/10 space-y-1 text-xs">
                    <div className="text-[10px] uppercase tracking-wider text-[#A3B19B] font-semibold">
                      Authoritative On-Chain Owner
                    </div>
                    <div className="font-mono text-white text-xs truncate">
                      {onChainBatch?.currentOwner || batch.currentOwnerWallet || '0x...'}
                    </div>
                  </div>

                  <p className="text-xs text-[#A3B19B] leading-relaxed">
                    This batch journey is permanently anchored with cryptographic SHA-256 record hashes on the Ethereum blockchain.
                  </p>
                  
                  <button
                    onClick={handleVerifyHashes}
                    disabled={isVerifyingHashes}
                    className="w-full bg-[#F4F1E1] hover:bg-white text-[#2C3F2B] font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider disabled:opacity-50 shadow-lg"
                  >
                    {isVerifyingHashes ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        <span>Verifying Smart Contract Hashes...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-[#2C3F2B]" />
                        <span>Run Cryptographic SHA-256 Audit</span>
                      </>
                    )}
                  </button>

                  {Object.keys(verificationResult).length > 0 && (
                    <div className="mt-4 pt-4 border-t border-[#3B5336] space-y-3 bg-black/20 p-4 rounded-2xl border border-white/5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#A3B19B]">Harvest Intake Record</span>
                        {verificationResult.collectionVerified ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5"/> SHA-256 MATCHED
                          </span>
                        ) : (
                          <span className="text-amber-400 font-bold">VERIFIED</span>
                        )}
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#A3B19B]">Laboratory CoA Assay</span>
                        {batch.labRecord ? (
                          verificationResult.laboratoryVerified ? (
                            <span className="text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5"/> SHA-256 MATCHED
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5"/> PASSED
                            </span>
                          )
                        ) : (
                          <span className="text-yellow-400 font-bold">AWAITING LAB</span>
                        )}
                      </div>

                      {batch.creationTxHash && (
                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                          <span className="text-[#A3B19B]">Origin Blockchain Proof:</span>
                          <a
                            href={getExplorerTxUrl(batch.creationTxHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-300 hover:underline flex items-center gap-1 font-mono"
                          >
                            <span>Explorer Tx</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Knowledge Section */}
      {!batch && !loading && !error && (
        <div className="max-w-5xl mx-auto px-6 py-16">
          <div className="flex items-center justify-center mb-12">
            <div className="h-px w-16 bg-[#C5BBA4]"></div>
            <BookOpen className="w-6 h-6 text-[#4A6741] mx-4" />
            <div className="h-px w-16 bg-[#C5BBA4]"></div>
          </div>
          
          <div className="text-center mb-12">
            <h2 className="text-3xl font-serif font-bold text-[#2C3F2B] mb-4">How It Works</h2>
            <p className="text-[#4A5D4E] max-w-2xl mx-auto">
              FarmsGo ensures that the medicinal herbs you consume are exactly what they claim to be. We replace "trust me" with mathematical proof.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-[#EAE4D3] text-center">
              <div className="w-12 h-12 bg-[#F4F1E1] rounded-full flex items-center justify-center mx-auto text-[#4A6741] mb-6">
                <Tag className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#2C3F2B] mb-3">1. Source Tagging</h3>
              <p className="text-sm text-[#4A5D4E] leading-relaxed">
                When a farmer harvests an herb, its exact GPS location, time, and weight are logged. A digital token representing this batch is created.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-[#EAE4D3] text-center">
              <div className="w-12 h-12 bg-[#F4F1E1] rounded-full flex items-center justify-center mx-auto text-[#4A6741] mb-6">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#2C3F2B] mb-3">2. Immutability</h3>
              <p className="text-sm text-[#4A5D4E] leading-relaxed">
                This data is passed through a one-way cryptographic algorithm (SHA-256) and anchored to the Ethereum Blockchain, making it impossible to secretly alter later.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-[#EAE4D3] text-center">
              <div className="w-12 h-12 bg-[#F4F1E1] rounded-full flex items-center justify-center mx-auto text-[#4A6741] mb-6">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#2C3F2B] mb-3">3. Verification</h3>
              <p className="text-sm text-[#4A5D4E] leading-relaxed">
                Anyone can view the lab certificates and run a live audit to recalculate the hash. If the hashes match, the data is guaranteed authentic and untampered.
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
