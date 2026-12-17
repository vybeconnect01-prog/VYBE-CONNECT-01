/* eslint-disable no-restricted-globals */
// Vybe Connect Firebase Cloud Messaging background service worker
// Handles incoming Web Push / FCM notifications when the tab is backgrounded or closed.

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { notification: { title: 'VYBE CONNECT', body: event.data.text() } };
  }

  const notif = payload.notification || {};
  const data = payload.data || {};
  const title = notif.title || data.title || 'New message on VYBE CONNECT';
  const body = notif.body || data.body || 'You have a new direct message.';
  const threadId = typeof data.threadId === 'string' ? data.threadId : '';
  const tag =
    typeof data.sourceMessageId === 'string' && data.sourceMessageId
      ? `vybe-dm-${data.sourceMessageId}`
      : threadId
        ? `vybe-thread-${threadId}`
        : `vybe-notif-${Date.now()}`;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag,
      renotify: false,
      data: {
        threadId,
        url: threadId ? `/?openThread=${encodeURIComponent(threadId)}` : '/',
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/') || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'vybe-open-thread',
            threadId: event.notification.data?.threadId || '',
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
