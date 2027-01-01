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
if (typeof window !== 'undefined') window.DRAFT_KEYS = DRAFT_KEYS;
const pendingRequests = new Map();
const inFlightServerCalls = new Map();
const draftTimers = new Map();

let sessionToken = localStorage.getItem(SESSION_KEY) || '';
let sessionGeneration = 1;
let familySessionGeneration = 1;
const inFlightFamilyCalls = new Map();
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
let gasSyncFadeTimer = null, gasSyncSlowTimer = null, syncFailureJ = false;
let syncFailureKindJ = 'none', syncFailureViewJ = '', syncBannerViewId = '', syncBannerStickyWrite = false;
const SLOW_QUERY_THRESHOLD_MS = 7000;

// 31/12/2026 · Etapa F (corrección residual REG-019) · Estado concurrente coherente por tipo de solicitud,
// seguimiento independiente de consultas obligatorias vs. opcionales y 6 categorías explícitas de error.
const OPTIONAL_SERVER_PROBE_ACTIONS = new Set([
  'getSchoolLogo',
  'getSchoolCyclesState',
  'getSchoolCycleBackupReadiness'
]);
const unsupportedServerActions = new Set();
const activeServerRequests = new Map(); // key -> { action, isOptional, isWrite, originView, startedAt, slowMarked }
let activeBatchError = null; // { kind, action, message, originView, isWrite, isOptional, at }

const syncConnectionState = {
  status: 'idle', // 'idle'|'loading'|'loading_optional'|'ok'|'slow'|'network_error'|'timeout'|'session_expired'|'permission_denied'|'action_unavailable'|'server_error'|'save_error'|'pending_sync'|'empty_confirmed'
  lastAction: '',
  lastOkAt: 0,
  lastOkAction: '',
  lastErrorAt: 0,
  lastErrorKind: '',
  lastErrorAction: '',
  lastErrorMessage: '',
  lastDurationMs: null,
  recentDurationsMs: [],
  serverReachable: null,
  activeViewId: 'dashboard'
};

function isWriteServerAction(actionName) {
  return /^(save|create|update|delete|remove|close|activate|publish|reopen|sync|revoke|generate|set|approve|review|submit|upload|mark|authorize|register|reset|complete|add)/i.test(String(actionName || '').trim());
}

function invalidateRamCacheForConfirmedWrite_(actionName) {
  const a = String(actionName || '').trim();
  if (!a || !isWriteServerAction(a)) return;
  if (/Attendance|NoClass/i.test(a)) {
    PortafolioRamCache.invalidateMany(['attendanceDay', 'attendanceMonth', 'attendanceMonthReadOnly', 'gradesReport', 'gradesConsolidated']);
    return;
  }
  if (/ClassRecord|Project|Subject|Instrument|TrimesterEvaluation|CloseStudent|ReopenStudent|CloseTrimester|PublishTrimester/i.test(a)) {
    PortafolioRamCache.invalidateMany(['gradesReport', 'gradesConsolidated', 'gradesInitial']);
    return;
  }
  if (/Student/i.test(a) && !/Payment/i.test(a)) {
    PortafolioRamCache.invalidateMany(['gradesInitial', 'gradesReport', 'gradesConsolidated', 'directoryAdmin', 'attendanceDay', 'attendanceMonth', 'paymentsInitial']);
    return;
  }
  if (/Grade/i.test(a)) {
    PortafolioRamCache.invalidateMany(['gradesReport', 'gradesWeights', 'gradesConsolidated']);
    return;
  }
  if (/Payment/i.test(a)) {
    PortafolioRamCache.invalidate('paymentsInitial');
    if (/createPaymentEvent|setPaymentEventActive|syncPaymentStudents|deletePayment/i.test(a)) {
      PortafolioRamCache.invalidate('paymentDetail');
    }
    return;
  }
  if (/Directory|Family/i.test(a)) {
    PortafolioRamCache.invalidate('directoryAdmin');
  }
}

function getActiveViewIdSafely() {
  try {
    const activeEl = typeof document !== 'undefined' ? document.querySelector('.view.active') : null;
    return activeEl && activeEl.id ? String(activeEl.id) : 'dashboard';
  } catch (_) {
    return 'dashboard';
  }
}

