import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

async function unauthorized(request: Request) {
  return !(await isAdminRequest(request))
}

export async function GET(request: Request) {
  if ((await unauthorized(request)) || !supabaseUrl || !serviceRoleKey) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const response = await fetch(`${supabaseUrl}/rest/v1/orders?select=*,order_items(*)&order=created_at.desc`, { headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` }, cache: 'no-store' })
  if (!response.ok) return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 })
  return NextResponse.json(await response.json())
}

export async function PATCH(request: Request) {
  if ((await unauthorized(request)) || !supabaseUrl || !serviceRoleKey) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const { id, status, notes } = await request.json() as { id?: number; status?: string; notes?: string }
  const allowedStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled']
  if (!Number.isInteger(id) || !status || !allowedStatuses.includes(status)) return NextResponse.json({ error: 'Invalid order update.' }, { status: 400 })
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/update_order_status_with_inventory`, {
    method: 'POST',
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ target_order_id: id, target_status: status, target_admin_notes: notes?.trim() || null }),
  })
  if (!response.ok) {
    if (response.status === 404) return NextResponse.json({ error: 'Inventory order processing is not set up. Run supabase/migrations/012_inventory.sql.' }, { status: 503 })
    const rpcError = await response.json() as { code?: string; message?: string }
    if (rpcError.code === 'P0001' && rpcError.message?.startsWith('OUT_OF_STOCK:')) {
      return NextResponse.json({ error: 'This cancelled order cannot be reopened because there is not enough stock.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Unable to update order.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}