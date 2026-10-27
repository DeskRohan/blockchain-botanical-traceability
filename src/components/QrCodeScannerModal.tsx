import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  Upload,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  SwitchCamera,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Download,
  Info,
} from 'lucide-react';

export interface SampleQrProduct {
  code: string;
  name: string;
  category: string;
  batchId: string;
  herb: string;
  status: 'APPROVED' | 'ON_HOLD' | 'RECALLED';
  description: string;
}

export const SAMPLE_QR_PRODUCTS: SampleQrProduct[] = [
  {
    code: 'VRF-2026-ASH01',
    name: 'Ashwagandha Vitality Gold',
    category: 'Ayurvedic Rasayana Capsules',
    batchId: 'FP-2026-ASHW-01',
    herb: 'Withania Somnifera (8.5% Withanolides)',
    status: 'APPROVED',
    description: '100% Wild-collected organic Ashwagandha with zero heavy metals and verified Sepolia blockchain hash.',
  },
  {
    code: 'VRF-2026-BRH02',
    name: 'Brahmi Cognitive Clarity Syrup',
    category: 'Medhya Rasayana Tonic',
    batchId: 'FP-2026-BRHM-02',
    herb: 'Bacopa Monnieri (24.2% Bacosides)',
    status: 'APPROVED',
    description: 'Clinically assayed Brahmi formulation with complete soil-to-bottle genealogy and lab CoA.',
  },
  {
    code: 'VRF-2026-TRI03',
    name: 'Triphala Bio-Cleanse Churna',
    category: 'Tridoshic Herbal Powder',
    batchId: 'FP-2026-TRIP-03',
    herb: 'Amalaki, Bibhitaki & Haritaki (33:33:34)',
    status: 'APPROVED',
    description: 'Triple-herb standardized digestive formula sourced directly from registered farmer cooperatives.',
  },
  {
    code: 'VRF-2026-SHT04',
    name: 'Shatavari Hormonal Balance Elixir',
    category: 'Stanya Rasayana Extract',
    batchId: 'FP-2026-SHAT-04',
    herb: 'Asparagus Racemosus (15.1% Saponins)',
    status: 'APPROVED',
    description: 'Cold-extracted Shatavari roots inspected and certified by Ayush-standard laboratory assays.',
  },
];

/**
 * Extracts clean verification code or batch ID from any raw string, URL, or JSON.
 */
export function extractVerificationCode(rawInput: string): string {
  let text = rawInput.trim();
  if (!text) return '';

  // 1. Check if it's a URL
  try {
    if (text.startsWith('http://') || text.startsWith('https://') || text.includes('/verify')) {
      const url = new URL(text.startsWith('http') ? text : `https://farmsgo.in${text.startsWith('/') ? '' : '/'}${text}`);
      const code =
        url.searchParams.get('code') ||
        url.searchParams.get('id') ||
        url.searchParams.get('batch') ||
        url.searchParams.get('batchId');
      if (code && code.trim()) return code.trim();

      // Check path segment e.g. /verify/VRF-2026-001
      const pathParts = url.pathname.split('/').filter(Boolean);
      const lastPart = pathParts[pathParts.length - 1];
      if (
        lastPart &&
        (lastPart.startsWith('VRF-') ||
          lastPart.startsWith('FP-') ||
          lastPart.startsWith('BTC-') ||
          lastPart.startsWith('MFG-'))
      ) {
        return lastPart.trim();
      }
    }
  } catch (e) {}

  // 2. Check if JSON object
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text);
      if (parsed.code) return String(parsed.code).trim();
      if (parsed.verificationCode) return String(parsed.verificationCode).trim();
      if (parsed.finishedProductBatchId) return String(parsed.finishedProductBatchId).trim();
      if (parsed.batchId) return String(parsed.batchId).trim();
    } catch (e) {}
  }

  // 3. Fallback: return raw text stripped of whitespace
  return text;
}

/**
 * Plays a soft positive audio chime on successful QR scan using Web Audio API.
 */
function playScanSuccessChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
    osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.12); // A6

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch (e) {
    // Audio autoplay restrictions or unsupported
  }
}

interface QrCodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (code: string) => void;
  availableProducts?: SampleQrProduct[];
}