/**
 * TÍTULO: Clasificador semántico de errores RPC (6 categorías diferenciadas)
 * NOMBRE TÉCNICO: classifyServerErrorKind
 * FECHA DE CREACIÓN: 31/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 31/12/2026
 * QUÉ HACE: Distingue acción no implementada, permiso denegado, sesión vencida,
 *           tiempo agotado, fallo de conexión y error interno del servidor.
 * PARA QUÉ SIRVE: Evitar confundir fallos de permisos/red con acciones no implementadas
 *                 y asegurar que errores reales en sondas opcionales nunca se oculten.
 * PARÁMETROS: @param {Error|string} error Error capturado.
 * RESULTADO: @return {'action_unavailable'|'permission_denied'|'session_expired'|'timeout'|'network_error'|'server_error'}
 */
function classifyServerErrorKind(error) {
  const msg = String((error && error.message) || error || '').trim();
  if (/SESSION_STALE|sesi[oó]n|inicia sesi[oó]n|venci[oó]|expir[oó]|token inv[aá]lido/i.test(msg) || (typeof isSessionError === 'function' && isSessionError(msg))) {
    return 'session_expired';
  }
  if (/sin permiso|no tienes permiso|permiso denegado|acceso denegado|no autorizado|solo docente|solo maestros|forbidden|unauthorized|bloquead[oa] por el docente|acceso.*revocad|operaci[oó]n protegida|cierre.*bloquead/i.test(msg)) {
    return 'permission_denied';
  }
  if (/acci[oó]n\s+solicitada\s+no\s+est[aá]\s+permitida|acci[oó]n.*no.*(reconocida|soportada|implementada|v[aá]lida|disponible)|unknown action|unsupported action|not implemented/i.test(msg)) {
    return 'action_unavailable';
  }
  if (/tard[oó] demasiado|timeout|tiempo de espera/i.test(msg)) {
    return 'timeout';
  }
  if (/failed to fetch|networkerror|err_network|sin conexi[oó]n|error de conexi[oó]n|error de red|offline|dns/i.test(msg)) {
    return 'network_error';
  }
  return 'server_error';
}

function getInFlightBreakdown_() {
  let mandatory = 0;
  let optional = 0;
  let anyMandatorySlow = false;
  let earliestMandatoryStart = Infinity;
  activeServerRequests.forEach((meta) => {
    if (meta.isOptional) {
      optional += 1;
    } else {
      mandatory += 1;
      if (meta.slowMarked) anyMandatorySlow = true;
      if (meta.startedAt < earliestMandatoryStart) earliestMandatoryStart = meta.startedAt;
    }
  });
  return { mandatory, optional, anyMandatorySlow, earliestMandatoryStart };
}

function scheduleMandatorySlowTimer_(reqGen) {
  clearTimeout(gasSyncSlowTimer);
  gasSyncSlowTimer = null;
  const info = getInFlightBreakdown_();
  if (info.mandatory === 0) return;
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const remaining = Math.max(50, SLOW_QUERY_THRESHOLD_MS - (now - info.earliestMandatoryStart));
  gasSyncSlowTimer = setTimeout(() => {
    if (reqGen !== sessionGeneration) return;
    const nowCheck = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let marked = false;
    activeServerRequests.forEach((meta) => {
      if (!meta.isOptional && (nowCheck - meta.startedAt) >= (SLOW_QUERY_THRESHOLD_MS - 100)) {
        meta.slowMarked = true;
        marked = true;
      }
    });
    if (marked) {
      recomputeSyncConnectionStatus_();
      const curView = getActiveViewIdSafely();
      let relevantSlow = false;
      activeServerRequests.forEach((meta) => {
        if (!meta.isOptional && meta.slowMarked && (meta.isWrite || !meta.originView || meta.originView === curView)) {
          relevantSlow = true;
        }
      });
      if (relevantSlow && !syncBannerStickyWrite) {
        setGasSyncStatus('slow', 'Consulta demorada · Google tarda más de lo habitual…', null, { viewId: curView });
      }
    }
  }, remaining);
}

function formatSyncErrorLabel_(errObj) {
  if (!errObj) return 'Error de conexión con Google';
  if (errObj.isWrite) {
    if (errObj.kind === 'session_expired') return 'No se guardó · Sesión vencida';
    if (errObj.kind === 'permission_denied') return 'No se guardó · Sin permisos para esta acción';
    if (errObj.kind === 'timeout') return 'Guardado sin confirmar · Tiempo agotado (borrador protegido)';
    if (errObj.kind === 'network_error') return 'Guardado pendiente · Sin conexión (borrador protegido)';
    return 'No se pudo confirmar el guardado · Revisa el formulario';
  }
  switch (errObj.kind) {
    case 'action_unavailable': return 'Operación no disponible en la versión actual del servidor';
    case 'permission_denied': return 'Acceso denegado · Sin permisos para esta consulta';
    case 'session_expired': return 'Sesión vencida · Inicia sesión nuevamente';
    case 'timeout': return 'Consulta demorada · Tiempo de espera agotado';
    case 'network_error': return 'Error de conexión con Google';
    default: return 'Error interno al consultar el servidor';
  }
}

