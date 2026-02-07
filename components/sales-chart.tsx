"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useInventory } from "@/contexts/inventory-context"
import { useMemo } from "react"

export function SalesChart() {
  const { sales } = useInventory()

  const hourlyData = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()

    const data = []

    for (let hour = 0; hour <= 23; hour++) {
      const hourStart = startOfToday + hour * 60 * 60 * 1000
      const hourEnd = hourStart + 60 * 60 * 1000

      const hourSales = sales.filter((sale) => sale.timestamp >= hourStart && sale.timestamp < hourEnd)
      const revenue = hourSales.reduce((sum, sale) => sum + sale.totalRevenue, 0)

      data.push({
        time: `${hour.toString().padStart(2, "0")}:00`,
        sales: Number.parseFloat(revenue.toFixed(2)),
      })
    }

    return data
  }, [sales])

  const maxSales = Math.max(...hourlyData.map((d) => d.sales), 100)

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground">Sales Overview - Today</CardTitle>
        <CardDescription className="text-muted-foreground">
          Real-time sales performance throughout the day
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={hourlyData}>
            <defs>
              <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} interval={3} />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={(value) => (value >= 1000 ? `$${(value / 1000).toFixed(1)}k` : `$${value}`)}
              domain={[0, maxSales * 1.1]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                color: "hsl(var(--foreground))",
              }}
              formatter={(value: number) => [`$${value.toFixed(2)}`, "Sales"]}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#salesGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
