/* FarmsGo Service Worker — Shell Caching & Strict Security Exclusions */
/* Bump CACHE_VERSION on every deployment to trigger controlled updates. */
const CACHE_VERSION = 'farmsgo-pwa-v1.0.0';
const STATIC_CACHE = `farmsgo-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `farmsgo-runtime-${CACHE_VERSION}`;
const EXTERNAL_STATIC_CACHE = `farmsgo-ext-static-${CACHE_VERSION}`;
const ACTIVE_CACHES = new Set([STATIC_CACHE, RUNTIME_CACHE, EXTERNAL_STATIC_CACHE]);

const MAX_RUNTIME_ENTRIES = 40;

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png',
];

// Hosts that must NEVER be cached or intercepted (Firebase, Auth, Firestore, Storage,
// Ethereum Sepolia RPCs, block explorers, wallets, analytics, and dynamic map tiles).
const BLOCKCHAIN_HOST_PATTERN =
  /(^|\.)(rpc|sepolia|ethereum|etherscan|infura|alchemy|drpc|1rpc|publicnode|metamask|walletconnect|blocknative|ankr|quicknode|chainstack|blastapi)\b/i;

const FIREBASE_HOST_PATTERN =
  /(^|\.)(firebaseapp\.com|firebasestorage\.app|firebaseio\.com|firebase\.googleapis\.com|firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebasestorage\.googleapis\.com|firebaseinstallations\.googleapis\.com|fcm\.googleapis\.com|fcmregistrations\.googleapis\.com|analytics\.google\.com|google-analytics\.com|googletagmanager\.com)$/i;

const MAP_TILE_HOST_PATTERN = /(^|\.)(openstreetmap\.org|tile\.openstreetmap\.org|basemaps\.cartocdn\.com)$/i;

// Same-origin dynamic / backend API path prefixes that must stay network-only.
const NETWORK_ONLY_PATH_PREFIXES = ['/api/', '/auth/', '/batches/', '/__/', '/sw.js'];

// Allowed external static CDN hosts (fonts + pinned Leaflet CSS).
function isAllowedExternalStatic(url) {
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    return true;
  }
  if (url.hostname === 'unpkg.com' && url.pathname.startsWith('/leaflet@1.9.4/')) {
    return true;
  }
  return false;
}

function shouldBypassRequest(request) {
  // Never intercept non-GET requests (writes, RPC POSTs, uploads, auth, transactions).
  if (request.method !== 'GET') return true;

  // Never intercept requests carrying Authorization headers or byte-range requests (video streaming).
  if (request.headers.has('Authorization') || request.headers.has('Range')) return true;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return true;
  }

  // Only handle http(s) requests (skip extension/wallet/blob/data schemes).
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  const isSameOrigin = url.origin === self.location.origin;

  // Skip large videos (Range requests / large memory footprint).
  if (/\.(mp4|webm|mov|m4v|avi)$/i.test(url.pathname)) return true;

  if (isSameOrigin) {
    // Never intercept backend APIs, Firebase reserved routes, or the service worker itself.
    if (NETWORK_ONLY_PATH_PREFIXES.some((prefix) => url.pathname === prefix || url.pathname.startsWith(prefix))) {
      return true;
    }
    return false;
  }

  // Cross-origin: strictly bypass Firebase, Ethereum RPC/Web3, wallets, explorers, and map tiles.
  if (FIREBASE_HOST_PATTERN.test(url.hostname)) return true;
  if (BLOCKCHAIN_HOST_PATTERN.test(url.hostname)) return true;
  if (MAP_TILE_HOST_PATTERN.test(url.hostname)) return true;

  // Bypass all Google APIs except Google Fonts.
  if (url.hostname.endsWith('.googleapis.com') && url.hostname !== 'fonts.googleapis.com') {
    return true;
  }

  // Only intercept explicitly allow-listed external static assets (fonts & pinned Leaflet CSS).
  return !isAllowedExternalStatic(url);
}

function isCacheableImage(pathname) {
  return /\.(png|jpg|jpeg|webp|svg|ico|gif)$/i.test(pathname);
}

function isCacheableAsset(pathname) {
  return (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/icons/') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/offline.html'
  );
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const toDelete = keys.slice(0, keys.length - maxEntries);
      await Promise.all(toDelete.map((key) => cache.delete(key)));
    }
  } catch {
    // Ignore cache trimming failures.
  }
}

async function handleNavigationRequest(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
      const contentType = networkResponse.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        const cache = await caches.open(STATIC_CACHE);
        // Keep the latest app shell fresh for offline launch.
        cache.put('/index.html', networkResponse.clone()).catch(() => {});
      }
    }
    return networkResponse;
  } catch {
    const cache = await caches.open(STATIC_CACHE);
    const cachedShell = await cache.match('/index.html');
    if (cachedShell) {
      return cachedShell;
    }
    const offlinePage = await cache.match('/offline.html');
    if (offlinePage) {
      return offlinePage;
    }
    return new Response(
      '<!doctype html><html><body><h1>FarmsGo is offline</h1><p>Please check your internet connection and try again.</p></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const networkResponse = await fetch(request);
  if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
    const contentType = networkResponse.headers.get('content-type') || '';
    const isJsOrCss = /\.(js|mjs|css)$/i.test(new URL(request.url).pathname);
    // Guard against caching an HTML SPA fallback under a JS/CSS asset URL.
    if (!(isJsOrCss && contentType.includes('text/html'))) {
      cache.put(request, networkResponse.clone()).catch(() => {});
    }
  }
  return networkResponse;
}

async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
        const cloned = networkResponse.clone();
        cache
          .put(request, cloned)
          .then(() => {
            if (maxEntries) trimCache(cacheName, maxEntries);
          })
          .catch(() => {});
      }
      return networkResponse;
    })
    .catch(() => cached);

  return cached || fetchPromise;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      await Promise.allSettled(
        APP_SHELL_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(url, response);
            }
          } catch {
            // Do not fail entire SW install if a single optional asset fails transiently.
          }
        })
      );
    })
  );
  // Intentionally do NOT call self.skipWaiting() here so an active wallet transaction,
  // custody transfer, QA submission, or report upload is never interrupted mid-flight.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name.startsWith('farmsgo-') && !ACTIVE_CACHES.has(name))
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (shouldBypassRequest(request)) {
    return;
  }

  const url = new URL(request.url);

  // Navigation requests: always network-first so deployed routes and live data stay authoritative.
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request));
    return;
  }

  // Allow-listed external static assets (Google Fonts & pinned Leaflet CSS).
  if (url.origin !== self.location.origin && isAllowedExternalStatic(url)) {
    event.respondWith(staleWhileRevalidate(request, EXTERNAL_STATIC_CACHE, 30));
    return;
  }

  // Same-origin content-hashed bundles, icons, manifest, and offline fallback.
  if (isCacheableAsset(url.pathname)) {
    event.respondWith(cacheFirst(request, url.pathname.startsWith('/icons/') || url.pathname === '/offline.html' || url.pathname === '/manifest.webmanifest' ? STATIC_CACHE : RUNTIME_CACHE));
    return;
  }

  // Same-origin static imagery (excluding large MP4s already filtered out above).
  if (isCacheableImage(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE, MAX_RUNTIME_ENTRIES));
    return;
  }
});
