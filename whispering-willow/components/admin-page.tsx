'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { AdminCategoryManager } from '@/components/admin-category-manager'
import type { StoreCategory } from '@/lib/categories'
import { getInventoryKey, getProductCategories, getProductInventoryKeys, PRODUCT_CATEGORIES, type Product } from '@/lib/products'
import { adminPasswordSessionKey, hasAdminAccess } from '@/lib/admin-browser'
import { brandCopy } from '@/lib/brand-copy'

const emptyForm = {
  name: '',
  category: '',
  price: '',
  discountedPrice: '',
  description: '',
  sizes: '',
  colors: '',
}

type ProductForm = typeof emptyForm
export function AdminPage() {
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [inventoryCounts, setInventoryCounts] = useState<Record<string, string>>({})
  const [inventoryEdited, setInventoryEdited] = useState(false)
  const [isBestSeller, setIsBestSeller] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [visibilityUpdatingId, setVisibilityUpdatingId] = useState<number | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const categoryOptions = Array.from(new Set([
    ...(categories.length ? categories.map((category) => category.name) : PRODUCT_CATEGORIES),
    ...(selectedProduct ? getProductCategories(selectedProduct) : []),
  ]))
  const enteredSizes = Array.from(new Set(form.sizes.split(',').map((size) => size.trim()).filter(Boolean)))
  const enteredColors = Array.from(new Set(form.colors.split(',').map((color) => color.trim()).filter(Boolean)))
  const inventorySizes: (string | undefined)[] = selectedCategories.some((category) => category.toLowerCase() === 'rings') && !enteredSizes.length
    ? ['6', '7', '8']
    : enteredSizes.length ? enteredSizes : [undefined]
  const inventoryOptions = inventorySizes.flatMap((size) => (enteredColors.length ? enteredColors : [undefined]).map((color) => ({
    key: getInventoryKey(size, color),
    size,
    color,
    label: [
      size ? `Size ${size}` : 'Product',
      color,
    ].filter(Boolean).join(' · '),
  })))
  const inventoryKeys = inventoryOptions.map((option) => option.key)
  const hasSavedInventoryKeys = selectedProduct
    ? inventoryKeys.every((key) => Object.prototype.hasOwnProperty.call(selectedProduct.inventory || {}, key))
    : false
  const shouldSaveInventory = !selectedProduct ||
    inventoryEdited ||
    !hasSavedInventoryKeys ||
    JSON.stringify(inventoryKeys) !== JSON.stringify(getProductInventoryKeys(selectedProduct))

  const handleCategoriesChange = (nextCategories: StoreCategory[], oldName?: string, newName?: string) => {
    setCategories(nextCategories)
    if (!oldName || oldName === newName) return

    const updateProductCategories = (product: Product): Product => {
      const updatedCategories = getProductCategories(product)
        .map((category) => category.toLowerCase() === oldName.toLowerCase() ? newName : category)
        .filter((category): category is string => Boolean(category))
      const uniqueCategories = Array.from(new Map(updatedCategories.map((category) => [category.toLowerCase(), category])).values())
      return {
        ...product,
        category: uniqueCategories[0] || product.category,
        categories: uniqueCategories,
      }
    }

    setProducts((current) => current.map(updateProductCategories))
    setSelectedProduct((current) => current ? updateProductCategories(current) : current)
    setSelectedCategories((current) => Array.from(new Set(current
      .map((category) => category.toLowerCase() === oldName.toLowerCase() ? newName : category)
      .filter((category): category is string => Boolean(category)))))
    setForm((current) => ({
      ...current,
      category: current.category.toLowerCase() === oldName.toLowerCase() ? newName || '' : current.category,
    }))
  }

  useEffect(() => {
    const sessionPassword = sessionStorage.getItem(adminPasswordSessionKey)

    void hasAdminAccess().then((authorized) => {
      if (!authorized) {
        window.location.replace('/')
        return
      }
      setPassword(sessionPassword || '')
      setIsAuthorized(true)
    }).catch(() => window.location.replace('/'))
  }, [])

  useEffect(() => {
    if (!isAuthorized) {
      return
    }

    fetch('/api/products')
      .then(async (productResponse) => {
        if (!productResponse.ok) throw new Error('Unable to load products.')
        return productResponse.json() as Promise<Product[]>
      })
      .then(setProducts)
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Unable to load admin data.'))
      .finally(() => setIsLoading(false))
  }, [isAuthorized])

  useEffect(() => {
    if (!isAuthorized) return

    fetch('/api/categories')
      .then(async (response) => {
        if (!response.ok) {
          const result = await response.json() as { error?: string }
          throw new Error(result.error || 'Unable to load categories.')
        }
        return response.json() as Promise<StoreCategory[]>
      })
      .then(setCategories)
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Unable to load categories.'))
  }, [isAuthorized])

  const handleFormChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleImageUpload = async (selectedFiles?: FileList | File) => {
    const files = selectedFiles instanceof File ? [selectedFiles] : Array.from(selectedFiles || [])
    if (!files.length) return

    if (files.some((file) => !file.type.startsWith('image/'))) {
      setMessage('Please choose image files.')
      return
    }

    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setMessage('Each image must be 5 MB or smaller.')
      return
    }

    setIsUploading(true)
    setMessage('')
    try {
      for (const file of files) {
        const body = new FormData()
        body.append('file', file)
        const response = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: { 'x-admin-password': password },
          body,
        })
        const result = (await response.json()) as { url?: string; error?: string }
        if (!response.ok || !result.url) {
          throw new Error(result.error || `Unable to upload ${file.name}.`)
        }
        const uploadedUrl = result.url
        setImageUrls((current) => [...current, uploadedUrl])
      }
      setMessage('Images uploaded. Save the product to keep them.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to upload images.')
    } finally {
      setIsUploading(false)
    }
  }

  const selectProduct = (product: Product) => {
    setSelectedProduct(product)
    setSelectedCategories(getProductCategories(product))
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      discountedPrice: product.discountedPrice == null ? '' : String(product.discountedPrice),
      description: product.description,
      sizes: product.sizes?.join(', ') || '',
      colors: product.colors?.join(', ') || '',
    })
    setImageUrls(product.images?.length ? product.images : [product.image || '/placeholder.svg'])
    setInventoryCounts(Object.fromEntries(Object.entries(product.inventory || {}).map(([size, quantity]) => [size, String(quantity)])))
    setInventoryEdited(false)
    setIsBestSeller(product.isBestSeller === true)
    setIsActive(product.isActive !== false)
    setMessage('')
  }

  const startNewProduct = () => {
    setSelectedProduct(null)
    setSelectedCategories([])
    setForm(emptyForm)
    setImageUrls([])
    setInventoryCounts({})
    setInventoryEdited(false)
    setIsBestSeller(false)
    setIsActive(true)
    setMessage('')
  }

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    setMessage('')

    const product = {
      ...form,
      name: form.name.trim(),
      category: selectedCategories[0] || form.category.trim(),
      categories: selectedCategories,
      price: Number(form.price) || 0,
      discountedPrice: form.discountedPrice === '' ? null : Number(form.discountedPrice),
      description: form.description.trim(),
      image: imageUrls[0] || '/placeholder.svg',
      images: imageUrls,
      ...(shouldSaveInventory ? {
        inventory: Object.fromEntries(inventoryOptions.map(({ key, size, color }) => {
          const colorIndex = color ? enteredColors.indexOf(color) : -1
          const legacyKey = getInventoryKey(size)
          const legacyValue = inventoryCounts[legacyKey]
          const defaultValue = selectedProduct
            ? color && colorIndex === 0 ? legacyValue ?? '0' : '0'
            : '1'
          return [key, Number(inventoryCounts[key] ?? defaultValue)]
        })),
      } : {}),
      isBestSeller,
      isActive,
      sizes: Array.from(new Set(form.sizes.split(',').map((size) => size.trim()).filter(Boolean))),
      colors: Array.from(new Set(form.colors.split(',').map((color) => color.trim()).filter(Boolean))),
    }

    if (product.inventory && Object.values(product.inventory).some((quantity) => !Number.isInteger(quantity) || quantity < 0)) {
      setMessage('Inventory quantities must be whole numbers of zero or more.')
      setIsSaving(false)
      return
    }

    if (!product.name || !product.categories.length || !product.description) {
      setMessage('Name, at least one category, and description are required.')
      setIsSaving(false)
      return
    }

    const response = await fetch('/api/products', {
      method: selectedProduct ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': password,
      },
      body: JSON.stringify(selectedProduct ? { ...product, id: selectedProduct.id } : product),
    })

    if (!response.ok) {
      const result = (await response.json()) as { error?: string }
      setMessage(result.error || 'Unable to save product.')
      setIsSaving(false)
      return
    }

    if (selectedProduct) {
      const updatedProduct = { ...selectedProduct, ...product, inventory: product.inventory ?? selectedProduct.inventory }
      setProducts((current) => current.map((item) => item.id === selectedProduct.id ? updatedProduct : item))
      setSelectedProduct(updatedProduct)
      setInventoryEdited(false)
      setMessage('Product updated.')
    } else {
      const refreshedProducts = await fetch('/api/products').then((result) => result.json() as Promise<Product[]>)
      setProducts(refreshedProducts)
      setForm(emptyForm)
      setImageUrls([])
      setInventoryCounts({})
      setInventoryEdited(false)
      setIsBestSeller(false)
      setIsActive(true)
      setMessage('Product added.')
    }

    setIsSaving(false)
  }

  const handleDelete = async (product: Product) => {
    if (!product.id || !window.confirm(`Remove ${product.name}?`)) {
      return
    }

    const response = await fetch('/api/products', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': password,
      },
      body: JSON.stringify({ id: product.id }),
    })

    if (!response.ok) {
      const result = (await response.json()) as { error?: string }
      setMessage(result.error || 'Unable to remove product.')
      return
    }

    setProducts((current) => current.filter((item) => item.id !== product.id))
    if (selectedProduct?.id === product.id) {
      startNewProduct()
    }
    setMessage('Product removed.')
  }

  const toggleProductVisibility = async (product: Product) => {
    if (product.id == null) return

    const nextIsActive = product.isActive === false
    setVisibilityUpdatingId(product.id)
    setMessage('')
    try {
      const response = await fetch('/api/products', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ id: product.id, isActive: nextIsActive }),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Unable to update product visibility.')

      const updatedProduct = { ...product, isActive: nextIsActive }
      setProducts((current) => current.map((item) => item.id === product.id ? updatedProduct : item))
      setSelectedProduct((current) => current && current.id === product.id ? { ...current, isActive: nextIsActive } : current)
      if (selectedProduct?.id === product.id) setIsActive(nextIsActive)
      setMessage(nextIsActive ? `${product.name} is now visible on the storefront.` : `${product.name} is hidden from the storefront.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update product visibility.')
    } finally {
      setVisibilityUpdatingId(null)
    }
  }

  if (!isAuthorized) {
    return null
  }

  return (
    <main className="min-h-screen bg-secondary/30 px-6 py-12 md:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-border/70 pb-8 md:flex-row md:items-end">
          <div>
            <a href="/" className="text-xs uppercase tracking-[0.24em] text-primary hover:text-foreground">
              Back to storefront
            </a>
            <p className="mt-4 text-xs uppercase tracking-[0.24em] text-primary">Admin</p>
            <h1 className="mt-2 font-serif text-5xl text-foreground md:text-6xl">Inventory</h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              {brandCopy('Keep the shared Whispering Willow catalog current.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/admin/orders" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Orders dashboard</a>
            <a href="/admin/reviews" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Store reviews</a>
            <a href="/admin/settings" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Store settings</a>
            <a href="/admin/contacts" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Contacts</a>
            <button type="button" onClick={startNewProduct} className="rounded-full bg-foreground px-5 py-3 text-sm text-background transition-opacity hover:opacity-85">Add new product</button>
          </div>
        </div>

        {message ? <p className="mb-6 text-sm text-primary">{message}</p> : null}

        <AdminCategoryManager categories={categories} products={products} onCategoriesChange={handleCategoriesChange} password={password} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-serif text-3xl text-foreground">All products</h2>
              <span className="text-sm text-muted-foreground">{products.length} items</span>
            </div>

            {isLoading ? <p className="text-muted-foreground">Loading products...</p> : null}
            {!isLoading && products.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background p-8 text-center text-muted-foreground">
                No products found.
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id ?? product.name}
                  className={`overflow-hidden rounded-2xl border bg-background transition-colors ${selectedProduct?.id === product.id ? 'border-primary' : 'border-border/70'}`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
                    <img src={product.image || '/placeholder.svg'} alt={product.name} className="h-full w-full object-cover" />
                    <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-wide ${product.isActive === false ? 'bg-background/90 text-muted-foreground' : 'bg-primary text-primary-foreground'}`}>
                      {product.isActive === false ? 'Hidden' : 'Visible'}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs uppercase tracking-[0.16em] text-primary">{getProductCategories(product).join(' · ')}</p>
                    <h3 className="mt-2 truncate font-serif text-xl text-foreground">{product.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {product.discountedPrice != null ? <><span className="line-through">{product.price}</span> <span>{product.discountedPrice}</span></> : product.price}
                    </p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleProductVisibility(product)}
                        disabled={product.id == null || visibilityUpdatingId === product.id}
                        aria-pressed={product.isActive !== false}
                        aria-label={`${product.isActive === false ? 'Show' : 'Hide'} ${product.name} on storefront`}
                        className="flex-1 rounded-full border border-border px-3 py-2 text-xs text-foreground transition-colors hover:border-primary disabled:opacity-60"
                      >
                        {visibilityUpdatingId === product.id ? 'Updating...' : product.isActive === false ? 'Show' : 'Hide'}
                      </button>
                      <button
                        type="button"
                        onClick={() => selectProduct(product)}
                        className="flex-1 rounded-full bg-primary px-3 py-2 text-xs text-primary-foreground transition-opacity hover:opacity-85"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        className="rounded-full border border-destructive/50 px-3 py-2 text-xs text-destructive transition-colors hover:bg-destructive/10"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

          </section>

          <aside className="h-fit rounded-2xl border border-border/70 bg-background p-5 lg:sticky lg:top-24">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-primary">{selectedProduct ? 'Editing' : 'New item'}</p>
                <h2 className="mt-1 font-serif text-2xl text-foreground">{selectedProduct?.name || 'Add product'}</h2>
              </div>
              {selectedProduct ? (
                <button type="button" onClick={startNewProduct} className="text-xs text-muted-foreground hover:text-foreground">
                  Clear
                </button>
              ) : null}
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input name="name" value={form.name} onChange={handleFormChange} placeholder="Product name" required className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              <fieldset className="rounded-xl border border-border bg-card p-3">
                <legend className="px-1 text-sm font-medium text-foreground">Categories (choose up to 2)</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {categoryOptions.map((category) => {
                    const checked = selectedCategories.some((selected) => selected.toLowerCase() === category.toLowerCase())
                    return (
                      <label key={category} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && selectedCategories.length >= 2}
                          onChange={(event) => {
                            const nextCategories = event.target.checked
                              ? [...selectedCategories, category]
                              : selectedCategories.filter((selected) => selected.toLowerCase() !== category.toLowerCase())
                            setSelectedCategories(nextCategories)
                            setForm((current) => ({ ...current, category: nextCategories[0] || '' }))
                          }}
                          className="accent-primary"
                        />
                        {category}
                      </label>
                    )
                  })}
                </div>
              </fieldset>
              <label className="block text-xs text-muted-foreground">
                Original price
                <input name="price" type="number" min="0" step="any" value={form.price} onChange={handleFormChange} placeholder="PKR" required className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              </label>
              <label className="block text-xs text-muted-foreground">
                Discounted price (optional)
                <input name="discountedPrice" type="number" min="0.01" step="any" value={form.discountedPrice} onChange={handleFormChange} placeholder="PKR" className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              </label>
              <input name="sizes" value={form.sizes} onChange={handleFormChange} placeholder="Sizes (comma-separated, optional)" className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              <label className="block text-xs text-muted-foreground">
                Available colors (comma-separated, optional)
                <input name="colors" value={form.colors} onChange={handleFormChange} placeholder="e.g. Silver, Gold, Rose Gold" className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
                <span className="mt-1 block">Customers must choose a color. Set stock separately for each color and size.</span>
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-card px-3 py-3 text-sm text-foreground">
                <span>
                  <span className="block font-medium">Display on storefront</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{isActive ? 'Customers can see and buy this item.' : 'Only visible in inventory until enabled.'}</span>
                </span>
                <span className="relative inline-flex shrink-0 items-center">
                  <input type="checkbox" role="switch" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="peer sr-only" />
                  <span aria-hidden="true" className="h-6 w-11 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
                  <span aria-hidden="true" className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-background transition-transform peer-checked:translate-x-5" />
                </span>
              </label>
              <fieldset className="rounded-xl border border-border bg-card p-3">
                <legend className="px-1 text-sm font-medium text-foreground">Inventory quantity</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {inventoryOptions.map(({ key, label, size, color }) => {
                    const legacyKey = getInventoryKey(size)
                    const colorIndex = color ? enteredColors.indexOf(color) : -1
                    const defaultValue = selectedProduct
                      ? color && colorIndex === 0
                        ? inventoryCounts[legacyKey] ?? '0'
                        : '0'
                      : '1'
                    return (
                    <label key={key} className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                      <span>{label}</span>
                      <input type="number" min="0" step="1" value={inventoryCounts[key] ?? defaultValue} onChange={(event) => {
                        setInventoryCounts((current) => ({ ...current, [key]: event.target.value }))
                        setInventoryEdited(true)
                      }} aria-label={`Inventory for ${label}`} className="w-24 rounded-xl border border-border bg-background px-3 py-2 text-right text-foreground outline-none" />
                    </label>
                  )})}
                </div>
              </fieldset>
              <label className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 text-sm text-foreground">
                <input type="checkbox" checked={isBestSeller} onChange={(event) => setIsBestSeller(event.target.checked)} className="h-4 w-4 accent-primary" />
                Mark as a best seller
              </label>
              <textarea name="description" value={form.description} onChange={handleFormChange} placeholder="Short description" rows={5} required className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  void handleImageUpload(event.dataTransfer.files)
                }}
                className="rounded-xl border border-dashed border-primary/50 bg-secondary/30 p-3"
              >
                <label className="flex cursor-pointer flex-col items-center gap-2 text-center text-sm text-muted-foreground">
                  <span>{isUploading ? 'Uploading images...' : 'Drag images here or choose files'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(event) => {
                      void handleImageUpload(event.target.files || undefined)
                      event.target.value = ''
                    }}
                    className="sr-only"
                    disabled={isUploading}
                  />
                  <span className="rounded-full border border-border px-3 py-1 text-xs text-foreground">Choose images</span>
                </label>
              </div>
              {imageUrls.length ? (
                <div className="grid grid-cols-3 gap-2">
                  {imageUrls.map((url, index) => (
                    <div key={`${url}-${index}`} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
                      <img src={url} alt={`Product image ${index + 1}`} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => {
                        const nextImages = imageUrls.filter((_, imageIndex) => imageIndex !== index)
                        setImageUrls(nextImages)
                      }} aria-label={`Remove image ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-background/90 p-1 text-foreground shadow hover:text-destructive">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
              <p className="text-xs text-muted-foreground">Add multiple product images. Each image can be up to 5 MB.</p>
              <button type="submit" disabled={isSaving || isUploading} className="w-full rounded-full bg-primary px-4 py-3 text-sm text-primary-foreground transition-opacity hover:opacity-85 disabled:cursor-wait disabled:opacity-60">
                {isSaving ? 'Saving...' : selectedProduct ? 'Save changes' : 'Add product'}
              </button>
            </form>
          </aside>
        </div>
      </div>
    </main>
  )
}
