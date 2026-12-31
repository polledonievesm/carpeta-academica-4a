/* ==========================================================================
   MÓDULO: GESTOR DE PWA, INSTALACIÓN Y MONITOREO DE CONECTIVIDAD OFFLINE
   Nombre técnico: js/core/pwa-manager.js
   Última modificación: 31/12/2026 (Candidata v3.37 — Registro updateViaCache:'none'
   y aviso seguro de actualización sin borrar borradores ni recargar a la fuerza).
   ========================================================================== */

let deferredInstallPrompt = null;
let hadSwControllerOnLoad = false;

// Registro de Service Worker
if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
  hadSwControllerOnLoad = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadSwControllerOnLoad) {
      hadSwControllerOnLoad = true;
      return;
    }
    const hasDrafts = typeof window.hasUnsavedChanges === 'function' ? Boolean(window.hasUnsavedChanges()) : false;
    if (typeof window.toast === 'function') {
      window.toast(
        hasDrafts
          ? 'Actualización de Portafolio Docente lista. Tus borradores se conservan intactos; guarda tus cambios y recarga cuando termines.'
          : 'Portafolio Docente se actualizó en segundo plano. Recarga la página cuando gustes para aplicar la versión nueva.',
        false
      );
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(reg => {
        console.log('[PWA] Service Worker registrado con éxito en alcance:', reg.scope);
        try { reg.update(); } catch (_) {}
      })
      .catch(err => {
        console.warn('[PWA] Fallo al registrar Service Worker:', err);
      });
  });
}

// Monitoreo de Conectividad (Online / Offline)
function handleOnlineStatus() {
  const offlineBadge = document.getElementById('offlineSyncBadge');
  if (navigator.onLine) {
    if (offlineBadge) {
      offlineBadge.style.display = 'none';
    }
    toast('✓ Conectado a internet. Sincronizando...', false);
    if (typeof syncBootstrapInBackground === 'function') {
      syncBootstrapInBackground();
    }
  } else {
    if (!offlineBadge) {
      createOfflineBadge();
    } else {
      offlineBadge.style.display = 'inline-flex';
    }
    toast('Modo sin conexión. Puedes continuar trabajando; tus borradores se guardan localmente.', false);
  }
}

function createOfflineBadge() {
  const badge = document.createElement('div');
  badge.id = 'offlineSyncBadge';
  badge.style.cssText = 'position:fixed;bottom:16px;right:16px;background:#073242;color:#ffffff;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(7,50,66,0.32);z-index:9999;border:1.5px solid #90D5C3;';
  badge.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F6DA9E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" x2="22" y1="2" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/></svg><span>Modo sin conexión (Guardado local)</span>';
  document.body.appendChild(badge);
}

window.addEventListener('online', handleOnlineStatus);
window.addEventListener('offline', handleOnlineStatus);

// Manejo del evento de instalación en celular/PC
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;

  const installBtn = document.getElementById('pwaInstallBtn');
  if (installBtn) {
    installBtn.style.display = 'inline-flex';
    installBtn.onclick = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choiceResult = await deferredInstallPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        toast('¡Gracias por instalar Portafolio Docente!', false);
      }
      deferredInstallPrompt = null;
      installBtn.style.display = 'none';
    };
  }
});

window.addEventListener('appinstalled', () => {
  console.log('[PWA] Aplicación instalada exitosamente.');
  deferredInstallPrompt = null;
  const installBtn = document.getElementById('pwaInstallBtn');
  if (installBtn) installBtn.style.display = 'none';
});
