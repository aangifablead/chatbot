// Notification Service for handling web push notifications
import API from '../api';

class NotificationService {
  constructor() {
    this.permission = 'default';
    this.isEnabled = false;
    this.subscription = null;
  }

  // Request permission for notifications
  async requestPermission() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.warn('Push notifications not supported');
      return false;
    }

    // Don't auto-request if user explicitly disabled
    if (localStorage.getItem('push_disabled') === 'true') {
      console.log('Push explicitly disabled by user');
      this.isEnabled = false;
      return false;
    }

    try {
      // Check if we already have permission
      if (Notification.permission === 'granted') {
        this.permission = 'granted';
        this.isEnabled = true;
        // Register service worker and subscribe if needed
        const registration = await navigator.serviceWorker.register('/sw.js');
        await this.subscribeUserToPush(registration);
        return true;
      }

      // Register service worker first
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service worker registered:', registration);
      
      // Request permission
      this.permission = await Notification.requestPermission();
      this.isEnabled = this.permission === 'granted';
      console.log('Notification permission:', this.permission);
      
      if (this.isEnabled) {
        await this.subscribeUserToPush(registration);
      }
      
      return this.isEnabled;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  // Subscribe user to push notifications
  async subscribeUserToPush(registration) {
    try {
      // Get the public key from the server
      const response = await API.get('/notification/vapid-public-key');
      const publicKey = response.data.publicKey;
      console.log('VAPID public key received:', publicKey);

      // Subscribe to push notifications
      this.subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(publicKey)
      });
      
      console.log('Push subscription created:', this.subscription);

      // Send subscription to server
      const subscribeResponse = await API.post('/notification/subscribe', { subscription: this.subscription });
      console.log('Subscription saved to server:', subscribeResponse.data);
    } catch (error) {
      console.error('Error subscribing to push notifications:', error);
      // Reset state if subscription fails
      this.subscription = null;
      this.isEnabled = false;
    }
  }

  // Convert base64 to Uint8Array
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Show a notification (for backward compatibility)
  showNotification(title, options = {}) {
    // If notifications aren't enabled, don't try to show them
    if (!this.isEnabled) {
      console.log('Notifications not enabled, skipping showNotification');
      return;
    }

    try {
      const defaultOptions = {
        icon: '/favicon.ico',
        badge: '/favicon.ico'
      };

      const notificationOptions = { ...defaultOptions, ...options };
      
      // If we have a service worker, use push notifications
      if ('serviceWorker' in navigator) {
        console.log('Using service worker for notifications');
        // The actual push notifications are handled by the service worker
        return;
      }
      
      // Fallback to regular notifications
      console.log('Using fallback browser notifications');
      new Notification(title, notificationOptions);
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  }

  // Check if notifications are enabled
  isNotificationEnabled() {
    return this.isEnabled && this.subscription !== null;
  }

  // Toggle notification status
  async toggleNotifications(enable) {
    if (enable && !this.isEnabled) {
      // Try to enable notifications
      localStorage.removeItem('push_disabled');
      return await this.requestPermission();
    } else if (!enable && this.isEnabled) {
      // Disable notifications - remove subscription from server
      localStorage.setItem('push_disabled', 'true');
      try {
        if (this.subscription) {
          await API.delete('/notification/subscribe');
        }
        this.isEnabled = false;
        this.subscription = null;
      } catch (error) {
        console.error('Error disabling notifications:', error);
      }
    }
    return this.isEnabled;
  }
}

// Create singleton instance
const notificationService = new NotificationService();

export default notificationService;