function recomputeSyncConnectionStatus_() {
  const info = getInFlightBreakdown_();
  if (activeBatchError && activeBatchError.isWrite) {
    syncConnectionState.status = 'save_error';
    return syncConnectionState.status;
  }
  if (info.mandatory > 0) {
    syncConnectionState.status = info.anyMandatorySlow ? 'slow' : 'loading';
    return syncConnectionState.status;
  }
  if (activeBatchError) {
    syncConnectionState.status = activeBatchError.kind || 'server_error';
    return syncConnectionState.status;
  }
  if (info.optional > 0) {
    syncConnectionState.status = 'loading_optional';
    return syncConnectionState.status;
  }
  if (syncConnectionState.status !== 'empty_confirmed' && syncConnectionState.status !== 'pending_sync') {
    syncConnectionState.status = syncConnectionState.lastOkAt > 0 ? 'ok' : 'idle';
  }
  return syncConnectionState.status;
}

function clearViewSyncAlert(nextViewId = '') {
  const next = String(nextViewId || getActiveViewIdSafely() || '');
  syncConnectionState.activeViewId = next;
  // Nunca ocultar un error de guardado pendiente de atención del usuario.
  if (syncBannerStickyWrite || (activeBatchError && activeBatchError.isWrite)) return;
  let hasRelevantMandatory = false;
  activeServerRequests.forEach((meta) => {
    if (!meta.isOptional && (meta.isWrite || meta.originView === next)) {
      hasRelevantMandatory = true;
    }
  });
  if (activeBatchError && activeBatchError.originView && activeBatchError.originView !== next) {
    activeBatchError = null;
    syncFailureJ = false;
    syncFailureKindJ = 'none';
    syncFailureViewJ = '';
    recomputeSyncConnectionStatus_();
  }
  if (hasRelevantMandatory) return;
  const el = $('#gasSyncIndicator');
  if (!el || el.classList.contains('hidden-control')) return;
  if (el.classList.contains('error') || el.classList.contains('slow') || el.classList.contains('syncing')) {
    if (!syncBannerViewId || syncBannerViewId !== next) {
      syncBannerViewId = '';
      setGasSyncStatus('hidden');
    }
  }
}

/**
 * ============================================================================
 * TÍTULO: Caché temporal en RAM estrictamente aislada por sesión, rol, usuario y ciclo
 * NOMBRE TÉCNICO: PortafolioRamCache
 * FECHA DE CREACIÓN: 01/01/2027 (Etapa J §6 — Optimización real del rendimiento)
 * FECHA DE ÚLTIMA MODIFICACIÓN: 01/01/2027
 * QUÉ HACE:
 *   Administra reutilización temporal exclusivamente en RAM (Map en memoria; 0 escrituras en
 *   localStorage/sessionStorage) con deduplicación in-flight e invalidación atómica por época.
 *   Cada clave incluye generación de sesión, rol, usuario normalizado, ciclo y grupo.
 * PARA QUÉ SIRVE:
 *   Eliminar consultas RPC redundantes en navegación repetida sin riesgo de fuga entre
 *   docentes, familias o ciclos escolares.
 * ============================================================================
 */
