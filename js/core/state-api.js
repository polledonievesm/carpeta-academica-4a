/**
 * ============================================================================
 * ARCHIVO: js/core/state-api.js
 * MÓDULO: Estado Global, Seguridad de Sesiones y Comunicación API con Apps Script
 * PROPÓSITO GENERAL:
 *   Administra el estado global en memoria de la SPA, la comunicación autenticada
 *   por iframe/postMessage con Google Apps Script, la protección de caché de arranque
 *   (cero persistencia de datos personales/académicos) y el ciclo unificado de
 *   limpieza e invalidación de sesiones mediante generaciones de sesión.
 *
 * FECHA DE CREACIÓN: Fecha de creación no registrada (Código base del proyecto).
 * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
 *
 * ÍNDICE DE SECCIONES:
 *   1. Estado global, constantes de sesión y cachés en memoria.
 *   2. Protección de caché de arranque (solo configuración institucional no sensible).
 *   3. Generación de sesión, identidad del token, sincronización entre pestañas y limpieza unificada.
 *   4. Transporte API con invalidación de solicitudes obsoletas (apiRequest, receiveApiMessage, server).
 *   5. Control de interfaz de acceso, arranque y sincronización en segundo plano (startApp, syncBootstrapInBackground).
 *
 * FUNCIONES PRINCIPALES:
 *   sanitizeBootstrapCacheData, purgeLegacyBootstrapCache, readBootstrapCache, saveBootstrapCache,
 *   parseSessionTokenIdentity, getSessionGeneration, advanceSessionGeneration,
 *   invalidateStalePendingRequests, broadcastCrossTabSessionEvent, handleCrossTabStorageEvent,
 *   resetGlobalSessionState, clearTeacherSession, beginAuthenticatedSession,
 *   receiveApiMessage, apiRequest, server, familyServer, storeFamilySession,
 *   startApp, syncBootstrapInBackground, showLogin.
 *
 * DEPENDENCIAS:
 *   window.CARPETA_ACADEMICA_CONFIG, window.sanitizePayload, window.clearEvalSession,
 *   window.syncSessionState, auth-boot.js (loadApp, isSessionError), renderAll, bindUI, setLoading.
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base de estado global, bridge API y bootstrap.
 *   - 04/12/2026 (Modificación funcional y de seguridad autorizada — Seguridad Transversal):
 *     * Incorporación de encabezado y documentación JSDoc conforme a la Regla 6 de GEMINI.md.
 *     * Protección de caché de arranque: 'saveBootstrapCache' persiste únicamente parámetros
 *       institucionales no sensibles (esquema v2); 'purgeLegacyBootstrapCache' y 'readBootstrapCache'
 *       eliminan automáticamente cualquier caché antigua con padrones, CURP, fotos o datos académicos.
 *     * Seguridad de sesiones: Introducción de generación monotónica ('sessionGeneration') para
 *       distinguir incluso dos sesiones consecutivas del mismo usuario e invalidar respuestas tardías.
 *     * Limpieza unificada ('clearTeacherSession', 'resetGlobalSessionState', 'beginAuthenticatedSession')
 *       integrada con 'logout', 'loadApp', 'syncBootstrapInBackground', 'runAction' y los eventos
 *       'carpeta-session-ended' y 'carpeta-session-changed'.
 *   - 05/12/2026 (Modificación funcional y de seguridad — Etapa 7B Pendientes de Seguridad):
 *     * Extensión del control de 'sessionGeneration' a solicitudes de inicio de sesión ('isLoginCall')
 *       e invalidación inmediata de peticiones obsoletas en 'advanceSessionGeneration'.
 *     * Incorporación de sincronización segura de cierre/cambio de sesión entre pestañas mediante
 *       'storage' y 'SESSION_SYNC_EVENT_KEY' sin ciclos de eventos, sin recargas innecesarias y
 *       sin cierres de sesión incorrectos, preservando los borradores aislados por usuario.
 *     * Incorporación de 'parseSessionTokenIdentity' para hidratar la identidad local en recargas
 *       y congelación de 'DRAFT_KEYS' como identificadores base para el aislamiento en utils.js.
 *     * Incorporación de 'DRAFT_KEYS.createBatch' para integrar el borrador de creación en lote del
 *       Registro Diario al mismo mecanismo de aislamiento y limpieza de 'createDraftActivities' en RAM.
 *   - 07/12/2026 (Modificación funcional opt-in — Etapa 9.2.B.1):
 *     * Integración de ganchos mínimos y desactivados por defecto hacia 'window.carpetaPerf' en
 *       'apiRequest', 'receiveApiMessage', 'server', 'resetGlobalSessionState' y 'storeFamilySession'
 *       para medición de referencia y limpieza en RAM al cerrar o cambiar sesión (0 cambios de contrato).
 * ============================================================================
 */

// ============================================================================
// SECCIÓN 1: ESTADO GLOBAL, CONSTANTES DE SESIÓN Y CACHÉS EN MEMORIA
// ============================================================================

