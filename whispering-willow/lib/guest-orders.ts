export type GuestOrderReference = {
  orderNumber: string
  trackingToken: string
}

const guestOrdersStorageKey = 'whispering-willow-guest-orders'

export function getGuestOrderReferences(): GuestOrderReference[] {
  try {
    const storedOrders = localStorage.getItem(guestOrdersStorageKey)
    if (!storedOrders) return []
    const parsedOrders = JSON.parse(storedOrders) as unknown
    if (!Array.isArray(parsedOrders)) return []
    return parsedOrders.filter((order): order is GuestOrderReference =>
      typeof order === 'object' &&
      order !== null &&
      typeof order.orderNumber === 'string' &&
      typeof order.trackingToken === 'string',
    )
  } catch {
    return []
  }
}

export function saveGuestOrderReference(reference: GuestOrderReference) {
  try {
    const references = getGuestOrderReferences()
    const updatedReferences = [
      reference,
      ...references.filter((order) => order.orderNumber !== reference.orderNumber),
    ]
    localStorage.setItem(guestOrdersStorageKey, JSON.stringify(updatedReferences))
    return true
  } catch {
    return false
  }
}
