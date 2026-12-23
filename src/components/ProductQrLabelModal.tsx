import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { FinishedProductBatch } from '../types/index.js';
import {
  X,
  Download,
  Printer,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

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

  const activeCode =
    verificationCode ||
    finishedProduct.verificationCode ||
    `VRF-2026-${finishedProduct.finishedProductBatchId.slice(-6)}`;
  const verifyUrl = `${window.location.origin}/verify?code=${encodeURIComponent(activeCode)}`;

  useEffect(() => {
    if (isOpen && activeCode) {
      QRCode.toDataURL(verifyUrl, {
        width: 320,
        margin: 1.5,
        color: {
          dark: '#302D2B',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#302D2B]/50 backdrop-blur-[2px] animate-fadeIn">
      <div className="bg-white border border-botani-border rounded-2xl max-w-xl w-full p-6 shadow-elevated relative flex flex-col max-h-[92vh] overflow-y-auto custom-scrollbar">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 rounded-lg bg-[#FCFAF6] text-[#66635C] hover:text-[#302D2B] hover:bg-[#F3F0E9] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-8">
          <div className="w-10 h-10 rounded-xl bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-serif font-bold text-[#302D2B]">
              Product Verification QR Label
            </h2>
            <p className="text-xs text-[#66635C]">
              Serialized label for packaging and public consumer authentication
            </p>
          </div>
        </div>

        <div
          ref={labelRef}
          className="p-5 rounded-xl bg-white text-[#302D2B] border-2 border-dashed border-[#0053E2]/50 flex flex-col items-center space-y-4 my-1 text-center"
        >
          <div className="w-full flex items-center justify-between border-b border-botani-border pb-2.5">
            <div className="text-left">
              <span className="font-brand text-[#0053E2] text-base">
                FarmsGo Botanical
              </span>
              <div className="text-[9px] uppercase tracking-wider text-[#66635C] font-semibold">
                Decentralized Traceability
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-[#0053E2] bg-[#0053E2]/10 px-2 py-0.5 rounded-md border border-[#0053E2]/20">
              <ShieldCheck className="w-3 h-3" />
              <span>QA Certified</span>
            </div>
          </div>

          <div>
            <h3 className="text-base font-serif font-bold text-[#302D2B] leading-snug">
              {finishedProduct.productName}
            </h3>
            <div className="text-[11px] text-[#66635C] font-medium">
              {finishedProduct.productCategory} • SKU: {finishedProduct.sku}
            </div>
          </div>

          <div className="p-2.5 bg-white rounded-xl border border-botani-border">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code for ${activeCode}`}
                className="w-44 h-44 object-contain"
              />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-xs text-[#827F77]">
                Generating QR...
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="text-[10px] uppercase font-semibold tracking-widest text-[#66635C]">
              Public Verification Code
            </div>
            <div className="font-mono text-sm font-bold text-[#0053E2] bg-[#FCFAF6] px-4 py-1 rounded-lg border border-botani-border tracking-wider">
              {activeCode}
            </div>
          </div>

          <div className="w-full grid grid-cols-3 gap-2 text-left bg-[#FCFAF6] p-2.5 rounded-lg border border-botani-border text-[10px]">
            <div>
              <span className="text-[#66635C] block uppercase font-semibold text-[8px]">
                Batch / Lot
              </span>
              <strong className="font-mono text-[#302D2B] truncate block">
                {finishedProduct.finishedProductBatchId}
              </strong>
            </div>
            <div>
              <span className="text-[#66635C] block uppercase font-semibold text-[8px]">
                Mfg Date
              </span>
              <strong className="text-[#302D2B] block">
                {finishedProduct.manufacturingDate}
              </strong>
            </div>
            <div>
              <span className="text-[#66635C] block uppercase font-semibold text-[8px]">
                Best Before
              </span>
              <strong className="text-[#0053E2] block">{finishedProduct.expiryDate}</strong>
            </div>
          </div>

          <div className="text-[9px] text-[#66635C] italic">
            Scan QR code or visit farmsgo.in/verify to view origin coordinates, laboratory assays,
            and blockchain proofs.
          </div>
        </div>

        <div className="p-2.5 bg-[#FCFAF6] rounded-xl border border-botani-border flex items-center justify-between text-xs my-3 gap-2">
          <div className="truncate font-mono text-[#66635C] text-[11px]">{verifyUrl}</div>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-botani-border hover:bg-[#F3F0E9] text-[#302D2B] font-semibold flex items-center gap-1.5 transition-colors shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#0053E2]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleDownloadQr}
            className="fg-btn-secondary text-xs py-2.5"
          >
            <Download className="w-3.5 h-3.5" /> Download QR
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="fg-btn-secondary text-xs py-2.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Label
          </button>

          <a
            href={`/verify?code=${encodeURIComponent(activeCode)}`}
            target="_blank"
            rel="noreferrer"
            className="fg-btn-primary text-xs py-2.5"
          >
            <span>Open Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