const state = {
  user: null,
  config: {},
  subjects: [],
  rubrics: [],
  students: [],
  projects: [],
  stats: {},
  attendance: null,
  attendanceLoadedAt: 0,
  attendanceDay: null,
  attendanceRecords: {},
  attendanceSummary: null,
  currentProject: null,
  projectWorkspace: null,
  classEvaluations: {},
  classStudents: [],
  classAttendanceDay: null,
  paymentsInitial: null,
  paymentsLoadedAt: 0,
  paymentDetail: null,
  directory: null,
  directoryLoadedAt: 0,
  familyCredentials: [],
  grades: null,
  gradeWeights: [],
  gradeReport: null,
  projectMode: 'all',
  bootstrapLoaded: false
};
if (typeof window !== 'undefined') window.state = state;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const API_SOURCE = 'pase-lista-4a-api';
const API_URL = String(window.CARPETA_ACADEMICA_CONFIG?.apiUrl || '').trim();
const SESSION_KEY = 'carpeta_academica_session_v1';
const SESSION_SYNC_EVENT_KEY = 'carpeta_academica_session_sync_v1';
const CURRENT_TAB_ID = 'TAB-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
const BOOTSTRAP_CACHE_KEY = 'carpeta_academica_bootstrap_cache_v1';
const BOOTSTRAP_CACHE_SCHEMA_VERSION = 2;
const SAFE_BOOTSTRAP_CONFIG_KEYS = [
  'escuela',
  'cct',
  'gradoGrupo',
  'group',
  'turno',
  'cicloEscolar',
  'cycleStart',
  'cycleEnd',
  'jornadaInicio',
  'jornadaFin',
  'directorioSiteUrl'
];
const FORBIDDEN_BOOTSTRAP_KEYS = [
  'students',
  'estudiantes',
  'attendance',
  'attendanceDay',
  'attendanceRecords',
  'attendanceSummary',
  'directory',
  'familyCredentials',
  'grades',
  'gradeReport',
  'paymentsInitial',
  'paymentDetail',
  'classEvaluations',
  'classStudents',
  'classAttendanceDay',
  'projects',
  'currentProject',
  'projectWorkspace',
  'user',
  'curp',
  'foto',
  'photo'
];
const CURP_DETECTION_REGEX = /[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d/i;

const FAMILY_SESSION_KEY = 'carpeta_academica_family_session_v1';
const FAMILY_REMEMBER_KEY = 'carpeta_academica_family_remember_v1';
const DRAFT_KEYS = Object.freeze({
  project: 'carpeta_academica_draft_project_v1',
  classRecord: 'carpeta_academica_draft_activity_v1',
  instrument: 'carpeta_academica_draft_instrument_v1',
  createBatch: 'carpeta_academica_draft_create_batch_v1'
});
const pendingRequests = new Map();
const inFlightServerCalls = new Map();
const draftTimers = new Map();

let sessionToken = localStorage.getItem(SESSION_KEY) || '';
let sessionGeneration = 1;
let isHandlingCrossTabSessionSync = false;
let familySessionToken = sessionStorage.getItem(FAMILY_SESSION_KEY) || (localStorage.getItem(FAMILY_REMEMBER_KEY) === 'true' ? localStorage.getItem(FAMILY_SESSION_KEY) || '' : '');
if (localStorage.getItem(FAMILY_REMEMBER_KEY) !== 'true') localStorage.removeItem(FAMILY_SESSION_KEY);
let familyIdleTimer = null;
let familyInvitationToken = '';
let familyResetToken = '';
let familyGroupToken = '';
let familyPortalData = null;
let currentFamilyAccessStudentId = '';
let loadingShowTimer = 0;
let loadingSlowTimer = 0;
let activeLoadingCount = 0;
let lastActionRetry = null;
let gasSyncFadeTimer = null, syncFailureJ=false;

const familyAccessSelection = new Set();
const paymentEventCache = new Map();
const gradeReportCache = new Map();
const VIEW_TITLES = {
  dashboard: 'Inicio',
  students: 'Lista de alumnos',
  'student-record': 'Expediente del alumno',
  styles: 'Estilos de aprendizaje',
  projects: 'Proyectos',
  'project-detail': 'Proyecto',
  daily: 'Registro diario',
  attendance: 'Pase de lista',
  'attendance-reports': 'Reportes de asistencia',
  reports: 'Reportes',
  'evaluaciones-trimestrales': 'Evaluaciones trimestrales',
  grades: 'Calificaciones',
  instruments: 'Instrumentos',
  observations: 'Observaciones de conducta',
  'pda-observations': 'Observaciones por PDA',
  drafts: 'Borradores',
  directory: 'Directorio familiar',
  'family-access': 'Accesos familiares',
  payments: 'Control de pagos',
  settings: 'Configuración',
  // 13/12/2026 · REG-001 · Título y restauración de la vista docente desde el historial.
  'perf-center': 'Rendimiento y mantenimiento',
  'school-cycles': 'Gestión de ciclos escolares',
  'enrollment-admin': 'Inscripción'
};

document.addEventListener('DOMContentLoaded', () => {
  bindUI();
  $('#bootRetry')?.addEventListener('click', () => loadApp());
  $('#operationLoaderRetry')?.addEventListener('click', () => {
    const retry = lastActionRetry;
    setLoading(false);
    if (retry) retry();
  });
  startApp();
});
window.addEventListener('message', receiveApiMessage);
window.addEventListener('storage', handleCrossTabStorageEvent);

function setGasSyncStatus(status, text = '', retry = null) {
  const el = $('#gasSyncIndicator'), label = $('#gasSyncText');
  if (!el || !label) return;
  clearTimeout(gasSyncFadeTimer);
  if (status === 'hidden') { el.classList.add('hidden-control'); return; }
  el.className = `gas-sync-indicator ${status}`;
  label.textContent = text || (status === 'syncing' ? 'Conectando con Google…' : status === 'synced' ? '✓ Sincronizado' : status === 'slow' ? 'Google responde lento…' : '⚠️ Error de conexión');
  el.onclick = (status === 'error' && typeof retry === 'function') ? retry : null;
  el.classList.remove('hidden-control');
}

// ============================================================================
// SECCIÓN 2: PROTECCIÓN DE CACHÉ DE ARRANQUE (SOLO CONFIGURACIÓN NO SENSIBLE)
// ============================================================================

/**
 * TÍTULO: Sanitización estricta de configuración no sensible para caché de arranque
 * NOMBRE TÉCNICO: sanitizeBootstrapCacheData
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Filtra un objeto de bootstrap y extrae exclusivamente parámetros institucionales
 *   no sensibles permitidos (escuela, CCT, grado/grupo, turno, ciclo y horarios).
 *
 * PARA QUÉ SIRVE:
 *   Garantiza que padrones, CURP, fotografías, matrículas, calificaciones, asistencia,
 *   información familiar o credenciales jamás sean escritos en localStorage.
 *
 * POR QUÉ SE CREÓ:
 *   Cumplimiento estricto de la Regla 7 de GEMINI.md y Seguridad Transversal.
 *
 * PARÁMETROS:
 *   @param {Object} data Paquete recibido del servidor en bootstrap.
 * RESULTADO:
 *   @return {{ __schemaVersion: number, config: Object }|null} Objeto seguro o null si no hay claves válidas.
 *
 * DEPENDENCIAS: SAFE_BOOTSTRAP_CONFIG_KEYS, CURP_DETECTION_REGEX.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional y de privacidad): Creación inicial.
 */
function sanitizeBootstrapCacheData(data) {
  if (!data || typeof data !== 'object') return null;
  const sourceCfg = (data.config && typeof data.config === 'object') ? data.config : null;
  if (!sourceCfg) return null;

  const safeConfig = {};
  let hasAny = false;
  for (let i = 0; i < SAFE_BOOTSTRAP_CONFIG_KEYS.length; i++) {
    const k = SAFE_BOOTSTRAP_CONFIG_KEYS[i];
    if (!Object.prototype.hasOwnProperty.call(sourceCfg, k)) continue;
    const val = sourceCfg[k];
    if (val === null || val === undefined) continue;
    const strVal = String(val).trim();
    if (!strVal) continue;
    // Bloqueo preventivo ante cualquier patrón sensible (CURP o data URI de imagen)
    if (CURP_DETECTION_REGEX.test(strVal) || /^data:image\//i.test(strVal)) continue;
    safeConfig[k] = strVal;
    hasAny = true;
  }

  if (!hasAny) return null;
  return {
    __schemaVersion: BOOTSTRAP_CACHE_SCHEMA_VERSION,
    config: safeConfig
  };
}

/**
 * TÍTULO: Eliminación preventiva de cachés de arranque antiguas o con datos sensibles
 * NOMBRE TÉCNICO: purgeLegacyBootstrapCache
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Inspecciona 'carpeta_academica_bootstrap_cache_v1' en localStorage y la elimina
 *   de inmediato si corresponde a un esquema anterior o si contiene claves de datos
 *   personales/académicos o patrones de CURP.
 *
 * PARA QUÉ SIRVE:
 *   Erradica cachés legadas que pudieran conservar padrones, asistencia o información familiar.
 *
 * POR QUÉ SE CREÓ:
 *   Limpieza retroactiva automática en dispositivos que usaron versiones previas.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO:
 *   @return {boolean} true si se eliminó una caché legada o inválida; false si estaba limpia o ausente.
 *
 * DEPENDENCIAS: localStorage, BOOTSTRAP_CACHE_KEY, FORBIDDEN_BOOTSTRAP_KEYS, CURP_DETECTION_REGEX.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional y de privacidad): Creación inicial.
 */
function purgeLegacyBootstrapCache() {
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return false;

    if (CURP_DETECTION_REGEX.test(raw) || /data:image\//i.test(raw)) {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      return true;
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.__schemaVersion !== BOOTSTRAP_CACHE_SCHEMA_VERSION) {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      return true;
    }

    const keys = Object.keys(parsed);
    const hasForbiddenTopKey = keys.some(k => k !== '__schemaVersion' && k !== 'config') ||
      FORBIDDEN_BOOTSTRAP_KEYS.some(fk => Object.prototype.hasOwnProperty.call(parsed, fk));

    if (hasForbiddenTopKey || !parsed.config || typeof parsed.config !== 'object') {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      return true;
    }

    const cfgKeys = Object.keys(parsed.config);
    const hasUnsafeCfgKey = cfgKeys.some(k => !SAFE_BOOTSTRAP_CONFIG_KEYS.includes(k));
    if (hasUnsafeCfgKey) {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      return true;
    }

    return false;
  } catch (e) {
    try { localStorage.removeItem(BOOTSTRAP_CACHE_KEY); } catch (_) {}
    return true;
  }
}

/**
 * TÍTULO: Lectura segura de configuración institucional no sensible en caché
 * NOMBRE TÉCNICO: readBootstrapCache
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Depura cualquier caché heredada y devuelve únicamente el objeto '{ config }'
 *   con parámetros institucionales no sensibles, nunca padrones ni datos académicos.
 *
 * PARA QUÉ SIRVE:
 *   Mantener configuración visual básica sin exponer información personal en localStorage.
 *
 * POR QUÉ SE CREÓ:
 *   Reemplazar la lectura irrestricta de bootstrap en localStorage por una lista blanca segura.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO:
 *   @return {{ config: Object }|null} Configuración segura o null.
 *
 * DEPENDENCIAS: purgeLegacyBootstrapCache, sanitizeBootstrapCacheData, localStorage.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación inicial.
 *   - 04/12/2026 (Modificación funcional y de privacidad): Depuración de cachés legadas y retorno exclusivo de config segura.
 */
function readBootstrapCache() {
  try {
    if (purgeLegacyBootstrapCache()) return null;
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeBootstrapCacheData(parsed);
    if (!sanitized) {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
      return null;
    }
    return { config: sanitized.config };
  } catch (e) {
    try { localStorage.removeItem(BOOTSTRAP_CACHE_KEY); } catch (_) {}
    return null;
  }
}

/**
 * TÍTULO: Almacenamiento restringido de configuración no sensible en caché de arranque
 * NOMBRE TÉCNICO: saveBootstrapCache
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Persiste exclusivamente parámetros institucionales no sensibles en 'BOOTSTRAP_CACHE_KEY'
 *   bajo esquema v2, omitiendo por completo alumnos, fotos, CURP, asistencia, pagos,
 *   calificaciones, proyectos e información familiar.
 *
 * PARA QUÉ SIRVE:
 *   Eliminar la persistencia de datos personales en localStorage.
 *
 * POR QUÉ SE CREÓ:
 *   Cumplir con el principio de higiene en cliente de la Regla 7 de GEMINI.md.
 *
 * PARÁMETROS:
 *   @param {Object} data Paquete de bootstrap recibido del servidor.
 * RESULTADO:
 *   @return {void}
 *
 * DEPENDENCIAS: sanitizeBootstrapCacheData, localStorage, BOOTSTRAP_CACHE_KEY.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Guardaba el paquete completo en localStorage.
 *   - 04/12/2026 (Modificación funcional y de privacidad): Filtrado estricto a configuración no sensible.
 */
function saveBootstrapCache(data) {
  try {
    const sanitized = sanitizeBootstrapCacheData(data);
    if (sanitized) {
      localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(sanitized));
    } else {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
    }
  } catch (e) {}
}

