"use client"

import { AuthGuard } from "@/components/auth-guard"
import { DashboardHeader } from "@/components/dashboard-header"
import { StatsOverview } from "@/components/stats-overview"
import { SalesChart } from "@/components/sales-chart"
import { InventoryAlerts } from "@/components/inventory-alerts"
import { RecentTransactions } from "@/components/recent-transactions"
import { TopProducts } from "@/components/top-products"
import { QuickActions } from "@/components/quick-actions"

export default function Page() {
  return (
    <AuthGuard allowedRoles={["owner"]}>
      <div className="min-h-screen bg-background">
        <DashboardHeader />

        <main className="container mx-auto px-4 py-6 space-y-6">
          <StatsOverview />

          <div className="grid gap-6 lg:grid-cols-2">
            <SalesChart />
            <InventoryAlerts />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RecentTransactions />
            </div>
            <div className="space-y-6">
              <TopProducts />
              <QuickActions />
            </div>
          </div>
        </main>
      </div>
    </AuthGuard>
  )
}
