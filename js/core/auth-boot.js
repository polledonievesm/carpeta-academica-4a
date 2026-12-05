/**
 * ============================================================================
 * ARCHIVO: js/core/auth-boot.js
 * MÓDULO: Autenticación, Inicio de Sesión, Cierre de Sesión y Arranque
 * PROPÓSITO GENERAL:
 *   Gestiona el inicio y cierre de sesión docente, la verificación de errores de
 *   sesión y la carga inicial de la aplicación (loadApp), utilizando la limpieza
 *   unificada y generación de sesión de state-api.js para prevenir fugas de datos
 *   o restauración de respuestas tardías.
 *
 * FECHA DE CREACIÓN: Fecha de creación no registrada (Código base del proyecto).
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * ÍNDICE DE SECCIONES:
 *   1. Inicio de sesión docente (login).
 *   2. Cierre de sesión docente con limpieza unificada (logout).
 *   3. Validación de errores de sesión (isSessionError).
 *   4. Arranque y carga inicial autenticada de datos del aula (loadApp).
 *
 * FUNCIONES PRINCIPALES:
 *   login, logout, isSessionError, loadApp.
 *
 * DEPENDENCIAS:
 *   state-api.js (state, sessionToken, SESSION_KEY, BOOTSTRAP_CACHE_KEY, apiRequest, server,
 *   saveBootstrapCache, unlockTeacherApp, hideBoot, showBoot, showLogin, setGasSyncStatus,
 *   getSessionGeneration, clearTeacherSession, beginAuthenticatedSession),
 *   window.clearEvalSession, window.syncSessionState, renderAll, setLoading.
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base de login, logout y loadApp.
 *   - 04/12/2026 (Modificación funcional y de privacidad - Etapa 7B.3 Últimos Ajustes Bloqueantes):
 *     * Incorporación de encabezado y documentación JSDoc conforme a la Regla 6 de GEMINI.md.
 *     * Integración real del cierre de sesión y cambio de usuario con 'window.clearEvalSession',
 *       'window.syncSessionState' y eventos de ciclo de vida ('carpeta-session-ended',
 *       'carpeta-session-changed').
 *   - 04/12/2026 (Modificación funcional y de seguridad — Seguridad Transversal):
 *     * Unificación completa con 'beginAuthenticatedSession', 'clearTeacherSession' y
 *       'getSessionGeneration' de state-api.js en login, logout y loadApp.
 *     * Descarte estricto de respuestas tardías en loadApp cuando cambia la generación de sesión.
 * ============================================================================
 */

// ============================================================================
// SECCIÓN 1: INICIO DE SESIÓN DOCENTE
// ============================================================================

/**
 * TÍTULO: Autenticación e inicio de sesión docente con generación única de sesión
 * NOMBRE TÉCNICO: login
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Envía credenciales docentes al servidor, inicializa una nueva generación de sesión
 *   mediante 'beginAuthenticatedSession' (limpiando cualquier residuo previo) y carga los
 *   datos escolares exclusivamente por vía autenticada.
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
 *   apiRequest, beginAuthenticatedSession, loadApp, setGasSyncStatus, showLogin, setLoading.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Etapa 7B.3): Registro de identidad en 'state.user' y limpieza preventiva.
 *   - 04/12/2026 (Seguridad Transversal): Delegación en 'beginAuthenticatedSession' con generación de sesión.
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

    const resolvedUsername = String(r.username || r.usuario || rawUsername || '').trim();
    const userPayload = resolvedUsername
      ? { username: resolvedUsername, role: r.rol || r.role || 'docente' }
      : null;

    if (typeof beginAuthenticatedSession === 'function') {
      beginAuthenticatedSession(r.token, userPayload);
    } else {
      if (typeof window.clearEvalSession === 'function') {
        window.clearEvalSession({ reason: 'login_switch' });
      }
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      sessionToken = r.token;
      localStorage.setItem(SESSION_KEY, sessionToken);
      if (typeof state !== 'undefined' && state) state.user = userPayload;
      if (typeof window !== 'undefined' && window.state) window.state.user = userPayload;
      if (typeof window.syncSessionState === 'function') window.syncSessionState();
      try {
        window.dispatchEvent(new CustomEvent('carpeta-session-changed', { detail: { user: userPayload } }));
      } catch (_) {}
    }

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
 * TÍTULO: Cierre seguro y unificado de sesión docente
 * NOMBRE TÉCNICO: logout
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Ejecuta la limpieza unificada de sesión ('clearTeacherSession'), invalidando peticiones
 *   en vuelo, limpiando identidad, memoria académica, cachés sensibles y despachando
 *   'carpeta-session-ended' antes de recargar la aplicación.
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
 *   clearTeacherSession (state-api.js) con respaldo local si se ejecuta de forma aislada.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Etapa 7B.3): Integración con 'window.clearEvalSession' y evento 'carpeta-session-ended'.
 *   - 04/12/2026 (Seguridad Transversal): Unificación total mediante 'clearTeacherSession'.
 */
