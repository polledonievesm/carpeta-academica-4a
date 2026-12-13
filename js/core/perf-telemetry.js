/**
 * ============================================================================
 * ARCHIVO: js/core/perf-telemetry.js
 * MÓDULO: Observabilidad y Telemetría Opt-in de Rendimiento (Frontend)
 * PROPÓSITO GENERAL:
 *   Provee recolección temporal en memoria RAM (ring buffer acotado) de métricas
 *   técnicas de rendimiento del cliente (carga inicial, navegación entre vistas,
 *   latencia RPC cliente-servidor, tamaño lógico vs transferencia de red, caché
 *   y deduplicación) exclusivamente cuando el diagnóstico se activa de forma explícita.
 *
 * FECHA DE CREACIÓN: 07/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
 *
 * ÍNDICE DE SECCIONES:
 *   1. Constantes, límites de memoria (ring buffer) y listas permitidas (allowlists).
 *   2. Estado volátil en RAM y utilidades de sanitización estricta.
 *   3. Ciclo de vida opt-in (enable, disable, clear, envoltura segura de showView).
 *   4. Registro de métricas RPC, caché, deduplicación y navegación.
 *   5. Resumen estadístico, exportación manual sanitizada y exposición global.
 *
 * FUNCIONES PRINCIPALES:
 *   isEnabled, enable, disable, clear, isServerTraceRequested, setServerTraceRequested,
 *   beginRpc, endRpc, recordDeduped, recordCacheEvent, recordViewRender,
 *   captureNavigationSnapshot, exportSanitized, downloadReport.
 *
 * DEPENDENCIAS:
 *   Internas: Ninguna obligatoria (se integra opcionalmente con js/core/state-api.js y
 *     window.showView solo cuando está habilitado).
 *   Externas: APIs estándar del navegador (performance, PerformanceNavigationTiming,
 *     PerformanceResourceTiming, URLSearchParams, Blob, requestAnimationFrame).
 *
 * CONSIDERACIONES DE SEGURIDAD Y PRIVACIDAD (GEMINI.md §7 y §13):
 *   - Desactivado por defecto; carga diferida/condicional desde index.html.
 *   - Estrategia por listas permitidas (allowlists) para acciones, vistas, modos de cuenta
 *     y códigos de error; nunca almacena nombres, CURP, matrículas, correos, teléfonos,
 *     tokens, credenciales, argumentos, cuerpos JSON, URLs con parámetros ni stack traces.
 *   - Cero persistencia en localStorage, sessionStorage o cookies; cero envío externo.
 *   - ?perf=1 nunca otorga privilegios ni activa automáticamente la traza del servidor.
 *   - Limpieza automática en RAM ante cierre/cambio de sesión o desactivación.
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - 07/12/2026 (Modificación funcional — Etapa 9.2.B.1): Creación inicial del módulo
 *     opt-in de instrumentación frontend conforme al Estándar de Ingeniería de Software.
 * ============================================================================
 */
