import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { InventoryProvider } from "@/contexts/inventory-context"
import { AuthProvider } from "@/contexts/auth-context"
import { SyncProvider } from "@/contexts/sync-context"
import { PWAProvider } from "@/components/pwa-provider"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "DandaPOS - Supermarket Management",
  description: "Modern point of sale system for supermarket management",
  generator: "v0.app",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DandaPOS",
  },
  icons: {
    icon: [
      { url: "/icons/icon-96x96.jpg", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-192x192.jpg", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-152x152.jpg", sizes: "152x152", type: "image/png" },
      { url: "/icons/icon-192x192.jpg", sizes: "192x192", type: "image/png" },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: "#16a34a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="DandaPOS" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.jpg" />
      </head>
      <body className={`font-sans antialiased`}>
        <AuthProvider>
          <SyncProvider>
            <InventoryProvider>
              <PWAProvider>{children}</PWAProvider>
            </InventoryProvider>
          </SyncProvider>
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  )
}