function logout(confirmFirst = true) {
  if (confirmFirst && !confirm('¿Cerrar la sesión de Carpeta Académica?')) return;
  if (typeof clearTeacherSession === 'function') {
    clearTeacherSession({ reason: 'logout', showLoginModal: false, reload: true });
    return;
  }
  sessionToken = '';
  if (typeof window !== 'undefined' && 'sessionToken' in window) window.sessionToken = '';
  if (typeof state !== 'undefined' && state) state.user = null;
  if (typeof window !== 'undefined' && window.state) window.state.user = null;
  if (typeof window.clearEvalSession === 'function') window.clearEvalSession({ reason: 'logout' });
  try {
    window.dispatchEvent(new CustomEvent('carpeta-session-ended', { detail: { reason: 'logout' } }));
  } catch (_) {}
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
 * PARA QUÉ SIRVE: Permite activar automáticamente la limpieza unificada y el diálogo de acceso.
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
 * TÍTULO: Carga autenticada de datos iniciales de la aplicación con control de generación
 * NOMBRE TÉCNICO: loadApp
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Solicita el paquete de arranque autenticado al backend, descarta respuestas tardías
 *   si la generación de sesión cambió, guarda solo configuración no sensible y ejecuta
 *   'clearTeacherSession' ante expiración de sesión.
 *
 * PARA QUÉ SIRVE:
 *   Inicializa la interfaz escolar tras la autenticación impidiendo fugas entre sesiones.
 *
 * POR QUÉ SE CREÓ:
 *   Orquestar el arranque seguro conectado con Google Apps Script.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO:
 *   @return {Promise<void>}
 *
 * DEPENDENCIAS:
 *   server, state, getSessionGeneration, saveBootstrapCache, clearTeacherSession,
 *   renderAll, unlockTeacherApp, hideBoot, showLogin, isSessionError.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Etapa 7B.3): Limpieza de 'state.user' y llamada a 'window.clearEvalSession'.
 *   - 04/12/2026 (Seguridad Transversal): Verificación de generación de sesión y limpieza
 *     unificada mediante 'clearTeacherSession'.
 */
async function loadApp() {
  const reqGen = (typeof getSessionGeneration === 'function') ? getSessionGeneration() : 0;
  const isCurrentGen = () => (typeof getSessionGeneration !== 'function') || getSessionGeneration() === reqGen;

  setGasSyncStatus('syncing', 'Conectando con Google…');
  let slowTimer = setTimeout(() => {
    if (isCurrentGen()) setGasSyncStatus('slow', 'Google tarda más de lo habitual…');
  }, 7000);
  try {
    let data;
    try {
      data = await server('getBootstrapDataLite');
    } catch (error) {
      if (!isCurrentGen()) return;
      if (!/acción solicitada no está permitida/i.test(String(error.message || ''))) throw error;
      data = await server('getBootstrapData');
    }
    clearTimeout(slowTimer);

    // Descartar respuesta tardía perteneciente a una sesión cerrada o reemplazada
    if (!isCurrentGen() || !sessionToken) return;

    const currentUser = state.user;
    Object.assign(state, data);
    if (currentUser && !state.user) state.user = currentUser;
    saveBootstrapCache(data);
    renderAll();
    unlockTeacherApp();
    hideBoot();
    setLoading(false);
    setGasSyncStatus('synced', '✓ Conectado');
    gasSyncFadeTimer = setTimeout(() => {
      if (isCurrentGen()) setGasSyncStatus('hidden');
    }, 2200);
  } catch (e) {
    clearTimeout(slowTimer);
    if (!isCurrentGen()) return;
    setLoading(false);
    if (isSessionError(e.message)) {
      if (typeof clearTeacherSession === 'function') {
        clearTeacherSession({
          reason: 'session_expired',
          message: e.message,
          showLoginModal: true,
          reload: false
        });
      } else {
        sessionToken = '';
        if (typeof state !== 'undefined' && state) state.user = null;
        if (typeof window !== 'undefined' && window.state) window.state.user = null;
        if (typeof window.clearEvalSession === 'function') window.clearEvalSession({ reason: 'session_expired' });
        try {
          window.dispatchEvent(new CustomEvent('carpeta-session-ended', { detail: { reason: 'session_expired' } }));
        } catch (_) {}
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
        hideBoot();
        setGasSyncStatus('hidden');
        showLogin(e.message);
      }
    } else if (!/SESSION_STALE/i.test(String(e.message || ''))) {
      setGasSyncStatus('error', '⚠️ Sin conexión · Reintentar', () => loadApp());
      showBoot('No fue posible cargar los datos. Revisa tu conexión y vuelve a intentarlo.', true);
    }
  }
}