// Depurar automáticamente cualquier caché antigua con datos personales al cargar el módulo
purgeLegacyBootstrapCache();

// ============================================================================
// SECCIÓN 3: GENERACIÓN DE SESIÓN, SINCRONIZACIÓN ENTRE PESTAÑAS Y LIMPIEZA UNIFICADA
// ============================================================================

/**
 * TÍTULO: Extracción segura de identidad local desde el payload del token de sesión
 * NOMBRE TÉCNICO: parseSessionTokenIdentity
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Decodifica el segmento de carga útil base64url del token de sesión docente para
 *   obtener el nombre de usuario y verificar su fecha de expiración en el cliente.
 *   La validación criptográfica definitiva continúa ejecutándose exclusivamente en el servidor.
 *
 * PARA QUÉ SIRVE:
 *   Hidratar 'state.user' al recargar la página y distinguir cambios de usuario entre pestañas
 *   sin almacenar datos personales adicionales en localStorage.
 *
 * POR QUÉ SE CREÓ:
 *   Permitir aislamiento consistente de borradores y sincronización multi-pestaña tras recargas.
 *
 * PARÁMETROS:
 *   @param {string} token Token de sesión docente.
 * RESULTADO:
 *   @return {{ expired: boolean, user: { username: string, role: string }|null }}
 *
 * DEPENDENCIAS: atob.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function parseSessionTokenIdentity(token) {
  try {
    const raw = String(token || '').trim();
    const parts = raw.split('.');
    if (parts.length !== 2 || !parts[0]) return { expired: false, user: null };
    let b64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const jsonText = (typeof atob === 'function')
      ? decodeURIComponent(Array.prototype.map.call(atob(b64), c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''))
      : '';
    if (!jsonText) return { expired: false, user: null };
    const payload = JSON.parse(jsonText);
    if (!payload || typeof payload !== 'object') return { expired: false, user: null };
    if (Number.isFinite(Number(payload.expiresAt)) && Number(payload.expiresAt) <= Date.now()) {
      return { expired: true, user: null };
    }
    const username = String(payload.user || payload.username || '').trim();
    if (!username) return { expired: false, user: null };
    return {
      expired: false,
      user: { username, role: String(payload.rol || payload.role || 'docente') }
    };
  } catch (_) {
    return { expired: false, user: null };
  }
}

/**
 * TÍTULO: Consulta de la generación actual de sesión docente
 * NOMBRE TÉCNICO: getSessionGeneration
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE: Devuelve el contador monotónico entero de la generación de sesión vigente.
 * PARA QUÉ SIRVE: Distinguir solicitudes de sesiones distintas, incluso consecutivas del mismo usuario.
 * POR QUÉ SE CREÓ: Impedir que respuestas tardías de red restauren información de una sesión anterior.
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {number} Identificador numérico de generación de sesión.
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional): Creación inicial.
 */
function getSessionGeneration() {
  return sessionGeneration;
}

