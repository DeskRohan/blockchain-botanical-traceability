import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { FinishedProductBatch, PublicProductVerification } from '../types/index.js';
import { X, Download, Printer, Copy, Check, ExternalLink, QrCode, ShieldCheck, Sparkles } from 'lucide-react';

interface ProductQrLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  finishedProduct: FinishedProductBatch;
  verificationCode?: string;
}

export const ProductQrLabelModal: React.FC<ProductQrLabelModalProps> = ({
  isOpen,
  onClose,
  finishedProduct,
  verificationCode,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const labelRef = useRef<HTMLDivElement>(null);

  const activeCode = verificationCode || finishedProduct.verificationCode || `VRF-2026-${finishedProduct.finishedProductBatchId.slice(-6)}`;
  const verifyUrl = `${window.location.origin}/verify?code=${encodeURIComponent(activeCode)}`;

  useEffect(() => {
    if (isOpen && activeCode) {
      QRCode.toDataURL(verifyUrl, {
        width: 320,
        margin: 1.5,
        color: {
          dark: '#1e3a1e',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('Error generating QR code:', err));
    }
  }, [isOpen, activeCode, verifyUrl]);

  if (!isOpen) return null;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Copy failed', e);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QR_${activeCode}_${finishedProduct.finishedProductBatchId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-botani-surface border border-botani-border rounded-3xl max-w-xl w-full p-6 md:p-8 shadow-2xl relative flex flex-col max-h-[92vh] overflow-y-auto custom-scrollbar">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-botani-bg text-botani-muted hover:text-botani-text hover:bg-botani-border transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-botani-green/10 text-botani-green flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-bold text-botani-text">Product Verification QR Label</h2>
            <p className="text-xs text-botani-muted">Official serialized label for packaging & consumer authentication</p>
          </div>
        </div>

        {/* Label Preview Card (Thermal / Packaging Sticker Mockup) */}
        <div
          ref={labelRef}
          className="p-6 rounded-2xl bg-white text-zinc-900 border-2 border-dashed border-emerald-700 shadow-md flex flex-col items-center space-y-4 my-2 text-center"
        >
          {/* Header Banner */}
          <div className="w-full flex items-center justify-between border-b border-zinc-200 pb-2">
            <div className="text-left">
              <span className="font-serif font-bold text-emerald-800 text-sm tracking-wide">FarmsGo Botanical</span>
              <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">Decentralized Traceability</div>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>QA Certified</span>
            </div>
          </div>

          {/* Product Title */}
          <div>
            <h3 className="text-base font-serif font-bold text-zinc-900 leading-snug">{finishedProduct.productName}</h3>
            <div className="text-[11px] text-zinc-600 font-medium">{finishedProduct.productCategory} • SKU: {finishedProduct.sku}</div>
          </div>

          {/* QR Code Container */}
          <div className="p-2 bg-white rounded-xl border border-zinc-200 shadow-inner">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`QR Code for ${activeCode}`} className="w-48 h-48 object-contain" />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-xs text-zinc-400">
                Generating QR...
              </div>
            )}
          </div>

          {/* Verification Code Display */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">Public Verification Code</div>
            <div className="font-mono text-base font-bold text-emerald-800 bg-emerald-50/80 px-4 py-1 rounded-lg border border-emerald-200 tracking-wider">
              {activeCode}
            </div>
          </div>

          {/* Batch & Expiry Grid */}
          <div className="w-full grid grid-cols-3 gap-2 text-left bg-zinc-50 p-2.5 rounded-lg border border-zinc-200 text-[10px]">
            <div>
              <span className="text-zinc-500 block uppercase font-bold text-[8px]">Batch / Lot</span>
              <strong className="font-mono text-zinc-800 truncate block">{finishedProduct.finishedProductBatchId}</strong>
            </div>
            <div>
              <span className="text-zinc-500 block uppercase font-bold text-[8px]">Mfg Date</span>
              <strong className="text-zinc-800 block">{finishedProduct.manufacturingDate}</strong>
            </div>
            <div>
              <span className="text-zinc-500 block uppercase font-bold text-[8px]">Best Before</span>
              <strong className="text-emerald-700 block">{finishedProduct.expiryDate}</strong>
            </div>
          </div>

          <div className="text-[9px] text-zinc-500 italic">
            Scan QR code or visit farmsgo.in/verify to view origin harvest coordinates, pharmacopoeial lab assays, and blockchain proofs.
          </div>
        </div>

        {/* Public Link Bar */}
        <div className="p-3 bg-botani-bg rounded-xl border border-botani-border flex items-center justify-between text-xs my-3">
          <div className="truncate mr-2 font-mono text-botani-muted text-[11px]">
            {verifyUrl}
          </div>
          <button
            onClick={handleCopyUrl}
            className="px-3 py-1.5 rounded-lg bg-botani-surface hover:bg-botani-border text-botani-text font-semibold flex items-center gap-1.5 transition-colors shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-botani-green" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            onClick={handleDownloadQr}
            className="px-4 py-2.5 rounded-xl bg-botani-bg hover:bg-botani-border text-botani-text text-xs font-semibold flex items-center justify-center gap-2 border border-botani-border transition-colors"
          >
            <Download className="w-4 h-4" /> Download QR
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-xl bg-botani-bg hover:bg-botani-border text-botani-text text-xs font-semibold flex items-center justify-center gap-2 border border-botani-border transition-colors"
          >
            <Printer className="w-4 h-4" /> Print Label
          </button>

          <a
            href={`/verify?code=${encodeURIComponent(activeCode)}`}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors text-center"
          >
            <span>Open Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
