import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { apiService } from '../services/api.js';
import { firebaseService } from '../services/firebaseService.js';
import { blockchainService, BlockchainTxStatus } from '../services/blockchainService.js';
import { BlockchainTxModal } from '../components/BlockchainTxModal.js';
import { MapView } from '../components/MapView.js';
import {
  Leaf,
  Navigation,
  Upload,
  AlertCircle,
  ArrowLeft,
  Sparkles,
  MapPin,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface NewBatchScreenProps {
  onNavigate: (screen: string) => void;
  onBatchCreated: (batchId: string) => void;
}

const AYURVEDIC_HERBS = [
  { name: 'Ashwagandha', species: 'Withania somnifera' },
  { name: 'Tulsi', species: 'Ocimum sanctum' },
  { name: 'Brahmi', species: 'Bacopa monnieri' },
  { name: 'Neem', species: 'Azadirachta indica' },
  { name: 'Giloy', species: 'Tinospora cordifolia' },
  { name: 'Amla', species: 'Phyllanthus emblica' },
  { name: 'Turmeric', species: 'Curcuma longa' },
];

export const NewBatchScreen: React.FC<NewBatchScreenProps> = ({
  onNavigate,
  onBatchCreated,
}) => {
  const { user } = useAuth();

  const [herbName, setHerbName] = useState(AYURVEDIC_HERBS[0].name);
  const [species, setSpecies] = useState(AYURVEDIC_HERBS[0].species);
  const [collectionDate, setCollectionDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [latitude, setLatitude] = useState<number>(20.5937);
  const [longitude, setLongitude] = useState<number>(78.9629);

  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [generatedBatchId, setGeneratedBatchId] = useState('');
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [registerOnChain, setRegisterOnChain] = useState(true);
  const [showTxModal, setShowTxModal] = useState(false);
  const [txStatus, setTxStatus] = useState<BlockchainTxStatus>({ step: 'IDLE' });
  const [createdBatchId, setCreatedBatchId] = useState<string | null>(null);

  useEffect(() => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    setGeneratedBatchId(`BTC-${new Date().getFullYear()}-${randomNum}`);
  }, []);

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setIsDetectingGps(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setIsDetectingGps(false);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setError(
          'Could not fetch device GPS. You can enter or pick coordinates directly on the interactive map.'
        );
        setIsDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        setImageUrl(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!herbName || !species || !collectionDate) {
      setError('Please fill in Herb Name, Species, and Collection Date.');
      return;
    }

    if (!user?.userId) {
      setError('Authenticated user session required. Please sign in or register.');
      return;
    }

    setIsSubmitting(true);

    try {
      let onChainTxHash: string | undefined = undefined;

      if (registerOnChain && blockchainService.isMetaMaskInstalled()) {
        setShowTxModal(true);
        try {
          const blockchainRes = await blockchainService.createBatchOnChain(
            generatedBatchId,
            (status) => setTxStatus(status)
          );
          onChainTxHash = blockchainRes.txHash;
        } catch (chainErr: any) {
          console.warn('On-chain creation error:', chainErr);
          setIsSubmitting(false);
          return;
        }
      }

      const res = await apiService.createBatch({
        herbName,
        species,
        collectorId: user.userId,
        collectionDate,
        latitude,
        longitude,
        imageUrl:
          imagePreview ||
          imageUrl ||
          'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80',
      });

      if (onChainTxHash) {
        res.batch.creationTxHash = onChainTxHash;
        if (res.batch.recordHashes && res.batch.recordHashes.length > 0) {
          res.batch.recordHashes[0].txHash = onChainTxHash;
        }
      }

      try {
        await firebaseService.createNotification({
          userId: user.userId,
          title: '🌿 Herb Batch Registered Successfully!',
          message: `Batch ${res.batch.batchId} (${res.batch.herbName} - ${res.batch.species}) has been registered on-chain and sealed in audit logs.`,
          type: 'BATCH_CREATED',
        });
      } catch (e) {
        console.warn('Batch notification trigger warning:', e);
      }

      setCreatedBatchId(res.batch.batchId);

      if (!registerOnChain) {
        onBatchCreated(res.batch.batchId);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create batch.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (txStatus.step === 'CONFIRMED' && createdBatchId) {
      const timer = setTimeout(() => {
        setShowTxModal(false);
        onBatchCreated(createdBatchId);
      }, 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [txStatus.step, createdBatchId, onBatchCreated]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66635C] hover:text-[#0053E2] transition-colors touch-target"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Dashboard</span>
        </button>

        <div className="fg-eyebrow shrink-0">
          <Leaf className="w-3.5 h-3.5" />
          <span>Batch Registration</span>
        </div>
      </div>

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B]">
          Register Botanical Harvest
        </h1>
        <p className="text-[#66635C] text-sm">
          Issue a verified, geo-tagged source origin record for your harvested Ayurvedic medicinal
          plants.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Card 1 */}
        <div className="fg-card p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-botani-border">
            <h2 className="font-serif text-lg font-bold text-[#302D2B]">
              1. Botanical Identity
            </h2>
            <div className="bg-[#FCFAF6] px-2.5 py-1 rounded-md border border-botani-border font-mono text-[11px] font-semibold text-[#0053E2] self-start">
              Auto ID: {generatedBatchId}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="fg-label">Herb Name *</label>
              <select
                required
                value={herbName}
                onChange={(e) => {
                  const selectedName = e.target.value;
                  const herb = AYURVEDIC_HERBS.find((h) => h.name === selectedName);
                  setHerbName(selectedName);
                  if (herb) setSpecies(herb.species);
                }}
                className="fg-input px-3.5 py-2.5"
              >
                {AYURVEDIC_HERBS.map((h) => (
                  <option key={h.name} value={h.name}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="fg-label">Botanical Species (Auto-filled) *</label>
              <input
                type="text"
                readOnly
                value={species}
                className="fg-input px-3.5 py-2.5 bg-[#F3F0E9] text-[#66635C] italic font-serif cursor-not-allowed"
              />
            </div>
          </div>

          <div className="sm:w-1/2">
            <label className="fg-label">Collection Date *</label>
            <input
              type="date"
              required
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
              className="fg-input px-3.5 py-2.5"
            />
          </div>
        </div>

        {/* Card 2 */}
        <div className="fg-card p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-botani-border">
            <h2 className="font-serif text-lg font-bold text-[#302D2B] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0053E2]" />
              <span>2. Geo-Tagging GPS Location</span>
            </h2>

            <button
              type="button"
              onClick={handleDetectGPS}
              disabled={isDetectingGps}
              className="fg-btn-secondary text-xs py-2 px-3.5 text-[#0053E2] border-[#0053E2]/30 hover:bg-[#0053E2]/5"
            >
              <Navigation
                className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin' : ''}`}
              />
              <span>{isDetectingGps ? 'Detecting...' : 'Use Browser GPS'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="fg-label">Latitude (°N) *</label>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                className="fg-input px-3.5 py-2.5 font-mono text-xs"
              />
            </div>

            <div>
              <label className="fg-label">Longitude (°E) *</label>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                className="fg-input px-3.5 py-2.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-[#66635C] flex items-center justify-between gap-2">
              <span>Click map to update harvest GPS pin:</span>
              <span className="font-mono text-[#0053E2] font-semibold">
                {latitude.toFixed(4)}°, {longitude.toFixed(4)}°
              </span>
            </div>
            <MapView
              latitude={latitude}
              longitude={longitude}
              interactive={true}
              onLocationSelect={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              title={herbName || 'New Herb Harvest'}
              subtitle={species}
              height="280px"
            />
          </div>
        </div>

        {/* Card 3 */}
        <div className="fg-card p-5 sm:p-7 space-y-5">
          <div className="pb-4 border-b border-botani-border">
            <h2 className="font-serif text-lg font-bold text-[#302D2B]">
              3. Herb Harvest Image
            </h2>
            <p className="text-xs text-[#66635C] mt-0.5">
              Upload a photograph of harvested plant material for visual provenance validation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
            <div className="relative border-2 border-dashed border-botani-parchment-dark hover:border-[#0053E2] p-6 rounded-xl text-center bg-[#FCFAF6] transition-colors cursor-pointer group">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
              />
              <Upload className="w-7 h-7 text-[#827F77] group-hover:text-[#0053E2] mx-auto mb-2 transition-colors" />
              <div className="text-xs font-semibold text-[#302D2B] group-hover:text-[#0053E2]">
                Click or drop photo here
              </div>
              <div className="text-[11px] text-[#66635C] mt-1">PNG, JPG, WEBP</div>
            </div>

            <div className="space-y-1.5">
              <div className="fg-label mb-0">Image Preview</div>
              <div className="h-40 rounded-xl overflow-hidden border border-botani-border bg-[#FCFAF6] flex items-center justify-center text-[#827F77] text-xs">
                {imagePreview || imageUrl ? (
                  <img
                    src={imagePreview || imageUrl}
                    alt="Harvest preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>No image uploaded yet</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Sepolia Anchoring */}
        <div className="fg-card p-5 sm:p-7 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-[#302D2B] flex flex-wrap items-center gap-2">
                  <span>Ethereum Sepolia Testnet Registration</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#FFC220]/30 text-[#302D2B] text-[10px] font-sans font-bold uppercase tracking-wider">
                    Free Web3
                  </span>
                </h3>
                <p className="text-xs text-[#66635C] mt-0.5">
                  Issue this batch directly to the smart contract on Ethereum Sepolia for
                  cryptographic proof of origin.
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
              <input
                type="checkbox"
                checked={registerOnChain}
                onChange={(e) => setRegisterOnChain(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[#D4CFC3] rounded-md peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-md after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0053E2]" />
            </label>
          </div>

          {registerOnChain && (
            <div className="p-3 rounded-xl bg-[#FCFAF6] border border-botani-border text-xs text-[#66635C] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-[#0053E2] shrink-0" />
                <span>Requires MetaMask confirmation • Uses free Sepolia testnet ETH</span>
              </div>
              <span className="text-[10px] font-mono text-[#0053E2] font-bold uppercase">
                Sepolia ID: {generatedBatchId}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="fg-btn-secondary py-3 px-6 touch-target"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="fg-btn-primary py-3 px-7 touch-target"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isSubmitting ? 'Registering...' : 'Register Batch on Sepolia'}</span>
          </button>
        </div>
      </form>

      <BlockchainTxModal
        isOpen={showTxModal}
        status={txStatus}
        title="Registering Batch on Sepolia Blockchain"
        onClose={() => {
          setShowTxModal(false);
          if (createdBatchId) {
            onBatchCreated(createdBatchId);
          }
        }}
        onSuccessDone={() => {
          if (createdBatchId) {
            onBatchCreated(createdBatchId);
          }
        }}
      />
    </div>
  );
};