/**
 * TÍTULO: Cancelación inmediata de solicitudes pendientes de generaciones anteriores
 * NOMBRE TÉCNICO: invalidateStalePendingRequests
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Recorre 'pendingRequests' y rechaza con SESSION_STALE todas las solicitudes docentes
 *   autenticadas ('isAuthCall') y de inicio de sesión ('isLoginCall') cuya generación ya
 *   no coincide con 'sessionGeneration', limpiando sus temporizadores e iframes.
 *
 * PARA QUÉ SIRVE:
 *   Impedir que peticiones de login o API en vuelo restauren sesiones cerradas o sustituidas.
 *
 * POR QUÉ SE CREÓ:
 *   Reutilizar un único mecanismo basado en 'sessionGeneration' para login y solicitudes autenticadas.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {number} Cantidad de solicitudes invalidadas.
 *
 * DEPENDENCIAS: pendingRequests, inFlightServerCalls, sessionGeneration.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function invalidateStalePendingRequests() {
  let invalidated = 0;
  pendingRequests.forEach((pending, reqId) => {
    if (pending && (pending.isAuthCall || pending.isLoginCall) && pending.sessionGen !== sessionGeneration) {
      pendingRequests.delete(reqId);
      invalidated += 1;
      try { clearTimeout(pending.timer); } catch (_) {}
      try { pending.iframe?.remove?.(); } catch (_) {}
      try { pending.reject(new Error('SESSION_STALE: La sesión terminó o cambió antes de completar la solicitud.')); } catch (_) {}
    }
  });
  inFlightServerCalls.clear();
  return invalidated;
}

/**
 * TÍTULO: Incremento monotónico de generación de sesión
 * NOMBRE TÉCNICO: advanceSessionGeneration
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Incrementa 'sessionGeneration' en 1 e invalida inmediatamente cualquier solicitud docente
 *   autenticada o de inicio de sesión perteneciente a generaciones previas.
 * PARA QUÉ SIRVE: Asegurar separación estricta entre dos sesiones o intentos de acceso consecutivos.
 * POR QUÉ SE CREÓ: Control determinista de vigencia de promesas asíncronas en la SPA.
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {number} Nueva generación activa.
 * DEPENDENCIAS: invalidateStalePendingRequests.
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional): Creación inicial.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Invalidación inmediata de solicitudes previas
 *     (incluyendo 'login') al avanzar la generación.
 */
function advanceSessionGeneration() {
  sessionGeneration += 1;
  // 15/12/2026 · Invalidar formularios y respuestas tardías del ciclo anterior.
  if(typeof window!=='undefined')window.CarpetaSchoolCycles?.reset?.();
  invalidateStalePendingRequests();
  return sessionGeneration;
}

/**
 * TÍTULO: Emisión de señal segura de sincronización de cierre de sesión entre pestañas
 * NOMBRE TÉCNICO: broadcastCrossTabSessionEvent
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Escribe una marca mínima sin datos personales ni tokens en 'SESSION_SYNC_EVENT_KEY'
 *   para notificar a otras pestañas del mismo navegador que la sesión docente se cerró.
 *
 * PARA QUÉ SIRVE:
 *   Sincronizar cierres de sesión entre pestañas sin provocar ciclos ni exponer información sensible.
 *
 * POR QUÉ SE CREÓ:
 *   Evitar que pestañas secundarias mantengan datos en memoria o peticiones tras cerrar sesión.
 *
 * PARÁMETROS:
 *   @param {string} type Tipo de evento ('logout').
 *   @param {string} reason Motivo técnico del evento.
 * RESULTADO: @return {void}
 *
 * DEPENDENCIAS: localStorage, SESSION_SYNC_EVENT_KEY, CURRENT_TAB_ID.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function broadcastCrossTabSessionEvent(type, reason) {
  try {
    const payload = {
      type: String(type || 'logout'),
      reason: String(reason || 'logout'),
      sourceTabId: CURRENT_TAB_ID,
      timestamp: Date.now(),
      nonce: Math.random().toString(36).slice(2, 10)
    };
    localStorage.setItem(SESSION_SYNC_EVENT_KEY, JSON.stringify(payload));
  } catch (_) {}
}

/**
 * TÍTULO: Verificación de solicitudes docentes (autenticadas o de acceso) en vuelo
 * NOMBRE TÉCNICO: hasPendingTeacherSessionRequests
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE: Indica si existen peticiones de inicio de sesión o API docente pendientes en esta pestaña.
 * PARA QUÉ SIRVE: Determinar si un cierre de sesión remoto debe invalidar peticiones en curso.
 * POR QUÉ SE CREÓ: Evitar acciones innecesarias en pestañas ya cerradas sin descuidar logins en vuelo.
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {boolean}
 * DEPENDENCIAS: pendingRequests.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function hasPendingTeacherSessionRequests() {
  let found = false;
  pendingRequests.forEach(pending => {
    if (pending && (pending.isAuthCall || pending.isLoginCall)) found = true;
  });
  return found;
}

/**
 * TÍTULO: Sincronización reactiva de cierre o cambio de sesión docente entre pestañas
 * NOMBRE TÉCNICO: handleCrossTabStorageEvent
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Escucha el evento nativo 'storage' emitido por otras pestañas del mismo navegador.
 *   Ante un cierre de sesión o cambio a otro usuario:
 *   - Invalida solicitudes pendientes (incluyendo logins en curso) avanzando 'sessionGeneration'.
 *   - Limpia estado en memoria y cachés temporales sin reemitir eventos ni recargar la página.
 *   - Conserva intactos los borradores legítimos aislados por usuario.
 *   - Ignora cambios de la misma pestaña, pestañas de portales públicos/familiares o renovaciones
 *     de token del mismo usuario para evitar ciclos y cierres de sesión incorrectos.
 *
 * PARA QUÉ SIRVE:
 *   Mantener coherente el cierre y aislamiento de sesiones entre pestañas del mismo navegador.
 *
 * POR QUÉ SE CREÓ:
 *   Cumplir con el pendiente 2.3 de seguridad transversal sin provocar bucles ni recargas forzadas.
 *
 * PARÁMETROS:
 *   @param {StorageEvent} event Evento storage del navegador.
 * RESULTADO: @return {void}
 *
 * DEPENDENCIAS: SESSION_KEY, SESSION_SYNC_EVENT_KEY, CURRENT_TAB_ID, parseSessionTokenIdentity,
 *   clearTeacherSession, hasPendingTeacherSessionRequests, state, localStorage.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function handleCrossTabStorageEvent(event) {
  if (!event || isHandlingCrossTabSessionSync) return;
  const key = event.key;
  if (key !== SESSION_KEY && key !== SESSION_SYNC_EVENT_KEY && key !== null) return;

  // No interferir con pestañas dedicadas exclusivamente al portal familiar o de inscripción sin sesión docente
  const isNonTeacherPortal = Boolean(familyInvitationToken || familyResetToken || familyGroupToken) ||
    (typeof location !== 'undefined' && Boolean(new URLSearchParams(location.search || '').get('inscripcion')));
  const hasLocalTeacherState = Boolean(sessionToken) || Boolean(state && state.user) || hasPendingTeacherSessionRequests();
  if (isNonTeacherPortal && !hasLocalTeacherState) return;

  isHandlingCrossTabSessionSync = true;
  try {
    // 1. Evento explícito de cierre de sesión emitido por otra pestaña
    if (key === SESSION_SYNC_EVENT_KEY) {
      if (!event.newValue) return;
      let signal = null;
      try { signal = JSON.parse(event.newValue); } catch (_) { return; }
      if (!signal || signal.type !== 'logout' || signal.sourceTabId === CURRENT_TAB_ID) return;

      // Si otra pestaña ya inició una sesión nueva distinta después del cierre, no cerrar incorrectamente
      let currentStoredToken = '';
      try { currentStoredToken = localStorage.getItem(SESSION_KEY) || ''; } catch (_) {}
      if (currentStoredToken && currentStoredToken !== sessionToken) return;

      if (hasLocalTeacherState) {
        clearTeacherSession({
          reason: 'cross_tab_logout',
          message: 'La sesión se cerró en otra pestaña.',
          showLoginModal: true,
          reload: false,
          broadcast: false,
          removeSessionKey: false
        });
      }
      return;
    }

    // 2. Eliminación directa de SESSION_KEY o localStorage.clear() en otra pestaña
    if ((key === SESSION_KEY && !event.newValue) || (key === null && !localStorage.getItem(SESSION_KEY))) {
      // Verificar valor vivo por si ocurrió una sobrescritura inmediata en otra pestaña
      let liveToken = '';
      try { liveToken = localStorage.getItem(SESSION_KEY) || ''; } catch (_) {}
      if (liveToken) return;

      if (hasLocalTeacherState) {
        clearTeacherSession({
          reason: 'cross_tab_logout',
          message: 'La sesión se cerró en otra pestaña.',
          showLoginModal: true,
          reload: false,
          broadcast: false,
          removeSessionKey: false
        });
      }
      return;
    }

    // 3. Cambio de SESSION_KEY en otra pestaña (renovación del mismo usuario vs cambio a otro usuario)
    if (key === SESSION_KEY && event.newValue && event.newValue !== sessionToken) {
      if (!hasLocalTeacherState) return;
      const prevUser = String(
        (state && state.user && (state.user.username || state.user.id)) ||
        parseSessionTokenIdentity(sessionToken).user?.username ||
        ''
      ).trim().toUpperCase();
      const nextUser = String(parseSessionTokenIdentity(event.newValue).user?.username || '').trim().toUpperCase();

      if (prevUser && nextUser && prevUser === nextUser) {
        // Renovación legítima de token del mismo usuario: sincronizar token sin cerrar sesión ni recargar
        sessionToken = String(event.newValue);
        if (typeof window !== 'undefined' && 'sessionToken' in window) {
          window.sessionToken = sessionToken;
        }
        return;
      }

      // Otro usuario inició sesión en otra pestaña: limpiar memoria local sin destruir el nuevo SESSION_KEY
      clearTeacherSession({
        reason: 'cross_tab_user_switch',
        message: 'Se inició sesión con otra cuenta en otra pestaña.',
        showLoginModal: true,
        reload: false,
        broadcast: false,
        removeSessionKey: false
      });
    }
  } finally {
    isHandlingCrossTabSessionSync = false;
  }
}

/**
 * TÍTULO: Reinicio integral de memoria global y cachés en RAM de la SPA
 * NOMBRE TÉCNICO: resetGlobalSessionState
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Limpia in-place todas las propiedades académicas y personales de 'state', purga cachés
 *   en memoria (pagos, calificaciones, accesos familiares), cancela solicitudes API autenticadas
 *   en vuelo y limpia temporizadores temporales.
 *
 * PARA QUÉ SIRVE:
 *   Evita fugas de memoria entre usuarios o tras expiración de sesión sin recargar la página.
 *
 * POR QUÉ SE CREÓ:
 *   Centralizar la limpieza de memoria de todos los módulos en una sola operación segura.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {void}
 *
 * DEPENDENCIAS: state, pendingRequests, inFlightServerCalls, paymentEventCache, gradeReportCache,
 *   familyAccessSelection, draftTimers.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional y de privacidad): Creación inicial.
 */
