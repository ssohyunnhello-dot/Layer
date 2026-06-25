// Service Worker for Layer App - Push Notifications + App Shell Caching
const CACHE_NAME = 'layer-app-v3';
const APP_SHELL_CACHE = 'layer-shell-v1';

// App Shell resources to pre-cache
const APP_SHELL_URLS = [
  '/main',
  '/manifest.json',
  '/icon.png'
];

// Install event - pre-cache app shell
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Install');
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => {
      return cache.addAll(APP_SHELL_URLS).catch((err) => {
        console.log('[ServiceWorker] Pre-cache failed (non-critical):', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activate');
  const validCaches = [CACHE_NAME, APP_SHELL_CACHE];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => !validCaches.includes(name))
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch event - only handle offline fallback for navigation
self.addEventListener('fetch', (event) => {
  // Only intercept navigation requests (not XHR, not assets)
  if (event.request.mode !== 'navigate') return;

  event.respondWith(
    fetch(event.request).catch(() => {
      // Only provide offline fallback when network fails
      return caches.match(event.request).then((cached) => {
        return cached || new Response(
          '<html><body style="background:#030712;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif"><div style="text-align:center"><h1>Layer</h1><p>오프라인 상태입니다</p><p>네트워크 연결을 확인해주세요</p></div></body></html>',
          { headers: { 'Content-Type': 'text/html' } }
        );
      });
    })
  );
});

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('[ServiceWorker] Push Received');

  let data = {
    title: 'Layer 알림',
    body: '새로운 알림이 있습니다',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: 'layer-notification',
    requireInteraction: false,
    vibrate: [200, 100, 200],
    actions: [],
    data: {}
  };

  try {
    if (event.data) {
      const payload = event.data.json();
      data = { ...data, ...payload };
    }
  } catch (e) {
    console.error('[ServiceWorker] Failed to parse push data:', e);
  }

  // 전화 알림인 경우 특별 처리
  const isCallNotification = ['incoming_call', 'video_call', 'screen_share_call'].includes(data.data?.type);

  const options = {
    body: data.body,
    icon: data.icon || '/favicon.ico',
    badge: data.badge || '/favicon.ico',
    tag: data.tag || (isCallNotification ? `call-${Date.now()}` : 'layer-notification'),
    requireInteraction: isCallNotification ? true : (data.requireInteraction || false),
    silent: false,
    data: data.data || {}
  };

  // 전화 알림: 강한 진동 패턴 (벨소리처럼)
  if (isCallNotification) {
    options.vibrate = [500, 200, 500, 200, 500, 200, 500, 200, 500];
    options.actions = [
      { action: 'accept', title: '✓ 받기', icon: '/favicon.ico' },
      { action: 'reject', title: '✕ 거절', icon: '/favicon.ico' }
    ];
    options.renotify = true; // 같은 태그여도 다시 알림
  } else {
    options.vibrate = data.vibrate || [200, 100, 200];
    options.actions = data.actions || [];
  }

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('[ServiceWorker] Notification clicked:', event.action);
  event.notification.close();

  const data = event.notification.data || {};
  let url = '/';
  let shouldNavigate = true;

  // 거절 버튼 클릭 시
  if (event.action === 'reject') {
    // 거절 API 호출 (백그라운드에서)
    if (data.rejectUrl) {
      fetch(data.rejectUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin'
      }).catch(e => console.log('[ServiceWorker] Reject failed:', e));
    }
    shouldNavigate = false;
  }

  // 수락 버튼 또는 알림 자체 클릭 시
  if (event.action === 'accept' || (!event.action && shouldNavigate)) {
    // 알림 타입에 따른 URL 결정
    switch (data.type) {
      case 'incoming_call':
        url = data.acceptUrl || data.url || '/voice';
        break;
      case 'video_call':
        url = data.acceptUrl || data.url || '/video';
        break;
      case 'screen_share_call':
        url = data.acceptUrl || data.url || '/screen_share';
        break;
      case 'message':
        url = data.url || '/messages';
        break;
      case 'friend_request':
        url = data.url || '/friends';
        break;
      default:
        url = data.url || '/';
    }
  }

  if (!shouldNavigate) return;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // 이미 열린 창이 있으면 포커스하고 URL 이동
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        // 열린 창이 없으면 새 창 열기
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});

// Notification close event (거절로 처리)
self.addEventListener('notificationclose', (event) => {
  console.log('[ServiceWorker] Notification closed');
  const data = event.notification.data || {};

  // 전화 알림이 닫혔으면 거절로 처리
  if (['incoming_call', 'video_call', 'screen_share_call'].includes(data.type)) {
    if (data.rejectUrl) {
      fetch(data.rejectUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin'
      }).catch(e => console.log('[ServiceWorker] Auto-reject failed:', e));
    }
  }
});

// 메시지 수신 (페이지에서 서비스워커로 메시지 전송 시)
self.addEventListener('message', (event) => {
  console.log('[ServiceWorker] Message received:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Background sync (for offline capability)
self.addEventListener('sync', (event) => {
  console.log('[ServiceWorker] Sync event:', event.tag);
});
