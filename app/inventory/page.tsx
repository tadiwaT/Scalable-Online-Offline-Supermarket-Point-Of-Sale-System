"use client"

import { useState } from "react"
import { AuthGuard } from "@/components/auth-guard"
import { DashboardHeader } from "@/components/dashboard-header"
import { useInventory } from "@/contexts/inventory-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Package, Plus, AlertTriangle, Pencil, Trash2 } from "lucide-react"

export default function InventoryPage() {
  const { products, updateProductStock, addProduct, deleteProduct, editProduct } = useInventory()
  const [searchTerm, setSearchTerm] = useState("")
  const [editingProduct, setEditingProduct] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    stock: 0,
    cost: 0,
    sellingPrice: 0,
  })
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "",
    cost: 0,
    sellingPrice: 0,
    stock: 0,
    sku: "",
    lowStockThreshold: 10,
  })

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const lowStockCount = products.filter((p) => p.stock <= p.lowStockThreshold).length
  const outOfStockCount = products.filter((p) => p.stock === 0).length
  const totalValue = products.reduce((sum, p) => sum + (p.sellingPrice || 0) * p.stock, 0)
  const totalCost = products.reduce((sum, p) => sum + (p.cost || 0) * p.stock, 0)

  const handleUpdateProduct = (productId: string) => {
    editProduct(productId, editForm)
    setEditingProduct(null)
  }

  const handleAddProduct = () => {
    if (newProduct.name && newProduct.sku && newProduct.sellingPrice > 0) {
      addProduct(newProduct)
      setNewProduct({
        name: "",
        category: "",
        cost: 0,
        sellingPrice: 0,
        stock: 0,
        sku: "",
        lowStockThreshold: 10,
      })
      setIsAddDialogOpen(false)
    }
  }

  return (
    <AuthGuard allowedRoles={["owner"]}>
      <div className="min-h-screen bg-background">
        <DashboardHeader />

        <main className="container mx-auto px-4 py-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Inventory Management</h1>
              <p className="text-muted-foreground">Manage your product stock and inventory levels</p>
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Product
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-foreground">Add New Product</DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Enter the details for the new product
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name" className="text-foreground">
                      Product Name
                    </Label>
                    <Input
                      id="name"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                      className="bg-background border-border text-foreground"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="sku" className="text-foreground">
                      SKU
                    </Label>
                    <Input
                      id="sku"
                      value={newProduct.sku}
                      onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                      className="bg-background border-border text-foreground"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="category" className="text-foreground">
                        Category
                      </Label>
                      <Input
                        id="category"
                        value={newProduct.category}
                        onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                        className="bg-background border-border text-foreground"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="stock" className="text-foreground">
                        Initial Stock
                      </Label>
                      <Input
                        id="stock"
                        type="number"
                        value={newProduct.stock || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, stock: Number.parseInt(e.target.value) || 0 })}
                        className="bg-background border-border text-foreground"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="cost" className="text-foreground">
                        Cost Price
                      </Label>
                      <Input
                        id="cost"
                        type="number"
                        step="0.01"
                        value={newProduct.cost || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, cost: Number.parseFloat(e.target.value) || 0 })}
                        className="bg-background border-border text-foreground"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="sellingPrice" className="text-foreground">
                        Selling Price
                      </Label>
                      <Input
                        id="sellingPrice"
                        type="number"
                        step="0.01"
                        value={newProduct.sellingPrice || ""}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, sellingPrice: Number.parseFloat(e.target.value) || 0 })
                        }
                        className="bg-background border-border text-foreground"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="threshold" className="text-foreground">
                      Low Stock Alert Threshold
                    </Label>
                    <Input
                      id="threshold"
                      type="number"
                      value={newProduct.lowStockThreshold || ""}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, lowStockThreshold: Number.parseInt(e.target.value) || 10 })
                      }
                      className="bg-background border-border text-foreground"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="border-border">
                    Cancel
                  </Button>
                  <Button onClick={handleAddProduct}>Add Product</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Products</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{products.length}</div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Inventory Value</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">${totalValue.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Cost: ${totalCost.toFixed(2)}</p>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock Items</CardTitle>
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-500">{lowStockCount}</div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Out of Stock</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-500">{outOfStockCount}</div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card border-border">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-foreground">Product Inventory</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    View and manage all products in your inventory
                  </CardDescription>
                </div>
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm bg-background border-border text-foreground"
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-muted/5">
                    <TableHead className="text-muted-foreground">SKU</TableHead>
                    <TableHead className="text-muted-foreground">Product</TableHead>
                    <TableHead className="text-muted-foreground">Category</TableHead>
                    <TableHead className="text-muted-foreground">Cost</TableHead>
                    <TableHead className="text-muted-foreground">Selling Price</TableHead>
                    <TableHead className="text-muted-foreground">Profit %</TableHead>
                    <TableHead className="text-muted-foreground">Stock</TableHead>
                    <TableHead className="text-muted-foreground">Status</TableHead>
                    <TableHead className="text-muted-foreground text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((product) => {
                    const cost = product.cost || 0
                    const sellingPrice = product.sellingPrice || 0
                    const profitMargin =
                      sellingPrice > 0 ? (((sellingPrice - cost) / sellingPrice) * 100).toFixed(1) : "0.0"

                    return (
                      <TableRow key={product.id} className="border-border hover:bg-muted/5">
                        <TableCell className="font-mono text-sm text-muted-foreground">{product.sku}</TableCell>
                        <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                        <TableCell className="text-foreground">{product.category}</TableCell>
                        <TableCell className="text-foreground">
                          {editingProduct === product.id ? (
                            <Input
                              type="number"
                              step="0.01"
                              value={editForm.cost}
                              onChange={(e) =>
                                setEditForm({ ...editForm, cost: Number.parseFloat(e.target.value) || 0 })
                              }
                              className="w-20 bg-background border-border text-foreground"
                            />
                          ) : (
                            `$${cost.toFixed(2)}`
                          )}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {editingProduct === product.id ? (
                            <Input
                              type="number"
                              step="0.01"
                              value={editForm.sellingPrice}
                              onChange={(e) =>
                                setEditForm({ ...editForm, sellingPrice: Number.parseFloat(e.target.value) || 0 })
                              }
                              className="w-20 bg-background border-border text-foreground"
                            />
                          ) : (
                            `$${sellingPrice.toFixed(2)}`
                          )}
                        </TableCell>
                        <TableCell className="text-foreground">
                          <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                            {profitMargin}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-foreground">
                          {editingProduct === product.id ? (
                            <Input
                              type="number"
                              value={editForm.stock}
                              onChange={(e) =>
                                setEditForm({ ...editForm, stock: Number.parseInt(e.target.value) || 0 })
                              }
                              className="w-20 bg-background border-border text-foreground"
                            />
                          ) : (
                            product.stock
                          )}
                        </TableCell>
                        <TableCell>
                          {product.stock === 0 ? (
                            <Badge variant="destructive">Out of Stock</Badge>
                          ) : product.stock <= product.lowStockThreshold ? (
                            <Badge className="bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30">Low Stock</Badge>
                          ) : (
                            <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30">In Stock</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {editingProduct === product.id ? (
                            <div className="flex items-center justify-end gap-2">
                              <Button size="sm" onClick={() => handleUpdateProduct(product.id)}>
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingProduct(null)
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingProduct(product.id)
                                  setEditForm({
                                    stock: product.stock,
                                    cost: product.cost,
                                    sellingPrice: product.sellingPrice,
                                  })
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete ${product.name}?`)) {
                                    deleteProduct(product.id)
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      </div>
    </AuthGuard>
  )
}