function resetGlobalSessionState() {
  // Invalidar y descartar peticiones docentes autenticadas y de inicio de sesión obsoletas en vuelo
  invalidateStalePendingRequests();

  draftTimers.forEach(t => { try { clearTimeout(t); } catch (_) {} });
  draftTimers.clear();

  state.user = null;
  state.config = {};
  state.subjects = [];
  state.rubrics = [];
  state.students = [];
  state.projects = [];
  state.stats = {};
  state.attendance = null;
  state.attendanceLoadedAt = 0;
  state.attendanceDay = null;
  state.attendanceRecords = {};
  state.attendanceSummary = null;
  state.currentProject = null;
  state.projectWorkspace = null;
  state.classEvaluations = {};
  state.classStudents = [];
  state.classAttendanceDay = null;
  state.paymentsInitial = null;
  state.paymentsLoadedAt = 0;
  state.paymentDetail = null;
  state.directory = null;
  state.directoryLoadedAt = 0;
  state.familyCredentials = [];
  state.grades = null;
  state.gradeWeights = [];
  state.gradeReport = null;
  state.projectMode = 'all';
  state.bootstrapLoaded = false;

  paymentEventCache.clear();
  gradeReportCache.clear();
  familyAccessSelection.clear();
  currentFamilyAccessStudentId = '';
  lastActionRetry = null;

  if (typeof window !== 'undefined' && window.dailyState && typeof window.dailyState === 'object') {
    if (Array.isArray(window.dailyState.activities)) window.dailyState.activities = [];
    if (Array.isArray(window.dailyState.evaluations)) window.dailyState.evaluations = [];
    if (Array.isArray(window.dailyState.createDraftActivities)) window.dailyState.createDraftActivities = [];
  }
  if (typeof window !== 'undefined' && window.carpetaPerf && typeof window.carpetaPerf.clear === 'function') {
    try { window.carpetaPerf.clear(); } catch (_) {}
  }
}

/**
 * TÍTULO: Limpieza unificada de cierre o vencimiento de sesión docente
 * NOMBRE TÉCNICO: clearTeacherSession
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Ejecuta en orden estricto: avance de generación de sesión, anulación de token,
 *   limpieza de Evaluaciones Trimestrales y estado global en memoria, eliminación de
 *   SESSION_KEY y BOOTSTRAP_CACHE_KEY, despacho de 'carpeta-session-ended' y opcionalmente
 *   apertura de diálogo de acceso o recarga.
 *
 * PARA QUÉ SIRVE:
 *   Unificar el tratamiento de cierre y expiración de sesión entre logout, loadApp,
 *   syncBootstrapInBackground y runAction sin duplicar ni omitir pasos de limpieza.
 *
 * POR QUÉ SE CREÓ:
 *   Asegurar higiene transversal de sesiones y descarte determinista de respuestas tardías.
 *
 * PARÁMETROS:
 *   @param {Object} [options] Opciones ({ reason, message, showLoginModal, reload, broadcast, removeSessionKey }).
 * RESULTADO:
 *   @return {number} Nueva generación de sesión tras la limpieza.
 *
 * DEPENDENCIAS: advanceSessionGeneration, resetGlobalSessionState, broadcastCrossTabSessionEvent,
 *   window.clearEvalSession, localStorage, SESSION_KEY, BOOTSTRAP_CACHE_KEY, setGasSyncStatus, hideBoot, showLogin.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional y de seguridad): Creación inicial.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Soporte para difusión controlada entre pestañas
 *     ('broadcast', 'removeSessionKey') evitando ciclos de eventos y preservando borradores aislados.
 */
