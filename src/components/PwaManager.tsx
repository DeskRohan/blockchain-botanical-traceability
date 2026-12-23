import React, { useEffect, useState } from 'react';
import { WifiOff, Wifi, RefreshCw, Sparkles, X } from 'lucide-react';
import { applyPwaUpdate, subscribeToPwaUpdates } from '../pwa/registerSW.js';

export const PwaManager: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showBackOnline, setShowBackOnline] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  useEffect(() => {
    let timer: number | undefined;

    const handleOnline = () => {
      setIsOnline(true);
      setShowBackOnline(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setShowBackOnline(false), 3500);
    };

    const handleOffline = () => {
      if (timer) window.clearTimeout(timer);
      setShowBackOnline(false);
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    return subscribeToPwaUpdates(({ updateAvailable: available }) => {
      if (available) {
        setUpdateAvailable(true);
        setUpdateDismissed(false);
      }
    });
  }, []);

  const handleRetryConnection = async () => {
    setIsRetrying(true);
    try {
      const response = await fetch('/manifest.webmanifest', { cache: 'no-store' });
      if (response.ok) {
        setIsOnline(true);
        setShowBackOnline(true);
        window.setTimeout(() => setShowBackOnline(false), 3500);
      }
    } catch {
      setIsOnline(false);
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <>
      {/* Offline / Reconnected Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-[60] rounded-2xl border border-[#FFC220]/70 bg-[#302D2B] text-[#FCFAF6] shadow-2xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFC220]/20 text-[#FFC220] flex items-center justify-center shrink-0">
              <WifiOff className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-xs font-bold tracking-wide text-[#FFC220]">
                You are offline
              </div>
              <p className="text-[11px] leading-relaxed text-[#FCFAF6]/90">
                Cached pages remain viewable, but live operations (login, KYC, custody transfers,
                QA approvals, lab uploads, CoA generation, MetaMask, blockchain anchoring, Anchor
                Verify, and QR verification) require an internet connection. No transactions are
                queued or replayed automatically.
              </p>
              <button
                type="button"
                onClick={handleRetryConnection}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0053E2] hover:bg-[#003EB0] disabled:opacity-60 text-white text-[11px] font-semibold transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>{isRetrying ? 'Checking...' : 'Retry Connection'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isOnline && showBackOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 sm:right-5 z-[60] rounded-md bg-[#0053E2] text-[#FCFAF6] shadow-lg px-4 py-2 text-xs font-semibold flex items-center gap-2"
        >
          <Wifi className="w-3.5 h-3.5 text-[#FFC220]" />
          <span>Back online — live FarmsGo features restored</span>
        </div>
      )}

      {/* Controlled Application Update Prompt */}
      {updateAvailable && !updateDismissed && isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-[60] rounded-2xl border border-[#0053E2]/30 bg-[#FCFAF6] text-[#302D2B] shadow-2xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0053E2]/10 text-[#0053E2] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold text-[#302D2B]">
                  Update available for FarmsGo
                </div>
                <button
                  type="button"
                  onClick={() => setUpdateDismissed(true)}
                  aria-label="Dismiss update notification"
                  className="p-0.5 rounded-md text-[#A3AA98] hover:text-[#302D2B] transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-[#5C5954]">
                A newer version is ready. Finish any ongoing MetaMask transaction, custody transfer,
                QA submission, or report upload before refreshing.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={applyPwaUpdate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0053E2] hover:bg-[#003EB0] text-white text-[11px] font-semibold transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Update &amp; Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUpdateDismissed(true)}
                  className="px-3 py-1.5 rounded-md border border-[#A3AA98]/60 hover:bg-[#A3AA98]/15 text-[#302D2B] text-[11px] font-semibold transition-colors"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
