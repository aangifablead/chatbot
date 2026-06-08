// Service Worker for handling push notifications
self.addEventListener('install', function(event) {
  console.log('Service Worker installing.');
});

self.addEventListener('activate', function(event) {
  console.log('Service Worker activating.');
});

self.addEventListener('push', function(event) {
  console.log('Push event received:', event);
  
  if (!(self.Notification && self.Notification.permission === 'granted')) {
    console.log('Notifications not permitted');
    return;
  }

  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
      console.log('Push data received:', data);
    } catch (e) {
      console.error('Error parsing push data:', e);
      data = {
        title: 'New Notification',
        body: event.data.text() || 'You have a new message'
      };
    }
  }

  const title = data.title || 'New Notification';
  const options = {
    body: data.body || 'You have a new message',
    icon: data.icon || '/favicon.ico',
    badge: data.badge || '/favicon.ico',
    data: data.data || {},
    timestamp: Date.now()
  };

  console.log('Showing notification:', title, options);
  
  const promiseChain = self.registration.showNotification(title, options);
  event.waitUntil(promiseChain);
});

self.addEventListener('notificationclick', function(event) {
  console.log('Notification clicked:', event);
  event.notification.close();

  // This looks to see if the current is already open and focuses if it is
  event.waitUntil(
    clients.matchAll({
      type: "window"
    })
    .then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});