function clearTeacherSession(options = {}) {
  const opts = options || {};
  const reason = String(opts.reason || 'logout');
  const shouldRemoveSessionKey = opts.removeSessionKey !== false;
  const shouldBroadcast = opts.broadcast !== undefined
    ? Boolean(opts.broadcast)
    : (reason !== 'login_switch' && reason !== 'cross_tab_logout' && reason !== 'cross_tab_user_switch');

  const nextGen = advanceSessionGeneration();

  sessionToken = '';
  if (typeof window !== 'undefined' && 'sessionToken' in window) {
    window.sessionToken = '';
  }

  if (shouldRemoveSessionKey) {
    try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
    try { localStorage.removeItem(BOOTSTRAP_CACHE_KEY); } catch (_) {}
  }

  if (typeof window !== 'undefined' && typeof window.clearEvalSession === 'function') {
    try { window.clearEvalSession({ reason, sessionGeneration: nextGen }); } catch (_) {}
  }

  resetGlobalSessionState();

  if (shouldBroadcast) {
    broadcastCrossTabSessionEvent('logout', reason);
  }

  try {
    window.dispatchEvent(new CustomEvent('carpeta-session-ended', {
      detail: { reason, sessionGeneration: nextGen }
    }));
  } catch (_) {}

  try { setGasSyncStatus('hidden'); } catch (_) {}
  try { hideBoot(); } catch (_) {}

  if (opts.showLoginModal) {
    try { showLogin(opts.message || ''); } catch (_) {}
  }
  if (opts.reload && typeof location !== 'undefined' && typeof location.reload === 'function') {
    location.reload();
  }
  return nextGen;
}

/**
 * TÍTULO: Activación limpia de una nueva sesión docente autenticada
 * NOMBRE TÉCNICO: beginAuthenticatedSession
 * FECHA DE CREACIÓN: 04/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Limpia cualquier rastro de sesión anterior, asigna una nueva generación de sesión,
 *   registra el token y la identidad de usuario en 'state.user', sincroniza los módulos
 *   aislados y despacha el evento 'carpeta-session-changed'.
 *
 * PARA QUÉ SIRVE:
 *   Garantizar aislamiento completo al cambiar de usuario o reiniciar sesión con el mismo docente.
 *
 * POR QUÉ SE CREÓ:
 *   Estandarizar el arranque de sesión autenticada con generación única.
 *
 * PARÁMETROS:
 *   @param {string} token Token de sesión devuelto por el backend.
 *   @param {Object|null} userPayload Identidad autenticada ({ username, role }).
 * RESULTADO:
 *   @return {number} Generación asignada a la nueva sesión.
 *
 * DEPENDENCIAS: clearTeacherSession, advanceSessionGeneration, state, localStorage, window.syncSessionState.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - 04/12/2026 (Modificación funcional y de seguridad): Creación inicial.
 */
function beginAuthenticatedSession(token, userPayload) {
  clearTeacherSession({
    reason: 'login_switch',
    showLoginModal: false,
    reload: false,
    broadcast: false,
    removeSessionKey: false
  });
  const newGen = advanceSessionGeneration();

  sessionToken = String(token || '');
  if (typeof window !== 'undefined' && 'sessionToken' in window) {
    window.sessionToken = sessionToken;
  }
  try {
    if (sessionToken) localStorage.setItem(SESSION_KEY, sessionToken);
  } catch (_) {}

  const resolvedUser = userPayload || parseSessionTokenIdentity(sessionToken).user || null;
  state.user = resolvedUser;
  if (typeof window !== 'undefined' && window.state && window.state !== state) {
    window.state.user = resolvedUser;
  }

  if (typeof window !== 'undefined' && typeof window.syncSessionState === 'function') {
    try { window.syncSessionState(); } catch (_) {}
  }

  try {
    window.dispatchEvent(new CustomEvent('carpeta-session-changed', {
      detail: { user: state.user, sessionGeneration: newGen }
    }));
  } catch (_) {}

  return newGen;
}

if (typeof window !== 'undefined') {
  window.parseSessionTokenIdentity = parseSessionTokenIdentity;
  window.getSessionGeneration = getSessionGeneration;
  window.advanceSessionGeneration = advanceSessionGeneration;
  window.invalidateStalePendingRequests = invalidateStalePendingRequests;
  window.broadcastCrossTabSessionEvent = broadcastCrossTabSessionEvent;
  window.handleCrossTabStorageEvent = handleCrossTabStorageEvent;
  window.resetGlobalSessionState = resetGlobalSessionState;
  window.clearTeacherSession = clearTeacherSession;
  window.beginAuthenticatedSession = beginAuthenticatedSession;
  window.purgeLegacyBootstrapCache = purgeLegacyBootstrapCache;
  window.readBootstrapCache = readBootstrapCache;
  window.saveBootstrapCache = saveBootstrapCache;
}

// ============================================================================
// SECCIÓN 4: TRANSPORTE API CON INVALIDACIÓN DE SOLICITUDES OBSOLETAS
// ============================================================================

function validApiOrigin(origin) {
  try {
    const host = new URL(origin).hostname;
    return host === 'script.google.com' || host.endsWith('.googleusercontent.com');
  } catch (e) {
    return false;
  }
}

/**
 * TÍTULO: Recepción validada de respuestas del puente API con verificación de generación
 * NOMBRE TÉCNICO: receiveApiMessage
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Valida el origen del mensaje postMessage, localiza la solicitud pendiente y descarta
 *   cualquier respuesta cuya generación de sesión ya no coincida con la generación activa.
 *
 * PARA QUÉ SIRVE:
 *   Impedir que una respuesta tardía restaure datos de una sesión anterior o de otro usuario.
 *
 * POR QUÉ SE CREÓ:
 *   Proteger el canal postMessage frente a condiciones de carrera entre sesiones.
 *
 * PARÁMETROS:
 *   @param {MessageEvent} event Evento recibido en window.
 * RESULTADO: @return {void}
 *
 * DEPENDENCIAS: validApiOrigin, pendingRequests, sessionGeneration.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base.
 *   - 04/12/2026 (Modificación funcional y de seguridad): Descarte de respuestas con generación obsoleta.
 */
function receiveApiMessage(event) {
  if (!validApiOrigin(event.origin) || !event.data || event.data.source !== API_SOURCE) return;
  const reqId = String(event.data.requestId || '');
  const pending = pendingRequests.get(reqId);
  if (!pending) return;
  pendingRequests.delete(reqId);
  clearTimeout(pending.timer);
  pending.iframe.remove();

  // Descartar respuestas tardías pertenecientes a una generación de sesión anterior (API y login)
  if ((pending.isAuthCall || pending.isLoginCall) && pending.sessionGen !== sessionGeneration) {
    if (pending.perfSpan && window.carpetaPerf && typeof window.carpetaPerf.endRpc === 'function') {
      try { window.carpetaPerf.endRpc(pending.perfSpan, { ok: false, error: 'SESSION_STALE' }); } catch (_) {}
    }
    pending.reject(new Error('SESSION_STALE: Respuesta tardía descartada por cambio o cierre de sesión.'));
    return;
  }

  if (pending.perfSpan && window.carpetaPerf && typeof window.carpetaPerf.endRpc === 'function') {
    try {
      let logicalResponseBytes = null;
      try { logicalResponseBytes = window.carpetaPerf.measureUtf8Bytes(JSON.stringify(event.data.data)); } catch (_) {}
      window.carpetaPerf.endRpc(pending.perfSpan, {
        ok: Boolean(event.data.ok),
        error: event.data.ok ? null : (event.data.error || 'SERVER_ERROR'),
        logicalResponseBytes,
        serverPerf: event.data.__perf || null
      });
    } catch (_) {}
  }

  event.data.ok
    ? pending.resolve(event.data.data)
    : pending.reject(new Error(event.data.error || 'No fue posible completar la solicitud.'));
}

