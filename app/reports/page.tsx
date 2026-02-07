"use client"

import { useState, useMemo } from "react"
import { AuthGuard } from "@/components/auth-guard"
import { DashboardHeader } from "@/components/dashboard-header"
import { useInventory } from "@/contexts/inventory-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { DollarSign, TrendingUp, ShoppingCart, Package, Calendar } from "lucide-react"

export default function ReportsPage() {
  const { sales } = useInventory()
  const [selectedPeriod, setSelectedPeriod] = useState<"daily" | "weekly" | "monthly">("daily")

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).getTime()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime()

  // Filter sales by period
  const dailySales = useMemo(() => sales.filter((sale) => sale.timestamp >= startOfToday), [sales])

  const weeklySales = useMemo(() => sales.filter((sale) => sale.timestamp >= startOfWeek), [sales])

  const monthlySales = useMemo(() => sales.filter((sale) => sale.timestamp >= startOfMonth), [sales])

  // Calculate stats for each period
  const calculateStats = (salesData: typeof sales) => {
    const totalRevenue = salesData.reduce((sum, sale) => sum + sale.totalRevenue, 0)
    const totalCost = salesData.reduce((sum, sale) => sum + sale.totalCost, 0)
    const totalProfit = salesData.reduce((sum, sale) => sum + sale.totalProfit, 0)
    const totalTransactions = salesData.length
    const totalItems = salesData.reduce((sum, sale) => sale.items.reduce((s, item) => s + item.quantity, 0), 0)
    const avgSale = totalTransactions > 0 ? totalRevenue / totalTransactions : 0

    return { totalRevenue, totalCost, totalProfit, totalTransactions, totalItems, avgSale }
  }

  const dailyStats = calculateStats(dailySales)
  const weeklyStats = calculateStats(weeklySales)
  const monthlyStats = calculateStats(monthlySales)

  // Get current stats based on selected period
  const currentStats =
    selectedPeriod === "daily" ? dailyStats : selectedPeriod === "weekly" ? weeklyStats : monthlyStats
  const currentSales =
    selectedPeriod === "daily" ? dailySales : selectedPeriod === "weekly" ? weeklySales : monthlySales

  // Chart data for daily breakdown (last 7 days)
  const last7DaysData = useMemo(() => {
    const data = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const dayStart = date.getTime()
      const dayEnd = dayStart + 24 * 60 * 60 * 1000

      const daySales = sales.filter((sale) => sale.timestamp >= dayStart && sale.timestamp < dayEnd)
      const revenue = daySales.reduce((sum, sale) => sum + sale.totalRevenue, 0)
      const profit = daySales.reduce((sum, sale) => sum + sale.totalProfit, 0)
      const transactions = daySales.length

      data.push({
        date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        revenue: Number.parseFloat(revenue.toFixed(2)),
        profit: Number.parseFloat(profit.toFixed(2)),
        transactions,
      })
    }
    return data
  }, [sales])

  // Top products by revenue
  const topProducts = useMemo(() => {
    const productMap = new Map<string, { name: string; revenue: number; quantity: number; profit: number }>()

    currentSales.forEach((sale) => {
      sale.items.forEach((item) => {
        const existing = productMap.get(item.productId)
        if (existing) {
          existing.revenue += item.sellingPrice * item.quantity
          existing.quantity += item.quantity
          existing.profit += item.profit
        } else {
          productMap.set(item.productId, {
            name: item.productName,
            revenue: item.sellingPrice * item.quantity,
            quantity: item.quantity,
            profit: item.profit,
          })
        }
      })
    })

    return Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
  }, [currentSales])

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const cash = currentSales.filter((s) => s.paymentMethod === "cash")
    const card = currentSales.filter((s) => s.paymentMethod === "card")

    return [
      {
        method: "Cash",
        transactions: cash.length,
        revenue: cash.reduce((sum, s) => sum + s.totalRevenue, 0),
      },
      {
        method: "Card",
        transactions: card.length,
        revenue: card.reduce((sum, s) => sum + s.totalRevenue, 0),
      },
    ]
  }, [currentSales])

  return (
    <AuthGuard allowedRoles={["owner"]}>
      <div className="min-h-screen bg-background">
        <DashboardHeader />

        <main className="container mx-auto px-4 py-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Sales Reports</h1>
              <p className="text-muted-foreground">View detailed sales analytics and insights</p>
            </div>
          </div>

          <Tabs value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as typeof selectedPeriod)}>
            <TabsList className="bg-muted/20">
              <TabsTrigger value="daily" className="data-[state=active]:bg-background">
                <Calendar className="h-4 w-4 mr-2" />
                Today
              </TabsTrigger>
              <TabsTrigger value="weekly" className="data-[state=active]:bg-background">
                This Week
              </TabsTrigger>
              <TabsTrigger value="monthly" className="data-[state=active]:bg-background">
                This Month
              </TabsTrigger>
            </TabsList>

            <TabsContent value={selectedPeriod} className="space-y-6 mt-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-card border-border">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-blue-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-foreground">${currentStats.totalRevenue.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground mt-1">Cost: ${currentStats.totalCost.toFixed(2)}</p>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Profit</CardTitle>
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-500">${currentStats.totalProfit.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Margin:{" "}
                      {currentStats.totalRevenue > 0
                        ? ((currentStats.totalProfit / currentStats.totalRevenue) * 100).toFixed(1)
                        : 0}
                      %
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Transactions</CardTitle>
                    <ShoppingCart className="h-4 w-4 text-purple-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-foreground">{currentStats.totalTransactions}</div>
                    <p className="text-xs text-muted-foreground mt-1">Avg: ${currentStats.avgSale.toFixed(2)}</p>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Items Sold</CardTitle>
                    <Package className="h-4 w-4 text-orange-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-foreground">{currentStats.totalItems}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Per transaction:{" "}
                      {currentStats.totalTransactions > 0
                        ? (currentStats.totalItems / currentStats.totalTransactions).toFixed(1)
                        : 0}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-foreground">Sales Trend (Last 7 Days)</CardTitle>
                    <CardDescription className="text-muted-foreground">Revenue and profit overview</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={last7DaysData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" />
                        <YAxis stroke="hsl(var(--muted-foreground))" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="revenue"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2}
                          name="Revenue"
                        />
                        <Line
                          type="monotone"
                          dataKey="profit"
                          stroke="hsl(142 76% 36%)"
                          strokeWidth={2}
                          name="Profit"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-foreground">Payment Methods</CardTitle>
                    <CardDescription className="text-muted-foreground">Transaction breakdown</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={paymentBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="method" stroke="hsl(var(--muted-foreground))" />
                        <YAxis stroke="hsl(var(--muted-foreground))" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                        />
                        <Legend />
                        <Bar dataKey="transactions" fill="hsl(var(--primary))" name="Transactions" />
                        <Bar dataKey="revenue" fill="hsl(142 76% 36%)" name="Revenue ($)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Top Selling Products</CardTitle>
                  <CardDescription className="text-muted-foreground">Best performers for this period</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-muted/5">
                        <TableHead className="text-muted-foreground">Rank</TableHead>
                        <TableHead className="text-muted-foreground">Product</TableHead>
                        <TableHead className="text-muted-foreground">Quantity Sold</TableHead>
                        <TableHead className="text-muted-foreground">Revenue</TableHead>
                        <TableHead className="text-muted-foreground">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topProducts.map((product, index) => (
                        <TableRow key={product.name} className="border-border hover:bg-muted/5">
                          <TableCell className="text-foreground font-medium">{index + 1}</TableCell>
                          <TableCell className="text-foreground">{product.name}</TableCell>
                          <TableCell className="text-foreground">{product.quantity}</TableCell>
                          <TableCell className="text-foreground">${product.revenue.toFixed(2)}</TableCell>
                          <TableCell className="text-green-500 font-medium">${product.profit.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                      {topProducts.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            No sales data for this period
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Recent Transactions</CardTitle>
                  <CardDescription className="text-muted-foreground">Latest sales activity</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-muted/5">
                        <TableHead className="text-muted-foreground">Time</TableHead>
                        <TableHead className="text-muted-foreground">Items</TableHead>
                        <TableHead className="text-muted-foreground">Payment</TableHead>
                        <TableHead className="text-muted-foreground">Revenue</TableHead>
                        <TableHead className="text-muted-foreground">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentSales
                        .slice()
                        .reverse()
                        .slice(0, 10)
                        .map((sale) => (
                          <TableRow key={sale.id} className="border-border hover:bg-muted/5">
                            <TableCell className="text-foreground">
                              {new Date(sale.timestamp).toLocaleTimeString("en-US", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </TableCell>
                            <TableCell className="text-foreground">
                              {sale.items.reduce((sum, item) => sum + item.quantity, 0)} items
                            </TableCell>
                            <TableCell className="text-foreground capitalize">{sale.paymentMethod}</TableCell>
                            <TableCell className="text-foreground">${sale.totalRevenue.toFixed(2)}</TableCell>
                            <TableCell className="text-green-500 font-medium">${sale.totalProfit.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      {currentSales.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            No transactions for this period
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </AuthGuard>
  )
}
