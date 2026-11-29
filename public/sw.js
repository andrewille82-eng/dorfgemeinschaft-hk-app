self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'Dorfgemeinschaft HK e.V.', {
      body: data.body || 'Es gibt Neuigkeiten im Dorf!',
      icon: '/logo.png',
      badge: '/logo.png',
      data: { url: 'https://vercel.app' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url || '/'));
});
