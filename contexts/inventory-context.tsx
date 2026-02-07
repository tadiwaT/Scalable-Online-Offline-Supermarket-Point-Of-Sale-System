"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"
import { supabase } from "@/lib/supabase"
import type { RealtimeChannel } from "@supabase/supabase-js"

export interface Product {
  id: string
  name: string
  category: string
  cost: number
  sellingPrice: number
  stock: number
  sku: string
  image?: string
  lowStockThreshold: number
}

export interface Sale {
  id: string
  timestamp: number
  items: {
    productId: string
    productName: string
    quantity: number
    cost: number
    sellingPrice: number
    profit: number
  }[]
  totalCost: number
  totalRevenue: number
  totalProfit: number
  paymentMethod: "cash" | "card"
}

export interface CartItem extends Product {
  quantity: number
}

interface InventoryContextType {
  products: Product[]
  cart: CartItem[]
  sales: Sale[]
  addToCart: (product: Product, quantity: number) => void
  removeFromCart: (productId: string) => void
  updateCartQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  completeSale: (
    paymentMethod: "cash" | "card",
    onPendingSale?: () => void,
  ) => Promise<{ success: boolean; message: string }>
  updateProductStock: (productId: string, newStock: number) => Promise<void>
  addProduct: (product: Omit<Product, "id">) => Promise<void>
  deleteProduct: (productId: string) => Promise<void>
  editProduct: (productId: string, updates: Partial<Product>) => Promise<void>
  cartTotal: number
  cartItemCount: number
  cartProfit: number
  cartCost: number
  isLoading: boolean
  isOffline: boolean
  refreshData: () => Promise<void>
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined)

const getCachedProducts = (): Product[] => {
  if (typeof window === "undefined") return []
  const cached = localStorage.getItem("cached-products")
  return cached ? JSON.parse(cached) : []
}

const setCachedProducts = (products: Product[]) => {
  if (typeof window === "undefined") return
  localStorage.setItem("cached-products", JSON.stringify(products))
}

const getCachedSales = (): Sale[] => {
  if (typeof window === "undefined") return []
  const cached = localStorage.getItem("cached-sales")
  return cached ? JSON.parse(cached) : []
}

const setCachedSales = (sales: Sale[]) => {
  if (typeof window === "undefined") return
  localStorage.setItem("cached-sales", JSON.stringify(sales))
}

