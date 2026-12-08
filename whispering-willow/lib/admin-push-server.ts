import { sendNotification, setVapidDetails, type PushSubscription } from 'web-push'

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

type PushSubscriptionRow = {
  endpoint: string
  subscription: PushSubscription
}

export async function notifyAdminsOfNewOrder(orderNumber: string | number, total: number) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT
  if (!publicKey || !privateKey || !subject || !supabaseUrl || !serviceRoleKey) {
    console.error('Order push notification skipped: configure VAPID keys, subject, and Supabase service credentials.')
    return
  }

  setVapidDetails(subject, publicKey, privateKey)
  const response = await fetch(`${supabaseUrl}/rest/v1/admin_push_subscriptions?select=endpoint,subscription`, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    cache: 'no-store',
  })
  if (!response.ok) {
    console.error('Unable to load admin push subscriptions:', await response.text())
    return
  }

  const subscriptions = await response.json() as PushSubscriptionRow[]
  const payload = JSON.stringify({
    title: 'New order received',
    body: `Order ${orderNumber} · PKR ${total.toLocaleString('en-PK')}`,
    url: '/admin/orders',
  })
  await Promise.all(subscriptions.map(async ({ endpoint, subscription }) => {
    try {
      await sendNotification(subscription, payload)
    } catch (error) {
      const statusCode = typeof error === 'object' && error !== null && 'statusCode' in error
        ? error.statusCode
        : undefined
      if (statusCode === 404 || statusCode === 410) {
        const query = new URLSearchParams({ endpoint: `eq.${endpoint}` })
        const removeResponse = await fetch(`${supabaseUrl}/rest/v1/admin_push_subscriptions?${query}`, {
          method: 'DELETE',
          headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
        })
        if (!removeResponse.ok) {
          console.error('Unable to remove expired admin push subscription:', await removeResponse.text())
        }
        return
      }
      console.error('Unable to send new-order push notification:', error)
    }
  }))
}