(function initCarpetaPerfTelemetry(global) {
  'use strict';
  if (global.carpetaPerf && global.carpetaPerf.__initialized === true) return;

  // ============================================================================
  // SECCIÓN 1: CONSTANTES, LÍMITES DE MEMORIA Y LISTAS PERMITIDAS (ALLOWLISTS)
  // ============================================================================

  const LIMITS = Object.freeze({
    MAX_RPC_SAMPLES: 200,
    MAX_VIEW_SAMPLES: 150,
    MAX_CACHE_EVENTS: 150
  });

  const ALLOWED_ACCOUNT_MODES = new Set([
    'anonymous',
    'teacher',
    'technical_synthetic',
    'family_real',
    'enrollment'
  ]);

  const ALLOWED_TRANSPORTS = new Set([
    'iframe-post',
    'synthetic-stub',
    'memory-cache',
    'unknown'
  ]);

  const ALLOWED_ERROR_CODES = new Set([
    'NONE',
    'TIMEOUT',
    'SESSION_EXPIRED',
    'SESSION_STALE',
    'AUTH_DENIED',
    'CONFIG_ERROR',
    'NETWORK_ERROR',
    'SERVER_ERROR',
    'VALIDATION_ERROR',
    'UNKNOWN_ERROR'
  ]);

  const ALLOWED_ACTIONS = new Set([
    'login',
    'getBootstrapData',
    'getBootstrapDataLite',
    'saveStudent',
    'deleteStudent',
    'deleteStudentsBatch',
    'saveProject',
    'deleteProject',
    'getProjectWorkspace',
    'getClassRecord',
    'saveClassRecord',
    'deleteClassRecords',
    'getDeletionStatus',
    'getStudentAcademicReport',
    'getDailyActivities',
    'getDailyAcademicReport',
    'getInitialData',
    'getDayData',
    'getMonthAttendanceGrid',
    'saveMonthAttendance',
    'saveNoClass',
    'removeNoClass',
    'saveAttendance',
    'getIndividualReport',
    'getWeeklyAttendanceReport',
    'saveFamilyFollowUp',
    'addStudents',
    'setStudentsActive',
    'syncLearningStyles',
    'getPaymentsInitialData',
    'createPaymentEvent',
    'getPaymentEventDetail',
    'saveStudentPayment',
    'savePaymentCut',
    'savePaymentMovement',
    'setPaymentEventActive',
    'syncPaymentStudents',
    'setPaymentDelivery',
    'getDirectoryAdminData',
    'saveDirectoryProfile',
    'generateFamilyInvitation',
    'revokeFamilyInvitation',
    'generateFamilyReset',
    'generateFamilyCredentials',
    'generateFamilyCredentialsBatch',
    'saveFamilyRecoveryAdmin',
    'revokeFamilyAccessBatch',
    'setFamilyAccountActive',
    'deleteFamilyAccess',
    'saveDirectorySiteUrl',
    'generateGroupInvitation',
    'revokeGroupInvitation',
    'getGradesInitialData',
    'getGradeWeights',
    'saveGradeWeights',
    'saveManualGrades',
    'getQuarterlyGradeReport',
    'getConsolidatedGradeReport',
    'getWeeklyFamilyReports',
    'saveSubject',
    'deleteSubject',
    'getEnrollmentAdminData',
    'createEnrollmentPeriod',
    'setEnrollmentPeriodStatus',
    'getEnrollmentAdminDetail',
    'getEnrollmentPhotoAdmin',
    'reviewEnrollment',
    'approveEnrollment',
    'getEvaluationInstruments',
    'saveEvaluationInstrument',
    'duplicateEvaluationInstrument',
    'setEvaluationInstrumentActive',
    'getObservationBank',
    'saveObservationTemplate',
    'saveObservationOccurrence',
    'getObservationRecords',
    'authorizeObservation',
    'getGroupAttendanceCycleReport',
    'getGroupAttendanceMonthReport',
    'saveWeeklyReportState',
    'findTechnicalDuplicates',
    'removeTechnicalDuplicate',
    'getTrimesterEvaluationBundle',
    'syncTrimesterEvaluationBatch',
    'closeStudentEvaluation',
    'closeTrimesterBatch',
    'reopenStudentEvaluation',
    'getEvaluationHistory',
    'publishTrimesterGroup',
    'getFamilyEvaluationsPortalData',
    'markFamilyEvalNotificationRead',
    'getFamilyPublishedReportForPdf',
    'validateFamilyInvitation',
    'registerFamilyAccount',
    'familyLogin',
    'requestFamilyPasswordReset',
    'validateFamilyReset',
    'resetFamilyPassword',
    'getFamilyProfile',
    'saveFamilyProfile',
    'validateGroupInvitation',
    'searchGroupStudents',
    'registerGroupFamilyAccount',
    'getFamilyPortalData',
    'getFamilyPortalInitialData',
    'getFamilyAcademicData',
    'getFamilyAcademicPeriodData',
    'completeFamilyOnboarding',
    'saveFamilyAccountSettings',
    'validateEnrollmentLink',
    'createEnrollmentAccount',
    'enrollmentLogin',
    'getEnrollmentDraft',
    'checkEnrollmentCurp',
    'saveEnrollmentDraft',
    'uploadEnrollmentPhoto',
    'getEnrollmentPhoto',
    'submitEnrollment'
  ]);

  const ALLOWED_TABLES = new Set([
    'Configuracion', 'Materias', 'Alumnos', 'UsuariosTutor', 'EstilosVAK',
    'Proyectos', 'Clases', 'Evaluaciones', 'Rubricas', 'InstrumentosEvaluacion',
    'ResultadosInstrumento', 'Asistencia', 'DirectorioFamilias', 'DirectorioContactos',
    'CuentasFamilia', 'InvitacionesFamilia', 'RecuperacionesFamilia', 'InvitacionesGrupo',
    'PeriodosEvaluacion', 'Ponderaciones', 'CalificacionesManual', 'PeriodosInscripcion',
    'CuentasInscripcion', 'Inscripciones', 'FotosInscripcion', 'HistorialInscripcion',
    'ObservacionesBanco', 'ObservacionesRegistro', 'RecomendacionesFamilia',
    'ReportesSemanales', 'SolicitudesOperacion',
    'EvalConfig', 'EvalActividades', 'EvalCalificaciones', 'EvalDesempeno',
    'EvalMensajes', 'EvalBancoRecomendaciones', 'EvalVersiones',
    'Configuración', 'Registro', 'Días sin clase', 'Sin clase', 'Seguimiento familiar',
    'Calendario', 'Resumen mensual', 'Faltas por mes', 'Gráficas', 'Resultados',
    'Eventos', 'Participantes', 'Pagos', 'Cortes', 'Movimientos', 'Entregas',
    'Hoja mensual', 'Alumnos respaldo antes de unificar', 'OTHER_SHEET'
  ]);

  const ALLOWED_VIEWS = new Set([
    'dashboard',
    'students',
    'student-record',
    'styles',
    'projects',
    'project-detail',
    'daily',
    'instruments',
    'attendance',
    'attendance-reports',
    'observations',
    'pda-observations',
    'drafts',
    'reports',
    'payments',
    'directory',
    'family-access',
    'evaluaciones-trimestrales',
    'grades',
    'enrollment-admin',
    'settings',
    'family-resumen',
    'family-tareas',
    'family-calificaciones',
    'family-datos',
    'family-cuenta'
  ]);

  // ============================================================================
  // SECCIÓN 2: ESTADO VOLÁTIL EN RAM Y UTILIDADES DE SANITIZACIÓN ESTRICTA
  // ============================================================================

  let enabled = false;
  let serverTraceRequested = false;
  let seqCounter = 0;
  let wrappedShowViewOriginal = null;
  let sessionListenersBound = false;

  const store = {
    startedAtIso: null,
    rpcSamples: [],
    viewSamples: [],
    cacheEvents: [],
    counters: {
      rpcTotal: 0,
      rpcDeduped: 0,
      rpcErrors: 0,
      rpcTimeouts: 0,
      rpcEvicted: 0,
      viewEvicted: 0,
      cacheHits: 0,
      cacheMisses: 0
    }
  };

  function nowMs() {
    return (global.performance && typeof global.performance.now === 'function')
      ? global.performance.now()
      : Date.now();
  }

  function round2(value) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  }

  function sanitizeAction(action) {
    const key = String(action || '').trim();
    return ALLOWED_ACTIONS.has(key) ? key : 'UNKNOWN_ACTION';
  }

  function sanitizeView(viewName) {
    const key = String(viewName || '').trim();
    return ALLOWED_VIEWS.has(key) ? key : 'UNKNOWN_VIEW';
  }

  function sanitizeAccountMode(mode) {
    const key = String(mode || '').trim();
    return ALLOWED_ACCOUNT_MODES.has(key) ? key : 'anonymous';
  }

  function sanitizeTransport(mode) {
    const key = String(mode || '').trim();
    return ALLOWED_TRANSPORTS.has(key) ? key : 'unknown';
  }

  /**
   * TÍTULO: Clasificación sanitizada de códigos de error
   * NOMBRE TÉCNICO: classifyErrorCode
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Traduce un error o mensaje arbitrario a un código canónico de lista permitida.
   * PARA QUÉ SIRVE: Evitar la captura accidental de mensajes crudos con nombres, celdas o rutas.
   * POR QUÉ SE CREÓ: Cumplimiento estricto de recopilación por allowlist (Etapa 9.2.B §7 y §11).
   * PARÁMETROS: @param {string|Error} err Error o mensaje original.
   * RESULTADO: @return {string} Código perteneciente a ALLOWED_ERROR_CODES.
   * DEPENDENCIAS: ALLOWED_ERROR_CODES.
   */
  function classifyErrorCode(err) {
    if (!err) return 'NONE';
    const raw = String(typeof err === 'string' ? err : (err.code || err.message || '')).trim();
    if (ALLOWED_ERROR_CODES.has(raw)) return raw;
    if (/SESSION_STALE/i.test(raw)) return 'SESSION_STALE';
    if (/tardó demasiado|timeout/i.test(raw)) return 'TIMEOUT';
    if (/sesión.*venci|sesión.*válid|inicia sesión/i.test(raw)) return 'SESSION_EXPIRED';
    if (/no está permitid|bloquead|autoriz|acceso deneg/i.test(raw)) return 'AUTH_DENIED';
    if (/config\.js|URL \/exec/i.test(raw)) return 'CONFIG_ERROR';
    if (/conexión|network|fetch/i.test(raw)) return 'NETWORK_ERROR';
    if (/obligatori|inválid|requiere/i.test(raw)) return 'VALIDATION_ERROR';
    return 'SERVER_ERROR';
  }

  /**
   * TÍTULO: Cálculo de tamaño lógico UTF-8 en bytes de una cadena serializada
   * NOMBRE TÉCNICO: measureUtf8Bytes
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Estima o mide la longitud lógica UTF-8 en bytes sin inspeccionar ni retener contenido.
   * PARA QUÉ SIRVE: Distinguir tamaño lógico JSON de bytes transferidos por red (Etapa 9.2.B §7).
   * PARÁMETROS: @param {string} serialized Cadena JSON ya serializada.
   * RESULTADO: @return {number|null} Bytes lógicos UTF-8 o null si no aplica.
   * DEPENDENCIAS: TextEncoder / Blob.
   */
  function measureUtf8Bytes(serialized) {
    if (typeof serialized !== 'string') return null;
    try {
      if (typeof TextEncoder === 'function') {
        return new TextEncoder().encode(serialized).length;
      }
      if (typeof Blob === 'function') {
        return new Blob([serialized]).size;
      }
    } catch (_) {}
    return serialized.length;
  }

  function pushRing(arr, item, maxLen, evictedKey) {
    if (arr.length >= maxLen) {
      arr.shift();
      store.counters[evictedKey] = (store.counters[evictedKey] || 0) + 1;
    }
    arr.push(item);
  }

  function sanitizeTableMap(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== 'object') return out;
    Object.keys(rawMap).forEach(tableName => {
      const safeName = ALLOWED_TABLES.has(tableName) ? tableName : 'OTHER_SHEET';
      const entry = rawMap[tableName];
      const count = (entry && typeof entry === 'object') ? Number(entry.count || 0) : Number(entry || 0);
      const ms = (entry && typeof entry === 'object' && entry.ms !== null && entry.ms !== undefined) ? round2(entry.ms) : null;
      if (!out[safeName]) out[safeName] = { count: 0, ms: ms === null ? null : 0 };
      out[safeName].count += count;
      if (ms !== null) out[safeName].ms = round2((out[safeName].ms || 0) + ms);
    });
    return out;
  }

  function sanitizeServerPerf(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
      schemaVersion: Number(raw.schemaVersion || 1),
      action: sanitizeAction(raw.action),
      accountMode: sanitizeAccountMode(raw.accountMode),
      instanceStateHint: raw.instanceStateHint === 'first_observed_in_runtime'
        ? 'first_observed_in_runtime'
        : raw.instanceStateHint === 'subsequent_in_runtime'
          ? 'subsequent_in_runtime'
          : 'unverified',
      coldStartVerified: false,
      propertyReads: Number(raw.propertyReads || 0),
      totalMs: round2(raw.totalMs),
      processingMs: round2(raw.processingMs),
      serializationMs: round2(raw.serializationMs),
      sheetsReadCount: Number(raw.sheetsReadCount || 0),
      sheetsReadMs: round2(raw.sheetsReadMs),
      sheetsReadByTable: sanitizeTableMap(raw.sheetsReadByTable),
      sheetsWriteCount: Number(raw.sheetsWriteCount || 0),
      sheetsWriteMs: round2(raw.sheetsWriteMs),
      sheetsWriteByTable: sanitizeTableMap(raw.sheetsWriteByTable),
      lockWaitCount: Number(raw.lockWaitCount || 0),
      lockWaitMs: round2(raw.lockWaitMs),
      lockHoldMs: raw.lockHoldMs === null || raw.lockHoldMs === undefined ? null : round2(raw.lockHoldMs),
      logicalResponseBytes: Number.isFinite(Number(raw.logicalResponseBytes)) ? Number(raw.logicalResponseBytes) : null,
      coverageNote: raw.coverageNote === 'database_primitives_and_hooked_routes'
        ? 'database_primitives_and_hooked_routes'
        : 'partial',
      errorCode: classifyErrorCode(raw.errorCode || 'NONE')
    };
  }

  // ============================================================================
  // SECCIÓN 3: CICLO DE VIDA OPT-IN Y ENVOLTURA REVERSIBLE DE NAVEGACIÓN
  // ============================================================================

  function onSessionBoundary() {
    clear('session_boundary');
  }

  function bindSessionListeners() {
    if (sessionListenersBound || typeof global.addEventListener !== 'function') return;
    global.addEventListener('carpeta-session-ended', onSessionBoundary);
    global.addEventListener('carpeta-session-changed', onSessionBoundary);
    sessionListenersBound = true;
  }

  function unbindSessionListeners() {
    if (!sessionListenersBound || typeof global.removeEventListener !== 'function') return;
    global.removeEventListener('carpeta-session-ended', onSessionBoundary);
    global.removeEventListener('carpeta-session-changed', onSessionBoundary);
    sessionListenersBound = false;
  }

  function wrapShowViewIfAvailable() {
    if (wrappedShowViewOriginal || typeof global.showView !== 'function') return;
    const original = global.showView;
    wrappedShowViewOriginal = original;
    global.showView = function instrumentedShowView(viewName) {
      if (!enabled) return original.apply(this, arguments);
      const safeView = sanitizeView(viewName);
      const t0 = nowMs();
      const result = original.apply(this, arguments);
      const syncMs = nowMs() - t0;
      const finalizeRender = () => {
        const totalRenderMs = nowMs() - t0;
        recordViewRender(safeView, syncMs, totalRenderMs);
      };
      if (result && typeof result.then === 'function') {
        result.then(() => {
          if (typeof global.requestAnimationFrame === 'function') {
            global.requestAnimationFrame(() => finalizeRender());
          } else {
            finalizeRender();
          }
        }, () => {});
      } else if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(() => finalizeRender());
      } else {
        finalizeRender();
      }
      return result;
    };
  }

  function unwrapShowView() {
    if (!wrappedShowViewOriginal) return;
    global.showView = wrappedShowViewOriginal;
    wrappedShowViewOriginal = null;
  }

  /**
   * TÍTULO: Consulta de estado activo de la instrumentación frontend
   * NOMBRE TÉCNICO: isEnabled
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Informa si la recolección en memoria está actualmente habilitada.
   * RESULTADO: @return {boolean} true únicamente si fue activada explícitamente.
   */
  function isEnabled() {
    return enabled === true;
  }

  /**
   * TÍTULO: Activación explícita en memoria de la instrumentación frontend
   * NOMBRE TÉCNICO: enable
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Habilita la captura en RAM sin activar automáticamente la traza de servidor.
   * PARA QUÉ SIRVE: Iniciar sesiones controladas de diagnóstico y medición de referencia.
   * RESULTADO: @return {boolean} true tras activación.
   */
  function enable() {
    if (enabled) return true;
    enabled = true;
    store.startedAtIso = new Date().toISOString();
    bindSessionListeners();
    wrapShowViewIfAvailable();
    return true;
  }

  /**
   * TÍTULO: Desactivación segura y limpieza total de la instrumentación frontend
   * NOMBRE TÉCNICO: disable
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Desactiva la captura, revierte la envoltura de navegación, apaga el flag de
   *           solicitud de traza de servidor y vacía el ring buffer en RAM.
   * RESULTADO: @return {boolean} false indicando estado inactivo.
   */
  function disable() {
    enabled = false;
    serverTraceRequested = false;
    unwrapShowView();
    unbindSessionListeners();
    clear('disabled');
    return false;
  }

  /**
   * TÍTULO: Limpieza inmediata del almacenamiento volátil en RAM
   * NOMBRE TÉCNICO: clear
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Vacía todas las muestras y reinicia contadores en RAM sin tocar almacenamiento persistente.
   * PARA QUÉ SIRVE: Garantizar aislamiento absoluto al cerrar sesión o cambiar de cuenta.
   * RESULTADO: @return {void}
   */
  function clear() {
    store.rpcSamples.length = 0;
    store.viewSamples.length = 0;
    store.cacheEvents.length = 0;
    store.counters.rpcTotal = 0;
    store.counters.rpcDeduped = 0;
    store.counters.rpcErrors = 0;
    store.counters.rpcTimeouts = 0;
    store.counters.rpcEvicted = 0;
    store.counters.viewEvicted = 0;
    store.counters.cacheHits = 0;
    store.counters.cacheMisses = 0;
    store.startedAtIso = enabled ? new Date().toISOString() : null;
  }

  /**
   * TÍTULO: Consulta y control explícito de solicitud de traza al servidor
   * NOMBRE TÉCNICO: isServerTraceRequested / setServerTraceRequested
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Controla si el cliente enviará el parámetro opt-in __perfTrace (desactivado por defecto).
   * CONSIDERACIONES DE SEGURIDAD: Nunca se habilita automáticamente por ?perf=1 y el servidor
   *   valida de forma independiente CARPETA_PERF_TRACE y la sesión autorizada.
   */
  function isServerTraceRequested() {
    return enabled === true && serverTraceRequested === true;
  }

  function setServerTraceRequested(flag) {
    serverTraceRequested = Boolean(flag) && enabled === true;
    return serverTraceRequested;
  }

  // ============================================================================
  // SECCIÓN 4: REGISTRO DE MÉTRICAS RPC, CACHÉ, DEDUPLICACIÓN Y NAVEGACIÓN
  // ============================================================================

  /**
   * TÍTULO: Inicio de medición de una solicitud RPC cliente-servidor
   * NOMBRE TÉCNICO: beginRpc
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Crea un token ligero de medición con metadatos estrictamente filtrados por allowlist.
   * PARÁMETROS:
   *   @param {string} action Nombre técnico de la acción RPC.
   *   @param {Object} [meta] Metadatos técnicos ({ transport, accountMode, requestSerializeMs, logicalRequestBytes }).
   * RESULTADO: @return {Object|null} Contexto de medición o null si está desactivado.
   */
  function beginRpc(action, meta) {
    if (!enabled) return null;
    const m = meta || {};
    seqCounter += 1;
    return {
      seq: seqCounter,
      action: sanitizeAction(action),
      transport: sanitizeTransport(m.transport || 'iframe-post'),
      accountMode: sanitizeAccountMode(m.accountMode || 'anonymous'),
      requestSerializeMs: round2(m.requestSerializeMs),
      logicalRequestBytes: Number.isFinite(Number(m.logicalRequestBytes)) ? Number(m.logicalRequestBytes) : null,
      networkTransferBytes: null,
      startMs: nowMs()
    };
  }

  /**
   * TÍTULO: Cierre y almacenamiento en ring buffer de una solicitud RPC
   * NOMBRE TÉCNICO: endRpc
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Calcula duración percibida por el cliente, clasifica código de error sin texto crudo
   *           y guarda el registro sanitizado respetando el límite del ring buffer.
   * PARÁMETROS:
   *   @param {Object|null} span Objeto retornado por beginRpc.
   *   @param {Object} [result] Metadatos finales ({ ok, error, logicalResponseBytes, serverPerf, cacheHit, deduped }).
   * RESULTADO: @return {Object|null} Registro almacenado o null si no aplica.
   */
  function endRpc(span, result) {
    if (!enabled || !span) return null;
    const r = result || {};
    const elapsedMs = round2(nowMs() - span.startMs);
    const ok = r.ok !== false;
    const errorCode = ok ? 'NONE' : classifyErrorCode(r.error);
    store.counters.rpcTotal += 1;
    if (!ok) store.counters.rpcErrors += 1;
    if (errorCode === 'TIMEOUT') store.counters.rpcTimeouts += 1;
    const entry = {
      seq: span.seq,
      action: span.action,
      transport: span.transport,
      accountMode: span.accountMode,
      ok,
      errorCode,
      perceivedClientMs: elapsedMs,
      requestSerializeMs: span.requestSerializeMs,
      logicalRequestBytes: span.logicalRequestBytes,
      logicalResponseBytes: Number.isFinite(Number(r.logicalResponseBytes)) ? Number(r.logicalResponseBytes) : null,
      networkTransferBytes: null,
      networkTransferNote: span.transport === 'iframe-post' ? 'no_disponible_cross_origin_iframe' : 'no_aplica',
      cacheHit: Boolean(r.cacheHit),
      deduped: Boolean(r.deduped),
      serverPerf: sanitizeServerPerf(r.serverPerf)
    };
    pushRing(store.rpcSamples, entry, LIMITS.MAX_RPC_SAMPLES, 'rpcEvicted');
    return entry;
  }

  function recordDeduped(action) {
    if (!enabled) return;
    store.counters.rpcDeduped += 1;
    pushRing(store.cacheEvents, {
      type: 'deduped_in_flight',
      action: sanitizeAction(action),
      atMs: round2(nowMs())
    }, LIMITS.MAX_CACHE_EVENTS, 'rpcEvicted');
  }

  function recordCacheEvent(action, hit) {
    if (!enabled) return;
    if (hit) store.counters.cacheHits += 1;
    else store.counters.cacheMisses += 1;
    pushRing(store.cacheEvents, {
      type: hit ? 'memory_cache_hit' : 'memory_cache_miss',
      action: sanitizeAction(action),
      atMs: round2(nowMs())
    }, LIMITS.MAX_CACHE_EVENTS, 'rpcEvicted');
  }

  function recordViewRender(viewName, syncMs, totalRenderMs) {
    if (!enabled) return;
    pushRing(store.viewSamples, {
      view: sanitizeView(viewName),
      syncDispatchMs: round2(syncMs),
      renderCompleteMs: round2(totalRenderMs),
      atMs: round2(nowMs())
    }, LIMITS.MAX_VIEW_SAMPLES, 'viewEvicted');
  }

  // ============================================================================
  // SECCIÓN 5: SNAPSHOT DE NAVEGACIÓN Y EXPORTACIÓN MANUAL SANITIZADA
  // ============================================================================

  function captureNavigationSnapshot() {
    const perf = global.performance;
    if (!perf || typeof perf.getEntriesByType !== 'function') return null;
    const nav = perf.getEntriesByType('navigation')[0] || null;
    const paints = perf.getEntriesByType('paint') || [];
    const fcp = paints.find(p => p.name === 'first-contentful-paint') || null;
    const resources = perf.getEntriesByType('resource') || [];

    let totalTransferBytes = 0;
    let totalDecodedBytes = 0;
    const byType = {};
    for (let i = 0; i < resources.length; i++) {
      const r = resources[i];
      const initiator = String(r.initiatorType || 'other').slice(0, 24);
      if (!byType[initiator]) byType[initiator] = { count: 0, transferBytes: 0, decodedBytes: 0 };
      const tSize = Number(r.transferSize || 0);
      const dSize = Number(r.decodedBodySize || 0);
      byType[initiator].count += 1;
      byType[initiator].transferBytes += tSize;
      byType[initiator].decodedBytes += dSize;
      totalTransferBytes += tSize;
      totalDecodedBytes += dSize;
    }

    const swActive = Boolean(
      global.navigator &&
      global.navigator.serviceWorker &&
      global.navigator.serviceWorker.controller
    );

    return {
      ttfbMs: nav ? round2(nav.responseStart) : null,
      domContentLoadedMs: nav ? round2(nav.domContentLoadedEventEnd) : null,
      loadEventMs: nav ? round2(nav.loadEventEnd) : null,
      firstContentfulPaintMs: fcp ? round2(fcp.startTime) : null,
      navigationType: nav ? String(nav.type || 'navigate') : 'unknown',
      serviceWorkerControlled: swActive,
      resourceCount: resources.length,
      networkTransferBytes: totalTransferBytes,
      decodedResourceBytes: totalDecodedBytes,
      resourcesByType: byType,
      usedJSHeapMB: (perf.memory && perf.memory.usedJSHeapSize)
        ? round2(perf.memory.usedJSHeapSize / (1024 * 1024))
        : null
    };
  }

  /**
   * TÍTULO: Exportación manual de reporte técnico sanitizado
   * NOMBRE TÉCNICO: exportSanitized
   * FECHA DE CREACIÓN: 07/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 07/12/2026
   * QUÉ HACE: Construye una copia limpia de las métricas en RAM sin URLs con parámetros,
   *           sin identidades personales y distinguiendo bytes lógicos de transferencia de red.
   * RESULTADO: @return {Object} Objeto JSON serializable listo para análisis o descarga manual.
   */
  function exportSanitized() {
    return {
      schemaVersion: 1,
      stage: '9.2.B',
      exportedAtIso: new Date().toISOString(),
      enabled,
      serverTraceRequested,
      limits: LIMITS,
      startedAtIso: store.startedAtIso,
      navigation: captureNavigationSnapshot(),
      counters: Object.assign({}, store.counters),
      rpcSamples: store.rpcSamples.slice(),
      viewSamples: store.viewSamples.slice(),
      cacheEvents: store.cacheEvents.slice()
    };
  }

  function downloadReport(filename) {
    if (typeof document === 'undefined' || typeof Blob !== 'function' || typeof URL === 'undefined') {
      return exportSanitized();
    }
    const payload = exportSanitized();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = String(filename || ('carpeta-perf-92b-' + Date.now() + '.json')).replace(/[^a-zA-Z0-9._-]/g, '_');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 1000);
    return payload;
  }

  // API pública congelada en memoria
  const api = Object.freeze({
    __initialized: true,
    LIMITS,
    isEnabled,
    enable,
    disable,
    clear,
    isServerTraceRequested,
    setServerTraceRequested,
    beginRpc,
    endRpc,
    recordDeduped,
    recordCacheEvent,
    recordViewRender,
    measureUtf8Bytes,
    classifyErrorCode,
    captureNavigationSnapshot,
    exportSanitized,
    downloadReport
  });

  global.carpetaPerf = api;

  // Activación automática ÚNICAMENTE cuando se cargó por bandera explícita (?perf=1 o __CARPETA_PERF_ENABLED__)
  // Nota de seguridad: ?perf=1 jamás activa serverTraceRequested ni concede privilegios.
  let shouldAutoEnable = global.__CARPETA_PERF_ENABLED__ === true;
  if (!shouldAutoEnable && global.location && typeof global.URLSearchParams === 'function') {
    try {
      shouldAutoEnable = new global.URLSearchParams(global.location.search).get('perf') === '1';
    } catch (_) {}
  }
  if (shouldAutoEnable) {
    enable();
    if (typeof document !== 'undefined' && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        if (enabled) wrapShowViewIfAvailable();
      }, { once: true });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
