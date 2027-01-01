/**
 * ============================================================================
 * TÍTULO: Sistema y mantenimiento (Rendimiento por Visita, Versiones, Estado y Respaldos)
 * ARCHIVO: js/core/perf-center.js
 * MÓDULO: Administración — Sistema y mantenimiento (ruta interna perf-center)
 * ETAPA O VERSIÓN: Etapa F (Cierre técnico · Candidata v3.37)
 * FECHA DE CREACIÓN: 13/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 31/12/2026
 *
 * QUÉ HACE:
 *   Consolida en una sola ventana administrativa con 4 pestañas internas:
 *   A. Rendimiento: mediciones reales asociadas a cada visita/navegación distinguiendo
 *      inicio de apertura, aparición de interfaz, consultas individuales, consultas
 *      obligatorias completadas, datos completos disponibles, renderizado final y
 *      módulo realmente utilizable (0 verdes falsos, 0 PII).
 *   B. Historial de versiones: diferencia versión publicada, versión candidata, versión
 *      descargada por el navegador y versión confirmada de Apps Script (0 RPC).
 *   C. Estado del sistema y almacenamiento: estado real de conexión y cuota del navegador.
 *   D. Respaldos y recuperación: respaldo aislado por docente/ciclo/grupo (esquema v3),
 *      revisión en solo lectura de respaldos antiguos y bloqueo de borrados en Sheets.
 *
 * DEPENDENCIAS:
 *   js/core/state-api.js, js/core/utils.js, js/core/backup.js, js/core/calendar-config.js.
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - 13/12/2026 | Creación | Centro de Rendimiento y Mantenimiento | Etapa 9.2.H.
 *   - 31/12/2026 | Etapa F | Consolidación en 4 pestañas («Sistema y mantenimiento»).
 *   - 31/12/2026 | Cierre Etapa F (§2, §3D, §5) | Ciclo de vida por visita (visitId),
 *     soporte de consultas obligatorias simultáneas y secuenciales, descarte de respuestas
 *     de visitas anteriores, fallos obligatorios, reingreso con caché confirmada, sondas
 *     opcionales no determinantes, encabezado compacto y vista de respaldo en solo lectura.
 * ============================================================================
 */
