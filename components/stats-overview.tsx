"use client"

import { Card, CardContent } from "@/components/ui/card"
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, Banknote } from "lucide-react"
import { useInventory } from "@/contexts/inventory-context"
import { useMemo } from "react"

export function StatsOverview() {
  const { products, sales } = useInventory()

  const todayStats = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()

    const todaySales = sales.filter((sale) => sale.timestamp >= startOfToday)

    const totalRevenue = todaySales.reduce((sum, sale) => sum + sale.totalRevenue, 0)
    const totalProfit = todaySales.reduce((sum, sale) => sum + sale.totalProfit, 0)
    const totalTransactions = todaySales.length

    return { totalRevenue, totalProfit, totalTransactions }
  }, [sales])

  const totalItems = products.reduce((sum, p) => sum + p.stock, 0)
  const totalValue = products.reduce((sum, p) => sum + p.sellingPrice * p.stock, 0)
  const lowStockCount = products.filter((p) => p.stock <= p.lowStockThreshold).length

  const stats = [
    {
      title: "Today's Revenue",
      value: `$${todayStats.totalRevenue.toFixed(2)}`,
      change: `${todayStats.totalTransactions} transactions`,
      trend: "up" as const,
      icon: DollarSign,
    },
    {
      title: "Today's Profit",
      value: `$${todayStats.totalProfit.toFixed(2)}`,
      change:
        todayStats.totalRevenue > 0
          ? `${((todayStats.totalProfit / todayStats.totalRevenue) * 100).toFixed(1)}% margin`
          : "0% margin",
      trend: todayStats.totalProfit > 0 ? ("up" as const) : ("down" as const),
      icon: Banknote,
    },
    {
      title: "Inventory Items",
      value: totalItems.toString(),
      change: lowStockCount > 0 ? `${lowStockCount} low stock` : "All stocked",
      trend: lowStockCount > 0 ? ("down" as const) : ("up" as const),
      icon: Package,
    },
    {
      title: "Inventory Value",
      value: `$${totalValue.toFixed(0)}`,
      change: `${products.length} products`,
      trend: "up" as const,
      icon: ShoppingCart,
    },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <Card key={stat.title} className="bg-card border-border">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-semibold text-foreground">{stat.value}</p>
                </div>
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                {stat.trend === "up" ? (
                  <TrendingUp className="h-4 w-4 text-chart-3" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-destructive" />
                )}
                <span className={stat.trend === "up" ? "text-chart-3" : "text-destructive"}>{stat.change}</span>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
