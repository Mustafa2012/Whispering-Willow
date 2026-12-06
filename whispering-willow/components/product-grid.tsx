 'use client'

import { ArrowLeft, ArrowRight, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { formatPrice, getProductPrice, isProductOutOfStock, PRODUCT_CATEGORIES, slugifyProductName, type Product } from '@/lib/products'
import type { StoreCategory } from '@/lib/categories'
import { useCart } from '@/components/cart-provider'

type ProductGridProps = {
  products: Product[]
  categories: StoreCategory[]
}

type ProductCardProps = {
  product: Product
  added: boolean
  onAdd: () => void
  widthClassName: string
}

function ProductCard({ product, added, onAdd, widthClassName }: ProductCardProps) {
  return (
    <article
      className={`group flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/70 bg-card text-left shadow-sm ${widthClassName}`}
    >
      <Link href={`/products/${slugifyProductName(product.name)}`} aria-label={`View ${product.name}`} className="relative aspect-[4/3] w-full overflow-hidden">
        <img
          src={product.image || '/placeholder.svg'}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {product.isBestSeller ? <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-[10px] font-medium uppercase tracking-wide text-primary-foreground">Best seller</span> : null}
        {product.discountedPrice != null && product.price > 0 && product.discountedPrice < product.price ? (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 text-[10px] font-medium uppercase tracking-wide text-accent-foreground">
            {Math.round((product.price - product.discountedPrice) / product.price * 100)}% off
          </span>
        ) : null}
        {isProductOutOfStock(product) ? <span className="absolute right-3 top-12 rounded-full bg-primary px-3 py-1 text-[10px] font-medium uppercase tracking-wide text-primary-foreground">Out of stock</span> : null}
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <span className="truncate text-[10px] uppercase tracking-[0.16em] text-primary sm:text-xs">
          {product.category}
        </span>
        <h4 className="mt-1.5 line-clamp-2 font-serif text-base leading-tight text-foreground sm:text-lg">
          <Link href={`/products/${slugifyProductName(product.name)}`} className="hover:text-primary">{product.name}</Link>
        </h4>
        <p className="mt-1.5 line-clamp-2 flex-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
          {product.description}
        </p>
        <div className="mt-3 flex flex-col items-start justify-between gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="flex flex-wrap items-baseline gap-x-2 font-serif text-sm text-foreground sm:text-base">
            {product.discountedPrice != null ? <span className="text-muted-foreground line-through">{formatPrice(product.price)}</span> : null}
            <span>{formatPrice(getProductPrice(product))}</span>
          </span>
          {isProductOutOfStock(product) ? (
            <span className="w-full rounded-full bg-muted px-2 py-1.5 text-center text-[10px] tracking-wide text-muted-foreground sm:w-auto sm:px-3 sm:text-xs">Out of stock</span>
          ) : product.sizes?.length || product.colors?.length ? (
            <Link href={`/products/${slugifyProductName(product.name)}`} className="w-full rounded-full bg-primary px-2 py-1.5 text-center text-[10px] tracking-wide text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto sm:px-3 sm:text-xs">Choose options</Link>
          ) : (
            <button type="button" onClick={onAdd} className={`relative w-full overflow-hidden rounded-full px-2 py-1.5 text-[10px] tracking-wide transition-colors sm:w-auto sm:px-3 sm:py-1.5 sm:text-xs ${added ? 'bg-card text-card-foreground' : 'bg-primary text-primary-foreground hover:opacity-90'}`}>
              <span className={added ? 'opacity-0' : 'opacity-100'}>Add to cart</span>
              {added ? <span className="absolute inset-0 flex items-center justify-center bg-card text-card-foreground">Added</span> : null}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ products, categories: storeCategories }: ProductGridProps) {
  const { addItem } = useCart()
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('newest')
  const [search, setSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [addedProductName, setAddedProductName] = useState<string | null>(null)
  const addedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const categories = [
    ...storeCategories.map((category) => category.name),
    ...PRODUCT_CATEGORIES.filter((item) => !storeCategories.some((category) => category.name === item) && products.some((product) => product.category === item)),
    ...Array.from(new Set(products.map((product) => product.category)))
      .filter((item) => !storeCategories.some((category) => category.name === item) && !PRODUCT_CATEGORIES.some((category) => category === item))
      .sort((left, right) => left.localeCompare(right)),
  ]

  useEffect(() => {
    const requestedCategory = new URLSearchParams(window.location.search).get('category')
    if (requestedCategory) setCategory(requestedCategory)
  }, [])

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesCategory = category === 'All' || product.category === category
      const searchTerm = search.trim().toLowerCase()
      const matchesSearch = !searchTerm || [product.name, product.category, product.description]
        .some((value) => value.toLowerCase().includes(searchTerm))
      return product.isActive !== false && matchesCategory && matchesSearch
    })

    return [...filtered].sort((left, right) => {
      if (sort === 'newest') {
        if (left.created_at && right.created_at) return Date.parse(right.created_at) - Date.parse(left.created_at)
        if (left.created_at) return -1
        if (right.created_at) return 1
        return products.indexOf(left) - products.indexOf(right)
      }
      if (sort === 'price-low') return getProductPrice(left) - getProductPrice(right)
      if (sort === 'price-high') return getProductPrice(right) - getProductPrice(left)
      if (sort === 'name') return left.name.localeCompare(right.name)
      return products.indexOf(left) - products.indexOf(right)
    })
  }, [category, products, search, sort])
  const bestSellers = products.filter((product) => product.isActive !== false && product.isBestSeller)

  const handleAddToCart = (product: Product) => {
    addItem(product)
    setAddedProductName(product.name)
    if (addedTimeout.current) clearTimeout(addedTimeout.current)
    addedTimeout.current = setTimeout(() => setAddedProductName(null), 2000)
  }

  return (
    <section id="shop" className="bg-secondary/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
        {bestSellers.length > 0 && !search.trim() ? (
          <section aria-labelledby="best-sellers-heading" className="mb-12">
            <div className="mb-5 flex items-center justify-between border-b border-border/70 pb-3">
              <h2 id="best-sellers-heading" className="font-serif text-3xl text-foreground">
                Best Sellers
              </h2>
              <span className="text-sm text-muted-foreground">{bestSellers.length} pieces</span>
            </div>
            <div className="hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 sm:gap-4">
              {bestSellers.map((product) => (
                <ProductCard
                  key={product.id ?? product.name}
                  product={product}
                  added={addedProductName === product.name}
                  onAdd={() => handleAddToCart(product)}
                  widthClassName="w-[calc((100%-0.75rem)/2)] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
                />
              ))}
            </div>
          </section>
        ) : null}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-border/70 py-3">
          <div className="flex min-w-0 items-center gap-4">
            <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className="inline-flex items-center gap-2 text-sm text-foreground hover:text-primary">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>
            <span className="text-sm text-muted-foreground">{filteredProducts.length} products</span>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <label className="flex min-w-0 items-center gap-2 rounded-full border border-border bg-background px-3">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Search products</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products"
                className="w-28 min-w-0 bg-transparent py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground sm:w-44"
              />
            </label>
            <label>
              <span className="sr-only">Sort products</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)} className="max-w-40 border-0 bg-transparent py-2 pl-2 pr-7 text-sm text-foreground outline-none focus:ring-0">
                <option value="newest">Newest</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name</option>
              </select>
            </label>
          </div>
        </div>

        <div className={`grid items-start gap-6 ${filtersOpen ? 'lg:grid-cols-[190px_minmax(0,1fr)]' : ''}`}>
          {filtersOpen ? (
            <aside className="border-b border-border/70 pb-4 lg:sticky lg:top-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
              <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-foreground">Category</h3>
              <div className="flex flex-wrap gap-x-4 gap-y-2 lg:flex-col lg:gap-1">
                {['All', ...categories].map((item) => (
                  <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`py-1 text-left text-sm transition-colors ${category === item ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                    {item}
                  </button>
                ))}
              </div>
            </aside>
          ) : null}

          <div className="min-w-0">
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background px-6 py-16 text-center">
                <ShoppingBag className="mx-auto h-8 w-8 text-primary" />
                <h3 className="mt-4 font-serif text-2xl text-foreground">No pieces found</h3>
                <p className="mt-2 text-sm text-muted-foreground">Try a different search or clear your filters.</p>
              </div>
            ) : (
              <div className="space-y-12">
                {categories.map((item) => {
                  const categoryProducts = filteredProducts.filter((product) => product.category === item)
                  if (categoryProducts.length === 0) return null

                  return (
                    <section key={item} aria-labelledby={`shop-category-${slugifyProductName(item)}`}>
                      <div className="mb-5 flex items-center justify-between border-b border-border/70 pb-3">
                        <h3 id={`shop-category-${slugifyProductName(item)}`} className="font-serif text-3xl text-foreground">
                          {item}
                        </h3>
                        <div className="flex items-center gap-2 sm:gap-4">
                          <span className="hidden text-sm text-muted-foreground sm:inline">{categoryProducts.length} pieces</span>
                          {category === 'All' ? (
                            <Link href={`/?category=${encodeURIComponent(item)}#shop-category-${slugifyProductName(item)}`} onClick={() => setCategory(item)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/85 sm:px-4 sm:text-sm">
                              View all
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          ) : (
                            <Link href="/" onClick={() => setCategory('All')} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary sm:px-4 sm:text-sm">
                              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                              Back to Home
                            </Link>
                          )}
                        </div>
                      </div>
                      <div className={category === 'All' ? 'hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 sm:gap-4' : 'grid grid-cols-2 justify-items-center gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 xl:gap-5'}>
                        {categoryProducts.map((product) => (
                          <ProductCard
                            key={product.id ?? product.name}
                            product={product}
                            added={addedProductName === product.name}
                            onAdd={() => handleAddToCart(product)}
                            widthClassName={category === 'All' ? 'w-[calc((100%-0.75rem)/2)] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]' : 'w-full'}
                          />
                        ))}
                      </div>
                    </section>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
