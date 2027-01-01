/* ==========================================================================
   SERVICE WORKER — PORTAFOLIO DOCENTE (MODO OFFLINE Y CONTROL DE CACHÉ)
   Nombre técnico: sw.js
   Última modificación: 01/01/2027 (Etapa K · v3.39 — Corrección de recargas
   manuales multi-dispositivo, actualización de totales en Pagos y guardia tardía).
   ========================================================================== */
const CACHE_PREFIX = 'carpeta-academica-';
// 13/12/2026 · REG-001 · Renovar recursos de la vista docente corregida.
// 14/12/2026 · Renovar calendario, diagnóstico y vistas docentes.
// KLMN23 · 15/12/2026 · Recursos de gestión anual
// 30/12/2026 · v3.36 · Autocarga Inscripción/Directorio, cero escrituras pasivas, escapeHtml(0) y PerfCenter
// 31/12/2026 · v3.37 · Portafolio Docente, paleta oficial, menú de usuario, REG-019, respaldos v3, PerfCenter por visita, PDF/OCR diferidos.
// 01/01/2027 · v3.38 (Etapa J) · Caché RAM aislada (PortafolioRamCache), renderizado diferido P1, eliminación de RPC redundantes P1–P7.
// 01/01/2027 · v3.39 (Etapa K) · Recargas manuales limpian caché RAM para cambios multi-dispositivo, actualización de totales en backPaymentEvents() y descarte de detalle tardío fuera de #payments.
const CACHE_NAME = 'carpeta-academica-v3.39';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './logo-ia-polledo-symbol.png',
  './config.js',
  './css/base.css',
  './css/ciclos-52.css',
  './css/sidebar.css',
  './css/registro-diario.css',
  './css/calificaciones.css',
  './css/familias.css',
  './css/inscripcion.css',
  './css/modales.css',
  './css/expediente.css',
  './css/asistencia.css',
  './css/evaluaciones-trimestrales.css',
  './planning-calendar.js',
  './nem4-catalog.js',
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
  './js/vistas/importar-alumnos.js',
  './js/vistas/expediente.js',
  './js/vistas/dashboard.js',
  './js/vistas/registro-diario.js',
  './js/vistas/asistencia.js',
  './js/vistas/academico.js',
  './js/vendor/qrcode-generator.min.js',
  './js/vistas/familias.js',
  './js/vistas/pagos.js',
  './js/vistas/calificaciones.js',
  './js/vistas/evaluaciones-trimestrales.js',
  './enrollment.js',
  './enhancements.js',
  './academic-v2.js',
  './pda-observations.js',
  './registro-jornada.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[SW] Precacheando Portafolio Docente ' + CACHE_NAME + '...');
      // Usar cache: 'reload' evita mezclar archivos v3.36 de la caché HTTP con v3.37.
      await Promise.all(
        STATIC_ASSETS.map(async (assetUrl) => {
          try {
            const req = new Request(assetUrl, { cache: 'reload' });
            const res = await fetch(req);
            if (res && res.ok) {
              await cache.put(assetUrl, res);
            }
          } catch (err) {
            console.warn('[SW] No se pudo precachear recurso:', assetUrl, err);
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        // Purga exclusiva por prefijo carpeta-academica-: preserva cachés ajenas y nunca toca localStorage/borradores.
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

  // Solo cachear recursos del mismo origen; evitar mezclar cachés externas.
  if (url.origin !== self.location.origin) {
    return;
  }

  // Estrategia Network-First con fallback a la caché activa de esta versión (evita mezclar versiones).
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
        return caches.open(CACHE_NAME).then((cache) => {
          return cache.match(event.request).then((cachedResponse) => {
            if (cachedResponse) return cachedResponse;
            if (event.request.mode === 'navigate') {
              return cache.match('./index.html');
            }
            return undefined;
          });
        });
      })
  );
});
