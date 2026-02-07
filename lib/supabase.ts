import { createBrowserClient } from "@supabase/ssr"

// Types for database tables
export interface DbProduct {
  id: string
  name: string
  category: string
  cost: number
  selling_price: number
  stock: number
  sku: string
  image: string | null
  low_stock_threshold: number
  created_at: string
  updated_at: string
}

export interface DbSale {
  id: string
  timestamp: number
  total_cost: number
  total_revenue: number
  total_profit: number
  payment_method: "cash" | "card"
  created_by: string | null
  created_at: string
}

export interface DbSaleItem {
  id: string
  sale_id: string
  product_id: string
  product_name: string
  quantity: number
  cost: number
  selling_price: number
  profit: number
}

export interface DbUser {
  id: string
  username: string
  password_hash: string
  role: "owner" | "seller"
  display_name: string
  created_at: string
}

function createSupabaseClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

// Singleton instance
let _supabase: ReturnType<typeof createBrowserClient> | null = null

export const supabase = (() => {
  if (!_supabase) {
    _supabase = createSupabaseClient()
  }
  return _supabase
})()

// Also export the getter function for backwards compatibility
export function getSupabaseClient() {
  if (!_supabase) {
    _supabase = createSupabaseClient()
  }
  return _supabase
}
