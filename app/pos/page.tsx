"use client"

import { useState } from "react"
import { AuthGuard } from "@/components/auth-guard"
import { DashboardHeader } from "@/components/dashboard-header"
import { useInventory } from "@/contexts/inventory-context"
import { useSync } from "@/contexts/sync-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  DollarSign,
  CreditCard,
  Banknote,
  TrendingUp,
  WifiOff,
  Cloud,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function POSPage() {
  const {
    products,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    completeSale,
    cartTotal,
    cartProfit,
    cartCost,
    isOffline,
  } = useInventory()
  const { isOnline, addPendingSale, pendingSales } = useSync()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("All")
  const [paymentAmount, setPaymentAmount] = useState<number>(0)
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card">("card")
  const [isProcessing, setIsProcessing] = useState(false)

  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))]

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "All" || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert("Cart is empty")
      return
    }
    setPaymentAmount(cartTotal)
    setIsCheckoutOpen(true)
  }

  const handleCompleteSale = async () => {
    if (paymentMethod === "cash" && paymentAmount < cartTotal) {
      alert("Insufficient payment amount")
      return
    }

    setIsProcessing(true)

    try {
      const result = await completeSale(paymentMethod, () => {
        addPendingSale({
          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            price: item.sellingPrice,
            name: item.name,
            cost: item.cost,
          })),
          total: cartTotal,
          totalCost: cartCost,
          totalProfit: cartProfit,
          paymentMethod,
        })
      })

      if (result.success) {
        alert(result.message)
        setIsCheckoutOpen(false)
        setPaymentAmount(0)
      } else {
        alert(result.message)
      }
    } catch (error) {
      console.error("[v0] Sale error:", error)
      alert("An error occurred while processing the sale")
    } finally {
      setIsProcessing(false)
    }
  }

  const change = paymentMethod === "cash" ? Math.max(0, paymentAmount - cartTotal) : 0

  return (
    <AuthGuard allowedRoles={["owner", "seller"]}>
      <div className="min-h-screen bg-background">
        <DashboardHeader />

        <main className="container mx-auto px-4 py-6">
          {(isOffline || !isOnline) && (
            <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center gap-3">
              <WifiOff className="h-5 w-5 text-amber-500" />
              <div className="flex-1">
                <p className="font-medium text-amber-500">Offline Mode</p>
                <p className="text-sm text-amber-500/80">
                  Sales will be saved locally and synced when you're back online.
                </p>
              </div>
              {pendingSales.length > 0 && (
                <Badge variant="outline" className="text-amber-500 border-amber-500">
                  {pendingSales.length} pending
                </Badge>
              )}
            </div>
          )}

          {isOnline && !isOffline && pendingSales.length > 0 && (
            <div className="mb-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center gap-3">
              <Cloud className="h-5 w-5 text-blue-500 animate-pulse" />
              <div className="flex-1">
                <p className="font-medium text-blue-500">Syncing...</p>
                <p className="text-sm text-blue-500/80">{pendingSales.length} sales waiting to sync.</p>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Point of Sale</h1>
                  <p className="text-muted-foreground">Select products to add to cart</p>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search products by name or SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 bg-card border-border text-foreground"
                  />
                </div>

                <div className="flex gap-2 flex-wrap">
                  {categories.map((category) => (
                    <Button
                      key={category}
                      variant={selectedCategory === category ? "default" : "outline"}
                      onClick={() => setSelectedCategory(category)}
                      className="border-border"
                    >
                      {category}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => {
                  const profit = product.sellingPrice - product.cost
                  return (
                    <Card
                      key={product.id}
                      className={`bg-card border-border cursor-pointer transition-all hover:border-primary ${
                        product.stock === 0 ? "opacity-50" : ""
                      }`}
                      onClick={() => product.stock > 0 && addToCart(product, 1)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-base text-foreground">{product.name}</CardTitle>
                          {product.stock <= product.lowStockThreshold && product.stock > 0 && (
                            <Badge variant="outline" className="text-yellow-500 border-yellow-500">
                              Low
                            </Badge>
                          )}
                          {product.stock === 0 && <Badge variant="destructive">Out</Badge>}
                        </div>
                        <CardDescription className="text-muted-foreground">{product.category}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-end justify-between">
                          <div>
                            <div className="text-2xl font-bold text-foreground">${product.sellingPrice.toFixed(2)}</div>
                            <div className="text-xs text-muted-foreground">Profit: ${profit.toFixed(2)}</div>
                            <div className="text-sm text-muted-foreground mt-1">Stock: {product.stock}</div>
                          </div>
                          <Button
                            size="icon"
                            disabled={product.stock === 0}
                            onClick={(e) => {
                              e.stopPropagation()
                              addToCart(product, 1)
                            }}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>

            <div className="lg:col-span-1">
              <Card className="bg-card border-border sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <ShoppingCart className="h-5 w-5" />
                    Current Sale
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    {cart.length} {cart.length === 1 ? "item" : "items"} in cart
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cart.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">Cart is empty</div>
                  ) : (
                    <>
                      <div className="space-y-3 max-h-[400px] overflow-y-auto">
                        {cart.map((item) => {
                          const itemProfit = (item.sellingPrice - item.cost) * item.quantity
                          return (
                            <div
                              key={item.id}
                              className="flex items-center gap-3 p-3 rounded-lg bg-muted/5 border border-border"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-foreground truncate">{item.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  ${item.sellingPrice.toFixed(2)} each
                                </div>
                                <div className="text-xs text-green-500">+${itemProfit.toFixed(2)} profit</div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8 border-border bg-transparent"
                                  onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <span className="w-8 text-center font-medium text-foreground">{item.quantity}</span>
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8 border-border bg-transparent"
                                  onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8"
                                  onClick={() => removeFromCart(item.id)}
                                >
                                  <Trash2 className="h-3 w-3 text-red-500" />
                                </Button>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <Separator className="bg-border" />

                      <div className="space-y-2">
                        {cart.map((item) => (
                          <div key={item.id} className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              {item.name} x{item.quantity}
                            </span>
                            <span className="text-foreground font-medium">
                              ${(item.sellingPrice * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <Separator className="bg-border" />

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Cost</span>
                          <span className="text-muted-foreground">${cartCost.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-green-500 flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            Profit
                          </span>
                          <span className="text-green-500 font-medium">${cartProfit.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold">
                          <span className="text-foreground">Total</span>
                          <span className="text-foreground">${cartTotal.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button variant="outline" className="flex-1 border-border bg-transparent" onClick={clearCart}>
                          Clear Cart
                        </Button>
                        <Button className="flex-1" onClick={handleCheckout}>
                          Checkout
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </main>

        <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-foreground">Complete Sale</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Select payment method and complete the transaction
              </DialogDescription>
            </DialogHeader>

            {(isOffline || !isOnline) && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center gap-2">
                <WifiOff className="h-4 w-4 text-amber-500" />
                <p className="text-sm text-amber-500">Sale will be saved offline and synced later.</p>
              </div>
            )}

            <div className="space-y-6 py-4">
              <div className="space-y-3">
                <div className="text-sm font-medium text-foreground">Payment Method</div>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant={paymentMethod === "card" ? "default" : "outline"}
                    className="h-20 flex-col gap-2 border-border"
                    onClick={() => setPaymentMethod("card")}
                  >
                    <CreditCard className="h-6 w-6" />
                    <span>Card</span>
                  </Button>
                  <Button
                    variant={paymentMethod === "cash" ? "default" : "outline"}
                    className="h-20 flex-col gap-2 border-border"
                    onClick={() => setPaymentMethod("cash")}
                  >
                    <Banknote className="h-6 w-6" />
                    <span>Cash</span>
                  </Button>
                </div>
              </div>

              <Separator className="bg-border" />

              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-green-500 flex items-center gap-1">
                      <TrendingUp className="h-4 w-4" />
                      Profit on this sale
                    </span>
                    <span className="text-lg font-bold text-green-500">${cartProfit.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex justify-between text-lg">
                  <span className="text-muted-foreground">Total Amount</span>
                  <span className="font-bold text-foreground">${cartTotal.toFixed(2)}</span>
                </div>

                {paymentMethod === "cash" && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Cash Received</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          type="number"
                          step="0.01"
                          value={paymentAmount || ""}
                          onChange={(e) => setPaymentAmount(Number.parseFloat(e.target.value) || 0)}
                          className="pl-9 bg-background border-border text-foreground"
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    {paymentAmount >= cartTotal && (
                      <div className="flex justify-between text-lg">
                        <span className="text-muted-foreground">Change</span>
                        <span className="font-bold text-green-500">${change.toFixed(2)}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsCheckoutOpen(false)}
                className="border-border"
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button onClick={handleCompleteSale} disabled={isProcessing}>
                {isProcessing ? "Processing..." : "Complete Sale"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  )
}
