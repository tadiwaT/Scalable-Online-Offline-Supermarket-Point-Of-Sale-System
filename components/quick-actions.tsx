"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, FileText, Package, ShoppingCart } from "lucide-react"
import Link from "next/link"

export function QuickActions() {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-foreground">Quick Actions</CardTitle>
        <CardDescription className="text-muted-foreground">Frequently used operations</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/pos">
            <Button variant="default" className="h-auto w-full flex-col gap-2 p-4">
              <ShoppingCart className="h-5 w-5" />
              <span className="text-xs">New Sale</span>
            </Button>
          </Link>
          <Link href="/reports">
            <Button variant="outline" className="h-auto flex-col gap-2 p-4 border-border text-foreground bg-transparent">
              <FileText className="h-5 w-5" />
              <span className="text-xs">Sales Reports</span>
            </Button>
          </Link> 
          <Link href="/inventory">
            <Button
              variant="outline"
              className="h-auto w-full flex-col gap-2 p-4 border-border text-foreground bg-transparent"
            >
              <Package className="h-5 w-5" />
              <span className="text-xs">Manage Stock</span>
            </Button>
          </Link>
          <Link href="/pos">
            <Button
              variant="outline"
              className="h-auto w-full flex-col gap-2 p-4 border-border text-foreground bg-transparent"
            >
              <Plus className="h-5 w-5" />
              <span className="text-xs">View POS</span>
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
