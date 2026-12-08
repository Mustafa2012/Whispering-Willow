import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

function databaseHeaders() {
  if (!serviceRoleKey) throw new Error('Push notification storage is not configured.')
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json',
  }
}

function subscriptionsUrl() {
  if (!supabaseUrl) throw new Error('Push notification storage is not configured.')
  return `${supabaseUrl}/rest/v1/admin_push_subscriptions`
}

export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  if (!publicKey || !process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_SUBJECT) {
    return NextResponse.json({ error: 'Web push is not configured. Add the VAPID public key, private key, and subject to the deployment environment.' }, { status: 503 })
  }
  return NextResponse.json({ publicKey }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  if (!supabaseUrl || !serviceRoleKey) return NextResponse.json({ error: 'Push notification storage is not configured.' }, { status: 503 })

  let subscription: {
    endpoint?: unknown
    keys?: { p256dh?: unknown; auth?: unknown }
  }
  try {
    subscription = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid push subscription.' }, { status: 400 })
  }
  if (
    typeof subscription.endpoint !== 'string' ||
    subscription.endpoint.length > 2048 ||
    !subscription.endpoint.startsWith('https://') ||
    typeof subscription.keys?.p256dh !== 'string' ||
    typeof subscription.keys.auth !== 'string'
  ) {
    return NextResponse.json({ error: 'Invalid push subscription.' }, { status: 400 })
  }

  const response = await fetch(`${subscriptionsUrl()}?on_conflict=endpoint`, {
    method: 'POST',
    headers: { ...databaseHeaders(), Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      subscription,
      updated_at: new Date().toISOString(),
    }),
  })
  if (!response.ok) {
    console.error('Unable to save admin push subscription:', await response.text())
    return NextResponse.json({ error: 'Unable to save this device for order notifications.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  if (!supabaseUrl || !serviceRoleKey) return NextResponse.json({ error: 'Push notification storage is not configured.' }, { status: 503 })

  let body: { endpoint?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid push subscription.' }, { status: 400 })
  }
  if (typeof body.endpoint !== 'string' || !body.endpoint.startsWith('https://')) {
    return NextResponse.json({ error: 'Invalid push subscription.' }, { status: 400 })
  }

  const query = new URLSearchParams({ endpoint: `eq.${body.endpoint}` })
  const response = await fetch(`${subscriptionsUrl()}?${query}`, {
    method: 'DELETE',
    headers: databaseHeaders(),
  })
  if (!response.ok) {
    console.error('Unable to remove admin push subscription:', await response.text())
    return NextResponse.json({ error: 'Unable to disable order notifications on this device.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
