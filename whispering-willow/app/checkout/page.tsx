'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BrandLogo } from '@/components/brand-logo'
import { formatPrice, getProductPrice } from '@/lib/products'
import { useCart } from '@/components/cart-provider'
import { getCustomerAuthHeaders } from '@/lib/customer-browser'
import { calculateOrderTotal, ORDER_DISCOUNT } from '@/lib/order-pricing'
import { saveGuestOrderReference } from '@/lib/guest-orders'
import {
  calculateShippingCharge,
  DEFAULT_SHIPPING_SETTINGS,
  type ShippingSettings,
} from '@/lib/shipping-settings'
import { brandCopy } from '@/lib/brand-copy'

export default function CheckoutPage() {
  const router = useRouter()
  const { items, subtotal, clearCart, refreshCart } = useCart()
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer'>('cod')
  const [giftPackaging, setGiftPackaging] = useState(false)
  const [includeGiftNote, setIncludeGiftNote] = useState(false)
  const [giftNote, setGiftNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [proofUrl, setProofUrl] = useState('')
  const [message, setMessage] = useState('')
  const [customerEmail, setCustomerEmail] = useState<string | null>(null)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [discountCode, setDiscountCode] = useState('')
  const [appliedDiscount, setAppliedDiscount] = useState(0)
  const [discountMessage, setDiscountMessage] = useState('')
  const [shippingSettings, setShippingSettings] = useState<ShippingSettings>(DEFAULT_SHIPPING_SETTINGS)
  const [isLoadingShippingSettings, setIsLoadingShippingSettings] = useState(true)
  const [shippingSettingsError, setShippingSettingsError] = useState('')

  const deliveryCharge = calculateShippingCharge(subtotal, shippingSettings)

  useEffect(() => {
    getCustomerAuthHeaders().then((headers) => fetch('/api/auth/me', { headers })).then((response) => response.json()).then((result: { authenticated: boolean; email?: string }) => {
      setCustomerEmail(result.authenticated ? result.email || null : null)
    }).finally(() => setIsCheckingAuth(false))
  }, [])

  useEffect(() => {
    fetch('/api/shipping-settings')
      .then(async (response) => {
        const result = await response.json() as ShippingSettings | { error?: string }
        if (!response.ok) {
          throw new Error((result as { error?: string }).error || 'Unable to load shipping settings.')
        }
        setShippingSettings(result as ShippingSettings)
      })
      .catch((error: unknown) => {
        setShippingSettingsError(error instanceof Error ? error.message : 'Unable to load shipping settings.')
      })
      .finally(() => setIsLoadingShippingSettings(false))
  }, [])

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (shippingSettingsError || isLoadingShippingSettings) {
      setMessage(shippingSettingsError || 'Shipping settings are still loading.')
      return
    }
    setIsSubmitting(true)
    setMessage('')
    const form = new FormData(event.currentTarget)
    const authHeaders = await getCustomerAuthHeaders()
    const response = await fetch('/api/orders', {
      method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: form.get('customerName'), email: form.get('email'), phone: form.get('phone'), address: form.get('address'), notes: form.get('notes'), paymentMethod,
        transactionReference: form.get('transactionReference'), proofUrl, items: items.map((item) => ({ name: item.name, quantity: item.quantity, selectedSize: item.selectedSize, selectedColor: item.selectedColor })),
        giftPackaging,
        includeGiftNote,
        giftNote,
        discountCode: discountCode || undefined,
      }),
    })
    const result = await response.json() as { orderNumber?: string | number; guestTrackingToken?: string; error?: string }
    if (!response.ok) {
      await refreshCart()
      setMessage(result.error || 'Unable to place order.')
      setIsSubmitting(false)
      return
    }
    const trackingSaved = customerEmail || Boolean(
      result.orderNumber &&
      result.guestTrackingToken &&
      saveGuestOrderReference({ orderNumber: String(result.orderNumber), trackingToken: result.guestTrackingToken }),
    )
    clearCart()
    router.push(`/checkout/success?order=${result.orderNumber}${customerEmail ? '' : `&guest=1&trackingSaved=${trackingSaved ? '1' : '0'}`}`)
  }

  async function uploadProof(file?: File) {
    if (!file) return
    setIsUploading(true)
    const body = new FormData()
    body.append('file', file)
    const response = await fetch('/api/orders/upload', { method: 'POST', body })
    const result = await response.json() as { url?: string; error?: string }
    setMessage(response.ok ? '' : result.error || 'Unable to upload proof.')
    if (result.url) setProofUrl(result.url)
    setIsUploading(false)
  }

  async function applyDiscountCode() {
    const code = discountCode.trim().toUpperCase()
    if (!code) return
    const response = await fetch(`/api/discounts?code=${encodeURIComponent(code)}&subtotal=${encodeURIComponent(String(subtotal))}`)
    const result = await response.json() as { code?: string; discountType?: 'percentage' | 'fixed'; value?: number; minimumSpend?: number; error?: string }
    if (!response.ok || !result.discountType || typeof result.value !== 'number') {
      setAppliedDiscount(0)
      setDiscountMessage(result.error || 'Unable to apply this discount code.')
      return
    }
    const discount = result.discountType === 'percentage' ? subtotal * result.value / 100 : result.value
    setDiscountCode(result.code || code)
    setAppliedDiscount(Math.min(subtotal, Math.max(0, discount)))
    setDiscountMessage(`${result.code || code} applied.`)
  }

  if (items.length === 0) {
    return <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center px-6 py-20 text-center"><BrandLogo className="mb-6" /><h1 className="font-serif text-4xl">Your cart is empty</h1><a href="/#shop" className="mt-6 inline-block rounded-full bg-primary px-5 py-3 text-sm text-primary-foreground">Continue shopping</a></main>
  }

  if (isCheckingAuth) {
    return <main className="flex min-h-screen flex-col items-center justify-center bg-secondary/30 px-6"><BrandLogo className="mb-6" /><p className="text-sm text-muted-foreground">Checking your account...</p></main>
  }

  if (isLoadingShippingSettings) {
    return <main className="flex min-h-screen flex-col items-center justify-center bg-secondary/30 px-6"><BrandLogo className="mb-6" /><p className="text-sm text-muted-foreground">Loading shipping options...</p></main>
  }

  return <main className="min-h-screen bg-secondary/30 px-6 py-12 md:py-20">
    <BrandLogo className="mb-6" />
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_320px]">
      <section className="rounded-2xl border border-border/70 bg-background p-6 md:p-8">
        <a href="/#shop" className="text-sm text-primary">Back to shop</a>
        <h1 className="mt-5 font-serif text-4xl">Checkout</h1>
        {!customerEmail ? <p className="mt-4 rounded-xl border border-border bg-secondary/30 p-4 text-sm text-muted-foreground">Sign in to stay updated on your order across devices and use discount codes. You can still check out as a guest; your order will be saved on this device so you can track it later. <a href="/login" className="font-medium text-primary underline">Sign in</a></p> : null}
        <form onSubmit={submitOrder} className="mt-8 space-y-4">
          <input name="customerName" required placeholder="Full name" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none" />
          <div className="grid gap-4 sm:grid-cols-2"><input name="email" type="email" required readOnly={Boolean(customerEmail)} defaultValue={customerEmail || ''} placeholder="Email address" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none" /><input name="phone" required placeholder="Phone number" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none" /></div>
          <textarea name="address" required rows={4} placeholder="Complete delivery address" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none" />
          {shippingSettings.giftPackagingEnabled ? <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-4">
            <span className="relative mt-0.5 inline-flex shrink-0 items-center">
              <input type="checkbox" role="switch" checked={giftPackaging} onChange={(event) => {
                const enabled = event.target.checked
                setGiftPackaging(enabled)
                if (!enabled) {
                  setIncludeGiftNote(false)
                  setGiftNote('')
                }
              }} className="peer sr-only" />
              <span aria-hidden="true" className="h-6 w-11 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
              <span aria-hidden="true" className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-background transition-transform peer-checked:translate-x-5" />
            </span>
            <span>
              <span className="block text-sm font-medium text-foreground">Send as a gift</span>
              <span className="mt-1 block text-xs text-muted-foreground">Gift packaging ({formatPrice(shippingSettings.giftPackagingPrice)}). No receipt will be included.</span>
            </span>
          </label> : null}
          {shippingSettings.giftPackagingEnabled && giftPackaging ? (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <label className="flex items-center gap-3 text-sm text-foreground">
                <input type="checkbox" checked={includeGiftNote} onChange={(event) => setIncludeGiftNote(event.target.checked)} className="h-4 w-4 accent-primary" />
                Add a note to the gift
              </label>
              {includeGiftNote ? (
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  value={giftNote}
                  onChange={(event) => setGiftNote(event.target.value)}
                  placeholder="Write your gift note (up to 500 characters)"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
                />
              ) : null}
            </div>
          ) : null}
          <div className={`grid gap-3 ${shippingSettings.bankTransferEnabled ? 'sm:grid-cols-2' : ''}`}><label className={`rounded-xl border p-4 ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-border'}`}><input type="radio" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="mr-2" />Cash on delivery</label>{shippingSettings.bankTransferEnabled ? <label className={`rounded-xl border p-4 ${paymentMethod === 'bank_transfer' ? 'border-primary bg-primary/5' : 'border-border'}`}><input type="radio" checked={paymentMethod === 'bank_transfer'} onChange={() => setPaymentMethod('bank_transfer')} className="mr-2" />Bank transfer</label> : null}</div>
          {paymentMethod === 'bank_transfer' && shippingSettings.bankTransferEnabled ? <div className="space-y-3 rounded-xl bg-secondary/30 p-4 text-sm"><p className="font-medium">Bank: {shippingSettings.bankName}</p><p>Account name: {brandCopy(shippingSettings.bankAccountName)}</p><p>Account number: {shippingSettings.bankAccountNumber}</p><input name="transactionReference" required placeholder="Transaction reference" className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none" /><label className="block rounded-xl border border-dashed border-primary/50 p-4 text-center"><span className="block text-muted-foreground">{isUploading ? 'Uploading proof...' : proofUrl ? 'Proof uploaded' : 'Upload transaction proof'}</span><input type="file" accept="image/*" required={!proofUrl} onChange={(event) => void uploadProof(event.target.files?.[0])} className="sr-only" /></label></div> : null}
          <textarea name="notes" rows={3} placeholder="Order notes (optional)" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none" />
          {shippingSettingsError ? <p className="text-sm text-destructive">{shippingSettingsError}</p> : null}
          {message ? <p className="text-sm text-destructive">{message}</p> : null}
          <button disabled={isSubmitting || Boolean(shippingSettingsError)} className="w-full rounded-full bg-primary px-5 py-3 text-sm text-primary-foreground disabled:opacity-60">{isSubmitting ? 'Placing order...' : 'Place order'}</button>
        </form>
      </section>
      <aside className="h-fit rounded-2xl border border-border/70 bg-background p-6"><h2 className="font-serif text-2xl">Order summary</h2><div className="mt-5 space-y-3">{items.map((item) => <div key={`${item.name}-${item.selectedSize || ''}-${item.selectedColor || ''}`} className="flex justify-between gap-3 text-sm"><span>{item.name}{item.isBestSeller ? <span className="ml-2 inline-flex rounded-full bg-primary px-2 py-0.5 text-[9px] font-medium uppercase tracking-wide text-primary-foreground">Best seller</span> : null}{item.selectedSize ? ` (Size ${item.selectedSize})` : ''}{item.selectedColor ? ` (${item.selectedColor})` : ''} × {item.quantity}</span><span>{formatPrice(getProductPrice(item) * item.quantity)}</span></div>)}</div>{customerEmail ? <><div className="mt-6 flex gap-2 border-t border-border pt-4"><input value={discountCode} onChange={(event) => setDiscountCode(event.target.value.toUpperCase())} placeholder="Discount code" className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none" /><button type="button" onClick={() => void applyDiscountCode()} className="rounded-xl bg-foreground px-3 py-2 text-xs text-background">Apply</button></div>{discountMessage ? <p className="mt-2 text-xs text-muted-foreground">{discountMessage}</p> : null}</> : <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground"><a href="/login" className="text-primary underline">Sign in</a> to use a discount code.</p>}<div className="mt-4 space-y-2 border-t border-border pt-4 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div><div className="flex justify-between"><span>Discount</span><span>{appliedDiscount === 0 ? formatPrice(0) : `-${formatPrice(appliedDiscount)}`}</span></div><div className="flex justify-between"><span>Delivery charges</span><span>{deliveryCharge === 0 ? 'Free' : formatPrice(deliveryCharge)}</span></div>{giftPackaging ? <div className="flex justify-between"><span>Gift packaging</span><span>{formatPrice(shippingSettings.giftPackagingPrice)}</span></div> : null}</div>{shippingSettings.freeShippingEnabled && subtotal < shippingSettings.freeShippingThreshold ? <p className="mt-3 text-xs text-muted-foreground">Free shipping on orders of {formatPrice(shippingSettings.freeShippingThreshold)} or more.</p> : null}<div className="mt-4 flex justify-between border-t border-border pt-4 font-medium"><span>Total</span><span>{formatPrice(calculateOrderTotal(subtotal, appliedDiscount, deliveryCharge + (giftPackaging ? shippingSettings.giftPackagingPrice : 0)))}</span></div></aside>
    </div>
  </main>
}