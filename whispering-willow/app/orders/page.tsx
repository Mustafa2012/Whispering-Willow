'use client'

import { useEffect, useState } from 'react'
import { BrandLogo } from '@/components/brand-logo'
import { formatPrice } from '@/lib/products'
import { getCustomerAuthHeaders } from '@/lib/customer-browser'
import { CustomerReviewForm } from '@/components/customer-review-form'
import { downloadOrderReceipt } from '@/lib/order-receipt'
import { getGuestOrderReferences } from '@/lib/guest-orders'

type CustomerOrder = {
  order_number: string
  subtotal?: number
  discount?: number
  discount_code?: string
  delivery_charge?: number
  total: number
  status: string
  payment_method: string
  created_at: string
  address: string
  gift_note?: string | null
  items: Array<{ name: string; price: number; quantity: number; total: number; selected_size?: string | null; selected_color?: string | null }>
}

const statusLabels: Record<string, string> = {
  pending: 'Pending confirmation',
  confirmed: 'Confirmed',
  processing: 'Being prepared',
  shipped: 'Shipped',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export default function OrdersPage() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadOrders() {
      try {
        const headers = await getCustomerAuthHeaders()
        const authResponse = await fetch('/api/auth/me', { headers })
        const authResult = await authResponse.json() as { authenticated: boolean }
        const savedOrderReferences = getGuestOrderReferences()
        const trackedResults = await Promise.all(savedOrderReferences.map(async (reference) => {
          const query = new URLSearchParams({ orderNumber: reference.orderNumber })
          const response = await fetch(`/api/orders?${query}`, {
            headers: { 'X-Order-Tracking-Token': reference.trackingToken },
          })
          const result = await response.json() as CustomerOrder[] | { error?: string }
          return response.ok
            ? { order: (result as CustomerOrder[])[0], error: '' }
            : { order: undefined, error: (result as { error?: string }).error || 'Unable to load a saved guest order.' }
        }))
        const trackedOrders = trackedResults.flatMap((result) => result.order ? [result.order] : [])
        const trackingErrors = trackedResults.filter((result) => result.error).length
        let accountOrders: CustomerOrder[] = []

        if (authResult.authenticated) {
          const response = await fetch('/api/orders', { headers })
          const result = await response.json() as CustomerOrder[] | { error?: string }
          if (!response.ok) {
            setMessage((result as { error?: string }).error || 'Unable to load your account orders.')
          } else {
            accountOrders = result as CustomerOrder[]
          }
        }

        const combinedOrders = [...new Map([...accountOrders, ...trackedOrders].map((order) => [order.order_number, order])).values()]
        setOrders(combinedOrders)
        if (trackingErrors) {
          setMessage('Some saved guest orders could not be loaded. Check that you are using the browser where you placed them.')
        } else if (combinedOrders.length === 0) {
          setMessage(authResult.authenticated
            ? 'No orders were found for your account or saved on this device.'
            : 'No guest orders are saved on this device. Sign in to view orders linked to your account.')
        }
      } catch {
        setMessage('Unable to load your orders. Please try again.')
      } finally {
        setIsLoading(false)
        setIsCheckingAuth(false)
      }
    }

    void loadOrders()
  }, [])

  return (
    <main className="min-h-screen bg-secondary/30 px-6 py-12 md:py-20">
      <BrandLogo className="mb-6" />
      <div className="mx-auto max-w-4xl">
        <a href="/" className="text-sm text-primary">Back to shop</a>
        <div className="mt-5 max-w-xl">
          <p className="text-xs uppercase tracking-[0.2em] text-primary">Order tracking</p>
          <h1 className="mt-2 font-serif text-5xl text-foreground">Your orders</h1>
        </div>

        {isCheckingAuth || isLoading ? <p className="mt-8 text-sm text-muted-foreground">Loading your orders...</p> : null}

        {message ? <p className="mt-6 text-sm text-muted-foreground">{message} {!message.includes('try again') && !message.includes('could not be loaded') ? <a href="/login" className="text-primary underline">Sign in</a> : null}</p> : null}
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article key={order.order_number} className="rounded-2xl border border-border/70 bg-background p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-4">
                <div><p className="text-xs uppercase tracking-[0.16em] text-primary">{order.order_number}</p><p className="mt-1 text-sm text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</p></div>
                <button type="button" onClick={() => void downloadOrderReceipt(order)} className="rounded-full border border-border px-4 py-2 text-xs text-foreground transition-colors hover:border-primary">Receipt</button>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground">{statusLabels[order.status] || order.status}</span>
              </div>
              <div className="mt-4 space-y-2 text-sm text-muted-foreground">{order.items.map((item) => <div key={`${order.order_number}-${item.name}-${item.selected_size || ''}-${item.selected_color || ''}`} className="flex justify-between gap-4"><span>{item.name}{item.selected_size ? ` (Size ${item.selected_size})` : ''}{item.selected_color ? ` (${item.selected_color})` : ''} × {item.quantity}</span><span>{formatPrice(item.total)}</span></div>)}</div>
              {order.gift_note ? <p className="mt-4 whitespace-pre-line border-t border-border/60 pt-4 text-sm text-foreground"><span className="font-medium">Gift note:</span> {order.gift_note}</p> : null}
              <div className="mt-5 grid gap-3 border-t border-border/60 pt-4 text-sm sm:grid-cols-3"><div><span className="block text-xs uppercase tracking-wide text-muted-foreground">Total</span><strong className="mt-1 block text-foreground">{formatPrice(order.total)}</strong></div><div><span className="block text-xs uppercase tracking-wide text-muted-foreground">Payment</span><strong className="mt-1 block capitalize text-foreground">{order.payment_method.replace('_', ' ')}</strong></div><div><span className="block text-xs uppercase tracking-wide text-muted-foreground">Delivery</span><strong className="mt-1 block text-foreground">{order.address}</strong></div></div>
            </article>
          ))}
        </div>
        {orders.length > 0 && !isLoading ? <CustomerReviewForm /> : null}
      </div>
    </main>
  )
}