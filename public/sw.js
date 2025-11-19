const CACHE_NAME = 'tradebitcoin-v1.0.0';
const API_CACHE_NAME = 'tradebitcoin-api-v1.0.0';
const STATIC_CACHE_NAME = 'tradebitcoin-static-v1.0.0';

// Cache URLs
const STATIC_URLS = [
  '/',
  '/mobile',
  '/trading',
  '/portfolio',
  '/markets',
  '/trading-bots',
  '/dashboard',
  '/login',
  '/signup',
  '/offline',
  '/manifest.json',
  '/_next/static/css/app/layout.css',
  '/_next/static/chunks/webpack.js',
  '/_next/static/chunks/main-app.js',
  '/_next/static/chunks/app/_not-found.js',
  '/_next/static/chunks/app/page.js',
  '/_next/static/chunks/app/layout.js',
];

const API_URLS = [
  '/api/health',
  '/api/market-data',
  '/api/trading',
  '/api/portfolio',
  '/api/bots',
  '/api/auth/session',
];

// Cache strategies
const CACHE_STRATEGIES = {
  CACHE_FIRST: 'cache-first',
  NETWORK_FIRST: 'network-first',
  STALE_WHILE_REVALIDATE: 'stale-while-revalidate',
  NETWORK_ONLY: 'network-only',
  CACHE_ONLY: 'cache-only',
};

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');
  
  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(STATIC_CACHE_NAME).then((cache) => {
        console.log('Service Worker: Caching static assets');
        return cache.addAll(STATIC_URLS);
      }),
      
      // Cache API responses
      caches.open(API_CACHE_NAME).then((cache) => {
        console.log('Service Worker: Caching API responses');
        return cache.addAll(API_URLS.map(url => new Request(url, { method: 'GET' })));
      }),
    ])
  );
  
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && 
              cacheName !== API_CACHE_NAME && 
              cacheName !== STATIC_CACHE_NAME &&
              cacheName.startsWith('tradebitcoin-')) {
            console.log('Service Worker: Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        });
      );
    })
  );
  
  // Take control of all open clients
  return self.clients.claim();
});

// Fetch event - handle requests with different strategies
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Handle different request types
  if (url.pathname.startsWith('/api/')) {
    // API requests - Network First strategy
    event.respondWith(handleApiRequest(event.request));
  } else if (url.pathname.startsWith('/_next/static/') || 
             url.pathname.startsWith('/_next/image/') ||
             url.pathname.endsWith('.css') ||
             url.pathname.endsWith('.js') ||
             url.pathname.endsWith('.png') ||
             url.pathname.endsWith('.jpg') ||
             url.pathname.endsWith('.jpeg') ||
             url.pathname.endsWith('.svg') ||
             url.pathname.endsWith('.webp') ||
             url.pathname.endsWith('.avif')) {
    // Static assets - Cache First strategy
    event.respondWith(handleStaticRequest(event.request));
  } else {
    // Page requests - Stale While Revalidate strategy
    event.respondWith(handlePageRequest(event.request));
  }
});