/**
 * TÍTULO: Envío de solicitud RPC autenticada con trazabilidad de generación de sesión
 * NOMBRE TÉCNICO: apiRequest
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Envía la solicitud al Web App de Apps Script etiquetándola con la generación de sesión vigente
 *   para invalidarla automáticamente si la sesión cambia o expira antes de recibir respuesta.
 *
 * PARA QUÉ SIRVE:
 *   Asegurar comunicación segura y cancelar efectos de respuestas desfasadas.
 *
 * POR QUÉ SE CREÓ:
 *   Puente principal de comunicación con Apps Script.
 *
 * PARÁMETROS:
 *   @param {string} action Nombre de la acción en Apps Script.
 *   @param {Array} [args=[]] Argumentos de la acción.
 *   @param {string} [token=sessionToken] Token de sesión.
 * RESULTADO:
 *   @return {Promise<*>} Resultado devuelto por Apps Script.
 *
 * DEPENDENCIAS: API_URL, pendingRequests, sessionGeneration, window.sanitizePayload.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base.
 *   - 04/12/2026 (Modificación funcional y de seguridad): Etiquetado de 'sessionGen' e 'isAuthCall'.
 */
function apiRequest(action, args = [], token = sessionToken) {
  const capturedGen = sessionGeneration;
  const isLoginCall = (action === 'login');
  const isAuthCall = (!isLoginCall && token === sessionToken && Boolean(token));
  return new Promise((resolve, reject) => {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(API_URL)) {
      return reject(new Error('Falta colocar la URL /exec de Apps Script en config.js.'));
    }
    const requestId = 'REQ-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    const iframe = document.createElement('iframe');
    iframe.name = 'bridge_' + requestId;
    iframe.hidden = true;
    document.body.appendChild(iframe);
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = API_URL;
    form.target = iframe.name;
    form.hidden = true;
    const safeArgs = (typeof window !== 'undefined' && typeof window.sanitizePayload === 'function')
      ? window.sanitizePayload(args)
      : args;
    const perf = (typeof window !== 'undefined' && window.carpetaPerf && typeof window.carpetaPerf.isEnabled === 'function' && window.carpetaPerf.isEnabled())
      ? window.carpetaPerf
      : null;
    const serStart = perf ? performance.now() : 0;
    const serializedArgs = JSON.stringify(safeArgs);
    const requestSerializeMs = perf ? (performance.now() - serStart) : null;
    const fields = { requestId, action, args: serializedArgs, sessionToken: token || '' };
    if (perf && typeof perf.isServerTraceRequested === 'function' && perf.isServerTraceRequested()) {
      fields.__perfTrace = '1';
    }
    let perfSpan = null;
    if (perf && typeof perf.beginRpc === 'function') {
      const accountMode = (token && token === familySessionToken)
        ? 'family_real'
        : (token && token === sessionToken ? 'teacher' : 'anonymous');
      perfSpan = perf.beginRpc(action, {
        transport: 'iframe-post',
        accountMode,
        requestSerializeMs,
        logicalRequestBytes: perf.measureUtf8Bytes(serializedArgs)
      });
    }
    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });
    document.body.appendChild(form);
    const timer = setTimeout(() => {
      pendingRequests.delete(requestId);
      iframe.remove();
      if (perfSpan && window.carpetaPerf && typeof window.carpetaPerf.endRpc === 'function') {
        try { window.carpetaPerf.endRpc(perfSpan, { ok: false, error: 'TIMEOUT' }); } catch (_) {}
      }
      reject(new Error('La conexión con Google tardó demasiado. Intenta nuevamente.'));
    }, 45000);
    pendingRequests.set(requestId, { resolve, reject, iframe, timer, sessionGen: capturedGen, isAuthCall, isLoginCall, perfSpan });
    form.submit();
    form.remove();
  });
}

/**
 * TÍTULO: Invocación deduplicada y aislada por generación de sesión al servidor
 * NOMBRE TÉCNICO: server
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Deduplica llamadas concurrentes dentro de la misma generación de sesión (nunca entre sesiones
 *   distintas) y protege el indicador visual ante respuestas obsoletas.
 *
 * PARA QUÉ SIRVE:
 *   Evitar consultas redundantes sin compartir promesas entre sesiones consecutivas.
 *
 * POR QUÉ SE CREÓ:
 *   Capa de transporte usada por todas las vistas docentes.
 *
 * PARÁMETROS:
 *   @param {string} name Nombre de la acción en Apps Script.
 *   @param {...*} args Argumentos para la acción.
 * RESULTADO:
 *   @return {Promise<*>} Promesa de respuesta del servidor.
 *
 * DEPENDENCIAS: apiRequest, inFlightServerCalls, sessionGeneration, setGasSyncStatus.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base.
 *   - 04/12/2026 (Modificación funcional y de seguridad): Inclusión de 'sessionGeneration' en la clave de deduplicación.
 */
function server(name, ...args) {
  const reqGen = sessionGeneration;
  const key = reqGen + '|' + name + '|' + JSON.stringify(args);
  if (inFlightServerCalls.has(key)) {
    if (typeof window !== 'undefined' && window.carpetaPerf && window.carpetaPerf.isEnabled && window.carpetaPerf.isEnabled()) {
      try { window.carpetaPerf.recordDeduped(name); } catch (_) {}
    }
    window.CarpetaPerfCenter?.countJ?.('deduped');
    return inFlightServerCalls.get(key);
  }
  // 14/12/2026 · Un estado por grupo de solicitudes. No anunciar éxito después de un error.
  clearTimeout(gasSyncFadeTimer);
  if(!inFlightServerCalls.size){
    syncFailureJ=false;
    setGasSyncStatus('syncing','Consultando Google…');
  }
  const request=apiRequest(name,args).catch(error=>{
    if(reqGen===sessionGeneration)syncFailureJ=true;
    throw error;
  }).finally(()=>{
    if(reqGen!==sessionGeneration || inFlightServerCalls.get(key)!==request)return;
    inFlightServerCalls.delete(key);
    if(inFlightServerCalls.size)return;
    if(syncFailureJ){
      setGasSyncStatus('error','No se completó una consulta');
      return;
    }
    gasSyncFadeTimer=setTimeout(()=>{
      if(reqGen===sessionGeneration && !inFlightServerCalls.size)setGasSyncStatus('hidden');
    },150);
  });
  inFlightServerCalls.set(key, request);
  return request;
}

function familyServer(name, ...args) {
  return apiRequest(name, args, familySessionToken);
}

function storeFamilySession(token, remember = false) {
  const nextToken = token || '';
  if (nextToken !== familySessionToken && typeof window !== 'undefined' && window.carpetaPerf && typeof window.carpetaPerf.clear === 'function') {
    try { window.carpetaPerf.clear(); } catch (_) {}
  }
  familySessionToken = nextToken;
  sessionStorage.setItem(FAMILY_SESSION_KEY, familySessionToken);
  if (remember) {
    localStorage.setItem(FAMILY_SESSION_KEY, familySessionToken);
    localStorage.setItem(FAMILY_REMEMBER_KEY, 'true');
  } else {
    localStorage.removeItem(FAMILY_SESSION_KEY);
    localStorage.removeItem(FAMILY_REMEMBER_KEY);
  }
  resetFamilyIdleTimer();
}

