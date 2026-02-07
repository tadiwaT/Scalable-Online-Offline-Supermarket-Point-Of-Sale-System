"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Package } from "lucide-react"
import { useInventory } from "@/contexts/inventory-context"

export function TopProducts() {
  const { products } = useInventory()

  const topProducts = [...products].sort((a, b) => b.price * b.stock - a.price * a.stock).slice(0, 5)

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground">Top Products by Value</CardTitle>
        <CardDescription className="text-muted-foreground">Highest value items in inventory</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {topProducts.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No products available</div>
          ) : (
            topProducts.map((product, index) => (
              <div key={product.id} className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                  <span className="text-sm font-semibold text-primary">{index + 1}</span>
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium text-foreground leading-none">{product.name}</p>
                  <p className="text-xs text-muted-foreground">{product.stock} units in stock</p>
                </div>
                <div className="flex items-center gap-1 text-chart-3">
                  <Package className="h-3 w-3" />
                  <span className="text-sm font-semibold">${(product.price * product.stock).toFixed(2)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