const PortafolioRamCache = (() => {
  const entries = new Map(); // fullKey -> { value, expiresAt, storedAt, namespace, scopeKey, gen, isFamily, epoch }
  const inFlight = new Map(); // fullKey -> Promise
  const namespaceEpochs = new Map(); // namespace -> number
  const stats = {
    hits: 0,
    misses: 0,
    deduped: 0,
    invalidations: 0,
    clears: 0,
    staleDiscards: 0
  };

  function normSeg_(val, fallback = '_') {
    const s = String(val === null || val === undefined ? '' : val).trim().toUpperCase().replace(/\s+/g, ' ');
    return s || fallback;
  }

  function hashTokenPrefix_(tok) {
    const s = String(tok || '').trim();
    if (!s) return '';
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36) + '_' + s.length;
  }

  function getEpoch_(ns) {
    return namespaceEpochs.get(String(ns || '')) || 0;
  }

  function bumpEpoch_(ns) {
    const key = String(ns || '');
    const next = getEpoch_(key) + 1;
    namespaceEpochs.set(key, next);
    return next;
  }

  function getTeacherScopeKey(opts = {}) {
    if (!sessionToken) return '';
    const userObj = (state && state.user) || parseSessionTokenIdentity(sessionToken).user || null;
    const uname = normSeg_(opts.user || (userObj && (userObj.username || userObj.id)), '');
    if (!uname) return '';
    const role = normSeg_(opts.role || (userObj && userObj.role), 'DOCENTE');
    const cfg = (state && state.config) || {};
    const cycle = normSeg_(opts.cycle || cfg.cicloEscolar || cfg.cycle, 'CICLO_ACTUAL');
    const group = normSeg_(opts.group || cfg.gradoGrupo || cfg.group, 'GRUPO_ACTUAL');
    return `T|${sessionGeneration}|${role}|${uname}|${cycle}|${group}`;
  }

  function getFamilyScopeKey(opts = {}) {
    if (!familySessionToken) return '';
    const tokFp = hashTokenPrefix_(familySessionToken);
    if (!tokFp) return '';
    const cfg = (familyPortalData && familyPortalData.school) || (state && state.config) || {};
    const cycle = normSeg_(opts.cycle || cfg.cicloEscolar || cfg.cycle, 'CICLO_ACTUAL');
    const studentId = normSeg_(opts.studentId || (familyPortalData && familyPortalData.student && familyPortalData.student.id), '*');
    return `F|${familySessionGeneration}|${tokFp}|${cycle}|${studentId}`;
  }

  function resolveScope_(opts = {}) {
    const isFamily = opts.scope === 'family';
    const scopeKey = isFamily ? getFamilyScopeKey(opts) : getTeacherScopeKey(opts);
    const gen = isFamily ? familySessionGeneration : sessionGeneration;
    return { isFamily, scopeKey, gen };
  }

  function buildFullKey_(scopeKey, namespace, key) {
    return `${scopeKey}||${String(namespace || '')}||${String(key === undefined || key === null ? '' : key)}`;
  }

  function get(namespace, key, opts = {}) {
    const ns = String(namespace || '');
    const { scopeKey, gen } = resolveScope_(opts);
    if (!scopeKey) return { hit: false, value: null, ageMs: 0, expiresInMs: 0 };
    const fullKey = buildFullKey_(scopeKey, ns, key);
    const entry = entries.get(fullKey);
    const now = Date.now();
    if (
      !entry ||
      entry.scopeKey !== scopeKey ||
      entry.gen !== gen ||
      entry.epoch !== getEpoch_(ns) ||
      now >= entry.expiresAt
    ) {
      if (entry && now >= entry.expiresAt) entries.delete(fullKey);
      return { hit: false, value: null, ageMs: 0, expiresInMs: 0 };
    }
    stats.hits += 1;
    if (typeof window !== 'undefined' && window.carpetaPerf && typeof window.carpetaPerf.recordCacheEvent === 'function') {
      try { window.carpetaPerf.recordCacheEvent(ns, true); } catch (_) {}
    }
    window.CarpetaPerfCenter?.countJ?.('cacheHits', 1);
    return {
      hit: true,
      value: entry.value,
      ageMs: Math.max(0, now - entry.storedAt),
      expiresInMs: Math.max(0, entry.expiresAt - now)
    };
  }

  function set(namespace, key, value, opts = {}) {
    const ns = String(namespace || '');
    const ttlMs = Math.max(0, Number(opts.ttlMs != null ? opts.ttlMs : 120000));
    if (ttlMs <= 0) return false;
    const { isFamily, scopeKey, gen } = resolveScope_(opts);
    if (!scopeKey) return false;
    const fullKey = buildFullKey_(scopeKey, ns, key);
    const now = Date.now();
    entries.set(fullKey, {
      value,
      storedAt: now,
      expiresAt: now + ttlMs,
      namespace: ns,
      scopeKey,
      gen,
      isFamily,
      epoch: getEpoch_(ns)
    });
    return true;
  }

  async function getOrFetch(namespace, key, fetcher, opts = {}) {
    const ns = String(namespace || '');
    const force = Boolean(opts.force);
    const ttlMs = Math.max(0, Number(opts.ttlMs != null ? opts.ttlMs : 120000));
    const { isFamily, scopeKey, gen } = resolveScope_(opts);

    if (!force && scopeKey) {
      const cached = get(ns, key, opts);
      if (cached.hit) {
        if (opts.viewId && typeof window !== 'undefined' && window.CarpetaPerfCenter && typeof window.CarpetaPerfCenter.markVisitCacheHit === 'function') {
          try { window.CarpetaPerfCenter.markVisitCacheHit(opts.viewId); } catch (_) {}
        }
        return cached.value;
      }
    }

    const fullKey = scopeKey ? buildFullKey_(scopeKey, ns, key) : '';
    if (!force && fullKey && inFlight.has(fullKey)) {
      stats.deduped += 1;
      window.CarpetaPerfCenter?.countJ?.('deduped', 1);
      return inFlight.get(fullKey);
    }

    stats.misses += 1;
    if (typeof window !== 'undefined' && window.carpetaPerf && typeof window.carpetaPerf.recordCacheEvent === 'function') {
      try { window.carpetaPerf.recordCacheEvent(ns, false); } catch (_) {}
    }
    window.CarpetaPerfCenter?.countJ?.('cacheMisses', 1);

    const startEpoch = getEpoch_(ns);
    const task = Promise.resolve().then(() => fetcher()).then((result) => {
      const currentScope = resolveScope_(opts);
      const stillSameScope = Boolean(
        scopeKey &&
        currentScope.scopeKey === scopeKey &&
        currentScope.gen === gen &&
        getEpoch_(ns) === startEpoch
      );
      const valid = typeof opts.validate === 'function' ? Boolean(opts.validate(result)) : (result !== undefined && result !== null);
      if (stillSameScope && valid && ttlMs > 0) {
        const now = Date.now();
        entries.set(fullKey, {
          value: result,
          storedAt: now,
          expiresAt: now + ttlMs,
          namespace: ns,
          scopeKey,
          gen,
          isFamily,
          epoch: startEpoch
        });
      } else if (scopeKey && !stillSameScope) {
        stats.staleDiscards += 1;
      }
      return result;
    }).finally(() => {
      if (fullKey && inFlight.get(fullKey) === task) {
        inFlight.delete(fullKey);
      }
    });

    if (fullKey) inFlight.set(fullKey, task);
    return task;
  }

  function invalidate(namespace, key = null) {
    const ns = String(namespace || '');
    if (!ns) return 0;
    bumpEpoch_(ns);
    let removed = 0;
    const hasKey = key !== null && key !== undefined;
    const keySuffix = hasKey ? `||${ns}||${String(key)}` : `||${ns}||`;
    entries.forEach((_, k) => {
      if (hasKey ? k.endsWith(keySuffix) : k.includes(keySuffix)) {
        entries.delete(k);
        removed += 1;
      }
    });
    inFlight.forEach((_, k) => {
      if (hasKey ? k.endsWith(keySuffix) : k.includes(keySuffix)) {
        inFlight.delete(k);
      }
    });
    stats.invalidations += 1;
    return removed;
  }

  function invalidateMany(namespaces) {
    if (!Array.isArray(namespaces)) return 0;
    let total = 0;
    namespaces.forEach((ns) => { total += invalidate(ns); });
    return total;
  }

  function clearFamily() {
    let removed = 0;
    entries.forEach((entry, k) => {
      if (entry && entry.isFamily) {
        entries.delete(k);
        removed += 1;
      }
    });
    inFlight.forEach((_, k) => {
      if (k.startsWith('F|')) inFlight.delete(k);
    });
    stats.clears += 1;
    return removed;
  }

  function clearAll() {
    const count = entries.size;
    entries.clear();
    inFlight.clear();
    namespaceEpochs.forEach((val, k) => namespaceEpochs.set(k, val + 1));
    stats.clears += 1;
    return count;
  }

  function getStats() {
    return {
      entries: entries.size,
      inFlight: inFlight.size,
      hits: stats.hits,
      misses: stats.misses,
      deduped: stats.deduped,
      invalidations: stats.invalidations,
      clears: stats.clears,
      staleDiscards: stats.staleDiscards,
      hasTeacherScope: Boolean(getTeacherScopeKey()),
      hasFamilyScope: Boolean(getFamilyScopeKey())
    };
  }

  return Object.freeze({
    getScopeKey: (opts = {}) => resolveScope_(opts).scopeKey,
    get,
    set,
    getOrFetch,
    invalidate,
    invalidateMany,
    clearFamily,
    clearAll,
    getStats
  });
})();
if (typeof window !== 'undefined') {
  window.PortafolioRamCache = PortafolioRamCache;
  window.getFamilySessionGeneration = () => familySessionGeneration;
}