function isLocalSite() {
  // 30/12/2026 · Auditoría integral · Detecta localhost/127.0.0.1/LAN tanto en HTTP como HTTPS y file:.
  const proto = String(location.protocol || '').toLowerCase();
  const host = String(location.hostname || '').toLowerCase();
  if (proto === 'file:') return true;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) return true;
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return true;
  return false;
}

function siteBaseUrl() {
  if (isLocalSite() && state.config?.directorioSiteUrl) {
    return state.config.directorioSiteUrl;
  }
  return location.origin + location.pathname;
}

async function syncSiteUrlSafely() {
  const current = siteBaseUrl();
  if (!isLocalSite() && location.protocol === 'https:' && !location.port && /^https:\/\/[^/]+\/.+/i.test(current) && state.config?.directorioSiteUrl !== current) {
    try {
      await server('saveDirectorySiteUrl', current);
      state.config.directorioSiteUrl = current;
    } catch (e) {
      console.warn('Aviso: no fue necesario actualizar la URL del sitio:', e.message);
    }
  }
}

function lockTeacherApp() {
  document.body.classList.add('teacher-login-mode');
  $('#app')?.classList.add('auth-protected');
}

function unlockTeacherApp() {
  document.body.classList.remove('teacher-login-mode');
  $('#app')?.classList.remove('auth-protected');
}

function showBoot(message = 'Preparando el acceso seguro…', retry = false) {
  const box = $('#bootScreen');
  if (!box) return;
  $('#bootStatus').textContent = message;
  $('#bootRetry').classList.toggle('hidden-control', !retry);
  box.classList.remove('hidden-control');
}

function hideBoot() {
  $('#bootScreen')?.classList.add('hidden-control');
  $('#loading')?.classList.add('hidden');
}

// ============================================================================
// SECCIÓN 5: ARRANQUE Y SINCRONIZACIÓN EN SEGUNDO PLANO
// ============================================================================

/**
 * TÍTULO: Arranque seguro de la aplicación con recuperación autenticada de datos escolares
 * NOMBRE TÉCNICO: startApp
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Depura cachés heredadas, aplica únicamente configuración no sensible si existe y
 *   recupera toda la información escolar exclusivamente mediante servicios autenticados.
 *
 * PARA QUÉ SIRVE:
 *   Evitar cargar padrones o datos personales desde caché local antes de autenticar.
 *
 * POR QUÉ SE CREÓ:
 *   Orquestar el inicio de la SPA según el portal o sesión activa.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {Promise<void>}
 *
 * DEPENDENCIAS: readBootstrapCache, loadApp, syncBootstrapInBackground, showLogin.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base.
 *   - 04/12/2026 (Modificación funcional y de privacidad): Aplicación exclusiva de configuración
 *     no sensible y carga autenticada obligatoria para datos escolares.
 */
async function startApp() {
  $('#loading')?.classList.add('hidden');
  purgeLegacyBootstrapCache();

  const params = new URLSearchParams(location.search);
  familyInvitationToken = params.get('familia') || '';
  familyResetToken = params.get('recuperar') || '';
  familyGroupToken = params.get('grupo') || '';
  const enrollment = params.get('inscripcion') || '';
  if (enrollment) { hideBoot(); setLoading(false); return startEnrollmentPortal(enrollment); }
  if (familyInvitationToken || familyResetToken || familyGroupToken) { hideBoot(); setLoading(false); return startFamilyPortal(); }

  if (sessionToken) {
    const parsedIdentity = parseSessionTokenIdentity(sessionToken);
    if (parsedIdentity.expired) {
      clearTeacherSession({
        reason: 'session_expired_boot',
        message: 'Tu sesión venció. Inicia sesión nuevamente.',
        showLoginModal: true,
        reload: false,
        broadcast: false
      });
      setLoading(false);
      return;
    }
    if (parsedIdentity.user && !state.user) {
      state.user = parsedIdentity.user;
    }
    const cached = readBootstrapCache();
    if (cached && cached.config) {
      state.config = Object.assign({}, state.config, cached.config);
    }
    // 30/12/2026 · Recuperación arranque · No mostrar ceros ni desbloquear el panel antes de confirmar datos reales.
    state.bootstrapLoaded = false;
    showBoot('Cargando datos del grupo desde Google…', false);
    await loadApp();
    setLoading(false);
  } else {
    setLoading(false);
    hideBoot();
    showLogin();
  }
}

/**
 * TÍTULO: Sincronización de arranque en segundo plano con protección de generación de sesión
 * NOMBRE TÉCNICO: syncBootstrapInBackground
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Recupera datos escolares autenticados en segundo plano, descarta respuestas tardías
 *   si la generación de sesión cambió, guarda solo configuración no sensible y ejecuta
 *   la limpieza unificada ('clearTeacherSession') si la sesión expiró.
 *
 * PARA QUÉ SIRVE:
 *   Mantener sincronizado el estado del aula sin restaurar datos de sesiones vencidas.
 *
 * POR QUÉ SE CREÓ:
 *   Revalidación en segundo plano de datos escolares con aislamiento de sesión.
 *
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {Promise<void>}
 *
 * DEPENDENCIAS: server, getSessionGeneration, saveBootstrapCache, clearTeacherSession, isSessionError, renderAll.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base.
 *   - 04/12/2026 (Modificación funcional y de seguridad): Validación de generación de sesión
 *     para descartar respuestas tardías y limpieza unificada mediante 'clearTeacherSession'.
 */
async function syncBootstrapInBackground() {
  const reqGen = getSessionGeneration();
  if (!sessionToken) return;

  // El gestor de solicitudes controla el indicador compartido.
  let slowTimer = setTimeout(() => {
    if (reqGen === getSessionGeneration()) {
      setGasSyncStatus('slow', 'Google responde con lentitud…');
    }
  }, 7000);
  try {
    let data;
    try {
      data = await server('getBootstrapDataLite');
    } catch (error) {
      if (reqGen !== getSessionGeneration()) return;
      if (!/acción solicitada no está permitida/i.test(String(error.message || ''))) throw error;
      data = await server('getBootstrapData');
    }
    clearTimeout(slowTimer);

    // Descartar respuesta tardía si la sesión cerró, venció o cambió durante la solicitud
    if (reqGen !== getSessionGeneration() || !sessionToken) return;

    const currentUser = state.user;
    Object.assign(state, data);
    if (currentUser && !state.user) state.user = currentUser;
    saveBootstrapCache(data);
    renderAll();
  } catch (e) {
    clearTimeout(slowTimer);
    if (reqGen !== getSessionGeneration()) return;
    if (isSessionError(e.message)) {
      clearTeacherSession({
        reason: 'session_expired_background',
        message: e.message,
        showLoginModal: true,
        reload: false
      });
    } else if (!/SESSION_STALE/i.test(String(e.message || ''))) {
      setGasSyncStatus('error', '⚠️ Sin conexión con Google · Reintentar', () => syncBootstrapInBackground());
    }
  }
}

function showLogin(message = '') {
  lockTeacherApp();
  $('#loginError').textContent = message;
  const dialog = $('#loginDialog');
  if (!dialog.open) dialog.showModal();
  setTimeout(() => $('#loginForm').elements.username.focus(), 50);
}
