const BASE_URL = 'https://dorfgemeinschaft-hk-app.vercel.app';

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const targetUrl = data.tab ? `${BASE_URL}?tab=${encodeURIComponent(data.tab)}` : BASE_URL;

  event.waitUntil(
    self.registration.showNotification(data.title || 'Dorfgemeinschaft HK e.V.', {
      body: data.body || 'Es gibt Neuigkeiten im Dorf!',
      icon: '/logo.png',
      badge: '/logo.png',
      data: { url: targetUrl }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || BASE_URL;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(BASE_URL) && 'navigate' in client) {
          return client.navigate(targetUrl).then((c) => c?.focus());
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
