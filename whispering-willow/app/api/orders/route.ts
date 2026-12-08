import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { formatPrice, getInventoryKey, getProductPrice } from '@/lib/products'
import { getProducts, isProductDatabaseConfigured } from '@/lib/products-server'
import { notifyAdminsOfNewOrder } from '@/lib/admin-push-server'
import { getCustomerSession } from '@/lib/customer-auth'
import { calculateOrderTotal, ORDER_DISCOUNT } from '@/lib/order-pricing'
import { calculateShippingCharge } from '@/lib/shipping-settings'
import { getShippingSettings } from '@/lib/shipping-settings-server'

type OrderRequest = {
  customerName?: string
  email?: string
  phone?: string
  address?: string
  paymentMethod?: 'cod' | 'bank_transfer'
  discountCode?: string
  transactionReference?: string
  proofUrl?: string
  notes?: string
  giftPackaging?: boolean
  includeGiftNote?: boolean
  giftNote?: string
  items?: Array<{ name?: string; quantity?: number; selectedSize?: string; selectedColor?: string }>
}

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function GET(request: Request) {
  if (!isProductDatabaseConfigured() || !supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Order history is not configured yet.' }, { status: 503 })
  }

  const requestUrl = new URL(request.url)
  const orderNumber = requestUrl.searchParams.get('orderNumber')
  const trackingToken = request.headers.get('x-order-tracking-token')
  if (orderNumber || trackingToken) {
    if (!orderNumber || !trackingToken) {
      return NextResponse.json({ error: 'Order number and tracking token are required.' }, { status: 400 })
    }

    const headers = { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` }
    const orderQuery = new URLSearchParams({
      select: 'id,order_number,email,total,subtotal,discount,discount_code,delivery_charge,status,payment_method,created_at,address,gift_note',
      order_number: `eq.${orderNumber}`,
      tracking_token: `eq.${trackingToken}`,
      limit: '1',
    })
    const orderResponse = await fetch(`${supabaseUrl}/rest/v1/orders?${orderQuery}`, { headers, cache: 'no-store' })
    if (!orderResponse.ok) return NextResponse.json({ error: 'Unable to load this saved order.' }, { status: 500 })
    const [order] = await orderResponse.json() as Array<{ id: number; order_number: string; email: string; total: number; subtotal: number; discount: number; discount_code?: string; delivery_charge: number; status: string; payment_method: string; created_at: string; address: string; gift_note?: string | null }>
    if (!order) return NextResponse.json({ error: 'Saved order was not found.' }, { status: 404 })

    const itemsResponse = await fetch(`${supabaseUrl}/rest/v1/order_items?select=order_id,name,price,quantity,total,selected_size,selected_color&order_id=eq.${order.id}`, { headers, cache: 'no-store' })
    if (!itemsResponse.ok) return NextResponse.json({ error: 'Unable to load saved order items.' }, { status: 500 })
    const items = await itemsResponse.json() as Array<{ order_id: number; name: string; price: number; quantity: number; total: number; selected_size?: string | null; selected_color?: string | null }>
    return NextResponse.json([{ ...order, items }])
  }

  const user = await getCustomerSession(request)
  const email = user?.email?.trim().toLowerCase()
  if (!user || !email) return NextResponse.json({ error: 'Please sign in to view your orders.' }, { status: 401 })

  const headers = { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` }
    const ordersResponse = await fetch(`${supabaseUrl}/rest/v1/orders?select=id,order_number,email,total,subtotal,discount,discount_code,delivery_charge,status,payment_method,created_at,address,gift_note&email=eq.${encodeURIComponent(email)}&order=created_at.desc`, { headers, cache: 'no-store' })
  if (ordersResponse.status === 404) return NextResponse.json({ error: 'Order tables are not set up yet. Run supabase/migrations/001_store.sql in your Supabase SQL editor.' }, { status: 503 })
  if (!ordersResponse.ok) return NextResponse.json({ error: 'Unable to load order history.' }, { status: 500 })

    const orders = await ordersResponse.json() as Array<{ id: number; order_number: string; email: string; total: number; subtotal: number; discount: number; discount_code?: string; delivery_charge: number; status: string; payment_method: string; created_at: string; address: string; gift_note?: string | null }>
  if (orders.length === 0) return NextResponse.json([])

  const orderIds = orders.map((order) => order.id).join(',')
  const itemsResponse = await fetch(`${supabaseUrl}/rest/v1/order_items?select=order_id,name,price,quantity,total,selected_size,selected_color&order_id=in.(${orderIds})`, { headers, cache: 'no-store' })
  if (itemsResponse.status === 404) return NextResponse.json({ error: 'Order tables are not set up yet. Run supabase/migrations/001_store.sql in your Supabase SQL editor.' }, { status: 503 })
  if (!itemsResponse.ok) return NextResponse.json({ error: 'Unable to load order items.' }, { status: 500 })
  const items = await itemsResponse.json() as Array<{ order_id: number; name: string; price: number; quantity: number; total: number; selected_size?: string | null; selected_color?: string | null }>

  return NextResponse.json(orders.map((order) => ({ ...order, items: items.filter((item) => item.order_id === order.id) })))
}

export async function POST(request: Request) {
  if (!isProductDatabaseConfigured()) {
    return NextResponse.json({ error: 'Orders are not configured yet.' }, { status: 503 })
  }

  try {
    const user = await getCustomerSession(request)
    const body = (await request.json()) as OrderRequest
    const customerName = body.customerName?.trim()
    const email = (user?.email || body.email)?.trim().toLowerCase()
    const phone = body.phone?.trim()
    const address = body.address?.trim()
    const paymentMethod = body.paymentMethod
    const discountCode = body.discountCode?.trim().toUpperCase()
    const items = body.items || []
    const shippingSettings = await getShippingSettings()

    if (!customerName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !phone || !address || !paymentMethod || items.length === 0) {
      return NextResponse.json({ error: 'Customer, delivery, payment, and cart details are required.' }, { status: 400 })
    }
    if (discountCode && !user) {
      return NextResponse.json({ error: 'Sign in to use discount codes.' }, { status: 401 })
    }
    if (paymentMethod !== 'cod' && paymentMethod !== 'bank_transfer') {
      return NextResponse.json({ error: 'Choose a valid payment method.' }, { status: 400 })
    }
    if (paymentMethod === 'bank_transfer' && !shippingSettings.bankTransferEnabled) {
      return NextResponse.json({ error: 'Bank transfer is currently unavailable.' }, { status: 400 })
    }
    if (paymentMethod === 'bank_transfer' && (!body.transactionReference?.trim() || !body.proofUrl?.trim())) {
      return NextResponse.json({ error: 'Bank transfer reference and proof are required.' }, { status: 400 })
    }
    if (body.giftPackaging !== undefined && typeof body.giftPackaging !== 'boolean') {
      return NextResponse.json({ error: 'Choose a valid gift packaging option.' }, { status: 400 })
    }
    if (body.giftPackaging && !shippingSettings.giftPackagingEnabled) {
      return NextResponse.json({ error: 'Gift packaging is currently unavailable.' }, { status: 400 })
    }
    if (body.includeGiftNote !== undefined && typeof body.includeGiftNote !== 'boolean') {
      return NextResponse.json({ error: 'Choose a valid gift note option.' }, { status: 400 })
    }
    if (body.giftNote !== undefined && (typeof body.giftNote !== 'string' || body.giftNote.length > 500)) {
      return NextResponse.json({ error: 'Gift notes must be 500 characters or fewer.' }, { status: 400 })
    }
    const giftNote = body.includeGiftNote ? body.giftNote?.trim() : ''
    if (body.includeGiftNote && !body.giftPackaging) {
      return NextResponse.json({ error: 'Gift notes are only available with gift packaging.' }, { status: 400 })
    }
    if (body.includeGiftNote && !giftNote) {
      return NextResponse.json({ error: 'Enter the message for your gift note.' }, { status: 400 })
    }

    const products = await getProducts()
    const orderItems = items.map((item) => {
      const product = products.find((candidate) => candidate.name === item.name && candidate.isActive !== false)
      const quantity = Number(item.quantity)
      if (!product || !Number.isInteger(quantity) || quantity < 1) throw new Error('One or more cart items are no longer available.')
      const sizes = product.sizes || []
      if ((sizes.length && (!item.selectedSize || !sizes.includes(item.selectedSize))) || (!sizes.length && item.selectedSize)) {
        throw new Error(`Choose a valid size for ${product.name}.`)
      }
      const colors = product.colors || []
      if (
        (colors.length && (typeof item.selectedColor !== 'string' || !colors.includes(item.selectedColor))) ||
        (!colors.length && item.selectedColor !== undefined)
      ) {
        throw new Error(`Choose a valid color for ${product.name}.`)
      }
      const inventoryKey = getInventoryKey(item.selectedSize, item.selectedColor)
      if (product.inventory && (product.inventory[inventoryKey] ?? 0) < quantity) {
        throw new Error(`${product.name}${item.selectedSize ? ` (size ${item.selectedSize})` : ''} is out of stock or has insufficient quantity.`)
      }
      const price = getProductPrice(product)
      return { product_id: product.id, name: product.name, price, quantity, selected_size: item.selectedSize || null, selected_color: item.selectedColor || null, total: price * quantity }
    })
    const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0)
    const deliveryCharge = calculateShippingCharge(subtotal, shippingSettings)
    let discount = ORDER_DISCOUNT
    let discountUsageCount = 0
    if (discountCode) {
      const discountResponse = await fetch(`${supabaseUrl}/rest/v1/discount_codes?select=code,discount_type,value,minimum_spend,expires_at,usage_limit,usage_count&code=eq.${encodeURIComponent(discountCode)}&is_active=eq.true&limit=1`, { headers: { apikey: serviceRoleKey!, Authorization: `Bearer ${serviceRoleKey!}` }, cache: 'no-store' })
      if (!discountResponse.ok) throw new Error('Unable to validate discount code.')
      const [discountRow] = await discountResponse.json() as Array<{ code: string; discount_type: 'percentage' | 'fixed'; value: number; minimum_spend: number; expires_at?: string; usage_limit?: number | null; usage_count: number }>
      if (!discountRow || (discountRow.expires_at && new Date(discountRow.expires_at) <= new Date()) || (discountRow.usage_limit !== null && discountRow.usage_limit !== undefined && discountRow.usage_count >= discountRow.usage_limit)) throw new Error('That discount code is invalid or has expired.')
      if (subtotal < Number(discountRow.minimum_spend)) throw new Error(`This code requires a minimum spend of ${formatPrice(Number(discountRow.minimum_spend))}.`)
      discountUsageCount = discountRow.usage_count
      discount = discountRow.discount_type === 'percentage' ? subtotal * Number(discountRow.value) / 100 : Number(discountRow.value)
      discount = Math.min(subtotal, Math.max(0, discount))
    }
    const giftPackagingCharge = body.giftPackaging ? shippingSettings.giftPackagingPrice : 0
    const total = calculateOrderTotal(subtotal, discount, deliveryCharge + giftPackagingCharge)
    const headers = { apikey: serviceRoleKey!, Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json' }
    const guestTrackingToken = user ? null : randomBytes(32).toString('hex')
    const orderPayload = { user_id: user?.id || null, tracking_token: guestTrackingToken, customer_name: customerName, email, phone, address, payment_method: paymentMethod, transaction_reference: body.transactionReference?.trim() || null, proof_url: body.proofUrl?.trim() || null, notes: body.notes?.trim() || null, gift_packaging: body.giftPackaging === true, gift_note: giftNote || null, subtotal, discount, discount_code: discountCode || null, delivery_charge: deliveryCharge, total, status: 'pending' }
    const orderResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/create_order_with_inventory`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ order_payload: orderPayload, order_items_payload: orderItems }),
    })
    if (!orderResponse.ok) {
      const rpcError = await orderResponse.json() as { code?: string; message?: string; details?: string; hint?: string }
      if (rpcError.code === 'PGRST202' || orderResponse.status === 404) {
        console.error('Order creation RPC is unavailable:', rpcError)
        throw new Error('Order processing is not set up in the database. Apply the latest Supabase migrations, then try again.')
      }
      if (rpcError.code === 'P0001' && rpcError.message?.startsWith('OUT_OF_STOCK:')) {
        throw new Error('An item in your cart has just sold out or no longer has enough stock. Please review your cart.')
      }
      console.error('Order creation RPC failed:', { status: orderResponse.status, ...rpcError })
      throw new Error('Unable to create order.')
    }
    const order = await orderResponse.json() as { id: number; order_number?: string }
    const orderNumber = order.order_number || order.id
    try {
      await notifyAdminsOfNewOrder(orderNumber, total)
    } catch (error) {
      console.error('Unable to deliver new-order push notifications:', error)
    }
    if (discountCode) {
      await fetch(`${supabaseUrl}/rest/v1/discount_codes?code=eq.${encodeURIComponent(discountCode)}`, { method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify({ usage_count: discountUsageCount + 1 }) })
    }
    return NextResponse.json({ orderNumber, ...(guestTrackingToken ? { guestTrackingToken } : {}) }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create order.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}