if (typeof window !== 'undefined') window.PORTAFOLIO_WEB_VERSION = '3.39';
window.CarpetaSyncState = {
  classifyError: classifyServerErrorKind,
  isWriteAction: isWriteServerAction,
  isOptionalAction: (action) => OPTIONAL_SERVER_PROBE_ACTIONS.has(String(action || '')),
  isActionUnsupported: (action) => unsupportedServerActions.has(String(action || '')),
  clearUnsupportedAction: (action) => {
    if (action) unsupportedServerActions.delete(String(action));
    else unsupportedServerActions.clear();
  },
  clearSaveError: () => {
    if (activeBatchError && activeBatchError.isWrite) activeBatchError = null;
    syncBannerStickyWrite = false;
    syncFailureJ = false;
    recomputeSyncConnectionStatus_();
    if (getInFlightBreakdown_().mandatory === 0) setGasSyncStatus('hidden');
  },
  markEmptyConfirmed: (action = '') => {
    if (getInFlightBreakdown_().mandatory === 0 && !activeBatchError) {
      syncConnectionState.status = 'empty_confirmed';
      syncConnectionState.lastAction = String(action || syncConnectionState.lastAction || '');
    }
  },
  markPendingSync: (action = '') => {
    syncConnectionState.status = 'pending_sync';
    syncConnectionState.lastAction = String(action || syncConnectionState.lastAction || '');
  },
  getSnapshot: () => {
    const info = getInFlightBreakdown_();
    recomputeSyncConnectionStatus_();
    return {
      status: syncConnectionState.status,
      lastAction: syncConnectionState.lastAction,
      lastOkAt: syncConnectionState.lastOkAt,
      lastOkAction: syncConnectionState.lastOkAction,
      lastErrorAt: syncConnectionState.lastErrorAt,
      lastErrorKind: syncConnectionState.lastErrorKind,
      lastErrorAction: syncConnectionState.lastErrorAction,
      lastErrorMessage: syncConnectionState.lastErrorMessage,
      activeError: activeBatchError ? Object.assign({}, activeBatchError) : null,
      lastDurationMs: syncConnectionState.lastDurationMs,
      avgRecentMs: syncConnectionState.recentDurationsMs.length
        ? +(syncConnectionState.recentDurationsMs.reduce((a, b) => a + b, 0) / syncConnectionState.recentDurationsMs.length).toFixed(1)
        : null,
      serverReachable: syncConnectionState.serverReachable,
      inFlightCount: activeServerRequests.size,
      inFlightMandatory: info.mandatory,
      inFlightOptional: info.optional,
      unsupportedActions: Array.from(unsupportedServerActions),
      activeViewId: syncConnectionState.activeViewId,
      ramCache: PortafolioRamCache.getStats()
    };
  }
};
if (typeof window !== 'undefined') {
  window.classifyServerErrorKind = classifyServerErrorKind;
  window.clearViewSyncAlert = clearViewSyncAlert;
}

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
  'perf-center': 'Sistema y mantenimiento',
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

