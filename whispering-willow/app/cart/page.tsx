'use client'

import { Minus, Plus, Trash2 } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { formatPrice, getProductPrice } from '@/lib/products'
import { getCartItemKey, useCart } from '@/components/cart-provider'

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, catalogSyncError } = useCart()

  if (items.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-secondary/30 px-6">
        <BrandLogo className="mb-6" />
        <div className="rounded-2xl border border-border/70 bg-background p-8 text-center">
          <h1 className="font-serif text-4xl text-foreground">Your cart is empty</h1>
          <p className="mt-3 text-muted-foreground">Add a piece from the shop to see it here.</p>
          <a href="/#shop" className="mt-6 inline-block rounded-full bg-primary px-5 py-3 text-sm text-primary-foreground">Continue shopping</a>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-secondary/30 px-6 py-12 md:py-20">
      <BrandLogo className="mb-6" />
      <div className="mx-auto max-w-5xl">
        <a href="/#shop" className="text-sm text-primary">Continue shopping</a>
        <h1 className="mt-5 font-serif text-5xl text-foreground">Your cart</h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <section className="space-y-4">
            {catalogSyncError ? <p role="status" className="text-sm text-destructive">{catalogSyncError}</p> : null}
            {items.map((item) => (
              <article key={getCartItemKey(item)} className="flex gap-4 rounded-2xl border border-border/70 bg-background p-4">
                <img src={item.image || '/placeholder.svg'} alt={item.name} className="h-24 w-24 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-[0.16em] text-primary">{item.category}</p>
                  <h2 className="mt-1 font-serif text-2xl text-foreground">{item.name}</h2>
                  {item.isBestSeller ? <span className="mt-2 inline-flex rounded-full bg-primary px-3 py-1 text-[10px] font-medium uppercase tracking-wide text-primary-foreground">Best seller</span> : null}
                  {item.selectedSize ? <p className="mt-1 text-sm text-muted-foreground">Size {item.selectedSize}</p> : null}
                  {item.selectedColor ? <p className="mt-1 text-sm text-muted-foreground">Color {item.selectedColor}</p> : null}
                  <p className="mt-1 text-sm text-muted-foreground">{formatPrice(getProductPrice(item))} each</p>
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => updateQuantity(getCartItemKey(item), item.quantity - 1)} className="rounded-full border border-border p-2 text-foreground hover:bg-secondary"><Minus className="h-4 w-4" /></button>
                    <span className="min-w-6 text-center text-sm">{item.quantity}</span>
                    <button type="button" aria-label={`Increase ${item.name} quantity`} onClick={() => updateQuantity(getCartItemKey(item), item.quantity + 1)} className="rounded-full border border-border p-2 text-foreground hover:bg-secondary"><Plus className="h-4 w-4" /></button>
                    <button type="button" onClick={() => removeItem(getCartItemKey(item))} className="ml-2 inline-flex items-center gap-1 text-sm text-destructive hover:underline"><Trash2 className="h-4 w-4" />Remove</button>
                  </div>
                </div>
                <strong className="text-sm text-foreground">{formatPrice(getProductPrice(item) * item.quantity)}</strong>
              </article>
            ))}
          </section>
          <aside className="h-fit rounded-2xl border border-border/70 bg-background p-6">
            <h2 className="font-serif text-2xl text-foreground">Summary</h2>
            <div className="mt-5 flex justify-between border-t border-border pt-4 font-medium text-foreground"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <a href="/checkout" className="mt-6 block rounded-full bg-primary px-5 py-3 text-center text-sm text-primary-foreground">Proceed to checkout</a>
          </aside>
        </div>
      </div>
    </main>
  )
}