"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useCallback } from "react"
import { supabase } from "@/lib/supabase"

interface PendingSale {
  id: string
  timestamp: number
  items: Array<{ productId: string; quantity: number; price: number; name: string; cost: number }>
  total: number
  totalCost: number
  totalProfit: number
  paymentMethod: "cash" | "card"
}

interface SyncContextType {
  isOnline: boolean
  pendingSales: PendingSale[]
  addPendingSale: (sale: Omit<PendingSale, "id" | "timestamp">) => void
  syncData: () => Promise<void>
  isSyncing: boolean
  lastSyncTime: number | null
}

const SyncContext = createContext<SyncContextType | undefined>(undefined)

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(true)
  const [pendingSales, setPendingSales] = useState<PendingSale[]>([])
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null)

  // Load pending sales from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("pending-sales")
    if (stored) {
      setPendingSales(JSON.parse(stored))
    }

    const lastSync = localStorage.getItem("last-sync-time")
    if (lastSync) {
      setLastSyncTime(Number.parseInt(lastSync))
    }
  }, [])

  // Save pending sales to localStorage
  useEffect(() => {
    localStorage.setItem("pending-sales", JSON.stringify(pendingSales))
  }, [pendingSales])

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      console.log("[v0] App is now online")
      setIsOnline(true)
    }

    const handleOffline = () => {
      console.log("[v0] App is now offline")
      setIsOnline(false)
    }

    setIsOnline(navigator.onLine)

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const syncData = useCallback(async () => {
    if (pendingSales.length === 0) {
      console.log("[v0] No pending sales to sync")
      return
    }

    console.log("[v0] Starting sync of", pendingSales.length, "pending sales")
    setIsSyncing(true)

    try {
      for (const sale of pendingSales) {
        const { data: saleData, error: saleError } = await supabase
          .from("sales")
          .insert({
            timestamp: sale.timestamp,
            total_cost: sale.totalCost,
            total_revenue: sale.total,
            total_profit: sale.totalProfit,
            payment_method: sale.paymentMethod,
          })
          .select()
          .single()

        if (saleError) {
          console.error("[v0] Error syncing sale:", saleError.message)
          continue
        }

        // Insert sale items
        const saleItemsToInsert = sale.items.map((item) => ({
          sale_id: saleData.id,
          product_id: item.productId,
          product_name: item.name,
          quantity: item.quantity,
          cost: item.cost,
          selling_price: item.price,
          profit: (item.price - item.cost) * item.quantity,
        }))

        const { error: itemsError } = await supabase.from("sale_items").insert(saleItemsToInsert)

        if (itemsError) {
          console.error("[v0] Error syncing sale items:", itemsError.message)
        }

        // Update product stock
        for (const item of sale.items) {
          const { data: product } = await supabase.from("products").select("stock").eq("id", item.productId).single()

          if (product) {
            await supabase
              .from("products")
              .update({ stock: product.stock - item.quantity })
              .eq("id", item.productId)
          }
        }
      }

      // Clear pending sales after successful sync
      setPendingSales([])
      const syncTime = Date.now()
      setLastSyncTime(syncTime)
      localStorage.setItem("last-sync-time", syncTime.toString())

      console.log("[v0] Sync completed successfully")
      alert(`Successfully synced ${pendingSales.length} sales!`)
    } catch (error: any) {
      console.error("[v0] Sync failed:", error?.message || error)
      alert("Failed to sync data. Will retry when online.")
    } finally {
      setIsSyncing(false)
    }
  }, [pendingSales])

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && pendingSales.length > 0) {
      console.log("[v0] Online detected with pending sales, triggering auto-sync")
      syncData()
    }
  }, [isOnline, pendingSales.length, syncData])

  const addPendingSale = (sale: Omit<PendingSale, "id" | "timestamp">) => {
    const newSale: PendingSale = {
      ...sale,
      id: Date.now().toString(),
      timestamp: Date.now(),
    }
    setPendingSales((prev) => [...prev, newSale])
    console.log("[v0] Added sale to pending queue:", newSale)
  }

  return (
    <SyncContext.Provider
      value={{
        isOnline,
        pendingSales,
        addPendingSale,
        syncData,
        isSyncing,
        lastSyncTime,
      }}
    >
      {children}
    </SyncContext.Provider>
  )
}

export function useSync() {
  const context = useContext(SyncContext)
  if (!context) {
    throw new Error("useSync must be used within SyncProvider")
  }
  return context
}