function setGasSyncStatus(status, text = '', retry = null, options = {}) {
  const el = $('#gasSyncIndicator'), label = $('#gasSyncText');
  if (!el || !label) return;
  clearTimeout(gasSyncFadeTimer);
  if (status === 'hidden') {
    syncBannerViewId = '';
    syncBannerStickyWrite = false;
    el.classList.add('hidden-control');
    el.onclick = null;
    return;
  }
  syncBannerViewId = String((options && options.viewId) || getActiveViewIdSafely() || '');
  syncBannerStickyWrite = Boolean(options && options.stickyWrite);
  el.className = `gas-sync-indicator ${status}`;
  label.textContent = text || (status === 'syncing' ? 'Consultando información…' : status === 'synced' ? '✓ Datos cargados correctamente' : status === 'slow' ? 'Consulta demorada · Google tarda más de lo habitual…' : 'Error de conexión');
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
  PortafolioRamCache.clearAll();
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
  clearTimeout(gasSyncFadeTimer);
  clearTimeout(gasSyncSlowTimer);
  gasSyncSlowTimer = null;
  activeServerRequests.clear();
  activeBatchError = null;
  syncFailureJ = false;
  syncFailureKindJ = 'none';
  syncFailureViewJ = '';
  syncBannerViewId = '';
  syncBannerStickyWrite = false;
  unsupportedServerActions.clear();
  syncConnectionState.status = 'idle';
  syncConnectionState.lastAction = '';
  syncConnectionState.lastOkAt = 0;
  syncConnectionState.lastOkAction = '';
  syncConnectionState.lastErrorAt = 0;
  syncConnectionState.lastErrorKind = '';
  syncConnectionState.lastErrorAction = '';
  syncConnectionState.lastErrorMessage = '';
  syncConnectionState.lastDurationMs = null;
  syncConnectionState.recentDurationsMs = [];
  syncConnectionState.serverReachable = null;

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

  PortafolioRamCache.clearAll();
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
  const actionName = String(name || '');
  const originView = getActiveViewIdSafely();
  const key = reqGen + '|' + actionName + '|' + JSON.stringify(args);
  if (inFlightServerCalls.has(key)) {
    if (typeof window !== 'undefined' && window.carpetaPerf && window.carpetaPerf.isEnabled && window.carpetaPerf.isEnabled()) {
      try { window.carpetaPerf.recordDeduped(actionName); } catch (_) {}
    }
    window.CarpetaPerfCenter?.countJ?.('deduped');
    return inFlightServerCalls.get(key);
  }
  // 31/12/2026 · Etapa F (REG-019) · Seguimiento concurrente coherente:
  // - Cada consulta obligatoria activa su propio seguimiento de demora aunque una consulta opcional iniciara primero.
  // - Una consulta exitosa nunca sobrescribe errores pendientes ni oculta solicitudes aún en vuelo.
  // - Solo 'action_unavailable' en sondas opcionales se trata en silencio; errores reales de red/permisos/sesión sí se reportan.
  const startedAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const isOptionalProbe = OPTIONAL_SERVER_PROBE_ACTIONS.has(actionName);
  const isWrite = isWriteServerAction(actionName);
  const hadMandatoryBefore = getInFlightBreakdown_().mandatory > 0;

  clearTimeout(gasSyncFadeTimer);
  activeServerRequests.set(key, {
    action: actionName,
    isOptional: isOptionalProbe,
    isWrite,
    originView,
    startedAt,
    slowMarked: false
  });
  syncConnectionState.lastAction = actionName;

  if (!isOptionalProbe) {
    // Limpiar error de lectura previo de la misma vista al reintentar; conservar errores de guardado hasta nuevo guardado exitoso.
    if (activeBatchError && !activeBatchError.isWrite && !hadMandatoryBefore) {
      activeBatchError = null;
      syncFailureJ = false;
      syncFailureKindJ = 'none';
      syncFailureViewJ = '';
    }
    if (!hadMandatoryBefore && !syncBannerStickyWrite) {
      setGasSyncStatus('syncing', isWrite ? 'Guardando cambios en Google…' : 'Consultando información…', null, { viewId: originView });
    }
    scheduleMandatorySlowTimer_(reqGen);
  }
  recomputeSyncConnectionStatus_();

  const request = apiRequest(actionName, args).then(result => {
    if (reqGen === sessionGeneration) {
      const elapsed = Math.max(0, ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startedAt);
      syncConnectionState.lastAction = actionName;
      syncConnectionState.lastOkAt = Date.now();
      syncConnectionState.lastOkAction = actionName;
      syncConnectionState.lastDurationMs = +elapsed.toFixed(1);
      syncConnectionState.serverReachable = true;
      syncConnectionState.recentDurationsMs.push(+elapsed.toFixed(1));
      if (syncConnectionState.recentDurationsMs.length > 30) syncConnectionState.recentDurationsMs.shift();
      unsupportedServerActions.delete(actionName);
      if (isWrite) invalidateRamCacheForConfirmedWrite_(actionName);
      // Solo limpiar un error previo si corresponde exactamente a esta misma acción o es un guardado exitoso que resuelve un fallo de guardado.
      if (activeBatchError && (activeBatchError.action === actionName || (isWrite && activeBatchError.isWrite))) {
        activeBatchError = null;
        syncBannerStickyWrite = false;
        syncFailureJ = false;
        syncFailureKindJ = 'none';
        syncFailureViewJ = '';
      }
    }
    return result;
  }).catch(error => {
    if (reqGen === sessionGeneration) {
      const kind = classifyServerErrorKind(error);
      const errMsg = String((error && error.message) || error || '');
      const isStale = /SESSION_STALE/i.test(errMsg);
      syncConnectionState.lastAction = actionName;
      syncConnectionState.lastErrorAt = Date.now();
      syncConnectionState.lastErrorKind = kind;
      syncConnectionState.lastErrorAction = actionName;
      syncConnectionState.lastErrorMessage = errMsg;

      if (kind === 'action_unavailable') {
        unsupportedServerActions.add(actionName);
        syncConnectionState.serverReachable = true;
      } else if (kind === 'permission_denied' || kind === 'session_expired' || kind === 'server_error') {
        syncConnectionState.serverReachable = true;
      } else if (kind === 'network_error' || kind === 'timeout') {
        syncConnectionState.serverReachable = false;
      }

      // Ocultar del estado global ÚNICAMENTE 'action_unavailable' en sondas opcionales o 'SESSION_STALE' intencional.
      // Fallos reales de red, timeout, sesión o permisos en consultas opcionales SÍ se registran y muestran.
      const suppressBanner = isStale || (isOptionalProbe && kind === 'action_unavailable');
      if (!suppressBanner) {
        const nextErr = {
          kind,
          action: actionName,
          message: errMsg,
          originView,
          isWrite,
          isOptional: isOptionalProbe,
          at: Date.now()
        };
        // Nunca sobrescribir un error de guardado activo con un error de lectura secundario.
        if (!activeBatchError || !activeBatchError.isWrite || isWrite) {
          activeBatchError = nextErr;
          syncFailureJ = true;
          syncFailureKindJ = kind;
          syncFailureViewJ = originView;
        }
      }
    }
    throw error;
  }).finally(() => {
    if (reqGen !== sessionGeneration || inFlightServerCalls.get(key) !== request) return;
    inFlightServerCalls.delete(key);
    activeServerRequests.delete(key);

    const remaining = getInFlightBreakdown_();
    recomputeSyncConnectionStatus_();

    if (remaining.mandatory > 0) {
      // Aún hay consultas obligatorias en curso: recalcular el temporizador sobre la más antigua vigente.
      scheduleMandatorySlowTimer_(reqGen);
      if (remaining.anyMandatorySlow && !syncBannerStickyWrite) {
        setGasSyncStatus('slow', 'Consulta demorada · Google tarda más de lo habitual…');
      }
      return;
    }

    clearTimeout(gasSyncSlowTimer);
    gasSyncSlowTimer = null;

    if (activeBatchError) {
      const currentView = getActiveViewIdSafely();
      // Los errores de guardado NUNCA se ocultan al cambiar de ventana; los de lectura sí si ya se abandonó la vista.
      if (!activeBatchError.isWrite && activeBatchError.originView && currentView && activeBatchError.originView !== currentView) {
        activeBatchError = null;
        syncFailureJ = false;
        syncFailureKindJ = 'none';
        syncFailureViewJ = '';
        recomputeSyncConnectionStatus_();
        setGasSyncStatus('hidden');
        return;
      }
      setGasSyncStatus('error', formatSyncErrorLabel_(activeBatchError), null, {
        viewId: activeBatchError.originView,
        stickyWrite: activeBatchError.isWrite
      });
      return;
    }

    if (!isOptionalProbe || !$('#gasSyncIndicator')?.classList.contains('hidden-control')) {
      gasSyncFadeTimer = setTimeout(() => {
        if (reqGen === sessionGeneration && getInFlightBreakdown_().mandatory === 0 && !activeBatchError) {
          setGasSyncStatus('hidden');
        }
      }, 150);
    }
  });
  inFlightServerCalls.set(key, request);
  return request;
}

