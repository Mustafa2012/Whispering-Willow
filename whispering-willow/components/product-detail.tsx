'use client'

import { Minus, Plus, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import Link from 'next/link'
import { formatPrice, getInventoryKey, getProductPrice, isProductOutOfStock, slugifyProductName, type Product } from '@/lib/products'
import { useCart } from '@/components/cart-provider'

type ProductDetailProps = {
  product: Product
  bestSellerProducts: Product[]
}

export function ProductDetail({ product, bestSellerProducts }: ProductDetailProps) {
  const { addItem } = useCart()
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const sizes = product.sizes || []
  const colors = product.colors || []
  const images = product.images?.length ? product.images : [product.image || '/placeholder.svg']
  const [selectedImage, setSelectedImage] = useState(images[0])
  const hasInventory = product.inventory !== undefined
  const allOutOfStock = isProductOutOfStock(product)
  const stockKey = getInventoryKey(selectedSize || undefined, selectedColor || undefined)
  const selectedStock = product.inventory?.[stockKey] ?? 0
  const hasSelectedOptions = (!sizes.length || Boolean(selectedSize)) && (!colors.length || Boolean(selectedColor))
  const selectedOutOfStock = hasInventory && (
    hasSelectedOptions ? selectedStock <= 0 : allOutOfStock
  )
  const availability = product.isActive === false
    ? 'Currently unavailable'
    : allOutOfStock
      ? 'Out of stock'
      : hasInventory ? selectedOutOfStock ? 'Out of stock' : 'In Stock' : 'In Stock'

  const handleAdd = () => {
    if (sizes.length && !selectedSize) return
    if (colors.length && !selectedColor) return
    if (product.isActive === false || selectedOutOfStock || (hasInventory && selectedStock < quantity)) return
    addItem(product, selectedSize || undefined, quantity, selectedColor || undefined)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2200)
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-5 py-6 sm:px-8 md:py-8">
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/#shop" className="hover:text-foreground">Shop</Link>
          <span aria-hidden="true">/</span>
          <Link href="/#shop" className="hover:text-foreground">{product.category}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid w-full min-w-0 grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)] lg:gap-14">
          <div className="w-full min-w-0">
            <div className="group relative mx-auto aspect-square w-[min(100%,40svh)] cursor-zoom-in overflow-hidden bg-secondary/30 sm:w-full">
              <img src={selectedImage} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 ease-out md:group-hover:scale-150" />
            </div>
            {images.length > 1 ? (
              <div className="mt-3 flex max-w-full gap-3 overflow-x-auto pb-2" aria-label="Product images">
                {images.map((image, index) => (
                  <button key={`${image}-${index}`} type="button" data-button-shape="square" onClick={() => setSelectedImage(image)} aria-label={`Show product image ${index + 1}`} aria-pressed={selectedImage === image} className={`h-20 w-20 shrink-0 overflow-hidden border-2 transition-colors ${selectedImage === image ? 'border-primary' : 'border-transparent hover:border-border'}`}>
                    <img src={image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <section className="w-full min-w-0 pb-10 lg:pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm uppercase tracking-[0.18em] text-primary">{product.category}</p>
            </div>
            <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">{product.name}</h1>
            <p className="mt-4 flex items-baseline gap-3 text-2xl text-foreground">
              {product.discountedPrice != null ? <span className="text-muted-foreground line-through">{formatPrice(product.price)}</span> : null}
              <span>{formatPrice(getProductPrice(product))}</span>
            </p>
            <p className="mt-7 flex items-center gap-2 text-sm text-muted-foreground">
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${product.isActive === false || selectedOutOfStock ? 'bg-destructive' : 'bg-emerald-500'}`} />
              {availability}
            </p>
            <p className="mt-8 break-words border-b border-border pb-8 text-base leading-relaxed text-muted-foreground">{product.description}</p>

            {colors.length ? (
              <fieldset className="mt-8">
                <legend className="mb-4 text-sm font-medium uppercase tracking-wide text-foreground">
                  Select color{selectedColor ? ` — ${selectedColor}` : ''}
                </legend>
                <div className="flex flex-wrap gap-3">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        setSelectedColor(color)
                        if (hasInventory) {
                          const colorStock = product.inventory?.[getInventoryKey(selectedSize || undefined, color)] ?? 0
                          setQuantity((value) => Math.min(value, Math.max(1, colorStock)))
                        }
                      }}
                      aria-pressed={selectedColor === color}
                      className={`min-h-12 border px-4 text-sm transition-colors ${selectedColor === color ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground hover:border-foreground'}`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : null}

            {sizes.length ? (
              <fieldset className="mt-8">
                <legend className="mb-4 text-sm font-medium uppercase tracking-wide text-foreground">Select size</legend>
                <div className="flex flex-wrap gap-3">
                  {sizes.map((size) => {
                    const sizeStockKeys = colors.length && !selectedColor
                      ? colors.map((color) => getInventoryKey(size, color))
                      : [getInventoryKey(size, selectedColor || undefined)]
                    const sizeOutOfStock = hasInventory && sizeStockKeys.every((key) => (product.inventory?.[key] ?? 0) <= 0)
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={sizeOutOfStock}
                        onClick={() => {
                          setSelectedSize(size)
                          if (hasInventory) {
                            const sizeStock = product.inventory?.[getInventoryKey(size, selectedColor || undefined)] ?? 0
                            setQuantity((value) => Math.min(value, Math.max(1, sizeStock)))
                          }
                        }}
                        aria-pressed={selectedSize === size}
                        className={`grid h-16 min-w-16 place-items-center border px-4 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${selectedSize === size ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground hover:border-foreground'}`}
                      >
                        {size}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : null}

            {product.isBestSeller ? (
              <span className="mt-8 inline-flex rounded-full bg-primary px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary-foreground">Best seller</span>
            ) : null}

            <div className="mt-8 flex h-14 w-fit items-stretch border border-border" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="grid w-14 place-items-center text-foreground hover:bg-secondary"><Minus className="h-4 w-4" /></button>
              <span className="grid w-14 place-items-center border-x border-border text-sm" aria-live="polite">{quantity}</span>
              <button type="button" aria-label="Increase quantity" disabled={hasInventory && quantity >= selectedStock} onClick={() => setQuantity((value) => Math.min(hasInventory ? selectedStock : 99, value + 1))} className="grid w-14 place-items-center text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>

            <button type="button" onClick={handleAdd} disabled={product.isActive === false || selectedOutOfStock || (hasInventory && selectedStock < quantity) || (sizes.length > 0 && !selectedSize) || (colors.length > 0 && !selectedColor)} className="mt-6 flex min-h-16 w-full items-center justify-center gap-3 bg-primary px-6 text-base uppercase tracking-[0.12em] text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
              <ShoppingBag className="h-5 w-5" />
              {selectedOutOfStock ? 'Out of stock' : added ? 'Added to cart' : 'Add to cart'}
            </button>
            {bestSellerProducts.length > 0 ? (
              <section aria-labelledby="best-sellers-heading" className="mt-8">
                <h2 id="best-sellers-heading" className="font-serif text-2xl text-foreground">Our Best Sellers</h2>
                <div className="hide-scrollbar mt-3 flex gap-3 overflow-x-auto pb-2">
                  {bestSellerProducts.map((bestSeller) => (
                    <Link
                      key={bestSeller.id ?? bestSeller.name}
                      href={`/products/${slugifyProductName(bestSeller.name)}`}
                      className="w-32 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-card transition-colors hover:border-primary sm:w-36"
                    >
                      <img src={bestSeller.image || '/placeholder.svg'} alt={bestSeller.name} className="aspect-square w-full object-cover" />
                      <div className="p-2">
                        <span className="block truncate font-serif text-sm text-foreground">{bestSeller.name}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{formatPrice(getProductPrice(bestSeller))}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
            {sizes.length && !selectedSize ? <p className="mt-2 text-sm text-muted-foreground">Choose a size to continue.</p> : null}
            {colors.length && !selectedColor ? <p className="mt-2 text-sm text-muted-foreground">Choose a color to continue.</p> : null}
            <p className="mt-5 bg-secondary/50 px-4 py-4 text-center text-sm text-muted-foreground">Cash on Delivery available — Pay when you receive your order</p>
          </section>
        </div>
      </div>

    </main>
  )
}