const CACHE_NAME = "dandapos-v3"
const OFFLINE_USERS = [
  { username: "Danda", password: "danda1234", role: "owner", displayName: "Mr. Danda" },
  { username: "POS", password: "1234", role: "seller", displayName: "Cashier" },
]

// Assets to cache for offline use - these are critical for the app to work
const STATIC_ASSETS = [
  "/",
  "/login",
  "/pos",
  "/dashboard",
  "/offline.html",
  "/manifest.json",
  "/icons/icon-192x192.jpg",
  "/icons/icon-512x512.jpg",
]

// Install event - cache static assets
self.addEventListener("install", (event) => {
  console.log("[SW] Installing service worker v3...")
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Caching static assets")
      // Cache each asset individually to prevent one failure from blocking all
      return Promise.allSettled(
        STATIC_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.log("[SW] Failed to cache:", url, err)
          }),
        ),
      )
    }),
  )
  // Activate immediately
  self.skipWaiting()
})

// Activate event - clean up old caches and take control immediately
self.addEventListener("activate", (event) => {
  console.log("[SW] Activating service worker v3...")
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log("[SW] Deleting old cache:", cacheName)
            return caches.delete(cacheName)
          }
        }),
      )
    }),
  )
  // Take control of all clients immediately
  self.clients.claim()
})

// Fetch event - network first for pages, cache first for assets
self.addEventListener("fetch", (event) => {
  // Skip non-GET requests
  if (event.request.method !== "GET") {
    return
  }

  // Skip chrome-extension and other non-http requests
  if (!event.request.url.startsWith("http")) {
    return
  }

  // Skip Supabase API requests - never cache these
  if (event.request.url.includes("supabase.co")) {
    return
  }

  const url = new URL(event.request.url)

  // For navigation requests (page loads), use network-first with offline fallback
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Clone and cache the successful response
          const responseToCache = response.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache)
          })
          return response
        })
        .catch(async () => {
          // Network failed, try cache
          const cachedResponse = await caches.match(event.request)
          if (cachedResponse) {
            return cachedResponse
          }

          // Try to return the login page from cache
          const loginPage = await caches.match("/login")
          if (loginPage) {
            return loginPage
          }

          // Try root page
          const rootPage = await caches.match("/")
          if (rootPage) {
            return rootPage
          }

          // Last resort: offline page
          const offlinePage = await caches.match("/offline.html")
          if (offlinePage) {
            return offlinePage
          }

          // Return a basic offline response
          return new Response(
            '<!DOCTYPE html><html><head><title>Offline</title></head><body style="font-family:sans-serif;text-align:center;padding:50px;"><h1>DandaPOS</h1><p>You are offline. Please connect to the internet and try again.</p><button onclick="location.reload()">Retry</button></body></html>',
            { headers: { "Content-Type": "text/html" } },
          )
        }),
    )
    return
  }

  // For other requests (JS, CSS, images), use stale-while-revalidate
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          // Update cache with fresh response
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache)
            })
          }
          return networkResponse
        })
        .catch(() => {
          // Network failed, return cached or nothing
          return cachedResponse
        })

      // Return cached response immediately, or wait for network
      return cachedResponse || fetchPromise
    }),
  )
})

// Handle messages from the app
self.addEventListener("message", (event) => {
  if (event.data.type === "OFFLINE_LOGIN") {
    const { username, password } = event.data
    const user = OFFLINE_USERS.find(
      (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password,
    )

    event.ports[0].postMessage({
      success: !!user,
      user: user
        ? {
            username: user.username,
            role: user.role,
            displayName: user.displayName,
          }
        : null,
    })
  }

  // Force skip waiting for update
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting()
  }

  // Pre-cache specific URLs on demand
  if (event.data.type === "CACHE_URLS") {
    const urls = event.data.urls || []
    caches.open(CACHE_NAME).then((cache) => {
      urls.forEach((url) => {
        cache.add(url).catch(() => {})
      })
    })
  }
})