function familyServer(name, ...args) {
  const actionName = String(name || '');
  const reqFamilyGen = familySessionGeneration;
  const isWrite = isWriteServerAction(actionName);
  const dedupeKey = !isWrite ? (reqFamilyGen + '|' + actionName + '|' + JSON.stringify(args)) : '';
  if (dedupeKey && inFlightFamilyCalls.has(dedupeKey)) {
    window.CarpetaPerfCenter?.countJ?.('deduped', 1);
    return inFlightFamilyCalls.get(dedupeKey);
  }
  const req = apiRequest(actionName, args, familySessionToken).then((res) => {
    if (reqFamilyGen !== familySessionGeneration) {
      throw new Error('SESSION_STALE: La sesión familiar cambió antes de completar la consulta.');
    }
    if (isWrite) PortafolioRamCache.invalidate('familyEvals');
    return res;
  }).finally(() => {
    if (dedupeKey && inFlightFamilyCalls.get(dedupeKey) === req) {
      inFlightFamilyCalls.delete(dedupeKey);
    }
  });
  if (dedupeKey) inFlightFamilyCalls.set(dedupeKey, req);
  return req;
}

function storeFamilySession(token, remember = false) {
  const nextToken = token || '';
  if (nextToken !== familySessionToken) {
    familySessionGeneration += 1;
    inFlightFamilyCalls.clear();
    PortafolioRamCache.clearFamily();
    if (typeof window !== 'undefined' && window.carpetaPerf && typeof window.carpetaPerf.clear === 'function') {
      try { window.carpetaPerf.clear(); } catch (_) {}
    }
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
