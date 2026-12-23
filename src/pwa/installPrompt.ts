export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

export interface PwaInstallState {
  canInstallNative: boolean;
  isIosSafari: boolean;
  isInstalled: boolean;
}

type InstallListener = (state: PwaInstallState) => void;

const listeners = new Set<InstallListener>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;

function detectInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMedia = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return Boolean(standaloneMedia || iosStandalone);
}

function detectIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIosDevice = /iPhone|iPad|iPod/i.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  if (!isIosDevice) return false;
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/i.test(ua);
  return isSafari;
}

function getState(): PwaInstallState {
  const isInstalled = detectInstalled();
  return {
    canInstallNative: !isInstalled && Boolean(deferredPrompt),
    isIosSafari: !isInstalled && detectIosSafari(),
    isInstalled,
  };
}

function notify() {
  const state = getState();
  listeners.forEach((listener) => listener(state));
}

export function initInstallPromptListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });

  try {
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', notify);
  } catch {
    // Older browsers without MediaQueryList.addEventListener.
  }
}

export function subscribeToPwaInstall(listener: InstallListener): () => void {
  initInstallPromptListener();
  listeners.add(listener);
  listener(getState());
  return () => {
    listeners.delete(listener);
  };
}

export async function promptNativeInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  notify();

  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    notify();
    return outcome;
  } catch {
    notify();
    return 'dismissed';
  }
}
