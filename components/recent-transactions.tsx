"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useInventory } from "@/contexts/inventory-context"

export function RecentTransactions() {
  const { sales } = useInventory()

  const recentSales = sales
    .slice()
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5)

  const getTimeAgo = (timestamp: number) => {
    const now = Date.now()
    const diff = now - timestamp
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (days > 0) return `${days} day${days > 1 ? "s" : ""} ago`
    if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""} ago`
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`
    return "Just now"
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground">Recent Transactions</CardTitle>
        <CardDescription className="text-muted-foreground">Latest sales and order status</CardDescription>
      </CardHeader>
      <CardContent>
        {recentSales.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">No transactions yet</div>
        ) : (
          <div className="space-y-3">
            {recentSales.map((sale) => {
              const totalItems = sale.items.reduce((sum, item) => sum + item.quantity, 0)
              return (
                <div
                  key={sale.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-secondary border border-border hover:bg-secondary/80 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <span className="text-sm font-mono font-semibold text-primary">{sale.id.slice(-2)}</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground capitalize">{sale.paymentMethod} Payment</p>
                      <p className="text-sm text-muted-foreground">
                        {totalItems} items · {getTimeAgo(sale.timestamp)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold text-foreground">${sale.totalRevenue.toFixed(2)}</p>
                      <p className="text-xs text-green-500">+${sale.totalProfit.toFixed(2)} profit</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
