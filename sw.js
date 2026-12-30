/* ==========================================================================
   SERVICE WORKER - CARPETA ACADÉMICA (MODO OFFLINE Y CACHÉ)
   ========================================================================== */
const CACHE_PREFIX = 'carpeta-academica-';
// 13/12/2026 · REG-001 · Renovar recursos de la vista docente corregida.
// 14/12/2026 · Renovar calendario, diagnóstico y vistas docentes.
// KLMN23 · 15/12/2026 · Recursos de gestión anual
// 30/12/2026 · v3.36 · Autocarga Inscripción/Directorio, cero escrituras pasivas, escapeHtml(0) y PerfCenter (compatible v51)
const CACHE_NAME = 'carpeta-academica-v3.36';
const STATIC_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './logo-ia-polledo-symbol.png',
  './config.js',
  './css/base.css',
  './css/ciclos-52.css',
  './css/sidebar.css',
  './css/asistencia.css',
  './css/registro-diario.css',
  './css/calificaciones.css',
  './css/familias.css',
  './css/inscripcion.css',
  './css/modales.css',
  './js/core/bancos-loader.js',
  './js/core/state-api.js',
  './js/core/perf-center.js',
  './js/core/calendar-config.js',
  './js/vistas/ciclos-escolares.js',
  './js/core/auth-boot.js',
  './js/core/navigation.js',
  './js/core/utils.js',
  './js/core/backup.js',
  './js/core/pwa-manager.js',
  './js/vistas/dashboard.js',
  './js/vistas/registro-diario.js',
  './js/vistas/asistencia.js',
  './js/vistas/academico.js',
  './js/vistas/familias.js',
  './js/vistas/pagos.js',
  './js/vistas/calificaciones.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Precacheando aplicación para modo offline...');
      return cache.addAll(STATIC_ASSETS).catch(err => {
        console.warn('[SW] Algunos recursos estáticos no pudieron precachearse:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => {
          console.log('[SW] Purgando caché obsoleta:', key);
          return caches.delete(key);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // No interceptar peticiones de Google Apps Script o APIs externas
  if (url.hostname.includes('script.google.com') || url.hostname.includes('googleusercontent.com')) {
    return;
  }

  if (event.request.method !== 'GET') {
    return;
  }

  // Estrategia Network-First con fallback a caché (garantiza cambios en vivo inmediatos y soporte offline 100%)
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Fallback offline ante pérdida de conexión
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
  );
});
