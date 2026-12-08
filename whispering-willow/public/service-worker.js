self.addEventListener('push', (event) => {
  if (!event.data) return

  const notification = event.data.json()
  event.waitUntil(self.registration.showNotification(notification.title, {
    body: notification.body,
    icon: '/favicon.ico',
    data: { url: notification.url || '/admin/orders' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = new URL(event.notification.data?.url || '/admin/orders', self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    const existingClient = clients.find((client) => client.url === targetUrl)
    if (existingClient) return existingClient.focus()
    return self.clients.openWindow(targetUrl)
  }))
})