export const QrCodeScannerModal: React.FC<QrCodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  availableProducts = SAMPLE_QR_PRODUCTS,
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'samples'>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [detectedCode, setDetectedCode] = useState<string | null>(null);

  // Upload state
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

  // Sample QR data URLs map
  const [sampleQrs, setSampleQrs] = useState<Record<string, string>>({});

  // Refs for video & canvas
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Generate QR data URLs for sample products on mount
  useEffect(() => {
    availableProducts.forEach((prod) => {
      const url = `${window.location.origin}/verify?code=${encodeURIComponent(prod.code)}`;
      QRCode.toDataURL(url, {
        width: 180,
        margin: 1,
        color: { dark: '#1e3a1e', light: '#ffffff' },
      })
        .then((dataUrl) => {
          setSampleQrs((prev) => ({ ...prev, [prod.code]: dataUrl }));
        })
        .catch(() => {});
    });
  }, [availableProducts]);

  // Handle camera start/stop
  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab, facingMode]);

  // Clean state when modal opens
  useEffect(() => {
    if (isOpen) {
      setDetectedCode(null);
      setCameraError(null);
      setUploadError(null);
      setUploadPreview(null);
    }
  }, [isOpen]);

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  };

  const startCamera = async () => {
    stopCamera();
    setCameraError(null);
    setIsScanning(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera streaming is not supported by your browser. Please use the "Upload QR Image" tab.');
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        scanVideoFrame();
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      let msg = 'Unable to access your camera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission was denied. Please allow camera access in your browser or upload a photo of the QR code.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No camera device found on this system. Please use the "Upload QR Image" tab.';
      } else {
        msg = err.message || 'Camera initialization failed.';
      }
      setCameraError(msg);
      setIsScanning(false);
    }
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleSuccessfulCode = (rawCode: string) => {
    const cleanCode = extractVerificationCode(rawCode);
    setDetectedCode(cleanCode);
    playScanSuccessChime();
    stopCamera();

    // Small delay for user to see checkmark animation
    setTimeout(() => {
      onScanSuccess(cleanCode);
      onClose();
    }, 600);
  };

  // Continuous frame processing loop
  const scanVideoFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(scanVideoFrame);
      return;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      animationFrameRef.current = requestAnimationFrame(scanVideoFrame);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (code && code.data && code.data.trim()) {
        handleSuccessfulCode(code.data);
        return;
      }
    } catch (e) {
      console.warn('Frame processing exception:', e);
    }

    animationFrameRef.current = requestAnimationFrame(scanVideoFrame);
  };

  // Handle uploaded image file
  const handleImageFile = (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (.png, .jpg, .jpeg, .webp).');
      return;
    }

    setUploadError(null);
    setIsAnalyzingImage(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setUploadPreview(dataUrl);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setUploadError('Canvas processing failed on this device.');
          setIsAnalyzingImage(false);
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        setIsAnalyzingImage(false);
        if (code && code.data && code.data.trim()) {
          handleSuccessfulCode(code.data);
        } else {
          setUploadError(
            'No QR code detected in this image. Please ensure the QR code is well-lit, fully visible, and not blurred.'
          );
        }
      };

      img.onerror = () => {
        setIsAnalyzingImage(false);
        setUploadError('Failed to load image file. Please try another image.');
      };

      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      {/* Hidden offscreen canvas for webcam video processing */}
      <canvas ref={canvasRef} className="hidden" />

      <div className="bg-botani-surface border border-botani-border rounded-3xl max-w-2xl w-full p-6 md:p-8 shadow-2xl relative flex flex-col max-h-[92vh] overflow-y-auto custom-scrollbar">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-botani-bg text-botani-muted hover:text-botani-text hover:bg-botani-border transition-colors z-20"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-botani-green/10 text-botani-green border border-botani-green/30 flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-serif font-bold text-botani-text">
              Public QR Code Verifier
            </h2>
            <p className="text-xs text-botani-muted">
              Scan product bottle packaging label or upload a photo to verify botanical authenticity
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-botani-bg p-1.5 rounded-2xl border border-botani-border mb-6">
          <button
            onClick={() => setActiveTab('camera')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'camera'
                ? 'bg-botani-green text-white shadow-sm'
                : 'text-botani-muted hover:text-botani-text'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Live Camera</span>
          </button>

          <button
            onClick={() => setActiveTab('upload')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'upload'
                ? 'bg-botani-green text-white shadow-sm'
                : 'text-botani-muted hover:text-botani-text'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Image</span>
          </button>

          <button
            onClick={() => setActiveTab('samples')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'samples'
                ? 'bg-botani-green text-white shadow-sm'
                : 'text-botani-muted hover:text-botani-text'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Sample QRs</span>
          </button>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: LIVE CAMERA SCANNER                                      */}
        {/* ============================================================== */}
        {activeTab === 'camera' && (
          <div className="space-y-4">
            {cameraError ? (
              <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-amber-600 mx-auto" />
                <h4 className="font-bold text-sm">Camera Unavailable</h4>
                <p className="text-xs text-amber-800 leading-relaxed max-w-md mx-auto">{cameraError}</p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Try Again</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="px-4 py-2 bg-white border border-amber-300 hover:bg-amber-100/50 text-amber-900 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload QR Image Instead</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative rounded-3xl overflow-hidden bg-zinc-950 aspect-[4/3] max-h-[360px] flex items-center justify-center border border-botani-border shadow-inner">
                {/* Real Video Element */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />

                {/* Viewfinder Target Framing Overlay */}
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  <div className="relative w-56 h-56 md:w-64 md:h-64 border-2 border-emerald-500/40 rounded-3xl">
                    {/* Viewfinder Corners */}
                    <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl" />
                    <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl" />
                    <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl" />
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-xl" />

                    {/* Animated Scanning Laser Line */}
                    <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34d399] animate-bounce" />

                    {/* Center Aim Crosshair */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-30">
                      <div className="w-6 h-6 border border-white/60 rounded-full" />
                    </div>
                  </div>

                  <p className="mt-4 px-3 py-1 rounded-full bg-black/60 text-white/90 text-[11px] font-medium backdrop-blur-sm border border-white/10">
                    Align QR code within the framing box
                  </p>
                </div>

                {/* Detected Success Overlay */}
                {detectedCode && (
                  <div className="absolute inset-0 bg-emerald-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fadeIn z-10">
                    <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-3 shadow-lg">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <div className="text-white text-base font-bold">QR Code Verified!</div>
                    <div className="font-mono text-emerald-200 text-sm mt-1 bg-emerald-900/60 px-3 py-1 rounded-lg border border-emerald-500/30">
                      {detectedCode}
                    </div>
                    <div className="text-emerald-300/80 text-xs mt-2">Loading traceability proof...</div>
                  </div>
                )}

                {/* Camera Control Overlay */}
                <div className="absolute bottom-3 right-3 flex items-center gap-2 z-10">
                  <button
                    onClick={toggleCameraFacing}
                    title="Flip Camera (Front / Rear)"
                    className="p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 transition-all shadow-md"
                  >
                    <SwitchCamera className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="p-3.5 bg-botani-bg rounded-2xl border border-botani-border flex items-start gap-3 text-xs text-botani-muted">
              <Info className="w-4 h-4 text-botani-green shrink-0 mt-0.5" />
              <span>
                Point your camera directly at the serialized QR sticker on the product bottle or dispensary packaging.
                The reader will instantly extract the verification code and verify on the Ethereum blockchain.
              </span>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: UPLOAD IMAGE / DRAG & DROP                               */}
        {/* ============================================================== */}
        {activeTab === 'upload' && (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleImageFile(e.target.files[0]);
                }
              }}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleImageFile(e.dataTransfer.files[0]);
                }
              }}
              className="border-2 border-dashed border-botani-green/40 hover:border-botani-green rounded-3xl p-8 bg-botani-bg hover:bg-botani-green/5 transition-all text-center cursor-pointer flex flex-col items-center justify-center min-h-[220px]"
            >
              {uploadPreview ? (
                <div className="space-y-3">
                  <img
                    src={uploadPreview}
                    alt="Uploaded QR Preview"
                    className="max-h-44 max-w-full rounded-2xl border border-botani-border mx-auto object-contain shadow-md"
                  />
                  <div className="text-xs font-semibold text-botani-green flex items-center justify-center gap-1.5">
                    {isAnalyzingImage ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Analyzing QR code in image...</span>
                      </>
                    ) : (
                      <span>Click or drag another image to replace</span>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-botani-green/10 text-botani-green flex items-center justify-center mb-3">
                    <ImageIcon className="w-7 h-7" />
                  </div>
                  <h4 className="font-bold text-sm text-botani-text mb-1">
                    Drop your QR code photo here, or click to browse
                  </h4>
                  <p className="text-xs text-botani-muted max-w-sm leading-relaxed">
                    Supports PNG, JPG, JPEG, and WebP photos taken from your smartphone or screenshots of official packaging labels.
                  </p>
                </>
              )}
            </div>

            {uploadError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: SAMPLE QR CODES FOR TESTING                              */}
        {/* ============================================================== */}
        {activeTab === 'samples' && (
          <div className="space-y-3">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Quick Demo Mode:</strong> Click <strong>"Verify This QR"</strong> to test public verification instantly without printing a label or camera setup.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
              {availableProducts.map((prod) => {
                const qrUrl = sampleQrs[prod.code];
                return (
                  <div
                    key={prod.code}
                    className="p-4 rounded-2xl bg-white border border-botani-border hover:border-botani-green shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      {/* Generated QR image */}
                      <div className="w-20 h-20 bg-white rounded-xl border border-zinc-200 p-1 shrink-0 flex items-center justify-center">
                        {qrUrl ? (
                          <img src={qrUrl} alt={prod.name} className="w-full h-full object-contain" />
                        ) : (
                          <div className="text-[10px] text-zinc-400">Loading...</div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="space-y-1 min-w-0 flex-grow">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {prod.status}
                          </span>
                          <span className="font-mono text-[10px] text-botani-muted truncate">
                            {prod.code}
                          </span>
                        </div>
                        <h4 className="font-serif font-bold text-xs text-botani-text truncate" title={prod.name}>
                          {prod.name}
                        </h4>
                        <div className="text-[11px] text-[#4A5D4E] italic truncate">
                          {prod.herb}
                        </div>
                        <div className="text-[10px] text-botani-muted font-mono truncate">
                          Batch: {prod.batchId}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-1 border-t border-zinc-100">
                      <button
                        onClick={() => {
                          handleSuccessfulCode(prod.code);
                        }}
                        className="flex-grow py-2 px-3 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                      >
                        <span>Verify This QR</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {qrUrl && (
                        <a
                          href={qrUrl}
                          download={`QR_${prod.code}.png`}
                          title="Download QR Sticker"
                          className="p-2 rounded-xl bg-botani-bg hover:bg-botani-border text-botani-text border border-botani-border transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