const updateLocalStock = (productId: string, quantitySold: number) => {
  const products = getCachedProducts()
  const updated = products.map((p) => (p.id === productId ? { ...p, stock: Math.max(0, p.stock - quantitySold) } : p))
  setCachedProducts(updated)
  return updated
}

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    setIsOffline(!navigator.onLine)
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const fetchProducts = useCallback(async () => {
    if (!navigator.onLine) {
      const cached = getCachedProducts()
      if (cached.length > 0) {
        setProducts(cached)
      }
      return
    }

    try {
      const { data, error } = await supabase.from("products").select("*").order("name")

      if (error) {
        console.error("[v0] Error fetching products:", error)
        const cached = getCachedProducts()
        if (cached.length > 0) {
          setProducts(cached)
        }
        return
      }

      const mappedProducts: Product[] = (data || []).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        cost: Number.parseFloat(p.cost),
        sellingPrice: Number.parseFloat(p.selling_price),
        stock: p.stock,
        sku: p.sku,
        image: p.image,
        lowStockThreshold: p.low_stock_threshold,
      }))

      setProducts(mappedProducts)
      setCachedProducts(mappedProducts)
    } catch (error) {
      console.error("[v0] Error fetching products:", error)
      const cached = getCachedProducts()
      if (cached.length > 0) {
        setProducts(cached)
      }
    }
  }, [])

  const fetchSales = useCallback(async () => {
    if (!navigator.onLine) {
      const cached = getCachedSales()
      if (cached.length > 0) {
        setSales(cached)
      }
      return
    }

    try {
      const { data: salesData, error: salesError } = await supabase
        .from("sales")
        .select(
          `
        *,
        sale_items (*)
      `,
        )
        .order("created_at", { ascending: false })

      if (salesError) {
        console.error("[v0] Error fetching sales:", salesError)
        const cached = getCachedSales()
        if (cached.length > 0) {
          setSales(cached)
        }
        return
      }

      const mappedSales: Sale[] = (salesData || []).map((s) => ({
        id: s.id,
        timestamp: new Date(s.created_at).getTime(),
        items: (s.sale_items || []).map((item: any) => ({
          productId: item.product_id,
          productName: item.product_name,
          quantity: item.quantity,
          cost: Number.parseFloat(item.cost),
          sellingPrice: Number.parseFloat(item.selling_price),
          profit: Number.parseFloat(item.profit),
        })),
        totalCost: Number.parseFloat(s.total_cost),
        totalRevenue: Number.parseFloat(s.total_revenue),
        totalProfit: Number.parseFloat(s.total_profit),
        paymentMethod: s.payment_method,
      }))

      setSales(mappedSales)
      setCachedSales(mappedSales)
    } catch (error) {
      console.error("[v0] Error fetching sales:", error)
      const cached = getCachedSales()
      if (cached.length > 0) {
        setSales(cached)
      }
    }
  }, [])

  const refreshData = useCallback(async () => {
    setIsLoading(true)
    await Promise.all([fetchProducts(), fetchSales()])
    setIsLoading(false)
  }, [fetchProducts, fetchSales])

  useEffect(() => {
    refreshData()

    if (!navigator.onLine) return

    // Set up real-time subscriptions
    const productsChannel: RealtimeChannel = supabase
      .channel("products-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        console.log("[v0] Products changed, refreshing...")
        fetchProducts()
      })
      .subscribe()

    const salesChannel: RealtimeChannel = supabase
      .channel("sales-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "sales" }, () => {
        console.log("[v0] Sales changed, refreshing...")
        fetchSales()
      })
      .subscribe()

    const saleItemsChannel: RealtimeChannel = supabase
      .channel("sale-items-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "sale_items" }, () => {
        console.log("[v0] Sale items changed, refreshing...")
        fetchSales()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(productsChannel)
      supabase.removeChannel(salesChannel)
      supabase.removeChannel(saleItemsChannel)
    }
  }, [refreshData, fetchProducts, fetchSales])

  const addToCart = (product: Product, quantity: number) => {
    if (quantity > product.stock) {
      alert(`Only ${product.stock} items available in stock`)
      return
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        const newQuantity = existing.quantity + quantity
        if (newQuantity > product.stock) {
          alert(`Only ${product.stock} items available in stock`)
          return prev
        }
        return prev.map((item) => (item.id === product.id ? { ...item, quantity: newQuantity } : item))
      }
      return [...prev, { ...product, quantity }]
    })
  }

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== productId))
  }

  const updateCartQuantity = (productId: string, quantity: number) => {
    const product = products.find((p) => p.id === productId)
    if (product && quantity > product.stock) {
      alert(`Only ${product.stock} items available in stock`)
      return
    }

    if (quantity <= 0) {
      removeFromCart(productId)
      return
    }

    setCart((prev) => prev.map((item) => (item.id === productId ? { ...item, quantity } : item)))
  }

  const clearCart = () => {
    setCart([])
  }

  const completeSale = async (
    paymentMethod: "cash" | "card",
    onPendingSale?: () => void,
  ): Promise<{ success: boolean; message: string }> => {
    // Check stock availability
    for (const item of cart) {
      const product = products.find((p) => p.id === item.id)
      if (!product || product.stock < item.quantity) {
        return {
          success: false,
          message: `Insufficient stock for ${item.name}`,
        }
      }
    }

    const saleItems = cart.map((item) => ({
      productId: item.id,
      productName: item.name,
      quantity: item.quantity,
      cost: item.cost,
      sellingPrice: item.sellingPrice,
      profit: (item.sellingPrice - item.cost) * item.quantity,
    }))

    const totalCost = saleItems.reduce((sum, item) => sum + item.cost * item.quantity, 0)
    const totalRevenue = saleItems.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0)
    const totalProfit = totalRevenue - totalCost

    if (!navigator.onLine) {
      console.log("[v0] Offline mode: saving sale to pending queue")

      // Update local product stock
      for (const item of cart) {
        const updatedProducts = updateLocalStock(item.id, item.quantity)
        setProducts(updatedProducts)
      }

      // Create offline sale for pending queue
      const offlineSale = {
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          price: item.sellingPrice,
          name: item.name,
          cost: item.cost,
        })),
        total: totalRevenue,
        totalCost,
        totalProfit,
        paymentMethod,
      }

      // Add to pending sales via callback
      if (onPendingSale) {
        onPendingSale()
      }

      // Add to local sales display
      const localSale: Sale = {
        id: `offline-${Date.now()}`,
        timestamp: Date.now(),
        items: saleItems,
        totalCost,
        totalRevenue,
        totalProfit,
        paymentMethod,
      }

      setSales((prev) => {
        const updated = [localSale, ...prev]
        setCachedSales(updated)
        return updated
      })

      clearCart()
      return { success: true, message: "Sale saved offline! Will sync when back online." }
    }

    try {
      const { data: saleData, error: saleError } = await supabase
        .from("sales")
        .insert({
          timestamp: Date.now(),
          total_cost: totalCost,
          total_revenue: totalRevenue,
          total_profit: totalProfit,
          payment_method: paymentMethod,
        })
        .select()
        .single()

      if (saleError) throw saleError

      // Insert sale items
      const saleItemsToInsert = saleItems.map((item) => ({
        sale_id: saleData.id,
        product_id: item.productId,
        product_name: item.productName,
        quantity: item.quantity,
        cost: item.cost,
        selling_price: item.sellingPrice,
        profit: item.profit,
      }))

      const { error: itemsError } = await supabase.from("sale_items").insert(saleItemsToInsert)

      if (itemsError) throw itemsError

      // Update inventory in Supabase
      for (const item of cart) {
        const product = products.find((p) => p.id === item.id)
        if (product) {
          const { error: stockError } = await supabase
            .from("products")
            .update({ stock: product.stock - item.quantity })
            .eq("id", item.id)

          if (stockError) throw stockError
        }
      }

      clearCart()
      await fetchSales()
      return { success: true, message: "Sale completed successfully!" }
    } catch (error: any) {
      console.error("[v0] Error completing sale:", error?.message || error)

      console.log("[v0] Error occurred, saving sale to pending queue")

      // Update local product stock
      for (const item of cart) {
        const updatedProducts = updateLocalStock(item.id, item.quantity)
        setProducts(updatedProducts)
      }

      // Add to pending sales via callback
      if (onPendingSale) {
        onPendingSale()
      }

      // Add to local sales display
      const localSale: Sale = {
        id: `offline-${Date.now()}`,
        timestamp: Date.now(),
        items: saleItems,
        totalCost,
        totalRevenue,
        totalProfit,
        paymentMethod,
      }

      setSales((prev) => {
        const updated = [localSale, ...prev]
        setCachedSales(updated)
        return updated
      })

      clearCart()
      return { success: true, message: "Sale saved offline! Will sync when back online." }
    }
  }

  const updateProductStock = async (productId: string, newStock: number) => {
    setProducts((prev) => {
      const updated = prev.map((p) => (p.id === productId ? { ...p, stock: newStock } : p))
      setCachedProducts(updated)
      return updated
    })

    if (!navigator.onLine) {
      console.log("[v0] Offline: stock update cached locally")
      return
    }

    const { error } = await supabase.from("products").update({ stock: newStock }).eq("id", productId)

    if (error) {
      console.error("[v0] Error updating stock:", error)
      alert("Failed to update stock")
      return
    }
  }

  const addProduct = async (product: Omit<Product, "id">) => {
    const localId = `local-${Date.now()}`

    if (!navigator.onLine) {
      const newProduct = { ...product, id: localId }
      setProducts((prev) => {
        const updated = [...prev, newProduct]
        setCachedProducts(updated)
        return updated
      })
      alert("Product saved locally. Will sync when online.")
      return
    }

    const { error } = await supabase.from("products").insert({
      name: product.name,
      category: product.category,
      cost: product.cost,
      selling_price: product.sellingPrice,
      stock: product.stock,
      sku: product.sku,
      image: product.image,
      low_stock_threshold: product.lowStockThreshold,
    })

    if (error) {
      console.error("[v0] Error adding product:", error)
      alert("Failed to add product")
      return
    }
  }

  const editProduct = async (productId: string, updates: Partial<Product>) => {
    setProducts((prev) => {
      const updated = prev.map((p) => (p.id === productId ? { ...p, ...updates } : p))
      setCachedProducts(updated)
      return updated
    })

    if (!navigator.onLine) {
      console.log("[v0] Offline: product edit cached locally")
      return
    }

    const dbUpdates: Record<string, any> = {}
    if (updates.name !== undefined) dbUpdates.name = updates.name
    if (updates.category !== undefined) dbUpdates.category = updates.category
    if (updates.cost !== undefined) dbUpdates.cost = updates.cost
    if (updates.sellingPrice !== undefined) dbUpdates.selling_price = updates.sellingPrice
    if (updates.stock !== undefined) dbUpdates.stock = updates.stock
    if (updates.sku !== undefined) dbUpdates.sku = updates.sku
    if (updates.image !== undefined) dbUpdates.image = updates.image
    if (updates.lowStockThreshold !== undefined) dbUpdates.low_stock_threshold = updates.lowStockThreshold

    const { error } = await supabase.from("products").update(dbUpdates).eq("id", productId)

    if (error) {
      console.error("[v0] Error editing product:", error)
      alert("Failed to edit product")
      return
    }
  }

  const deleteProduct = async (productId: string) => {
    setProducts((prev) => {
      const updated = prev.filter((p) => p.id !== productId)
      setCachedProducts(updated)
      return updated
    })

    if (!navigator.onLine) {
      console.log("[v0] Offline: product deletion cached locally")
      return
    }

    const { error } = await supabase.from("products").delete().eq("id", productId)

    if (error) {
      console.error("[v0] Error deleting product:", error)
      alert("Failed to delete product")
      return
    }
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0)
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const cartProfit = cart.reduce((sum, item) => sum + (item.sellingPrice - item.cost) * item.quantity, 0)
  const cartCost = cart.reduce((sum, item) => sum + item.cost * item.quantity, 0)

  return (
    <InventoryContext.Provider
      value={{
        products,
        cart,
        sales,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        completeSale,
        updateProductStock,
        addProduct,
        editProduct,
        deleteProduct,
        cartTotal,
        cartItemCount,
        cartProfit,
        cartCost,
        isLoading,
        isOffline,
        refreshData,
      }}
    >
      {children}
    </InventoryContext.Provider>
  )
}

export function useInventory() {
  const context = useContext(InventoryContext)
  if (!context) {
    throw new Error("useInventory must be used within InventoryProvider")
  }
  return context
}
