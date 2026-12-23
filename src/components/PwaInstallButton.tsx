import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import {
  PwaInstallState,
  promptNativeInstall,
  subscribeToPwaInstall,
} from '../pwa/installPrompt.js';

interface PwaInstallButtonProps {
  variant?: 'desktop' | 'mobile';
  onAction?: () => void;
}

export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  variant = 'desktop',
  onAction,
}) => {
  const [installState, setInstallState] = useState<PwaInstallState>({
    canInstallNative: false,
    isIosSafari: false,
    isInstalled: false,
  });
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    return subscribeToPwaInstall(setInstallState);
  }, []);

  if (installState.isInstalled) {
    return null;
  }

  if (!installState.canInstallNative && !installState.isIosSafari) {
    return null;
  }

  const handleClick = async () => {
    if (installState.canInstallNative) {
      await promptNativeInstall();
      onAction?.();
      return;
    }
    if (installState.isIosSafari) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      {variant === 'desktop' ? (
        <button
          type="button"
          onClick={handleClick}
          title="Install FarmsGo App"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-md bg-[#0053E2]/10 border border-[#0053E2]/30 text-[#0053E2] hover:bg-[#0053E2] hover:text-white text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-2.5 px-4 rounded-xl bg-[#0053E2] hover:bg-[#003EB0] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all touch-target shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Install FarmsGo</span>
        </button>
      )}

      {showIosGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#FCFAF6] border border-[#A3AA98]/50 shadow-2xl p-6 text-[#302D2B] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="ios-install-title"
                  className="font-serif text-lg font-bold text-[#302D2B]"
                >
                  Install FarmsGo on iOS
                </h3>
                <p className="text-xs text-[#5C5954] mt-0.5">
                  Add FarmsGo to your Home Screen for quick standalone access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                aria-label="Close instructions"
                className="p-1.5 rounded-md hover:bg-[#A3AA98]/20 text-[#5C5954] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-[#302D2B]">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center shrink-0">
                  <Share className="w-4 h-4" />
                </span>
                <span className="pt-1">
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </span>
                <span className="pt-1">
                  Scroll down and select <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#FFC220]/30 text-[#302D2B] font-bold flex items-center justify-center shrink-0 text-[11px]">
                  3
                </span>
                <span className="pt-1">
                  Tap <strong>Add</strong> in the top-right corner to install FarmsGo.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                setShowIosGuide(false);
                onAction?.();
              }}
              className="w-full py-2.5 rounded-md bg-[#0053E2] hover:bg-[#003EB0] text-white text-xs font-semibold transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
