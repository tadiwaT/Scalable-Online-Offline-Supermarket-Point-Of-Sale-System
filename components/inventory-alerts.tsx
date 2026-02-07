"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, TrendingDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useInventory } from "@/contexts/inventory-context"
import Link from "next/link"

export function InventoryAlerts() {
  const { products } = useInventory()

  const lowStockProducts = products
    .filter((p) => p.stock <= p.lowStockThreshold)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 4)

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground">Inventory Alerts</CardTitle>
        <CardDescription className="text-muted-foreground">Items requiring attention or restocking</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {lowStockProducts.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">All items are well stocked</div>
          ) : (
            lowStockProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-3 rounded-lg bg-secondary border border-border"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                      product.stock === 0 ? "bg-destructive/10" : "bg-chart-4/10"
                    }`}
                  >
                    {product.stock === 0 ? (
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                    ) : (
                      <TrendingDown className="h-5 w-5 text-chart-4" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{product.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {product.stock} units left · Threshold: {product.lowStockThreshold}
                    </p>
                  </div>
                </div>
                <Link href="/inventory">
                  <Button size="sm" variant="outline" className="border-border text-foreground bg-transparent">
                    Manage
                  </Button>
                </Link>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
