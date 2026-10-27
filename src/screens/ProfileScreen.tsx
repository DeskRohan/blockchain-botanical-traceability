import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { firebaseService } from '../services/firebaseService.js';
import { blockchainService } from '../services/blockchainService.js';
import { SEPOLIA_CONFIG, getContractAddress, setContractAddress, getExplorerAddressUrl } from '../config/blockchain.js';
import { Leaf, ShieldCheck, Clock, AlertTriangle, Upload, ArrowLeft, CheckCircle2, FileText, Sparkles, Wallet, ExternalLink, RefreshCw, Droplets, Check, Copy } from 'lucide-react';

interface ProfileScreenProps {
  onNavigate: (screen: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigate }) => {
  const { user, setUserDirectly } = useAuth();

  const [kisanId, setKisanId] = useState(user?.kisanId || '');
  const [idDocumentUrl, setIdDocumentUrl] = useState(user?.idDocumentUrl || '');
  const [idDocPreview, setIdDocPreview] = useState<string | null>(user?.idDocumentUrl || null);
  const [landDocumentUrl, setLandDocumentUrl] = useState(user?.landDocumentUrl || '');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Web3 State
  const [connectedMetaMask, setConnectedMetaMask] = useState<string | null>(null);
  const [sepoliaBalance, setSepoliaBalance] = useState<string>('0.00');
  const [customContract, setCustomContract] = useState<string>(getContractAddress());
  const [contractSavedMsg, setContractSavedMsg] = useState(false);
  const [walletCopied, setWalletCopied] = useState(false);

  useEffect(() => {
    blockchainService.getConnectedAccount().then((addr) => {
      if (addr) {
        setConnectedMetaMask(addr);
        blockchainService.getSepoliaBalance(addr).then((b) => setSepoliaBalance(parseFloat(b).toFixed(4)));
      }
    });
  }, []);

  const handleConnectAndBindWallet = async () => {
    try {
      const addr = await blockchainService.connectWallet();
      setConnectedMetaMask(addr);
      const bal = await blockchainService.getSepoliaBalance(addr);
      setSepoliaBalance(parseFloat(bal).toFixed(4));

      if (user) {
        const updatedUser = { ...user, walletAddress: addr };
        setUserDirectly(updatedUser);
        localStorage.setItem('farmsgo_user', JSON.stringify(updatedUser));
        setSuccessMsg('MetaMask wallet successfully linked to your profile!');
      }
    } catch (err: any) {
      setError(err.message || 'Could not connect MetaMask wallet.');
    }
  };

  const handleSaveContractAddress = () => {
    if (customContract.startsWith('0x') && customContract.length === 42) {
      setContractAddress(customContract);
      setContractSavedMsg(true);
      setTimeout(() => setContractSavedMsg(false), 2500);
    } else {
      alert('Please enter a valid 42-character Ethereum address (0x...)');
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h2 className="text-2xl font-serif font-bold text-botani-text">Authentication Required</h2>
        <button
          onClick={() => onNavigate('login')}
          className="px-6 py-2.5 rounded-full bg-botani-text text-white text-sm font-medium hover:bg-botani-green-dark transition-colors"
        >
          Sign In
        </button>
      </div>
    );
  }

  let effectiveStatus = user.verificationStatus || 'NOT_SUBMITTED';
  let effectiveRemarks = user.verificationRemarks;

  try {
    const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
    const kycMap = JSON.parse(kycMapRaw);
    const override = kycMap[user.userId] || (user.email && kycMap[user.email.trim().toLowerCase()]);
    if (override) {
      effectiveStatus = override.verificationStatus || effectiveStatus;
      effectiveRemarks = override.verificationRemarks || effectiveRemarks;
    }
  } catch (e) {}

  const status = effectiveStatus;

  const handleIdDocChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setIdDocPreview(result);
        setIdDocumentUrl(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const isFarmer = user.role === 'Farmer' || user.role === 'Wild Collector';
  const kycLabel = isFarmer ? 'Aadhaar Number (12 Digits) *' : 'PAN Card Number (10 Alphanumeric) *';
  const kycPlaceholder = isFarmer ? 'e.g. 123456789012' : 'e.g. ABCDE1234F';

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!kisanId) {
      setError(`Please provide your ${isFarmer ? 'Aadhaar Number' : 'PAN Card Number'}.`);
      return;
    }

    if (isFarmer) {
      if (!/^\d{12}$/.test(kisanId)) {
        setError('Aadhaar Number must be exactly 12 digits.');
        return;
      }
    } else {
      if (!/^[a-zA-Z0-9]{10}$/.test(kisanId)) {
        setError('PAN Card Number must be exactly 10 alphanumeric characters.');
        return;
      }
    }

    if (!idDocumentUrl && !idDocPreview) {
      setError('Please upload a clear photograph of your Government ID document.');
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedUser = await firebaseService.submitEkyc({
        userId: user.userId,
        kisanId,
        idDocumentUrl: idDocPreview || idDocumentUrl,
        landDocumentUrl: landDocumentUrl || undefined,
      });

      setUserDirectly(updatedUser);
      setSuccessMsg('Your e-KYC documents have been submitted successfully and are under review.');
    } catch (err: any) {
      setError(err.message || 'Failed to submit e-KYC documentation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      
      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-botani-muted hover:text-botani-text transition-colors touch-target"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Dashboard</span>
        </button>

        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-botani-green/10 border border-botani-green/20 text-botani-green text-[10px] sm:text-xs font-semibold uppercase tracking-wider shrink-0">
          <Leaf className="w-3.5 h-3.5" />
          <span>Profile & Web3</span>
        </div>
      </div>

      {/* User Information Header Card */}
      <div className="bg-botani-surface p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-botani-border shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-botani-green/15 text-botani-green border border-botani-green/30 flex items-center justify-center font-serif text-2xl font-bold">
            {user.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-botani-text">{user.name}</h1>
            <div className="text-xs text-botani-muted flex items-center gap-2 mt-0.5">
              <span>{user.email}</span>
              <span>•</span>
              <span className="font-semibold text-botani-text">{user.role}</span>
              {user.organization && <span>• {user.organization}</span>}
            </div>
          </div>
        </div>

        {/* Live Verification Pill */}
        <div className="shrink-0 flex flex-col items-end gap-2">
          {status === 'APPROVED' && (
            <div className="px-4 py-2 rounded-full bg-botani-green/15 border border-botani-green/30 text-botani-green text-xs font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>VERIFIED STAKEHOLDER</span>
            </div>
          )}
          {status === 'UNDER_REVIEW' && (
            <div className="px-4 py-2 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-xs font-bold flex items-center gap-2">
              <Clock className="w-4 h-4 animate-spin" />
              <span>KYC UNDER REVIEW</span>
            </div>
          )}
          {status === 'REJECTED' && (
            <div className="px-4 py-2 rounded-full bg-red-100 border border-red-300 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span>KYC ACTION REQUIRED</span>
            </div>
          )}
          {status === 'NOT_SUBMITTED' && (
            <div className="px-4 py-2 rounded-full bg-botani-bg border border-botani-border text-botani-muted text-xs font-bold flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>KYC NOT SUBMITTED</span>
            </div>
          )}
        </div>
      </div>

      {/* Web3 & Ethereum Sepolia Testnet Card */}
      <div className="bg-botani-surface p-8 rounded-3xl border border-botani-border shadow-card space-y-6">
        <div className="border-b border-botani-border pb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-botani-text flex items-center gap-2">
              <Wallet className="w-6 h-6 text-botani-green" />
              <span>Ethereum Sepolia Testnet Wallet</span>
            </h2>
            <p className="text-xs text-botani-muted mt-1">
              Link your MetaMask browser extension for signing on-chain ownership transfers and cryptographic proofs.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-botani-green/10 text-botani-green border border-botani-green/20 text-xs font-mono font-bold">
            Sepolia Testnet (100% Free)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Linked Wallet Info */}
          <div className="p-5 rounded-2xl bg-botani-bg border border-botani-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-botani-muted">
                Profile Public Wallet Address
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(user.walletAddress || connectedMetaMask || '');
                  setWalletCopied(true);
                  setTimeout(() => setWalletCopied(false), 2000);
                }}
                className="p-1 rounded text-botani-muted hover:text-botani-text"
              >
                {walletCopied ? <Check className="w-3.5 h-3.5 text-botani-green" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            
            <div className="font-mono text-xs text-botani-text font-semibold break-all bg-botani-surface p-3 rounded-xl border border-botani-border">
              {user.walletAddress || connectedMetaMask || 'No wallet connected yet'}
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-botani-muted">Testnet Balance:</span>
              <span className="font-bold text-botani-green font-mono">{sepoliaBalance} SEP ETH</span>
            </div>

            <button
              onClick={handleConnectAndBindWallet}
              className="w-full py-2.5 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{connectedMetaMask ? 'Sync / Switch MetaMask Account' : 'Connect & Link MetaMask'}</span>
            </button>
          </div>

          {/* Smart Contract Info */}
          <div className="p-5 rounded-2xl bg-botani-bg border border-botani-border space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-botani-muted">
              Deployed Smart Contract Address
            </div>
            
            <input
              type="text"
              value={customContract}
              onChange={(e) => setCustomContract(e.target.value.trim())}
              placeholder="0x..."
              className="w-full font-mono text-xs p-3 rounded-xl bg-botani-surface border border-botani-border focus:border-botani-green text-botani-text outline-none"
            />

            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveContractAddress}
                className="py-2 px-4 rounded-xl bg-botani-text hover:bg-black text-white text-xs font-medium transition-colors"
              >
                {contractSavedMsg ? '✓ Saved' : 'Update Contract Address'}
              </button>
              
              <a
                href={getExplorerAddressUrl(customContract)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-3 rounded-xl border border-botani-border hover:bg-botani-surface text-xs font-medium text-botani-muted hover:text-botani-text flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Etherscan</span>
              </a>
            </div>
          </div>
        </div>

        {/* Free Faucets Guide */}
        <div className="p-5 rounded-2xl bg-botani-green/5 border border-botani-green/20 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-botani-text">
            <Droplets className="w-4 h-4 text-botani-green" />
            <span>Need Free Sepolia Testnet ETH?</span>
          </div>
          <p className="text-xs text-botani-muted">
            You don't need real money. Use these 100% free testnet faucets to get Sepolia ETH for signing batch transactions:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {SEPOLIA_CONFIG.faucets.map((faucet, idx) => (
              <a
                key={idx}
                href={faucet.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-botani-surface border border-botani-border hover:border-botani-green/40 flex items-center justify-between group transition-all"
              >
                <div>
                  <div className="text-xs font-bold text-botani-text group-hover:text-botani-green transition-colors">
                    {faucet.name}
                  </div>
                  <div className="text-[10px] text-botani-muted">{faucet.note}</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-botani-muted group-hover:text-botani-green shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Verification Timeline Status Card */}
      <div className="bg-botani-surface p-8 rounded-3xl border border-botani-border shadow-card space-y-6">
        <div className="border-b border-botani-border pb-4">
          <h2 className="font-serif text-2xl font-bold text-botani-text flex items-center gap-2">
            <span>e-KYC Verification Status</span>
            {status === 'APPROVED' ? (
              <CheckCircle2 className="w-5 h-5 text-botani-green" />
            ) : (
              <Clock className="w-5 h-5 text-amber-600" />
            )}
          </h2>
          <p className="text-xs text-botani-muted mt-1">
            Official government & botanical harvest permit verification process for source provenance issue rights.
          </p>
        </div>

        {/* Step Progress Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          
          <div className={`p-4 rounded-2xl border text-left space-y-1 ${
            status !== 'NOT_SUBMITTED' ? 'bg-botani-green/10 border-botani-green text-botani-text' : 'bg-botani-bg border-botani-border text-botani-muted'
          }`}>
            <div className="text-xs font-bold uppercase tracking-wider text-botani-green">Step 1</div>
            <div className="font-semibold text-sm">Application Submitted</div>
            <div className="text-[11px] opacity-80">Govt ID & Kisan Card Uploaded</div>
          </div>

          <div className={`p-4 rounded-2xl border text-left space-y-1 ${
            status === 'UNDER_REVIEW' || status === 'APPROVED' ? 'bg-botani-green/10 border-botani-green text-botani-text' : 'bg-botani-bg border-botani-border text-botani-muted'
          }`}>
            <div className="text-xs font-bold uppercase tracking-wider text-botani-green">Step 2</div>
            <div className="font-semibold text-sm">Under Review</div>
            <div className="text-[11px] opacity-80">Manual verification by Quality Admin</div>
          </div>

          <div className={`p-4 rounded-2xl border text-left space-y-1 ${
            status === 'APPROVED' ? 'bg-botani-green text-white border-botani-green' : 'bg-botani-bg border-botani-border text-botani-muted'
          }`}>
            <div className="text-xs font-bold uppercase tracking-wider opacity-90">Step 3</div>
            <div className="font-semibold text-sm">Approval & Badge Granted</div>
            <div className="text-[11px] opacity-80">Unlocked Herb Batch Registration</div>
          </div>

        </div>

        {/* Remarks Banner */}
        {user.verificationRemarks && (
          <div className="p-4 rounded-xl bg-botani-bg border border-botani-border text-xs text-botani-text flex items-center justify-between">
            <div>
              <span className="font-semibold text-botani-green">Reviewer Remarks: </span>
              <span>{user.verificationRemarks}</span>
            </div>
            {user.verifiedAt && (
              <span className="text-[11px] text-botani-muted font-mono">
                Verified: {new Date(user.verifiedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        )}
      </div>

      {/* e-KYC Document Submission Form */}
      <div className="bg-botani-surface p-8 rounded-3xl border border-botani-border shadow-card space-y-6">
        <div className="border-b border-botani-border pb-4">
          <h2 className="font-serif text-2xl font-bold text-botani-text">
            {status === 'APPROVED' ? 'Verified Credentials' : 'Submit e-KYC Identification'}
          </h2>
          <p className="text-xs text-botani-muted mt-1">
            Provide your official government issued Farmer/Collector ID card details to complete verification.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-botani-green/10 border border-botani-green/30 text-botani-green text-sm flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmitKyc} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            
            {/* ID Number */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted">
                {kycLabel}
              </label>
              <input
                type="text"
                required
                disabled={status === 'APPROVED' || status === 'UNDER_REVIEW'}
                value={kisanId}
                onChange={(e) => setKisanId(e.target.value.trim())}
                placeholder={kycPlaceholder}
                className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm text-botani-text outline-none disabled:opacity-60"
              />
            </div>

            {/* Document Upload / View */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted">
                Government ID Card Image *
              </label>
              
              {status !== 'APPROVED' && status !== 'UNDER_REVIEW' ? (
                <div className="relative border-2 border-dashed border-botani-border hover:border-botani-green p-4 rounded-2xl text-center bg-botani-bg transition-colors cursor-pointer group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleIdDocChange}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                  />
                  <Upload className="w-7 h-7 text-botani-muted group-hover:text-botani-green mx-auto mb-2 transition-colors" />
                  <div className="text-xs font-semibold text-botani-text">Upload Govt ID Photo</div>
                  <div className="text-[11px] text-botani-muted mt-1">Aadhaar, Voter ID, or Forest Badge</div>
                </div>
              ) : null}

              {idDocPreview && (
                <div className="h-40 rounded-2xl overflow-hidden border border-botani-border bg-botani-bg">
                  <img src={idDocPreview} alt="ID Document Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Land URL */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted">
                Land Certificate / Harvest License URL (Optional)
              </label>
              <input
                type="text"
                disabled={status === 'APPROVED' || status === 'UNDER_REVIEW'}
                value={landDocumentUrl}
                onChange={(e) => setLandDocumentUrl(e.target.value)}
                placeholder="https://... (Optional Land record image link)"
                className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green text-sm text-botani-text outline-none text-xs disabled:opacity-60"
              />
            </div>
          </div>

          {status !== 'APPROVED' && status !== 'UNDER_REVIEW' && (
            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-8 py-3.5 rounded-full bg-botani-green hover:bg-botani-green-dark text-white font-medium text-sm shadow-elevated flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSubmitting ? 'Submitting e-KYC...' : 'Submit e-KYC Documents'}</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