// Handle API requests with Network First strategy
async function handleApiRequest(request) {
  try {
    // Try network first
    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.ok) {
      const cache = await caches.open(API_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Service Worker: Network request failed, trying cache:', error);
    
    // Fallback to cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // If no cache, return offline response for specific endpoints
    if (request.url.includes('/api/health')) {
      return new Response(JSON.stringify({ status: 'offline', message: 'Service is offline' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // For other API requests, return error response
    return new Response(JSON.stringify({ error: 'Network error', offline: true }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Handle static assets with Cache First strategy
async function handleStaticRequest(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    // Return cached response and update in background
    fetch(request).then((networkResponse) => {
      if (networkResponse.ok) {
        const cache = caches.open(STATIC_CACHE_NAME);
        cache.put(request, networkResponse);
      }
    });
    
    return cachedResponse;
  }
  
  // If not in cache, fetch from network
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = caches.open(STATIC_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Service Worker: Static asset fetch failed:', error);
    throw error;
  }
}

// Handle page requests with Stale While Revalidate strategy
async function handlePageRequest(request) {
  const cachedResponse = await caches.match(request);
  
  // Always fetch from network in background
  const fetchPromise = fetch(request).then((networkResponse) => {
    if (networkResponse.ok) {
      const cache = caches.open(STATIC_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  });
  
  // Return cached response immediately if available
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // Otherwise wait for network response
  return fetchPromise;
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('Service Worker: Background sync triggered:', event.tag);
  
  if (event.tag === 'sync-trades') {
    event.waitUntil(syncOfflineTrades());
  } else if (event.tag === 'sync-portfolio') {
    event.waitUntil(syncPortfolioData());
  } else if (event.tag === 'sync-settings') {
    event.waitUntil(syncUserSettings());
  }
});

// Handle push notifications
self.addEventListener('push', (event) => {
  console.log('Service Worker: Push notification received');
  
  const options = {
    body: 'New trading opportunity available!',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: {
      url: '/trading',
      timestamp: Date.now(),
    },
    actions: [
      {
        action: 'view',
        title: 'View Details',
        icon: '/icons/action-view.png'
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/icons/action-dismiss.png'
      }
    ]
  };
  
  if (event.data) {
    const data = event.data.json();
    options.body = data.message || options.body;
    options.data = { ...options.data, ...data };
    
    if (data.title) {
      options.title = data.title;
    }
  }
  
  event.waitUntil(
    self.registration.showNotification('TradeBitcoin', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('Service Worker: Notification clicked:', event.action);
  
  event.notification.close();
  
  if (event.action === 'view') {
    const url = event.notification.data.url || '/trading';
    event.waitUntil(
      clients.openWindow(url)
    );
  }
});

// Handle notification close
self.addEventListener('notificationclose', (event) => {
  console.log('Service Worker: Notification closed');
});

// Background sync functions
async function syncOfflineTrades() {
  console.log('Service Worker: Syncing offline trades...');
  
  try {
    // Get offline trades from IndexedDB
    const offlineTrades = await getOfflineTrades();
    
    // Sync each trade
    for (const trade of offlineTrades) {
      try {
        const response = await fetch('/api/trading', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${trade.token}`
          },
          body: JSON.stringify(trade.data)
        });
        
        if (response.ok) {
          await removeOfflineTrade(trade.id);
          console.log('Service Worker: Trade synced successfully:', trade.id);
        }
      } catch (error) {
        console.error('Service Worker: Failed to sync trade:', trade.id, error);
      }
    }
  } catch (error) {
    console.error('Service Worker: Failed to sync offline trades:', error);
  }
}

async function syncPortfolioData() {
  console.log('Service Worker: Syncing portfolio data...');
  
  try {
    const response = await fetch('/api/portfolio', {
      headers: {
        'Authorization': `Bearer ${await getAuthToken()}`
      }
    });
    
    if (response.ok) {
      const portfolioData = await response.json();
      await updatePortfolioCache(portfolioData);
      console.log('Service Worker: Portfolio data synced successfully');
    }
  } catch (error) {
    console.error('Service Worker: Failed to sync portfolio data:', error);
  }
}

async function syncUserSettings() {
  console.log('Service Worker: Syncing user settings...');
  
  try {
    const response = await fetch('/api/user/settings', {
      headers: {
        'Authorization': `Bearer ${await getAuthToken()}`
      }
    });
    
    if (response.ok) {
      const settings = await response.json();
      await updateSettingsCache(settings);
      console.log('Service Worker: User settings synced successfully');
    }
  } catch (error) {
    console.error('Service Worker: Failed to sync user settings:', error);
  }
}

// Helper functions for IndexedDB operations
async function getOfflineTrades() {
  // This would typically use IndexedDB to store offline trades
  // For now, return empty array
  return [];
}

async function removeOfflineTrade(tradeId) {
  // Remove trade from IndexedDB
  console.log('Service Worker: Removing offline trade:', tradeId);
}

async function getAuthToken() {
  // Get auth token from IndexedDB or cache
  return '';
}

async function updatePortfolioCache(data) {
  const cache = await caches.open(API_CACHE_NAME);
  await cache.put('/api/portfolio', new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' }
  }));
}

async function updateSettingsCache(data) {
  const cache = await caches.open(API_CACHE_NAME);
  await cache.put('/api/user/settings', new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' }
  }));
}

// Message handling from client
self.addEventListener('message', (event) => {
  console.log('Service Worker: Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data && event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      Promise.all(
        event.data.urls.map((url) => {
          return fetch(url).then((response) => {
            const cache = caches.open(STATIC_CACHE_NAME);
            return cache.put(url, response);
          });
        })
      )
    );
  } else if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName.startsWith('tradebitcoin-')) {
              return caches.delete(cacheName);
            }
          })
        );
      })
    );
  }
});

// Error handling
self.addEventListener('error', (event) => {
  console.error('Service Worker: Error:', event.error);
});

// Unhandled promise rejection handling
self.addEventListener('unhandledrejection', (event) => {
  console.error('Service Worker: Unhandled promise rejection:', event.reason);
});