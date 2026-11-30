// Service worker do Foco: só recebe os avisos do timer (não guarda nada em cache).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { titulo: 'Foco', texto: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Foco', {
    body: d.texto || '', icon: '/icone-192.png', badge: '/icone-192.png', tag: 'foco-timer', renotify: true,
    vibrate: [300, 120, 300, 120, 300], requireInteraction: true, data: { url: '/#hoje' },
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if ('focus' in c) return c.focus()
    return self.clients.openWindow('/#hoje')
  }))
})
