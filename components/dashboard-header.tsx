"use client"

import { Bell, Search, User, ShoppingCart, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useInventory } from "@/contexts/inventory-context"
import { useAuth } from "@/contexts/auth-context"
import { OfflineIndicator } from "@/components/offline-indicator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function DashboardHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { cartItemCount } = useInventory()
  const { user, logout } = useAuth()

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <header className="border-b border-border bg-card">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href={user?.role === "seller" ? "/pos" : "/"} className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary" />
              <span className="text-xl font-semibold text-foreground">SuperMart POS</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {user?.role === "owner" && (
                <>
                  <Link href="/">
                    <Button variant="ghost" className={pathname === "/" ? "text-foreground" : "text-muted-foreground"}>
                      Overview
                    </Button>
                  </Link>
                  <Link href="/pos">
                    <Button
                      variant="ghost"
                      className={pathname === "/pos" ? "text-foreground" : "text-muted-foreground"}
                    >
                      POS / Cart
                    </Button>
                  </Link>
                  <Link href="/inventory">
                    <Button
                      variant="ghost"
                      className={pathname === "/inventory" ? "text-foreground" : "text-muted-foreground"}
                    >
                      Inventory
                    </Button>
                  </Link>
                  <Link href="/reports">
                    <Button
                      variant="ghost"
                      className={pathname === "/reports" ? "text-foreground" : "text-muted-foreground"}
                    >
                      Reports
                    </Button>
                  </Link>
                </>
              )}
              {user?.role === "seller" && (
                <Link href="/pos">
                  <Button variant="ghost" className={pathname === "/pos" ? "text-foreground" : "text-muted-foreground"}>
                    POS / Cart
                  </Button>
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search products, transactions..."
                className="w-[300px] pl-9 bg-background border-border text-foreground"
              />
            </div>

            <OfflineIndicator />

            <Link href="/pos">
              <Button variant="ghost" size="icon" className="relative text-foreground">
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {cartItemCount}
                  </span>
                )}
              </Button>
            </Link>

            <Button variant="ghost" size="icon" className="relative text-foreground">
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-foreground">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-card border-border">
                <DropdownMenuLabel className="text-foreground">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user?.displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground capitalize">{user?.role}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem className="text-foreground">Profile</DropdownMenuItem>
                <DropdownMenuItem className="text-foreground">Settings</DropdownMenuItem>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem onClick={handleLogout} className="text-red-500 focus:text-red-500">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  )
}
