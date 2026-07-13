import { useState, useEffect, useCallback } from 'react';

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export function useSystemNotifications() {
  const [permission, setPermission] = useState<NotificationPermissionState>('default');
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [isPwa, setIsPwa] = useState<boolean>(false);

  // Check current permission state and support
  const updatePermissionState = useCallback(() => {
    if (!('Notification' in window)) {
      setIsSupported(false);
      setPermission('unsupported');
      return;
    }

    setIsSupported(true);
    setPermission(Notification.permission as NotificationPermissionState);

    // Detect if running as standalone PWA (Home Screen)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                          (window.navigator as any).standalone || 
                          document.referrer.includes('android-app://');
    setIsPwa(!!isStandalone);
  }, []);

  useEffect(() => {
    updatePermissionState();
    
    // Check if permission API changes
    if ('permissions' in navigator) {
      navigator.permissions.query({ name: 'notifications' as any })
        .then((notificationPerm) => {
          notificationPerm.onchange = () => {
            updatePermissionState();
          };
        })
        .catch(() => {});
    }
  }, [updatePermissionState]);

  // Request browser permission
  const requestPermission = async (): Promise<NotificationPermissionState> => {
    if (!('Notification' in window)) {
      return 'unsupported';
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result as NotificationPermissionState);
      return result as NotificationPermissionState;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      // Safari older versions might require a callback
      return new Promise((resolve) => {
        try {
          Notification.requestPermission((result) => {
            setPermission(result as NotificationPermissionState);
            resolve(result as NotificationPermissionState);
          });
        } catch (e) {
          resolve(Notification.permission as NotificationPermissionState);
        }
      });
    }
  };

  // Centralized sender that works on iOS Safari (via Service Worker) and all other browsers
  const sendNotification = useCallback(async (title: string, message: string, options: NotificationOptions = {}) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return false;
    }

    const defaultOptions = {
      body: message,
      icon: '/icon.svg',
      badge: '/icon.svg',
      vibrate: [200, 100, 200],
      tag: 'tutorflow-notification',
      renotify: true,
      ...options
    } as any;

    // On iOS Safari & Chrome Mobile, registering via Service Worker registration is mandatory
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.showNotification(title, defaultOptions);
          return true;
        }
      } catch (e) {
        console.warn('Failed to send notification via Service Worker, falling back to Web API:', e);
      }
    }

    // Fallback to traditional window Notification API
    try {
      new Notification(title, defaultOptions);
      return true;
    } catch (e) {
      console.error('Failed to trigger native Notification constructor:', e);
      return false;
    }
  }, []);

  // Send a test notification with an optional delay (so the user can leave/lock their phone to test)
  const sendTestNotification = useCallback((delaySeconds: number = 0) => {
    const title = 'TutorFlow Studio 🔔';
    const message = 'Thông báo hệ thống hoạt động hoàn hảo! Giờ đây bạn sẽ không bỏ lỡ bất kỳ buổi học hay bài tập mới nào.';

    if (delaySeconds <= 0) {
      sendNotification(title, message);
    } else {
      setTimeout(() => {
        sendNotification(title, message);
      }, delaySeconds * 1000);
    }
  }, [sendNotification]);

  return {
    permission,
    isSupported,
    isPwa,
    requestPermission,
    sendNotification,
    sendTestNotification,
    refreshStatus: updatePermissionState
  };
}
