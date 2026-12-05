/**
 * ============================================================================
 * ARCHIVO: js/core/auth-boot.js
 * MÓDULO: Autenticación, Inicio de Sesión, Cierre de Sesión y Arranque
 * PROPÓSITO GENERAL:
 *   Gestiona el inicio y cierre de sesión docente, la verificación de errores de
 *   sesión y la carga inicial de la aplicación (loadApp), garantizando el
 *   aislamiento de sesión y la limpieza de memoria al cambiar o cerrar sesión.
 *
 * FECHA DE CREACIÓN: Fecha de creación no registrada (Código base del proyecto).
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * ÍNDICE DE SECCIONES:
 *   1. Inicio de sesión docente (login).
 *   2. Cierre de sesión docente con limpieza de estado y notificación (logout).
 *   3. Validación de errores de sesión (isSessionError).
 *   4. Arranque y carga inicial de datos del aula (loadApp).
 *
 * FUNCIONES PRINCIPALES:
 *   login, logout, isSessionError, loadApp.
 *
 * DEPENDENCIAS:
 *   state-api.js (state, sessionToken, SESSION_KEY, BOOTSTRAP_CACHE_KEY, apiRequest, server,
 *   readBootstrapCache, saveBootstrapCache, unlockTeacherApp, hideBoot, showBoot, showLogin, setGasSyncStatus),
 *   window.clearEvalSession, window.syncSessionState, renderAll, setLoading.
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base de login, logout y loadApp.
 *   - 04/12/2026 (Modificación funcional y de privacidad - Etapa 7B.3 Últimos Ajustes Bloqueantes):
 *     * Incorporación de encabezado y documentación JSDoc conforme a la Regla 6 de GEMINI.md.
 *     * Integración real del cierre de sesión y cambio de usuario con 'window.clearEvalSession',
 *       'window.syncSessionState' y eventos de ciclo de vida ('carpeta-session-ended',
 *       'carpeta-session-changed'), asegurando limpieza de 'state.user' y prevención de lectura
 *       de caché de arranque ajeno al iniciar sesión.
 * ============================================================================
 */

// ============================================================================
// SECCIÓN 1: INICIO DE SESIÓN DOCENTE
// ============================================================================

/**
 * TÍTULO: Autenticación e inicio de sesión docente
 * NOMBRE TÉCNICO: login
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Envía credenciales docentes al servidor, registra el token y la identidad del usuario
 *   autenticado en estado global, limpia cualquier sesión previa y carga los datos del grupo.
 *
 * PARA QUÉ SIRVE:
 *   Habilita el acceso autenticado a Carpeta Académica evitando residuos de sesiones anteriores.
 *
 * POR QUÉ SE CREÓ:
 *   Punto de entrada de autenticación docente de la SPA.
 *
 * PARÁMETROS:
 *   @param {Event} e Evento submit del formulario de inicio de sesión.
 *
 * RESULTADO:
 *   @return {Promise<void>}
 *
 * DEPENDENCIAS:
 *   apiRequest, state, sessionToken, SESSION_KEY, BOOTSTRAP_CACHE_KEY, loadApp,
 *   window.clearEvalSession, window.syncSessionState.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Modificación funcional - Etapa 7B.3): Registro de identidad en 'state.user',
 *     limpieza preventiva de estado previo y omisión de caché de arranque obsoleto entre usuarios.
 */
async function login(e) {
  e.preventDefault();
  const form = e.currentTarget;
  $('#loginError').textContent = '';
  const submitBtn = $('button[type="submit"]', form);
  const origText = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Comprobando acceso…';
  }
  setGasSyncStatus('syncing', 'Iniciando sesión…');
  try {
    const rawUsername = String(form.elements.username.value || '').trim();
    const r = await apiRequest('login', [rawUsername, form.elements.password.value], '');

    // Limpiar cualquier estado en memoria o caché de un usuario anterior antes de activar la nueva sesión
    if (typeof window.clearEvalSession === 'function') {
      window.clearEvalSession({ reason: 'login_switch' });
    }
    localStorage.removeItem(BOOTSTRAP_CACHE_KEY);

    sessionToken = r.token;
    localStorage.setItem(SESSION_KEY, sessionToken);

    const resolvedUsername = String(r.username || r.usuario || rawUsername || '').trim();
    const userPayload = resolvedUsername
      ? { username: resolvedUsername, role: r.rol || r.role || 'docente' }
      : null;
    if (typeof state !== 'undefined' && state) {
      state.user = userPayload;
      if (typeof window !== 'undefined' && !window.state) window.state = state;
    }
    if (typeof window !== 'undefined' && window.state) {
      window.state.user = userPayload;
    }

    if (typeof window.syncSessionState === 'function') {
      window.syncSessionState();
    }
    try {
      window.dispatchEvent(new CustomEvent('carpeta-session-changed', { detail: { user: userPayload } }));
    } catch (evErr) {}

    form.elements.password.value = '';
    $('#loginDialog').close();
    setGasSyncStatus('syncing', 'Cargando datos del grupo…');
    await loadApp();
  } catch (error) {
    setGasSyncStatus('hidden');
    showLogin(error.message);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
    setLoading(false);
  }
}

// ============================================================================
// SECCIÓN 2: CIERRE DE SESIÓN DOCENTE
// ============================================================================