(function () {
  'use strict';

  const MAX_EVENTS = 250;
  const DEFAULT_SETTLE_MS = 80;
  const READ_ONLY_RETRY_ALLOWLIST = new Set([
    'getBootstrapDataLite', 'getDailyActivities', 'getInitialData',
    'getMonthAttendanceGrid', 'getTrimesterAttendanceGrid',
    'getTrimesterEvaluationBundle', 'getDirectoryAdminData'
  ]);

  const FALLBACK_OPTIONAL_ACTIONS = new Set([
    'getSchoolLogo', 'getSchoolCyclesState', 'getSchoolCycleBackupReadiness'
  ]);

  const KNOWN_MODULES = [
    'Inicio', 'Alumnos', 'Inscripción', 'Expedientes', 'Estilos de aprendizaje',
    'Proyectos', 'Registro diario', 'Observaciones', 'Observaciones PDA',
    'Asistencia diaria', 'Reportes de asistencia', 'Borradores',
    'Evaluaciones trimestrales', 'Calificaciones', 'Reportes', 'Instrumentos',
    'Directorio', 'Accesos', 'Pagos', 'Configuración', 'Ciclos escolares',
    'Sistema y mantenimiento'
  ];

  const THRESHOLDS = {
    usable: { green: 4000, yellow: 10000 },
    revisit: { green: 1000, yellow: 3000 }
  };

  // Catálogo estático del historial de versiones (0 RPC, 0 PII, 0 IDs privados).
  const VERSION_SNAPSHOT = Object.freeze({
    webPublished: 'v3.39',
    publishedCommit: 'main (Etapa K · 01/01/2027)',
    publishedSw: 'carpeta-academica-v3.39',
    appsScriptLastDocumented: 'v51 (última documentada: 30/12/2026)',
    appsScriptConfirmNote: 'Versión activa en el servidor pendiente de confirmar manualmente en el editor de Apps Script.',
    recoverableStable: 'v3.38 (commit 01d06d2) · previa v3.37 (commit 9cfa0a1)',
    recoverableShort: 'v3.38',
    recoverableMeta: 'Commit 01d06d2 · previa v3.37 (9cfa0a1)',
    lastAuditDate: '01/01/2027'
  });

  const VERSION_HISTORY_ENTRIES = Object.freeze([
    {
      version: 'v3.39',
      channel: 'Versión vigente publicada en main',
      badgeTone: 'published',
      date: '01/01/2027',
      commit: 'main (Etapa K · Integración y casos límite de caché)',
      sw: 'carpeta-academica-v3.39',
      gas: 'Sin cambios en producción (actualización consolidada v51 preparada en 5 archivos y verificada en V8 único; pendiente confirmación y autorización)',
      validation: 'Verificada en 23/23 vistas y 9 casos límite §8 (CDP 9/9 + suites Node 100%) y publicada vía GitHub Actions con lista blanca',
      modules: 'Control de pagos, Calificaciones, Evaluaciones trimestrales y Pase de lista (coherencia multi-dispositivo y respuestas tardías)',
      improvements: [
        'Recarga manual en Pagos, Calificaciones, Evaluaciones y Pase de lista invalida completamente las cachés RAM correspondientes para reflejar cambios realizados desde otro dispositivo.',
        'Al regresar al listado de eventos de Control de pagos tras registrar un abono, corte o movimiento, se actualizan automáticamente los totales del listado.'
      ],
      fixes: [
        'Descarte estricto de respuestas tardías de detalle de pago cuando el usuario ya cambió a otra ventana, evitando mutar la vista oculta o saltar el scroll.',
        'Endurecimiento de la actualización consolidada de servidor (Grades.gs conserva verificación física de hojas en todas las escrituras).'
      ]
    },
    {
      version: 'v3.38',
      channel: 'Última versión estable recuperable',
      badgeTone: 'recoverable',
      date: '01/01/2027',
      commit: '01d06d2 (Etapa J · Optimización real de rendimiento)',
      sw: 'carpeta-academica-v3.38',
      gas: 'Sin cambios en producción (optimizaciones locales de AttendanceMonthly.gs, Grades.gs y Database.gs preparadas y verificadas, despliegue pendiente de autorización)',
      validation: 'Verificada localmente (9/9 suites Node + CDP multidispositivo 19/19) y publicada vía GitHub Actions con lista blanca',
      modules: 'Arranque (P1), Asistencia diaria y mensual (P2), Evaluaciones trimestrales (P3), Calificaciones (P4), Control de pagos (P5), Directorio/Expediente (P6) y Portal Familiar (P7)',
      improvements: [
        'Motor centralizado de caché temporal exclusivamente en RAM (PortafolioRamCache) aislado por generación de sesión, rol, usuario, ciclo y grupo (0 PII en localStorage/sessionStorage).',
        'Renderizado diferido bajo demanda de vistas inactivas en arranque (PortafolioLazyViews) y diferimiento de la sonda opcional de logotipo tras el primer pintado.',
        'Reutilización instantánea (0 RPC) en reingresos a fechas/meses de Pase de lista, compartición de cuadrículas mensuales con Evaluaciones trimestrales y retiro de getInitialData redundante en Evaluaciones.',
        'Eliminación de revalidaciones incondicionales redundantes en Calificaciones (getQuarterlyGradeReport) y Control de pagos (getPaymentEventDetail) dentro de TTL vigente, con invalidación atómica ante escrituras confirmadas.',
        'Caché compartida de Directorio entre Directorio, Accesos Familiares y Expediente, y deduplicación + guardia de generación en familyServer() y evaluaciones del Portal Familiar.'
      ],
      fixes: [
        'Restauración correcta de la identidad dinámica del docente (#topbarIdentityMeta) en la barra superior al salir de Pase de lista.',
        'Descarte automático de respuestas tardías iniciadas antes de una escritura o cambio de sesión (protección por época).'
      ]
    },
    {
      version: 'v3.37',
      channel: 'Última versión estable recuperable',
      badgeTone: 'recoverable',
      date: '31/12/2026',
      commit: '9cfa0a1 (lista blanca) · a42be69 (inicial)',
      sw: 'carpeta-academica-v3.37',
      gas: 'Sin cambios en producción (pendiente confirmar versión activa; compatible con servidor actual y con REG-018)',
      validation: 'Publicada en GitHub Pages vía GitHub Actions con lista blanca exclusiva (56 archivos web verificados)',
      modules: 'Identidad Portafolio Docente, concurrencia REG-019, respaldos aislados v3, Sistema y mantenimiento por visita, menú de usuario, carga diferida PDF/OCR',
      improvements: [
        'Identidad pública Portafolio Docente y nombre visible local opcional (docenteVisible) sin alterar el nombre oficial.',
        'Menú desplegable accesible del usuario con comprobación real de borradores locales antes de cerrar sesión.',
        'Respaldos JSON versionados (v3) aislados estrictamente por docente, grupo y ciclo, con inspección separada en solo lectura.',
        'Sistema y mantenimiento en 4 pestañas con medición real por visita (consultas simultáneas, secuenciales y reingreso con caché).',
        'Paleta oficial de 5 colores con contraste WCAG AA y carga bajo demanda de bancos pedagógicos, PDF.js y Tesseract.js.'
      ],
      fixes: [
        'Eliminación de alertas falsas por funciones opcionales no desplegadas y protección de errores reales de red, permisos y guardado (REG-019).',
        'Retiro de regla CSS global que ocultaba columnas de tablas en pantallas pequeñas y compactación de Inicio, Pagos y Configuración.',
        'Corrección de contraste en la barra fija del Portal Familiar y preservación de identidad dinámica al cambiar de docente o ciclo.'
      ]
    },
    {
      version: 'v3.36',
      channel: 'Versión estable anterior recuperable',
      badgeTone: 'recoverable',
      date: '30/12/2026',
      commit: '9e1e284',
      sw: 'carpeta-academica-v3.36',
      gas: 'Última documentada: v51 (confirmación en vivo pendiente)',
      validation: 'Publicada en GitHub Pages; prueba real REG-018 aprobada en entorno ficticio',
      modules: 'Inscripción, Directorio familiar, Registro diario, Sistema y mantenimiento',
      improvements: [
        'Autocarga de Inscripción y Directorio al navegar directamente desde el menú lateral.',
        'Retiro de escrituras pasivas de URL al abrir módulos en modo consulta.'
      ],
      fixes: [
        'Conservación de valores numéricos cero en escapeHtml(0) y recuperación estable sobre Apps Script.'
      ]
    },
    {
      version: 'v3.35',
      channel: 'Versión estable anterior recuperable',
      badgeTone: 'recoverable',
      date: '29/12/2026',
      commit: 'd931fa9',
      sw: 'carpeta-academica-v3.35',
      gas: 'Última documentada: v51 (respaldo de referencia verificado)',
      validation: 'Verificada en producción y respaldada con verificación de integridad',
      modules: 'Arranque seguro, Control de pagos, Evaluaciones trimestrales, Calendario escolar',
      improvements: [
        'Bloqueo del panel detrás de la pantalla de arranque hasta confirmar datos reales (cero falsos ceros).',
        'Estabilización de Control de pagos y aislamiento de sesiones entre pestañas.'
      ],
      fixes: [
        'Eliminación de carreras al alternar eventos de pagos y corrección de fechas America/Cancun.'
      ]
    }
  ]);

  let visitSeq = 0;
  let serialJ = 0;

  const pcState = {
    status: 'inactivo', // 'inactivo' | 'ejecutando' | 'pausado' | 'finalizado'
    activeTab: 'rendimiento', // 'rendimiento' | 'versiones' | 'estado' | 'respaldos'
    autoRecovery: true,
    autoOpt: true,
    settleWindowMs: DEFAULT_SETTLE_MS,
    startedAt: 0,
    sessionGen: null,
    activeModule: 'Inicio',
    currentVisit: null,
    visitsHistory: [],
    authDurationMs: null,
    bootstrapDurationMs: null,
    browserSwVersion: null,
    storageEstimate: null,
    storageCheckedAt: 0,
    rpcs: [],
    incidents: [],
    modules: {},
    transitions: [],
    origServer: null,
    origShowView: null
  };

  function nowMs_() {
    return (typeof performance !== 'undefined' && typeof performance.now === 'function')
      ? performance.now()
      : Date.now();
  }

  function scheduleRafPair_(fn) {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(fn));
    } else {
      setTimeout(fn, 16);
    }
  }

  function escHtml(v) {
    if (typeof window !== 'undefined' && typeof window.escapeHtml === 'function') return window.escapeHtml(v);
    return String(v == null ? '' : v).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  }

  function isOptionalServerAction_(action) {
    const name = String(action || '');
    if (typeof window !== 'undefined' && window.CarpetaSyncState && typeof window.CarpetaSyncState.isOptionalAction === 'function') {
      return window.CarpetaSyncState.isOptionalAction(name);
    }
    return FALLBACK_OPTIONAL_ACTIONS.has(name);
  }

  function isFamilyContext() {
    try {
      if (typeof familySessionToken === 'string' && familySessionToken.trim().length > 0) return true;
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && (window.__familyDemoActive || (typeof window.familySessionToken === 'string' && window.familySessionToken.trim().length > 0))) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function hasValidTeacherSession() {
    if (isFamilyContext()) return false;
    try {
      if (typeof sessionToken === 'string' && sessionToken.trim().length > 0) return true;
    } catch (_) {}
    try {
      if (typeof getSessionToken === 'function' && Boolean(getSessionToken())) return true;
    } catch (_) {}
    try {
      if (typeof state !== 'undefined' && state && state.session && state.session.token) return true;
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && window.state && window.state.session && window.state.session.token) return true;
    } catch (_) {}
    return false;
  }

  function currentSessionGen() {
    try {
      if (typeof getSessionGeneration === 'function') return getSessionGeneration();
    } catch (_) {}
    return 1;
  }

  function cancelVisitSettle_(visit) {
    if (visit && visit.settleTimer) {
      clearTimeout(visit.settleTimer);
      visit.settleTimer = null;
    }
  }

  function syncSessionBoundary() {
    const gen = currentSessionGen();
    if (!hasValidTeacherSession() || (pcState.sessionGen !== null && pcState.sessionGen !== gen)) {
      cancelVisitSettle_(pcState.currentVisit);
      pcState.status = 'inactivo';
      pcState.currentVisit = null;
      pcState.visitsHistory = [];
      pcState.rpcs = [];
      pcState.incidents = [];
      pcState.modules = {};
      pcState.transitions = [];
      pcState.startedAt = 0;
      pcState.authDurationMs = null;
      pcState.bootstrapDurationMs = null;
      pcState.sessionGen = hasValidTeacherSession() ? gen : null;
      const dlg = typeof document !== 'undefined' ? document.getElementById('perfCenterDialog') : null;
      if (dlg && dlg.open) dlg.close();
      return false;
    }
    if (pcState.sessionGen === null) pcState.sessionGen = gen;
    return true;
  }

  /**
   * Calcula semáforo real. NUNCA devuelve verde sin tiempo utilizable confirmado de la visita.
   */
  function getTrafficLight(ms, kind = 'usable') {
    if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return 'sin_medir';
    const t = THRESHOLDS[kind] || THRESHOLDS.usable;
    if (ms <= t.green) return 'verde';
    if (ms <= t.yellow) return 'amarillo';
    return 'rojo';
  }

  function ensureModule(name) {
    const key = String(name || 'Sistema y mantenimiento');
    if (!pcState.modules[key]) {
      pcState.modules[key] = {
        name: key,
        visits: 0,
        loadedInSession: false,
        uiPaintMs: null,
        mandatoryDoneMs: null,
        dataCompleteMs: null,
        finalRenderMs: null,
        usableMs: null,
        revisitMs: null,
        renderMs: null,
        openMs: null,
        rpcs: 0,
        deduped: 0,
        cacheHits: null,
        cacheMisses: null,
        reusedCalculations: 0,
        errors: 0,
        recoveries: 0,
        lastVisitId: null,
        lastVisitIncomplete: false,
        lastAt: 0
      };
    }
    return pcState.modules[key];
  }

  const VIEW_TO_MODULE = {
    'dashboard': 'Inicio',
    'students': 'Alumnos',
    'enrollment-admin': 'Inscripción',
    'student-record': 'Expedientes',
    'styles': 'Estilos de aprendizaje',
    'projects': 'Proyectos',
    'project-detail': 'Proyectos',
    'daily': 'Registro diario',
    'daily-record': 'Registro diario',
    'observations': 'Observaciones',
    'pda-observations': 'Observaciones PDA',
    'attendance': 'Asistencia diaria',
    'attendance-reports': 'Reportes de asistencia',
    'attendance-monthly': 'Reportes de asistencia',
    'drafts': 'Borradores',
    'evaluaciones-trimestrales': 'Evaluaciones trimestrales',
    'grades': 'Calificaciones',
    'reports': 'Reportes',
    'instruments': 'Instrumentos',
    'directory': 'Directorio',
    'family-access': 'Accesos',
    'payments': 'Pagos',
    'settings': 'Configuración',
    'school-cycles': 'Ciclos escolares',
    'perf-center': 'Sistema y mantenimiento'
  };

  function getActiveOriginModule() {
    try {
      const activeEl = typeof document !== 'undefined' ? document.querySelector('.view.active') : null;
      const id = activeEl ? activeEl.id : '';
      if (id && VIEW_TO_MODULE[id]) return VIEW_TO_MODULE[id];
    } catch (_) {}
    return null;
  }

  function inferModuleFromAction(action, originModule) {
    if (originModule) return originModule;
    const a = String(action || '');
    if (a.includes('TrimesterEvaluation') || a.includes('EvaluationHistory')) return 'Evaluaciones trimestrales';
    if (a.includes('MonthAttendance') || a.includes('TrimesterAttendance')) return 'Reportes de asistencia';
    if (a.includes('Attendance') || a === 'getInitialData' || a === 'getDayData') return 'Asistencia diaria';
    if (a.includes('Directory')) return 'Directorio';
    if (a.includes('Family')) return 'Accesos';
    if (a.includes('Daily')) return 'Registro diario';
    if (a.includes('Project')) return 'Proyectos';
    if (a.includes('Observation')) return 'Observaciones';
    if (a.includes('Grade')) return 'Calificaciones';
    if (a.includes('Instrument')) return 'Instrumentos';
    if (a.includes('Payment')) return 'Pagos';
    if (a.includes('Report')) return 'Reportes';
    if (a.includes('Cycle')) return 'Ciclos escolares';
    if (a.includes('Bootstrap')) return 'Inicio';
    return 'Origen sin identificar';
  }

  // ============================================================================
  // CICLO DE VIDA REAL POR VISITA / NAVEGACIÓN (Cierre Etapa F §2)
  // ============================================================================

  function beginVisit(viewId, syncRenderMs = 0) {
    if (pcState.status !== 'ejecutando' || !hasValidTeacherSession()) return null;
    cancelVisitSettle_(pcState.currentVisit);
    const idStr = String(viewId || 'dashboard');
    const modName = VIEW_TO_MODULE[idStr] || 'Sistema y mantenimiento';
    const mod = ensureModule(modName);
    mod.visits += 1;
    mod.renderMs = +Number(syncRenderMs || 0).toFixed(1);
    mod.lastAt = Date.now();

    const visit = {
      visitId: ++visitSeq,
      sessionGen: currentSessionGen(),
      bucket: pcState.modules,
      viewId: idStr,
      moduleName: modName,
      visitNumber: mod.visits,
      startedAt: nowMs_(),
      syncRenderMs: +Number(syncRenderMs || 0).toFixed(1),
      uiPaintMs: null,
      mandatoryStarted: 0,
      mandatoryCompleted: 0,
      mandatoryFailed: 0,
      mandatoryInFlight: 0,
      optionalStarted: 0,
      optionalCompleted: 0,
      mandatoryDoneMs: null,
      dataCompleteMs: null,
      finalRenderMs: null,
      usableMs: null,
      fromCache: false,
      settleTimer: null,
      finalized: false,
      rpcs: []
    };
    pcState.currentVisit = visit;
    pcState.activeModule = modName;
    mod.lastVisitId = visit.visitId;
    mod.lastVisitIncomplete = true;

    if (pcState.visitsHistory.length >= MAX_EVENTS) pcState.visitsHistory.shift();
    pcState.visitsHistory.push(visit);

    scheduleRafPair_(() => {
      if (pcState.status !== 'ejecutando' || visit.bucket !== pcState.modules || visit.sessionGen !== currentSessionGen() || !hasValidTeacherSession()) return;
      if (pcState.currentVisit !== visit) return;
      visit.uiPaintMs = +(nowMs_() - visit.startedAt).toFixed(1);
      mod.uiPaintMs = visit.uiPaintMs;
      if (pcState.transitions.length >= MAX_EVENTS) pcState.transitions.shift();
      pcState.transitions.push({
        visitId: visit.visitId,
        to: modName,
        visitNumber: visit.visitNumber,
        syncRenderMs: visit.syncRenderMs,
        uiPaintMs: visit.uiPaintMs,
        tMs: +(nowMs_() - pcState.startedAt).toFixed(1)
      });
      if (idStr === 'perf-center') renderPanel();
    });

    return visit;
  }

  function finalizeVisitUsable_(visit, { fromCache = false } = {}) {
    if (!visit || pcState.status !== 'ejecutando' || visit.bucket !== pcState.modules || visit.sessionGen !== currentSessionGen()) return;
    if (pcState.currentVisit !== visit) return; // Descartar si el usuario ya cambió a otra visita
    if (visit.mandatoryInFlight > 0 || visit.mandatoryFailed > 0) return;
    if (!fromCache && visit.mandatoryCompleted === 0) return; // Nunca marcar listo solo por sondas opcionales o sin datos

    visit.fromCache = Boolean(fromCache);
    if (visit.dataCompleteMs === null) {
      visit.dataCompleteMs = +(nowMs_() - visit.startedAt).toFixed(1);
    }

    scheduleRafPair_(() => {
      if (pcState.status !== 'ejecutando' || visit.bucket !== pcState.modules || visit.sessionGen !== currentSessionGen()) return;
      if (pcState.currentVisit !== visit) return;
      if (visit.mandatoryInFlight > 0 || visit.mandatoryFailed > 0) return;

      const totalEnd = +(nowMs_() - visit.startedAt).toFixed(1);
      visit.finalRenderMs = totalEnd;
      visit.usableMs = +(Math.max(visit.uiPaintMs || 0, visit.dataCompleteMs || 0, totalEnd)).toFixed(1);
      visit.finalized = true;

      const mod = ensureModule(visit.moduleName);
      mod.loadedInSession = true;
      mod.mandatoryDoneMs = visit.mandatoryDoneMs;
      mod.dataCompleteMs = visit.dataCompleteMs;
      mod.finalRenderMs = visit.finalRenderMs;
      mod.usableMs = visit.usableMs;
      mod.openMs = visit.usableMs;
      mod.lastVisitIncomplete = false;
      if (visit.fromCache && visit.visitNumber > 1) {
        mod.revisitMs = visit.usableMs;
      }
      mod.lastAt = Date.now();
      if (getActiveOriginModule() === 'Sistema y mantenimiento') renderPanel();
    });
  }

  function beginVisitRpc(action, isOptional) {
    const visit = (pcState.status === 'ejecutando' && pcState.currentVisit && pcState.currentVisit.sessionGen === currentSessionGen())
      ? pcState.currentVisit
      : null;
    const opt = isOptional !== undefined ? Boolean(isOptional) : isOptionalServerAction_(action);
    const startedAt = nowMs_();

    if (visit) {
      if (opt) {
        visit.optionalStarted += 1;
      } else {
        // Si inicia una consulta obligatoria secuencial dentro de la ventana de asentamiento, cancelar el cierre previo
        cancelVisitSettle_(visit);
        visit.finalized = false;
        visit.mandatoryDoneMs = null;
        visit.dataCompleteMs = null;
        visit.finalRenderMs = null;
        visit.usableMs = null;
        visit.mandatoryStarted += 1;
        visit.mandatoryInFlight += 1;
        const mod = ensureModule(visit.moduleName);
        mod.lastVisitIncomplete = true;
      }
    }

    return {
      action: String(action || ''),
      isOptional: opt,
      startedAt,
      visit,
      visitId: visit ? visit.visitId : null,
      originModule: visit ? visit.moduleName : getActiveOriginModule()
    };
  }

  function endVisitRpc(handle, { ok = true, durationMs = null, recovered = false } = {}) {
    if (pcState.status !== 'ejecutando' || !hasValidTeacherSession()) return;
    const h = handle || {};
    const endTime = nowMs_();
    const dur = durationMs !== null && durationMs !== undefined
      ? +Number(durationMs).toFixed(1)
      : +Math.max(0, endTime - (h.startedAt || endTime)).toFixed(1);
    const modName = inferModuleFromAction(h.action, h.originModule);
    const isStaleVisit = Boolean(h.visit && pcState.currentVisit && h.visit.visitId !== pcState.currentVisit.visitId);

    if (pcState.rpcs.length >= MAX_EVENTS) pcState.rpcs.shift();
    const rpcEntry = {
      visitId: h.visitId,
      staleVisit: isStaleVisit,
      action: String(h.action || ''),
      isOptional: Boolean(h.isOptional),
      originModule: modName,
      durationMs: dur,
      ok: Boolean(ok),
      recovered: Boolean(recovered),
      tMs: +(endTime - pcState.startedAt).toFixed(1)
    };
    pcState.rpcs.push(rpcEntry);

    const mod = ensureModule(modName);
    mod.rpcs += 1;
    if (!ok) mod.errors += 1;
    if (recovered) mod.recoveries += 1;
    mod.lastAt = Date.now();

    const visit = h.visit;
    if (!visit || visit.bucket !== pcState.modules || visit.sessionGen !== currentSessionGen()) return;
    visit.rpcs.push(rpcEntry);

    if (h.isOptional) {
      visit.optionalCompleted += 1;
      // Una sonda opcional NUNCA marca como completos los datos obligatorios ni cambia usableMs.
      return;
    }

    visit.mandatoryInFlight = Math.max(0, visit.mandatoryInFlight - 1);
    if (!ok) {
      visit.mandatoryFailed += 1;
      cancelVisitSettle_(visit);
      visit.mandatoryDoneMs = null;
      visit.dataCompleteMs = null;
      visit.finalRenderMs = null;
      visit.usableMs = null;
      visit.finalized = false;
      if (pcState.currentVisit === visit) {
        mod.mandatoryDoneMs = null;
        mod.dataCompleteMs = null;
        mod.finalRenderMs = null;
        mod.usableMs = null;
        mod.openMs = null;
        mod.lastVisitIncomplete = true;
      }
      if (getActiveOriginModule() === 'Sistema y mantenimiento') renderPanel();
      return;
    }

    visit.mandatoryCompleted += 1;

    // Descartar respuestas tardías pertenecientes a una visita anterior para la visita activa
    if (pcState.currentVisit !== visit) return;

    // Esperar a que terminen TODAS las consultas obligatorias activas y un breve margen para consultas secuenciales
    if (visit.mandatoryInFlight === 0 && visit.mandatoryFailed === 0 && visit.mandatoryCompleted > 0) {
      visit.mandatoryDoneMs = +(endTime - visit.startedAt).toFixed(1);
      cancelVisitSettle_(visit);
      const delay = Math.max(0, Number(pcState.settleWindowMs || 0));
      visit.settleTimer = setTimeout(() => {
        visit.settleTimer = null;
        if (pcState.currentVisit !== visit || visit.mandatoryInFlight > 0 || visit.mandatoryFailed > 0) return;
        visit.dataCompleteMs = visit.mandatoryDoneMs;
        finalizeVisitUsable_(visit, { fromCache: false });
      }, delay);
    }
  }

  /**
   * Marca explícitamente un reingreso confirmado desde caché en RAM (sin consultas obligatorias).
   */
  function markVisitCacheHit(moduleName) {
    if (pcState.status !== 'ejecutando' || !hasValidTeacherSession()) return false;
    const visit = pcState.currentVisit;
    if (!visit || visit.sessionGen !== currentSessionGen()) return false;
    if (moduleName && visit.moduleName !== moduleName) return false;
    if (visit.mandatoryInFlight > 0 || visit.mandatoryFailed > 0) return false;

    const mod = ensureModule(visit.moduleName);
    mod.cacheHits = (mod.cacheHits || 0) + 1;
    if (visit.mandatoryStarted === 0) {
      visit.dataCompleteMs = +(nowMs_() - visit.startedAt).toFixed(1);
      finalizeVisitUsable_(visit, { fromCache: true });
      return true;
    }
    return false;
  }

  function recordAuthDuration(ms) {
    if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) {
      pcState.authDurationMs = +ms.toFixed(1);
    }
  }

  function recordBootstrapDuration(ms) {
    if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) {
      pcState.bootstrapDurationMs = +ms.toFixed(1);
    }
  }

  function isTransientError(err) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('session') || msg.includes('auth') || msg.includes('permiso') || msg.includes('valid') || msg.includes('conflict')) return false;
    return msg.includes('timeout') || msg.includes('network') || msg.includes('fetch') || msg.includes('temporal');
  }

  function classifyErrorSafe(err) {
    if (typeof window !== 'undefined' && typeof window.classifyServerErrorKind === 'function') {
      return window.classifyServerErrorKind(err).toUpperCase();
    }
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('session')) return 'SESSION_EXPIRED';
    if (msg.includes('permiso') || msg.includes('auth')) return 'PERMISSION_DENIED';
    if (msg.includes('timeout')) return 'TIMEOUT';
    if (msg.includes('network') || msg.includes('fetch')) return 'NETWORK_ERROR';
    return 'SERVER_ERROR';
  }

  function installHook() {
    if (pcState.origServer || typeof window.server !== 'function') return;
    pcState.origServer = window.server;
    window.server = async function (action, ...args) {
      const act = String(action || '');
      const reqGen = currentSessionGen();
      const scopeJ = pcState.modules;
      const sharedJ = typeof inFlightServerCalls !== 'undefined' && inFlightServerCalls.has(reqGen + '|' + action + '|' + JSON.stringify(args));
      if (sharedJ) return pcState.origServer.apply(this, [action, ...args]);

      const rpcHandle = beginVisitRpc(act, isOptionalServerAction_(act));
      const t0 = nowMs_();
      let attempts = 0;
      const canRetry = hasValidTeacherSession() && pcState.autoRecovery && READ_ONLY_RETRY_ALLOWLIST.has(act);
      const maxAttempts = canRetry ? 2 : 1;

      while (attempts < maxAttempts) {
        attempts += 1;
        try {
          const res = await pcState.origServer.apply(this, [action, ...args]);
          if (scopeJ === pcState.modules && reqGen === currentSessionGen() && hasValidTeacherSession()) {
            endVisitRpc(rpcHandle, { ok: true, durationMs: nowMs_() - t0, recovered: attempts > 1 });
          }
          return res;
        } catch (err) {
          if (reqGen === currentSessionGen() && attempts < maxAttempts && pcState.autoRecovery && isTransientError(err)) {
            if (pcState.status === 'ejecutando' && pcState.incidents.length < MAX_EVENTS) {
              pcState.incidents.push({ action: act, originModule: inferModuleFromAction(act, rpcHandle.originModule), code: 'NETWORK_TRANSIENT', attempt: attempts, type: 'reintento_transitorio', tMs: +(nowMs_() - pcState.startedAt).toFixed(1) });
            }
            await new Promise(r => setTimeout(r, 300 * attempts));
            if (reqGen !== currentSessionGen()) throw err;
            continue;
          }
          if (scopeJ === pcState.modules && reqGen === currentSessionGen() && hasValidTeacherSession()) {
            if (pcState.status === 'ejecutando' && pcState.incidents.length < MAX_EVENTS) {
              pcState.incidents.push({ action: act, originModule: inferModuleFromAction(act, rpcHandle.originModule), code: classifyErrorSafe(err), attempt: attempts, type: 'error_registrado', tMs: +(nowMs_() - pcState.startedAt).toFixed(1) });
            }
            endVisitRpc(rpcHandle, { ok: false, durationMs: nowMs_() - t0, recovered: false });
          }
          throw err;
        }
      }
    };
  }

  function installViewHook() {
    if (pcState.origShowView || typeof window.showView !== 'function') return;
    pcState.origShowView = window.showView;
    window.showView = function (id, pushHistory = true) {
      if (pcState.status !== 'ejecutando' || !hasValidTeacherSession()) {
        return pcState.origShowView.apply(this, arguments);
      }
      const t0 = nowMs_();
      // Crear la visita ANTES de invocar showView para que las RPC disparadas por los inicializadores
      // internos de la vista queden vinculadas a esta visita exacta.
      const visit = beginVisit(id, 0);
      const res = pcState.origShowView.apply(this, arguments);
      const syncMs = +(nowMs_() - t0).toFixed(1);
      if (visit) {
        visit.syncRenderMs = syncMs;
        const mod = ensureModule(visit.moduleName);
        mod.renderMs = syncMs;
      }
      return res;
    };
  }

  function getBootTimingSnapshot() {
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      if (!nav) return null;
      return {
        domInteractiveMs: nav.domInteractive > 0 ? +Number(nav.domInteractive).toFixed(1) : null,
        domContentLoadedMs: nav.domContentLoadedEventEnd > 0 ? +Number(nav.domContentLoadedEventEnd).toFixed(1) : null,
        loadEventEndMs: nav.loadEventEnd > 0 ? +Number(nav.loadEventEnd).toFixed(1) : null
      };
    } catch (_) {
      return null;
    }
  }

  function startDiagnosis() {
    if (!syncSessionBoundary()) return false;
    installHook();
    installViewHook();
    pcState.status = 'ejecutando';
    if (!pcState.startedAt) pcState.startedAt = nowMs_();
    renderPanel();
    return true;
  }

  function pauseDiagnosis() {
    if (!syncSessionBoundary()) return false;
    ++serialJ;
    cancelVisitSettle_(pcState.currentVisit);
    if (pcState.status === 'ejecutando') pcState.status = 'pausado';
    renderPanel();
    return true;
  }

  function resumeDiagnosis() {
    if (!syncSessionBoundary()) return false;
    if (pcState.status === 'pausado') pcState.status = 'ejecutando';
    renderPanel();
    return true;
  }

  function stopDiagnosis() {
    if (!syncSessionBoundary()) return false;
    ++serialJ;
    cancelVisitSettle_(pcState.currentVisit);
    pcState.status = 'finalizado';
    renderPanel();
    return true;
  }

  function clearMeasurements() {
    if (!syncSessionBoundary()) return false;
    cancelVisitSettle_(pcState.currentVisit);
    pcState.currentVisit = null;
    pcState.visitsHistory = [];
    pcState.rpcs = [];
    pcState.incidents = [];
    pcState.modules = {};
    pcState.transitions = [];
    pcState.startedAt = pcState.status === 'ejecutando' ? nowMs_() : 0;
    renderPanel();
    return true;
  }

  function setAutoRecovery(enabled) {
    if (!syncSessionBoundary()) return false;
    pcState.autoRecovery = Boolean(enabled);
    if (pcState.autoRecovery) installHook();
    renderPanel();
    return pcState.autoRecovery;
  }

  function setAutoOpt(enabled) {
    if (!syncSessionBoundary()) return false;
    pcState.autoOpt = Boolean(enabled);
    renderPanel();
    return pcState.autoOpt;
  }

  function countJ(key, n = 1) {
    if (pcState.status !== 'ejecutando' || !syncSessionBoundary() || !['deduped', 'cacheHits', 'cacheMisses', 'reusedCalculations'].includes(key)) return;
    if (key === 'cacheHits' && pcState.currentVisit && pcState.currentVisit.moduleName === 'Evaluaciones trimestrales' && pcState.currentVisit.mandatoryStarted === 0) {
      markVisitCacheHit('Evaluaciones trimestrales');
      return;
    }
    const m = ensureModule(key === 'deduped' ? (getActiveOriginModule() || 'Origen sin identificar') : 'Evaluaciones trimestrales');
    m[key] = (m[key] || 0) + n;
  }

  function measureJ(kind, t, tab, start) {
    if (pcState.status !== 'ejecutando' || !syncSessionBoundary()) return;
    const id = ++serialJ, gen = currentSessionGen(), bucket = pcState.modules;
    const renderMs = +(nowMs_() - start).toFixed(1);
    return ok => scheduleRafPair_(() => {
      if (id !== serialJ || bucket !== pcState.modules || gen !== currentSessionGen() || pcState.status !== 'ejecutando' ||
         !syncSessionBoundary() || getActiveOriginModule() !== 'Evaluaciones trimestrales') return;
      const m = ensureModule('Evaluaciones trimestrales');
      const elapsed = +(nowMs_() - start).toFixed(1);
      if (kind === 'entrada' && ok) {
        m.dataCompleteMs = elapsed;
        m.finalRenderMs = elapsed;
        m.usableMs = elapsed;
        m.openMs = elapsed;
        m.loadedInSession = true;
        m.lastVisitIncomplete = false;
      }
      m.renderMs = renderMs;
      m.samples = m.samples || [];
      if (m.samples.length >= MAX_EVENTS) m.samples.shift();
      m.samples.push({
        kind: ['entrada', 'trimestre', 'pestaña'].includes(kind) ? kind : 'otra',
        trimester: [1, 2, 3].includes(t) ? t : null,
        tab: ['seguimiento', 'seleccion-actividades', 'captura-grupal', 'captura-individual', 'resumen-general', 'criterios'].includes(tab) ? tab : null,
        elapsedMs: elapsed,
        renderMs,
        ok: !!ok
      });
    });
  }

  async function detectBrowserCacheVersion_() {
    try {
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        const keys = await caches.keys();
        const mine = keys.filter(k => k.startsWith('carpeta-academica-')).sort();
        pcState.browserSwVersion = mine.length ? mine[mine.length - 1] : 'Sin caché SW registrada';
      } else {
        pcState.browserSwVersion = 'No disponible en este navegador';
      }
    } catch (_) {
      pcState.browserSwVersion = 'No disponible';
    }
    if (pcState.activeTab === 'versiones' && getActiveOriginModule() === 'Sistema y mantenimiento') {
      renderPanel();
    }
    return pcState.browserSwVersion;
  }

  function buildReport() {
    if (!syncSessionBoundary()) return null;
    const totalRpcs = pcState.rpcs.length;
    const avgMs = totalRpcs ? +(pcState.rpcs.reduce((s, r) => s + r.durationMs, 0) / totalRpcs).toFixed(1) : null;
    const errors = pcState.rpcs.filter(r => !r.ok).length;
    const recoveries = pcState.rpcs.filter(r => r.recovered).length;
    const modsArr = Object.values(pcState.modules);
    const totalCacheHits = modsArr.reduce((acc, m) => acc + (Number(m.cacheHits) || 0), 0);
    const totalCacheMisses = modsArr.reduce((acc, m) => acc + (Number(m.cacheMisses) || 0), 0);
    const totalDeduped = modsArr.reduce((acc, m) => acc + (Number(m.deduped) || 0), 0);
    const totalReusedCalc = modsArr.reduce((acc, m) => acc + (Number(m.reusedCalculations) || 0), 0);
    const loadedWebVer = (typeof window !== 'undefined' && window.PORTAFOLIO_WEB_VERSION) ? ('v' + window.PORTAFOLIO_WEB_VERSION) : 'v3.37';

    return {
      app: 'Portafolio Docente',
      stage: 'Etapa-F-Cierre-v3.37',
      schema: 5,
      status: pcState.status,
      autoRecovery: pcState.autoRecovery,
      autoOpt: pcState.autoOpt,
      exportedAt: new Date().toISOString(),
      versions: {
        webPublished: VERSION_SNAPSHOT.webPublished,
        publishedCommit: VERSION_SNAPSHOT.publishedCommit,
        webCandidate: VERSION_SNAPSHOT.webCandidate,
        browserLoadedVersion: loadedWebVer,
        browserSwCache: pcState.browserSwVersion || 'Sin consultar',
        appsScriptLastDocumented: VERSION_SNAPSHOT.appsScriptLastDocumented,
        appsScriptConfirmedLive: false
      },
      phases: {
        bootTiming: getBootTimingSnapshot(),
        authDurationMs: pcState.authDurationMs,
        bootstrapDurationMs: pcState.bootstrapDurationMs
      },
      syncState: window.CarpetaSyncState?.getSnapshot?.() || null,
      summary: {
        avgLoadMs: avgMs,
        minRpcMs: totalRpcs ? +Math.min(...pcState.rpcs.map(r => r.durationMs)).toFixed(1) : null,
        maxRpcMs: totalRpcs ? +Math.max(...pcState.rpcs.map(r => r.durationMs)).toFixed(1) : null,
        totalRpcs,
        errors,
        recoveries,
        cacheHits: totalCacheHits,
        cacheMisses: totalCacheMisses,
        deduped: totalDeduped,
        reusedCalculations: totalReusedCalc,
        transitionsCount: pcState.transitions.length,
        incidentsCount: pcState.incidents.length
      },
      modules: modsArr,
      visits: pcState.visitsHistory.map(v => ({
        visitId: v.visitId,
        moduleName: v.moduleName,
        visitNumber: v.visitNumber,
        uiPaintMs: v.uiPaintMs,
        mandatoryStarted: v.mandatoryStarted,
        mandatoryCompleted: v.mandatoryCompleted,
        mandatoryFailed: v.mandatoryFailed,
        mandatoryDoneMs: v.mandatoryDoneMs,
        dataCompleteMs: v.dataCompleteMs,
        finalRenderMs: v.finalRenderMs,
        usableMs: v.usableMs,
        fromCache: v.fromCache,
        finalized: v.finalized
      })),
      transitions: pcState.transitions,
      rpcs: pcState.rpcs,
      incidents: pcState.incidents
    };
  }

  function exportReportJson() {
    const report = buildReport();
    if (!report) return null;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `diagnostico_portafolio_docente_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return report;
  }

  function fmtVal(v, suffix = '') {
    return (v === null || v === undefined || Number.isNaN(v)) ? 'Sin medir' : `${v}${suffix}`;
  }

  function fmtBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return 'Sin medir';
    if (n < 1024) return `${n} B`;
    if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / 1048576).toFixed(2)} MB`;
  }

  function formatSyncStatusLabel(status) {
    const map = {
      idle: 'En espera (sin consultas recientes)',
      loading: 'Consultando información del servidor…',
      loading_optional: 'Verificando funciones opcionales…',
      ok: 'Conectado y sincronizado',
      slow: 'Consulta demorada (respuesta lenta)',
      network_error: 'Error de conexión de red',
      timeout: 'Tiempo de espera agotado',
      session_expired: 'Sesión vencida',
      permission_denied: 'Acceso denegado por permisos',
      action_unavailable: 'Operación no disponible en esta versión del servidor',
      server_error: 'Error interno del servidor',
      save_error: 'Error de guardado pendiente de atención',
      pending_sync: 'Cambios locales pendientes de sincronizar',
      empty_confirmed: 'Resultado vacío confirmado por el servidor'
    };
    return map[String(status || 'idle')] || String(status || 'Desconocido');
  }

  async function refreshBrowserStorageEstimate() {
    if (typeof navigator === 'undefined' || !navigator.storage || typeof navigator.storage.estimate !== 'function') {
      pcState.storageEstimate = { supported: false };
      pcState.storageCheckedAt = Date.now();
      return pcState.storageEstimate;
    }
    try {
      const est = await navigator.storage.estimate();
      pcState.storageEstimate = { supported: true, usage: Number(est.usage || 0), quota: Number(est.quota || 0) };
      pcState.storageCheckedAt = Date.now();
    } catch (_) {
      pcState.storageEstimate = { supported: false };
      pcState.storageCheckedAt = Date.now();
    }
    if (pcState.activeTab === 'estado' && getActiveOriginModule() === 'Sistema y mantenimiento') {
      renderPanel();
    }
    return pcState.storageEstimate;
  }

  function updateActiveBadge() {
    if (typeof document === 'undefined') return;
    let badge = document.getElementById('perfCenterActiveBadge');
    if (pcState.status === 'ejecutando' && hasValidTeacherSession()) {
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'perfCenterActiveBadge';
        badge.className = 'sm-active-badge';
        badge.textContent = 'Diagnóstico activo · Ver';
        badge.onclick = () => { if (typeof showView === 'function') showView('perf-center'); openPerfCenter('rendimiento'); };
        document.body.appendChild(badge);
      }
      badge.style.display = 'inline-flex';
    } else if (badge) {
      badge.style.display = 'none';
    }
  }

  function renderTabRendimiento(r) {
    const boot = r.phases.bootTiming;
    const detail = r.modules.find(m => m.name === 'Evaluaciones trimestrales');

    const modsRows = r.modules.map(m => {
      const light = getTrafficLight(m.usableMs, 'usable');
      const lightMap = {
        verde: { bg: '#4BD095', fg: '#073242', label: 'ÓPTIMO' },
        amarillo: { bg: '#F6DA9E', fg: '#073242', label: 'MODERADO' },
        rojo: { bg: '#dc2626', fg: '#ffffff', label: 'LENTO' },
        sin_medir: { bg: '#e2e8f0', fg: '#073242', label: m.uiPaintMs !== null ? 'SOLO INTERFAZ' : 'SIN MEDIR' }
      };
      const st = lightMap[light] || lightMap.sin_medir;
      return `<tr>
        <td><strong>${escHtml(m.name)}</strong></td>
        <td>${fmtVal(m.uiPaintMs, ' ms')}</td>
        <td>${fmtVal(m.mandatoryDoneMs, ' ms')}</td>
        <td>${fmtVal(m.dataCompleteMs, ' ms')}</td>
        <td>${fmtVal(m.finalRenderMs, ' ms')}</td>
        <td><strong>${fmtVal(m.usableMs, ' ms')}</strong></td>
        <td>${fmtVal(m.revisitMs, ' ms')}</td>
        <td>${m.rpcs} / ${m.errors}</td>
        <td><span class="sm-pill" style="background:${st.bg};color:${st.fg};">${st.label}</span></td>
      </tr>`;
    }).join('') || '<tr><td colspan="9" class="muted" style="text-align:center;padding:18px;">Sin mediciones registradas todavía. Pulsa «Iniciar» y recorre los módulos para medir visitas reales.</td></tr>';

    return `
      <div class="panel sm-panel">
        <div class="sm-toolbar" role="toolbar" aria-label="Controles del diagnóstico de rendimiento">
          <button type="button" id="pcStartBtn" class="btn primary">Iniciar</button>
          <button type="button" id="pcPauseBtn" class="btn">Pausar</button>
          <button type="button" id="pcResumeBtn" class="btn">Reanudar</button>
          <button type="button" id="pcStopBtn" class="btn">Finalizar</button>
          <button type="button" id="pcExportBtn" class="btn">Exportar JSON</button>
          <button type="button" id="pcClearBtn" class="btn">Limpiar</button>
          <button type="button" id="pcRecToggleBtn" class="btn">Recuperación: ${r.autoRecovery ? 'Activa' : 'Inactiva'}</button>
          <button type="button" id="pcOptToggleBtn" class="btn">Optimización: ${r.autoOpt ? 'Activa' : 'Inactiva'}</button>
        </div>

        <div class="sm-kpi-grid">
          <div class="sm-kpi"><span>Estado diagnóstico</span><strong>${escHtml(r.status)}</strong></div>
          <div class="sm-kpi"><span>1. Arranque navegador</span><strong>${boot ? fmtVal(boot.domInteractiveMs, ' ms') : 'Sin medir'}</strong><small>Carga completa: ${boot ? fmtVal(boot.loadEventEndMs, ' ms') : 'Sin medir'}</small></div>
          <div class="sm-kpi"><span>2. Autenticación</span><strong>${fmtVal(r.phases.authDurationMs, ' ms')}</strong><small>Inicio de sesión</small></div>
          <div class="sm-kpi"><span>3. Carga inicial datos</span><strong>${fmtVal(r.phases.bootstrapDurationMs, ' ms')}</strong><small>Paquete de grupo</small></div>
          <div class="sm-kpi"><span>4. Consultas a Google</span><strong>${r.summary.totalRpcs}</strong><small>Prom: ${fmtVal(r.summary.avgLoadMs, ' ms')}</small></div>
          <div class="sm-kpi"><span>5. Rango de respuesta</span><strong>${r.summary.totalRpcs ? `${r.summary.minRpcMs}–${r.summary.maxRpcMs} ms` : 'Sin medir'}</strong><small>Mínimo – Máximo</small></div>
          <div class="sm-kpi"><span>6. Uso de caché</span><strong>${r.summary.cacheHits || r.summary.cacheMisses ? `${r.summary.cacheHits} / ${r.summary.cacheMisses}` : 'Sin medir'}</strong><small>Aciertos / Sin caché · Dedup: ${r.summary.deduped}</small></div>
          <div class="sm-kpi"><span>7. Errores / Recup.</span><strong>${r.summary.errors} / ${r.summary.recoveries}</strong><small>Incidentes: ${r.summary.incidentsCount}</small></div>
        </div>

        <p class="sm-honesty-note">
          <strong>Medición real por visita:</strong> cada fila registra desde el inicio de apertura hasta que terminan todas las consultas obligatorias de esa visita y el renderizado final. Respuestas tardías de visitas anteriores, sondas opcionales o errores obligatorios nunca se contabilizan como módulo listo.
        </p>

        ${detail ? `<div class="sm-subbox">
          <strong>Evaluaciones trimestrales:</strong>
          Caché reutilizada: ${detail.cacheHits ?? 'Sin medir'} · Sin caché: ${detail.cacheMisses ?? 'Sin medir'} · Solicitudes compartidas: ${detail.deduped} · Cálculos reutilizados: ${detail.reusedCalculations || 0}
        </div>` : ''}

        <div class="table-wrap" style="margin-top:12px;">
          <table class="sm-table">
            <thead>
              <tr>
                <th>Módulo</th>
                <th>Interfaz</th>
                <th>Oblig. fin</th>
                <th>Datos compl.</th>
                <th>Render final</th>
                <th>Utilizable</th>
                <th>Reingreso</th>
                <th>RPC / Err</th>
                <th>Semáforo</th>
              </tr>
            </thead>
            <tbody>${modsRows}</tbody>
          </table>
        </div>
      </div>`;
  }

  function renderTabVersiones(r) {
    const cards = VERSION_HISTORY_ENTRIES.map(v => {
      const badgeCls = v.badgeTone === 'published' ? 'is-published' : (v.badgeTone === 'candidate' ? 'is-dev' : 'is-recoverable');
      return `
        <article class="sm-version-card">
          <div class="sm-version-head">
            <div>
              <h3>${escHtml(v.version)}</h3>
              <span class="muted" style="font-size:12px;">Fecha: ${escHtml(v.date)} · Referencia: <code>${escHtml(v.commit)}</code></span>
            </div>
            <span class="sm-version-badge ${badgeCls}">${escHtml(v.channel)}</span>
          </div>
          <div class="sm-version-meta">
            <span><strong>Service Worker:</strong> ${escHtml(v.sw)}</span>
            <span><strong>Apps Script:</strong> ${escHtml(v.gas)}</span>
            <span><strong>Validación:</strong> ${escHtml(v.validation)}</span>
            <span><strong>Módulos:</strong> ${escHtml(v.modules)}</span>
          </div>
          <div class="sm-version-cols">
            <div>
              <strong>Mejoras principales</strong>
              <ul>${v.improvements.map(i => `<li>${escHtml(i)}</li>`).join('')}</ul>
            </div>
            <div>
              <strong>Errores corregidos</strong>
              <ul>${v.fixes.map(f => `<li>${escHtml(f)}</li>`).join('')}</ul>
            </div>
          </div>
        </article>`;
    }).join('');

    return `
      <div class="panel sm-panel">
        <div class="sm-kpi-grid" style="margin-bottom:14px;">
          <div class="sm-kpi"><span>Versión publicada (main)</span><strong>${escHtml(VERSION_SNAPSHOT.webPublished)}</strong><small>SW: ${escHtml(VERSION_SNAPSHOT.publishedSw)} · ${escHtml(VERSION_SNAPSHOT.lastAuditDate)}</small></div>
          <div class="sm-kpi"><span>Descargada por navegador</span><strong>${escHtml(r.versions.browserLoadedVersion)}</strong><small>Caché SW: ${escHtml(r.versions.browserSwCache)}</small></div>
          <div class="sm-kpi"><span>Apps Script confirmada</span><strong>Pendiente de confirmar</strong><small>Última documentada: ${escHtml(VERSION_SNAPSHOT.appsScriptLastDocumented)}</small></div>
          <div class="sm-kpi"><span>Última estable recuperable</span><strong>${escHtml(VERSION_SNAPSHOT.recoverableShort)}</strong><small>${escHtml(VERSION_SNAPSHOT.recoverableMeta)}</small></div>
        </div>
        <div class="sm-honesty-note">
          <strong>Distinción de versiones:</strong> ${escHtml(VERSION_SNAPSHOT.appsScriptConfirmNote)} Versiones recuperables: ${escHtml(VERSION_SNAPSHOT.recoverableStable)}. Esta pantalla se carga sin realizar consultas a Google.
        </div>
        <div class="sm-version-list">${cards}</div>
      </div>`;
  }

  function renderTabEstado() {
    const sync = window.CarpetaSyncState?.getSnapshot?.() || {
      status: 'idle', serverReachable: null, lastOkAt: 0, lastOkAction: '',
      inFlightMandatory: 0, inFlightOptional: 0, activeError: null, unsupportedActions: []
    };
    const id = window.PortafolioIdentity?.get?.() || { cycle: '', gradeGroup: '', teacherVisible: 'Docente' };
    const unsaved = window.getRealUnsavedChangesStatus?.() || { checked: false, count: 0, details: [] };
    const reachableLabel = sync.serverReachable === true
      ? 'Confirmada en esta sesión'
      : (sync.serverReachable === false ? 'Sin respuesta / fallo de red' : 'Sin comprobar aún');
    const lastOkLabel = sync.lastOkAt
      ? `${new Date(sync.lastOkAt).toLocaleTimeString('es-MX')} (${sync.lastOkAction || 'consulta'}${sync.lastDurationMs != null ? ' · ' + sync.lastDurationMs + ' ms' : ''})`
      : 'Sin consultas confirmadas aún';
    const est = pcState.storageEstimate;
    const localStorageLabel = est
      ? (est.supported ? `${fmtBytes(est.usage)} usados de ${fmtBytes(est.quota)}` : 'No expuesto por este navegador')
      : 'Consultando…';

    return `
      <div class="panel sm-panel">
        <div class="sm-kpi-grid">
          <div class="sm-kpi"><span>Estado de conexión</span><strong>${escHtml(formatSyncStatusLabel(sync.status))}</strong><small>Navegador: ${navigator.onLine ? 'En línea' : 'Sin conexión'}</small></div>
          <div class="sm-kpi"><span>Disponibilidad del servidor</span><strong>${escHtml(reachableLabel)}</strong><small>En curso: ${sync.inFlightMandatory || 0} oblig. · ${sync.inFlightOptional || 0} opc.</small></div>
          <div class="sm-kpi"><span>Última consulta correcta</span><strong>${escHtml(lastOkLabel)}</strong><small>Promedio reciente: ${fmtVal(sync.avgRecentMs, ' ms')}</small></div>
          <div class="sm-kpi"><span>Ciclo escolar activo</span><strong>${escHtml(id.cycle || 'Sin ciclo activo')}</strong><small>Grupo: ${escHtml(id.gradeGroup || 'Sin configurar')}</small></div>
          <div class="sm-kpi"><span>Sincronización local</span><strong>${unsaved.checked ? (unsaved.count ? `${unsaved.count} pendiente(s)` : 'Sin borradores pendientes') : 'Sin comprobar'}</strong><small>${unsaved.count ? escHtml(unsaved.details.join(' · ')) : 'Comprobado en memoria local'}</small></div>
          <div class="sm-kpi"><span>Almacenamiento navegador</span><strong>${escHtml(localStorageLabel)}</strong><small>Caché local del dispositivo</small></div>
        </div>

        <div class="sm-subbox" style="margin-top:14px;">
          <strong>Alertas relevantes y compatibilidad del servidor</strong>
          ${sync.activeError
            ? `<p style="margin:6px 0;color:#991b1b;font-weight:600;">Alerta activa (${escHtml(sync.activeError.kind)}): ${escHtml(sync.activeError.message)} [Acción: ${escHtml(sync.activeError.action)}]</p>`
            : `<p style="margin:6px 0;" class="muted">Sin alertas de error activas en este momento.</p>`}
          ${sync.unsupportedActions && sync.unsupportedActions.length
            ? `<p style="margin:6px 0;font-size:13px;">Funciones opcionales no disponibles en la versión actual del servidor: <code>${escHtml(sync.unsupportedActions.join(', '))}</code> (desactivadas automáticamente en esta sesión).</p>`
            : `<p style="margin:6px 0;font-size:13px;" class="muted">No se han registrado funciones opcionales incompatibles en esta sesión.</p>`}
        </div>

        <div class="sm-honesty-note" style="margin-top:12px;">
          <strong>Almacenamiento de Google Drive:</strong> Portafolio Docente no consulta directamente la cuota total de tu cuenta Google. Revisa el desglose oficial en <strong>one.google.com/storage</strong> (diagnóstico pendiente de confirmar).
        </div>

        <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" id="smRefreshStateBtn" class="btn">Actualizar estado local</button>
        </div>
      </div>`;
  }

  function renderTabRespaldos() {
    return `
      <div class="panel sm-panel">
        <div class="sm-honesty-note" style="margin-top:0;margin-bottom:14px;">
          <strong>Confidencialidad del respaldo:</strong> el archivo JSON descargado puede contener información escolar confidencial de tu grupo. Guárdalo únicamente de forma privada en tu computadora o memoria segura; nunca lo compartas ni lo subas a carpetas públicas.
        </div>

        <div class="sm-backup-grid">
          <article class="sm-subbox">
            <h3 style="margin-top:0;">Exportar respaldo privado (esquema v3)</h3>
            <p class="muted" style="font-size:13px;">
              Exporta únicamente los datos del grupo activo y los borradores locales pertenecientes a <strong>tu sesión docente, grupo y ciclo activos</strong> (nunca incluye borradores de otros docentes, otros ciclos ni tokens de sesión).
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
              <button type="button" class="btn primary" data-action="download-backup">Descargar respaldo privado (.json)</button>
            </div>
          </article>

          <article class="sm-subbox">
            <h3 style="margin-top:0;">Archivo histórico de ciclo escolar</h3>
            <p class="muted" style="font-size:13px;">
              Para consultar archivos históricos en solo lectura o revisar los requisitos del cierre anual sin afectar el ciclo vigente, abre Gestión de ciclos escolares.
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
              <button type="button" class="btn" id="smGoCyclesBtn">Abrir Gestión de ciclos escolares</button>
              <button type="button" class="btn" id="smGoSettingsBtn">Ir a Configuración del grupo</button>
            </div>
          </article>
        </div>

        <div class="sm-subbox" style="margin-top:14px;border-left:4px solid #FB7F15;">
          <h3 style="margin-top:0;">Restauración protegida de borradores y revisión en solo lectura</h3>
          <p class="muted" style="font-size:13px;margin-bottom:10px;">
            <strong>Protección estricta:</strong> ningún botón puede borrar ni sobrescribir Google Sheets ni reemplazar datos ya confirmados por el servidor. La restauración acepta únicamente respaldos v3 de <strong>tu misma cuenta, grupo y ciclo activos</strong> para recuperar borradores locales aislados. Para respaldos de ciclos anteriores, utiliza la revisión en solo lectura.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <label class="btn" style="cursor:pointer;margin:0;">
              <span>Restaurar borradores de mi ciclo activo (.json)</span>
              <input type="file" id="smLocalBackupInput" accept=".json" style="display:none;">
            </label>
            <label class="btn" style="cursor:pointer;margin:0;">
              <span>Revisar respaldo en solo lectura (.json)</span>
              <input type="file" id="smInspectBackupInput" accept=".json" style="display:none;">
            </label>
          </div>
          <div id="smBackupInspectOutput"></div>
        </div>
      </div>`;
  }

  function renderPanel() {
    updateActiveBadge();
    if (typeof document === 'undefined') return;
    const root = document.getElementById('perfCenterRoot');
    if (!root) return;
    const r = buildReport();
    if (!r) {
      root.innerHTML = '<div class="panel"><p class="muted">Inicia sesión docente para acceder a Sistema y mantenimiento.</p></div>';
      return;
    }

    const tabs = [
      { id: 'rendimiento', label: 'A. Rendimiento' },
      { id: 'versiones', label: 'B. Historial de versiones' },
      { id: 'estado', label: 'C. Estado y almacenamiento' },
      { id: 'respaldos', label: 'D. Respaldos y recuperación' }
    ];

    let tabBody = '';
    if (pcState.activeTab === 'versiones') tabBody = renderTabVersiones(r);
    else if (pcState.activeTab === 'estado') tabBody = renderTabEstado();
    else if (pcState.activeTab === 'respaldos') tabBody = renderTabRespaldos();
    else tabBody = renderTabRendimiento(r);

    // Encabezado compacto sin repetir innecesariamente el título ya visible en la barra superior (§3D)
    root.innerHTML = `
      <div class="sm-compact-context">
        <p class="muted" style="margin:0;">Diagnóstico por visita, historial de versiones, estado de conexión y respaldos aislados.</p>
        <span class="badge">Solo docente</span>
      </div>
      <div class="sm-tabs" role="tablist" aria-label="Secciones de Sistema y mantenimiento">
        ${tabs.map(t => `<button type="button" role="tab" class="sm-tab ${pcState.activeTab === t.id ? 'active' : ''}" aria-selected="${pcState.activeTab === t.id ? 'true' : 'false'}" data-sm-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
      ${tabBody}`;

    root.querySelectorAll('[data-sm-tab]').forEach(btn => {
      btn.onclick = () => {
        pcState.activeTab = btn.dataset.smTab || 'rendimiento';
        if (pcState.activeTab === 'estado' && !pcState.storageCheckedAt) refreshBrowserStorageEstimate();
        if (pcState.activeTab === 'versiones' && !pcState.browserSwVersion) detectBrowserCacheVersion_();
        renderPanel();
      };
    });

    if (pcState.activeTab === 'rendimiento') {
      root.querySelector('#pcStartBtn').onclick = startDiagnosis;
      root.querySelector('#pcPauseBtn').onclick = pauseDiagnosis;
      root.querySelector('#pcResumeBtn').onclick = resumeDiagnosis;
      root.querySelector('#pcStopBtn').onclick = stopDiagnosis;
      root.querySelector('#pcExportBtn').onclick = exportReportJson;
      root.querySelector('#pcClearBtn').onclick = clearMeasurements;
      root.querySelector('#pcRecToggleBtn').onclick = () => setAutoRecovery(!pcState.autoRecovery);
      root.querySelector('#pcOptToggleBtn').onclick = () => setAutoOpt(!pcState.autoOpt);
    } else if (pcState.activeTab === 'versiones') {
      if (!pcState.browserSwVersion) detectBrowserCacheVersion_();
    } else if (pcState.activeTab === 'estado') {
      const refBtn = root.querySelector('#smRefreshStateBtn');
      if (refBtn) refBtn.onclick = () => { refreshBrowserStorageEstimate().then(() => renderPanel()); };
      if (!pcState.storageCheckedAt) refreshBrowserStorageEstimate();
    } else if (pcState.activeTab === 'respaldos') {
      const goCycles = root.querySelector('#smGoCyclesBtn');
      if (goCycles) goCycles.onclick = () => { if (typeof showView === 'function') showView('school-cycles'); };
      const goSettings = root.querySelector('#smGoSettingsBtn');
      if (goSettings) goSettings.onclick = () => { if (typeof showView === 'function') showView('settings'); };
      const fileInp = root.querySelector('#smLocalBackupInput');
      if (fileInp) {
        fileInp.onchange = (e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = '';
          if (f && typeof window.restoreGroupBackupFromFile === 'function') window.restoreGroupBackupFromFile(f);
        };
      }
      const inspectInp = root.querySelector('#smInspectBackupInput');
      const inspectOut = root.querySelector('#smBackupInspectOutput');
      if (inspectInp) {
        inspectInp.onchange = (e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = '';
          if (f && typeof window.inspectGroupBackupReadOnlyFile === 'function') window.inspectGroupBackupReadOnlyFile(f, inspectOut);
        };
      }
    }
  }

  function openPerfCenter(tabId) {
    if (!syncSessionBoundary()) return false;
    if (tabId && ['rendimiento', 'versiones', 'estado', 'respaldos'].includes(tabId)) {
      pcState.activeTab = tabId;
    }
    if (typeof showView === 'function') showView('perf-center');
    renderPanel();
    return true;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (ev) => {
      const nav = ev.target && ev.target.closest ? ev.target.closest('[data-view="perf-center"]') : null;
      if (nav) setTimeout(renderPanel, 20);
    });
    const initViewObserver = () => {
      const sec = document.getElementById('perf-center');
      if (!sec) return;
      if (sec.classList.contains('active')) renderPanel();
      if (typeof MutationObserver === 'function') {
        new MutationObserver(() => {
          if (sec.classList.contains('active')) renderPanel();
        }).observe(sec, { attributes: true, attributeFilter: ['class'] });
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initViewObserver);
    } else {
      initViewObserver();
    }
  }

  window.actions = window.actions || {};
  window.actions['open-perf-center'] = () => openPerfCenter();
  window.actions['open-backups-center'] = () => openPerfCenter('respaldos');
  window.CarpetaPerfCenter = {
    measureJ,
    countJ,
    optJ: () => pcState.autoOpt && hasValidTeacherSession(),
    beginVisit,
    beginVisitRpc,
    endVisitRpc,
    markVisitCacheHit,
    setSettleWindowMs: (ms) => { pcState.settleWindowMs = Math.max(0, Number(ms) || 0); },
    recordAuthDuration,
    recordBootstrapDuration,
    KNOWN_MODULES,
    VERSION_SNAPSHOT,
    VERSION_HISTORY_ENTRIES,
    start: startDiagnosis,
    pause: pauseDiagnosis,
    resume: resumeDiagnosis,
    stop: stopDiagnosis,
    clear: clearMeasurements,
    setAutoRecovery,
    setAutoOpt,
    exportReport: exportReportJson,
    getReport: buildReport,
    getTrafficLight,
    open: openPerfCenter
  };
})();
