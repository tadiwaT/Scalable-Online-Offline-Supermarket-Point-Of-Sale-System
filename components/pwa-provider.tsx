"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Download, X, RefreshCw } from "lucide-react"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [showUpdateBanner, setShowUpdateBanner] = useState(false)
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)

  useEffect(() => {
    // Register service worker with update detection
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("[v0] Service Worker registered:", registration.scope)

          // Pre-cache all important pages immediately after registration
          if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: "CACHE_URLS",
              urls: ["/", "/login", "/pos", "/dashboard", "/offline.html"],
            })
          }

          // Check for updates periodically
          setInterval(() => {
            registration.update()
          }, 60000) // Check every minute

          // Handle updates
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                  // New version available
                  setWaitingWorker(newWorker)
                  setShowUpdateBanner(true)
                }
              })
            }
          })
        })
        .catch((error) => {
          console.log("[v0] Service Worker registration failed:", error)
        })

      // Handle controller change (after update)
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        // Reload once after the new service worker takes over
        if (!sessionStorage.getItem("sw-reloaded")) {
          sessionStorage.setItem("sw-reloaded", "true")
          window.location.reload()
        }
      })
    }

    // Aggressively pre-cache pages when online
    const precachePages = async () => {
      if ("caches" in window && navigator.onLine) {
        try {
          const cache = await caches.open("dandapos-v3")
          const pagesToCache = ["/", "/login", "/pos", "/dashboard", "/offline.html"]

          for (const page of pagesToCache) {
            try {
              // Fetch and cache each page
              const response = await fetch(page, { cache: "reload" })
              if (response.ok) {
                await cache.put(page, response)
                console.log("[v0] Pre-cached:", page)
              }
            } catch (e) {
              console.log("[v0] Failed to pre-cache:", page)
            }
          }
        } catch (e) {
          console.log("[v0] Cache API not available")
        }
      }
    }

    // Pre-cache immediately and whenever we come back online
    precachePages()
    window.addEventListener("online", precachePages)

    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true)
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowInstallBanner(true)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)

    // Listen for successful install
    window.addEventListener("appinstalled", () => {
      setIsInstalled(true)
      setShowInstallBanner(false)
      setDeferredPrompt(null)
      // Pre-cache again after install
      precachePages()
    })

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("online", precachePages)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === "accepted") {
      setShowInstallBanner(false)
    }
    setDeferredPrompt(null)
  }

  const handleUpdate = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" })
    }
    setShowUpdateBanner(false)
  }

  const dismissBanner = () => {
    setShowInstallBanner(false)
  }

  return (
    <>
      {children}

      {/* Update available banner */}
      {showUpdateBanner && (
        <div className="fixed top-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
          <div className="bg-blue-600 text-white rounded-lg shadow-lg p-4">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5" />
              <div className="flex-1">
                <p className="font-medium">Update Available</p>
                <p className="text-sm opacity-90">A new version is ready</p>
              </div>
              <Button size="sm" variant="secondary" onClick={handleUpdate}>
                Update
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Install banner */}
      {showInstallBanner && !isInstalled && (
        <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
          <div className="bg-card border border-border rounded-lg shadow-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">D</span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground">Install DandaPOS</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Install the app for quick access and offline support
                </p>
              </div>
              <button onClick={dismissBanner} className="flex-shrink-0 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex gap-2 mt-3">
              <Button onClick={handleInstall} className="flex-1 bg-green-600 hover:bg-green-700">
                <Download className="h-4 w-4 mr-2" />
                Install App
              </Button>
              <Button variant="outline" onClick={dismissBanner}>
                Later
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
