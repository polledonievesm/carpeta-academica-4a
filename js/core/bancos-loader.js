/* ==========================================================================
   MÓDULO: CARGA OPTIMIZADA BAJO DEMANDA DE BANCOS DE DATOS (LAZY LOADING)
   Última modificación: 31/12/2026 (Etapa C: deduplicación en vuelo y evitar
   descargar 3.6 MB en pantalla de login, Portal Familiar, Inscripción o Save-Data).
   ========================================================================== */
(function () {
  const bankInFlight = new Map();
  const BANK_MAP = {
    pda: { src: 'banco-pda.js', ready: () => Array.isArray(window.BANCO_OBSERVACIONES_PDA) },
    matematicas: { src: 'banco-matematicas.js', ready: () => Array.isArray(window.BANCO_OBSERVACIONES_MATEMATICAS) },
    conducta: { src: 'banco-conducta.js', ready: () => Array.isArray(window.BANCO_OBSERVACIONES_CONDUCTA) }
  };

  window.cargarBanco = function (tipo) {
    const entry = BANK_MAP[tipo];
    if (!entry || entry.ready()) return Promise.resolve();
    if (bankInFlight.has(tipo)) return bankInFlight.get(tipo);

    const p = new Promise((resolve) => {
      const existing = document.querySelector(`script[data-bank-key="${tipo}"]`);
      if (existing) {
        if (entry.ready()) return resolve();
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => resolve(), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = entry.src;
      s.async = true;
      s.setAttribute('data-bank-key', tipo);
      s.onload = () => { bankInFlight.delete(tipo); resolve(); };
      s.onerror = () => { bankInFlight.delete(tipo); resolve(); };
      document.head.appendChild(s);
    });
    bankInFlight.set(tipo, p);
    return p;
  };

  // Precarga selectiva SOLO cuando el docente ya inició sesión (nunca en login, Portal Familiar, Inscripción ni Save-Data)
  function isPublicOrFamilyContext() {
    try {
      const params = new URLSearchParams(location.search || '');
      if (params.get('familia') || params.get('recuperar') || params.get('grupo') || params.get('inscripcion')) return true;
      if (document.body?.classList?.contains('family-mode')) return true;
      if (navigator.connection && (navigator.connection.saveData || /2g/.test(String(navigator.connection.effectiveType || '')))) return true;
    } catch (_) {}
    return false;
  }

  if (typeof window !== 'undefined' && !isPublicOrFamilyContext()) {
    const scheduleTeacherBankPrefetch = () => {
      if (isPublicOrFamilyContext() || !window.state?.bootstrapLoaded) return;
      const run = () => {
        if (isPublicOrFamilyContext() || !window.state?.bootstrapLoaded) return;
        // Precargar primero el banco ligero de conducta (348 KB); PDA y matemáticas se cargan bajo demanda al abrir su módulo
        window.cargarBanco('conducta');
      };
      if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 6000 });
      else setTimeout(run, 4000);
    };
    window.addEventListener('carpeta-session-changed', () => setTimeout(scheduleTeacherBankPrefetch, 4500));
  }

  // ==========================================================================
  // CARGA BAJO DEMANDA DE BIBLIOTECAS PESADAS EXTERNAS (PDF.js y Tesseract.js)
  // 31/12/2026 · Etapa F (§8) · Evita descargar PDF.js y Tesseract.js en arranque;
  // se cargan solo al primer uso con deduplicación en vuelo y reutilización posterior.
  // ==========================================================================
  const PDFJS_CDN_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const TESSERACT_CDN_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

  const cdnInFlight = new Map();

  function loadExternalScriptOnce(key, src, readyCheck) {
    if (readyCheck()) return Promise.resolve(true);
    if (cdnInFlight.has(key)) return cdnInFlight.get(key);

    const promise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-lazy-lib="${key}"]`);
      if (existing) {
        if (readyCheck()) return resolve(true);
        existing.addEventListener('load', () => {
          cdnInFlight.delete(key);
          readyCheck() ? resolve(true) : reject(new Error(`La biblioteca ${key} cargó sin inicializar.`));
        }, { once: true });
        existing.addEventListener('error', () => {
          cdnInFlight.delete(key);
          reject(new Error(`No se pudo descargar ${key}. Revisa tu conexión a internet.`));
        }, { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.setAttribute('data-lazy-lib', key);
      script.onload = () => {
        cdnInFlight.delete(key);
        if (readyCheck()) resolve(true);
        else reject(new Error(`La biblioteca ${key} no se inicializó correctamente.`));
      };
      script.onerror = () => {
        cdnInFlight.delete(key);
        script.remove();
        reject(new Error(`No se pudo descargar ${key}. Revisa tu conexión a internet.`));
      };
      document.head.appendChild(script);
    });
    cdnInFlight.set(key, promise);
    return promise;
  }

  window.ensurePdfJsLoaded = async function () {
    if (typeof window.pdfjsLib !== 'undefined') {
      if (window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
      }
      return window.pdfjsLib;
    }
    await loadExternalScriptOnce('pdfjs', PDFJS_CDN_URL, () => typeof window.pdfjsLib !== 'undefined');
    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
    }
    return window.pdfjsLib;
  };

  window.ensureTesseractLoaded = async function () {
    if (typeof window.Tesseract !== 'undefined' && typeof window.Tesseract.recognize === 'function') {
      return window.Tesseract;
    }
    await loadExternalScriptOnce('tesseract', TESSERACT_CDN_URL, () => typeof window.Tesseract !== 'undefined' && typeof window.Tesseract.recognize === 'function');
    return window.Tesseract;
  };
})();