/**
 * TÍTULO: Cierre seguro de sesión docente con limpieza de memoria y notificación
 * NOMBRE TÉCNICO: logout
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Anula el token de sesión, limpia la identidad activa y la memoria de módulos académicos
 *   (incluyendo Evaluaciones Trimestrales), elimina claves de sesión/caché y recarga la vista.
 *
 * PARA QUÉ SIRVE:
 *   Evita fugas de memoria o persistencia innecesaria de datos escolares tras cerrar sesión.
 *
 * POR QUÉ SE CREÓ:
 *   Asegurar una terminación limpia de sesión en dispositivos compartidos o personales.
 *
 * PARÁMETROS:
 *   @param {boolean} [confirmFirst=true] Si es true, solicita confirmación interactiva al usuario.
 *
 * RESULTADO:
 *   @return {void}
 *
 * DEPENDENCIAS:
 *   sessionToken, SESSION_KEY, BOOTSTRAP_CACHE_KEY, state, window.clearEvalSession, location.reload.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Modificación funcional - Etapa 7B.3): Integración real con 'window.clearEvalSession',
 *     limpieza de 'state.user' y despacho de evento 'carpeta-session-ended' antes de recargar.
 */
function logout(confirmFirst = true) {
  if (confirmFirst && !confirm('¿Cerrar la sesión de Carpeta Académica?')) return;
  sessionToken = '';
  if (typeof window !== 'undefined' && 'sessionToken' in window) {
    window.sessionToken = '';
  }
  if (typeof state !== 'undefined' && state) {
    state.user = null;
  }
  if (typeof window !== 'undefined' && window.state) {
    window.state.user = null;
  }
  if (typeof window.clearEvalSession === 'function') {
    window.clearEvalSession({ reason: 'logout' });
  }
  try {
    window.dispatchEvent(new CustomEvent('carpeta-session-ended', { detail: { reason: 'logout' } }));
  } catch (evErr) {}
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
  if (typeof location !== 'undefined' && typeof location.reload === 'function') {
    location.reload();
  }
}

// ============================================================================
// SECCIÓN 3: VALIDACIÓN DE ERRORES DE SESIÓN
// ============================================================================

/**
 * TÍTULO: Detección de mensajes de error de sesión expirada o inválida
 * NOMBRE TÉCNICO: isSessionError
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE: Evalúa si un mensaje de error del servidor indica vencimiento o ausencia de sesión.
 * PARA QUÉ SIRVE: Permite activar automáticamente el cierre seguro y el diálogo de acceso.
 * POR QUÉ SE CREÓ: Centralizar el reconocimiento de fallos de autenticación del backend.
 *
 * PARÁMETROS:
 *   @param {string} message Mensaje de error devuelto por el servidor.
 * RESULTADO:
 *   @return {boolean} true si corresponde a un error de sesión.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Creación inicial.
 *   - 04/12/2026 (Modificación exclusivamente documental): Documentación JSDoc conforme a Regla 6.
 */
function isSessionError(message) {
  return /sesión|sesion|inicia sesión|inicia sesion|venció|vencio/i.test(String(message || ''));
}

// ============================================================================
// SECCIÓN 4: ARRANQUE Y CARGA INICIAL DE DATOS
// ============================================================================

/**
 * TÍTULO: Carga autenticada de datos iniciales de la aplicación
 * NOMBRE TÉCNICO: loadApp
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Solicita el paquete de arranque autenticado al backend y actualiza el estado global.
 *   Si detecta expiración de sesión, limpia el estado en memoria de Evaluaciones Trimestrales
 *   y exige nuevo inicio de sesión.
 *
 * PARA QUÉ SIRVE:
 *   Inicializa la interfaz escolar tras la autenticación y protege contra sesiones vencidas.
 *
 * POR QUÉ SE CREÓ:
 *   Orquestar el arranque seguro conectado con Google Apps Script.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO:
 *   @return {Promise<void>}
 *
 * DEPENDENCIAS:
 *   server, state, saveBootstrapCache, renderAll, unlockTeacherApp, hideBoot, showLogin,
 *   isSessionError, window.clearEvalSession.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Modificación funcional - Etapa 7B.3): Limpieza de 'state.user', llamada a
 *     'window.clearEvalSession' y despacho de 'carpeta-session-ended' ante expiración de sesión.
 */
async function loadApp() {
  setGasSyncStatus('syncing', 'Conectando con Google…');
  let slowTimer = setTimeout(() => setGasSyncStatus('slow', 'Google tarda más de lo habitual…'), 7000);
  try {
    let data;
    try {
      data = await server('getBootstrapDataLite');
    } catch (error) {
      if (!/acción solicitada no está permitida/i.test(String(error.message || ''))) throw error;
      data = await server('getBootstrapData');
    }
    clearTimeout(slowTimer);
    Object.assign(state, data);
    saveBootstrapCache(data);
    renderAll();
    unlockTeacherApp();
    hideBoot();
    setLoading(false);
    setGasSyncStatus('synced', '✓ Conectado');
    gasSyncFadeTimer = setTimeout(() => setGasSyncStatus('hidden'), 2200);
  } catch (e) {
    clearTimeout(slowTimer);
    setLoading(false);
    if (isSessionError(e.message)) {
      sessionToken = '';
      if (typeof state !== 'undefined' && state) state.user = null;
      if (typeof window !== 'undefined' && window.state) window.state.user = null;
      if (typeof window.clearEvalSession === 'function') {
        window.clearEvalSession({ reason: 'session_expired' });
      }
      try {
        window.dispatchEvent(new CustomEvent('carpeta-session-ended', { detail: { reason: 'session_expired' } }));
      } catch (evErr) {}
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      hideBoot();
      setGasSyncStatus('hidden');
      showLogin(e.message);
    } else {
      setGasSyncStatus('error', '⚠️ Sin conexión · Reintentar', () => loadApp());
      showBoot('No fue posible cargar los datos. Revisa tu conexión y vuelve a intentarlo.', true);
    }
  }
}
