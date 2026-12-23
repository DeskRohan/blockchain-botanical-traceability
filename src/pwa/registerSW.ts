export interface PwaUpdateState {
  updateAvailable: boolean;
  registration: ServiceWorkerRegistration | null;
}

type UpdateListener = (state: PwaUpdateState) => void;

const listeners = new Set<UpdateListener>();
let currentState: PwaUpdateState = {
  updateAvailable: false,
  registration: null,
};
let isUpdatingByUser = false;
let initialized = false;
let controllerChangeAttached = false;

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

function notifyListeners() {
  listeners.forEach((listener) => listener({ ...currentState }));
}

function setWaitingRegistration(registration: ServiceWorkerRegistration) {
  currentState = {
    updateAvailable: true,
    registration,
  };
  notifyListeners();
}

export function subscribeToPwaUpdates(listener: UpdateListener): () => void {
  listeners.add(listener);
  listener({ ...currentState });
  return () => {
    listeners.delete(listener);
  };
}

export function applyPwaUpdate(): void {
  const waiting = currentState.registration?.waiting;
  if (!waiting) {
    window.location.reload();
    return;
  }

  isUpdatingByUser = true;
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

function isLocalhost(): boolean {
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export function registerServiceWorker(): void {
  if (initialized) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  // Register only in production builds so Vite dev HMR is never affected.
  const isProd = Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD);
  if (!isProd) return;

  // Service workers require HTTPS (or localhost for local verification).
  if (window.location.protocol !== 'https:' && !isLocalhost()) return;

  initialized = true;

  if (!controllerChangeAttached) {
    controllerChangeAttached = true;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (isUpdatingByUser) {
        isUpdatingByUser = false;
        window.location.reload();
      }
    });
  }

  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaitingRegistration(registration);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;

          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingRegistration(registration);
            }
          });
        });

        const safeCheckUpdate = () => {
          if (navigator.onLine) {
            registration.update().catch(() => {});
          }
        };

        window.setInterval(safeCheckUpdate, UPDATE_CHECK_INTERVAL_MS);
        window.addEventListener('online', safeCheckUpdate);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            safeCheckUpdate();
          }
        });
      })
      .catch((error) => {
        console.warn('FarmsGo service worker registration failed:', error);
      });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}
