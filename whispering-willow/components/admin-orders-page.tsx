'use client'

import { useEffect, useMemo, useState } from 'react'
import { downloadOrderReceipt } from '@/lib/order-receipt'
import { adminPasswordSessionKey, hasAdminAccess } from '@/lib/admin-browser'

type AdminOrder = {
  id: number
  order_number?: string
  customer_name: string
  email: string
  phone: string
  address: string
  payment_method: string
  gift_packaging?: boolean
  gift_note?: string | null
  transaction_reference?: string
  proof_url?: string
  notes?: string
  admin_notes?: string
  subtotal?: number
  discount?: number
  discount_code?: string
  delivery_charge?: number
  order_items?: Array<{ id: number; name: string; price: number; quantity: number; total: number; selected_size?: string | null; selected_color?: string | null }>
  total: number
  status: string
  created_at: string
}

type Filter = 'all' | 'pending' | 'approved' | 'processing' | 'shipped' | 'completed' | 'declined'

const filterLabels: Record<Filter, string> = {
  all: 'All orders',
  pending: 'Pending',
  approved: 'Approved',
  processing: 'Processing',
  shipped: 'Shipped',
  completed: 'Completed',
  declined: 'Declined',
}

const filterMatches = (order: AdminOrder, filter: Filter) => {
  if (filter === 'all') return true
  if (filter === 'approved') return order.status === 'confirmed'
  if (filter === 'declined') return order.status === 'cancelled'
  return order.status === filter
}

