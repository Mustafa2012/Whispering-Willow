import { customerSupabase } from '@/lib/customer-browser'

export const adminSessionKey = 'whispering-willow-admin-authenticated'
export const adminPasswordSessionKey = 'whispering-willow-admin-password'

export async function hasAdminAccess() {
  const sessionPassword = sessionStorage.getItem(adminPasswordSessionKey)
  if (sessionPassword) {
    const passwordResponse = await fetch('/api/admin/auth', {
      headers: { 'x-admin-password': sessionPassword },
      cache: 'no-store',
    })
    if (passwordResponse.ok) {
      sessionStorage.setItem(adminSessionKey, 'true')
      return true
    }
    if (passwordResponse.status !== 401 && passwordResponse.status !== 403) {
      throw new Error('Unable to verify your admin credentials. Please try again.')
    }

    sessionStorage.removeItem(adminPasswordSessionKey)
    sessionStorage.removeItem(adminSessionKey)
  }

  const response = await fetch('/api/admin/auth', { cache: 'no-store' })
  if (response.ok) {
    sessionStorage.setItem(adminSessionKey, 'true')
    return true
  }

  if (!customerSupabase) return false
  const { data, error } = await customerSupabase.auth.getSession()
  if (error) throw error
  const accessToken = data.session?.access_token
  if (!accessToken) return false

  const sessionResponse = await fetch('/api/admin/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken }),
  })
  if (!sessionResponse.ok) {
    if (sessionResponse.status === 401 || sessionResponse.status === 403) return false
    const result = await sessionResponse.json() as { error?: string }
    throw new Error(result.error || 'Unable to verify your signed-in account.')
  }

  sessionStorage.setItem(adminSessionKey, 'true')
  return true
}