export function AdminOrdersPage() {
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [password, setPassword] = useState('')
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<number | null>(null)
  const [deleteConfirmations, setDeleteConfirmations] = useState([false, false, false])
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null)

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
    if (!isAuthorized) return
    fetch('/api/admin/orders', { headers: { 'x-admin-password': password } })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load orders.')
        setOrders(await response.json() as AdminOrder[])
      })
      .catch(() => setMessage('Unable to load orders. Check your database configuration.'))
      .finally(() => setIsLoading(false))
  }, [isAuthorized, password])

  const counts = useMemo(() => ({
    all: orders.length,
    pending: orders.filter((order) => order.status === 'pending').length,
    approved: orders.filter((order) => order.status === 'confirmed').length,
    processing: orders.filter((order) => order.status === 'processing').length,
    shipped: orders.filter((order) => order.status === 'shipped').length,
    completed: orders.filter((order) => order.status === 'completed').length,
    declined: orders.filter((order) => order.status === 'cancelled').length,
    cancelled: orders.filter((order) => order.status === 'cancelled').length,
  }), [orders])

  const visibleOrders = orders.filter((order) => filterMatches(order, filter))

  const updateOrder = async (order: AdminOrder, status: string) => {
    const response = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
      body: JSON.stringify({ id: order.id, status }),
    })
    if (!response.ok) {
      setMessage('Unable to update order.')
      return
    }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item))
  }

  const deleteOrder = async (order: AdminOrder) => {
    setDeletingOrderId(order.id)
    setMessage('')
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
        body: JSON.stringify({ id: order.id, confirmations: deleteConfirmations }),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) {
        setMessage(result.error || 'Unable to delete order.')
        return
      }

      setOrders((current) => current.filter((item) => item.id !== order.id))
      setConfirmDeleteOrderId(null)
      setDeleteConfirmations([false, false, false])
      setMessage(`Order #${order.order_number || order.id} was deleted.`)
    } catch {
      setMessage('Unable to delete order. Check your connection and try again.')
    } finally {
      setDeletingOrderId(null)
    }
  }

  if (!isAuthorized) return null

  return (
    <main className="min-h-screen bg-secondary/30 px-6 py-12 md:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-border/70 pb-8 md:flex-row md:items-end">
          <div>
            <a href="/" className="text-xs uppercase tracking-[0.24em] text-primary hover:text-foreground">Back to storefront</a>
            <p className="mt-4 text-xs uppercase tracking-[0.24em] text-primary">Admin</p>
            <h1 className="mt-2 font-serif text-5xl text-foreground md:text-6xl">Orders dashboard</h1>
            <p className="mt-3 max-w-xl text-muted-foreground">Track every order, payment detail, and fulfillment decision in one place.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/admin" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Inventory</a>
            <a href="/admin/reviews" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Store reviews</a>
            <a href="/admin/settings" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Store settings</a>
            <a href="/admin/contacts" className="rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground transition-colors hover:border-primary">Contacts</a>
          </div>
        </div>

        {message ? <p className="mb-6 text-sm text-primary">{message}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(['all', 'pending', 'approved', 'declined'] as const).map((item) => (
            <button key={item} type="button" onClick={() => setFilter(item)} className={`rounded-2xl border p-5 text-left transition-colors ${filter === item ? 'border-primary bg-background' : 'border-border/70 bg-background/70 hover:border-primary/60'}`}>
              <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{filterLabels[item]}</span>
              <strong className="mt-2 block font-serif text-4xl text-foreground">{counts[item]}</strong>
            </button>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-2 border-b border-border/70 pb-5">
          {(['all', 'pending', 'approved', 'processing', 'shipped', 'completed', 'declined'] as Filter[]).map((item) => (
            <button key={item} type="button" onClick={() => setFilter(item)} className={`rounded-full px-4 py-2 text-sm transition-colors ${filter === item ? 'bg-foreground text-background' : 'border border-border bg-background text-foreground hover:border-primary'}`}>{filterLabels[item]} ({counts[item]})</button>
          ))}
        </div>

        <section className="mt-8">
          <div className="mb-4 flex items-baseline justify-between"><h2 className="font-serif text-3xl text-foreground">{filterLabels[filter]}</h2><span className="text-sm text-muted-foreground">{visibleOrders.length} shown</span></div>
          {isLoading ? <p className="text-muted-foreground">Loading orders...</p> : null}
          {!isLoading && visibleOrders.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-background p-10 text-center text-muted-foreground">No orders match this filter.</div> : null}
          <div className="space-y-4">
            {visibleOrders.map((order) => (
              <article key={order.id} className="rounded-2xl border border-border/70 bg-background p-5">
                <div className="flex flex-col justify-between gap-5 lg:flex-row">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3"><p className="text-xs uppercase tracking-[0.16em] text-primary">Order #{order.order_number || order.id}</p><span className="rounded-full bg-secondary/50 px-3 py-1 text-xs uppercase tracking-wide text-foreground">{order.status === 'confirmed' ? 'approved' : order.status === 'cancelled' ? 'declined' : order.status}</span></div>
                    <h3 className="mt-2 font-serif text-2xl text-foreground">{order.customer_name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{order.email} · {order.phone}</p>
                    <p className="mt-3 text-sm text-foreground">{order.address}</p>
                    {order.gift_packaging ? <p className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Gift packaging — no receipt in package</p> : null}
                    {order.gift_note ? <p className="mt-3 whitespace-pre-line text-sm text-foreground"><span className="font-medium">Gift note:</span> {order.gift_note}</p> : null}
                    <p className="mt-2 text-xs text-muted-foreground">Placed {new Date(order.created_at).toLocaleString()}</p>
                    {order.order_items?.length ? <div className="mt-4 space-y-1 border-t border-border/60 pt-3">{order.order_items.map((item) => <p key={item.id} className="text-sm text-muted-foreground">{item.quantity} × {item.name}{item.selected_size ? ` (Size ${item.selected_size})` : ''}{item.selected_color ? ` (${item.selected_color})` : ''} <span className="text-foreground">(PKR {Number(item.total).toLocaleString('en-PK')})</span></p>)}</div> : null}
                    {order.notes ? <p className="mt-3 text-sm text-muted-foreground">Customer note: {order.notes}</p> : null}
                  </div>
                  <div className="flex min-w-56 flex-col items-start gap-3 lg:items-end">
                    <div className="text-left lg:text-right"><p className="font-serif text-2xl text-foreground">PKR {Number(order.total).toLocaleString('en-PK')}</p><p className="text-xs uppercase tracking-wide text-muted-foreground">{order.payment_method.replace('_', ' ')}</p></div>
                    {!order.gift_packaging ? <button
                      type="button"
                      onClick={() => void downloadOrderReceipt({
                        order_number: order.order_number || String(order.id),
                        subtotal: order.subtotal,
                        discount: order.discount,
                        discount_code: order.discount_code,
                        delivery_charge: order.delivery_charge,
                        total: order.total,
                        payment_method: order.payment_method,
                        created_at: order.created_at,
                        address: order.address,
                        items: (order.order_items || []).map((item) => ({
                          name: item.name,
                          price: item.price,
                          quantity: item.quantity,
                          selected_size: item.selected_size,
                          selected_color: item.selected_color,
                        })),
                      })}
                      className="rounded-full border border-border px-4 py-2 text-xs text-foreground transition-colors hover:border-primary"
                    >
                      Download receipt
                    </button> : null}
                    {order.transaction_reference ? <p className="text-sm text-muted-foreground">Reference: {order.transaction_reference}</p> : null}
                    {order.proof_url ? <a href={order.proof_url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:text-foreground">View transfer proof</a> : null}
                    <select value={order.status} onChange={(event) => void updateOrder(order, event.target.value)} className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm lg:w-auto"><option value="pending">Pending</option><option value="confirmed">Approved</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="completed">Completed</option><option value="cancelled">Declined</option></select>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteOrderId(confirmDeleteOrderId === order.id ? null : order.id)
                        setDeleteConfirmations([false, false, false])
                      }}
                      className="w-full rounded-full border border-destructive/50 px-4 py-2 text-xs text-destructive transition-colors hover:border-destructive lg:w-auto"
                      aria-expanded={confirmDeleteOrderId === order.id}
                    >
                      Delete order
                    </button>
                  </div>
                </div>
                {confirmDeleteOrderId === order.id ? (
                  <div className="mt-5 space-y-3 border-t border-border/60 pt-4">
                    <p className="text-sm font-medium text-destructive">Permanently delete this order and its items?</p>
                    {[
                      'I verified this is the order I intend to delete.',
                      'I understand the order and its items will be permanently removed.',
                      'I understand this action cannot be undone.',
                    ].map((confirmation, index) => (
                      <label key={confirmation} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={deleteConfirmations[index]}
                          onChange={(event) => setDeleteConfirmations((current) => current.map((checked, itemIndex) => itemIndex === index ? event.target.checked : checked))}
                          className="mt-1 accent-primary"
                        />
                        <span>{confirmation}</span>
                      </label>
                    ))}
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => void deleteOrder(order)}
                        disabled={!deleteConfirmations.every(Boolean) || deletingOrderId === order.id}
                        className="rounded-full bg-destructive px-4 py-2 text-xs text-destructive-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingOrderId === order.id ? 'Deleting…' : 'Permanently delete order'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteOrderId(null)
                          setDeleteConfirmations([false, false, false])
                        }}
                        className="rounded-full border border-border px-4 py-2 text-xs text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>

      </div>
    </main>
  )
}