/**
 * ============================================================================
 * ARCHIVO: js/core/perf-center.js
 * MÓDULO: Centro de Rendimiento y Mantenimiento (Etapa 9.2.H)
 * PROPÓSITO:
 *   Infraestructura modular de diagnóstico, recuperación automática independiente
 *   y panel visual administrativo, protegido por sesión docente (0 PII).
 * FECHA DE CREACIÓN: 13/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 13/12/2026
 * DEPENDENCIAS:
 *   - js/core/state-api.js (window.server, getSessionToken, getSessionGeneration, familySessionToken)
 *   - js/core/perf-telemetry.js (window.carpetaPerf, opcional)
 * HISTORIAL:
 *   - 13/12/2026 | Creación | Centro de Rendimiento y Mantenimiento | Etapa 9.2.H.
 *   - 13/12/2026 | Corrección integral | Aislamiento léxico familySessionToken, separación diagnóstico/recuperación/optimización, 14 módulos | Etapa 9.2.H.
 * ============================================================================
 */
(function () {
  'use strict';

  const MAX_EVENTS = 250;
  const READ_ONLY_RETRY_ALLOWLIST = new Set([
    'getBootstrapDataLite', 'getDailyActivities', 'getInitialData',
    'getMonthAttendanceGrid', 'getTrimesterAttendanceGrid',
    'getTrimesterEvaluationBundle', 'getDirectoryAdminData'
  ]);

  const KNOWN_MODULES = [
    'Inicio', 'Directorio', 'Accesos', 'Proyectos', 'Registro diario',
    'Observaciones', 'Asistencia diaria', 'Asistencia mensual',
    'Evaluaciones trimestrales', 'Calificaciones', 'Instrumentos',
    'Pagos', 'Reportes', 'Administración', 'Ciclos escolares'
  ];

  const THRESHOLDS = {
    initialLoad: { green: 4000, yellow: 10000 },
    tabSwitch: { green: 1000, yellow: 3000 }
  };

  const pcState = {
    status: 'inactivo', // 'inactivo' | 'ejecutando' | 'pausado' | 'finalizado'
    autoRecovery: true,
    autoOpt: true,
    startedAt: 0,
    sessionGen: null,
    activeModule: 'Inicio',
    rpcs: [],
    incidents: [],
    modules: {},
    comparedSummary: null,
    origServer: null
  };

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

  function syncSessionBoundary() {
    const gen = currentSessionGen();
    if (!hasValidTeacherSession() || (pcState.sessionGen !== null && pcState.sessionGen !== gen)) {
      pcState.status = 'inactivo';
      pcState.rpcs = [];
      pcState.incidents = [];
      pcState.modules = {};
      pcState.startedAt = 0;
      pcState.comparedSummary = null;
      pcState.sessionGen = hasValidTeacherSession() ? gen : null;
      const dlg = document.getElementById('perfCenterDialog');
      if (dlg && dlg.open) dlg.close();
      return false;
    }
    if (pcState.sessionGen === null) pcState.sessionGen = gen;
    return true;
  }

  function getTrafficLight(ms, kind = 'initialLoad') {
    if (typeof ms !== 'number' || ms <= 0) return 'gris';
    const t = THRESHOLDS[kind] || THRESHOLDS.initialLoad;
    if (ms <= t.green) return 'verde';
    if (ms <= t.yellow) return 'amarillo';
    return 'rojo';
  }

  function ensureModule(name) {
    const key = String(name || 'Administración');
    if (!pcState.modules[key]) {
      pcState.modules[key] = {
        name: key, openMs: null, renderMs: null,
        rpcs: 0, deduped: 0, cacheHits: null, cacheMisses: null,
        errors: 0, recoveries: 0, lastAt: 0
      };
    }
    return pcState.modules[key];
  }

  const VIEW_TO_MODULE = {
    'dashboard': 'Inicio',
    'directory': 'Directorio',
    'family-access': 'Accesos',
    'projects': 'Proyectos',
    'students':'Alumnos','drafts':'Borradores','enrollment-admin':'Inscripción',
    'student-record':'Expedientes','styles':'Estilos de aprendizaje','pda-observations':'Observaciones PDA',
    'daily':'Registro diario','attendance-reports':'Asistencia mensual',
    'daily-record': 'Registro diario',
    'observations': 'Observaciones',
    'attendance': 'Asistencia diaria',
    'attendance-monthly': 'Asistencia mensual',
    'evaluaciones-trimestrales': 'Evaluaciones trimestrales',
    'grades': 'Calificaciones',
    'instruments': 'Instrumentos',
    'payments': 'Pagos',
    'reports': 'Reportes',
    'settings': 'Administración',
    'school-cycles': 'Ciclos escolares',
    'perf-center': 'Administración'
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
    if (a.includes('MonthAttendance') || a.includes('TrimesterAttendance')) return 'Asistencia mensual';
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
    return 'Origen sin identificar';
  }

  function recordRpc(action, durationMs, ok, recovered, originModule) {
    if (pcState.status !== 'ejecutando') return;
    if (pcState.rpcs.length >= MAX_EVENTS) pcState.rpcs.shift();
    const modName = inferModuleFromAction(action, originModule);
    const dur = +Number(durationMs || 0).toFixed(1);
    pcState.rpcs.push({
      action: String(action || ''),
      originModule: modName,
      durationMs: dur,
      ok: Boolean(ok),
      recovered: Boolean(recovered),
      tMs: +(performance.now() - pcState.startedAt).toFixed(1)
    });
    const mod = ensureModule(modName);
    mod.rpcs += 1;
    if (!ok) mod.errors += 1;
    if (recovered) mod.recoveries += 1;
    // Una consulta aislada no determina el tiempo de apertura.
    mod.lastAt = Date.now();
    renderPanel();
  }

  function isTransientError(err) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('session') || msg.includes('auth') || msg.includes('permiso') || msg.includes('valid') || msg.includes('conflict')) return false;
    return msg.includes('timeout') || msg.includes('network') || msg.includes('fetch') || msg.includes('temporal');
  }

  function classifyErrorSafe(err) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('session')) return 'SESSION_ERROR';
    if (msg.includes('permiso') || msg.includes('auth')) return 'AUTH_ERROR';
    if (msg.includes('mes') || msg.includes('trimestre') || msg.includes('ciclo') || msg.includes('valid')) return 'VALIDATION_ERROR';
    if (msg.includes('timeout') || msg.includes('network') || msg.includes('fetch')) return 'NETWORK_TRANSIENT';
    return 'SERVER_ERROR';
  }

  function installHook() {
    if (pcState.origServer || typeof window.server !== 'function') return;
    pcState.origServer = window.server;
    window.server = async function (action, ...args) {
      const act = String(action || '');
      const reqGen = currentSessionGen();
      const originMod = getActiveOriginModule();
      const scopeJ=pcState.modules;
      const sharedJ=typeof inFlightServerCalls!=='undefined' && inFlightServerCalls.has(reqGen+'|'+action+'|'+JSON.stringify(args));
      if(sharedJ)return pcState.origServer.apply(this,[action,...args]);
      const t0 = performance.now();
      let attempts = 0;
      const canRetry = hasValidTeacherSession() && pcState.autoRecovery && READ_ONLY_RETRY_ALLOWLIST.has(act);
      const maxAttempts = canRetry ? 2 : 1;

      while (attempts < maxAttempts) {
        attempts += 1;
        try {
          const res = await pcState.origServer.apply(this, [action, ...args]);
          if (scopeJ===pcState.modules && reqGen === currentSessionGen() && hasValidTeacherSession()) {
            recordRpc(act, performance.now() - t0, true, attempts > 1, originMod);
          }
          return res;
        } catch (err) {
          if (reqGen === currentSessionGen() && attempts < maxAttempts && pcState.autoRecovery && isTransientError(err)) {
            if (pcState.status === 'ejecutando' && pcState.incidents.length < MAX_EVENTS) {
              pcState.incidents.push({ action: act, originModule: inferModuleFromAction(act, originMod), code: 'NETWORK_TRANSIENT', attempt: attempts, type: 'reintento_transitorio', tMs: +(performance.now() - pcState.startedAt).toFixed(1) });
            }
            await new Promise(r => setTimeout(r, 300 * attempts));
            if (reqGen !== currentSessionGen()) throw err;
            continue;
          }
          if (scopeJ===pcState.modules && reqGen === currentSessionGen() && hasValidTeacherSession()) {
            if (pcState.status === 'ejecutando' && pcState.incidents.length < MAX_EVENTS) {
              pcState.incidents.push({ action: act, originModule: inferModuleFromAction(act, originMod), code: classifyErrorSafe(err), attempt: attempts, type: 'error_registrado', tMs: +(performance.now() - pcState.startedAt).toFixed(1) });
            }
            recordRpc(act, performance.now() - t0, false, false, originMod);
          }
          throw err;
        }
      }
    };
  }

  function startDiagnosis() {
    if (!syncSessionBoundary()) return false;
    installHook();
    pcState.status = 'ejecutando';
    if (!pcState.startedAt) pcState.startedAt = performance.now();
    renderPanel();
    return true;
  }

  function pauseDiagnosis() {
    if (!syncSessionBoundary()) return false;
    ++serialJ; if (pcState.status === 'ejecutando') pcState.status = 'pausado';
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
    ++serialJ; pcState.status = 'finalizado';
    renderPanel();
    return true;
  }

  function clearMeasurements() {
    if (!syncSessionBoundary()) return false;
    pcState.rpcs = [];
    pcState.incidents = [];
    pcState.modules = {};
    pcState.comparedSummary = null;
    pcState.startedAt = pcState.status === 'ejecutando' ? performance.now() : 0;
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

  /** 14/12/2026 · Tiempos de Evaluaciones, separados de cada consulta. Ignorar vistas abandonadas. */
  let serialJ=0;
  function countJ(key,n=1){
    if(pcState.status!=='ejecutando'||!syncSessionBoundary()||!['deduped','cacheHits','cacheMisses','reusedCalculations'].includes(key))return;
    const m=ensureModule(key==='deduped'?(getActiveOriginModule()||'Origen sin identificar'):'Evaluaciones trimestrales');
    m[key]=(m[key]||0)+n;
  }
  function measureJ(kind,t,tab,start){
    if(pcState.status!=='ejecutando'||!syncSessionBoundary())return;
    const id=++serialJ, gen=currentSessionGen(), bucket=pcState.modules;
    const renderMs=+(performance.now()-start).toFixed(1);
    return ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(id!==serialJ||bucket!==pcState.modules||gen!==currentSessionGen()||pcState.status!=='ejecutando'||
         !syncSessionBoundary()||getActiveOriginModule()!=='Evaluaciones trimestrales')return;
      const m=ensureModule('Evaluaciones trimestrales');
      const elapsed=+(performance.now()-start).toFixed(1);
      if(kind==='entrada'&&ok)m.openMs=elapsed;
      m.renderMs=renderMs;
      m.samples=m.samples||[];
      if(m.samples.length>=MAX_EVENTS)m.samples.shift();
      m.samples.push({kind:['entrada','trimestre','pestaña'].includes(kind)?kind:'otra',
        trimester:[1,2,3].includes(t)?t:null,
        tab:['seguimiento','seleccion-actividades','captura-grupal','captura-individual','resumen-general','criterios'].includes(tab)?tab:null,
        elapsedMs:elapsed,renderMs,ok:!!ok});
    }));
  }
  function buildReport() {
    if (!syncSessionBoundary()) return null;
    const totalRpcs = pcState.rpcs.length;
    const avgMs = totalRpcs ? +(pcState.rpcs.reduce((s, r) => s + r.durationMs, 0) / totalRpcs).toFixed(1) : null;
    const errors = pcState.rpcs.filter(r => !r.ok).length;
    const recoveries = pcState.rpcs.filter(r => r.recovered).length;
    return {
      stage: '9.2.J', schema: 2,
      status: pcState.status,
      autoRecovery: pcState.autoRecovery,
      autoOpt: pcState.autoOpt,
      exportedAt: new Date().toISOString(),
      summary: {
        avgLoadMs: avgMs,
        totalRpcs,
        errors,
        recoveries,
        incidentsCount: pcState.incidents.length
      },
      modules: Object.values(pcState.modules),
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
    a.download = 'centro_rendimiento_92j.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return report;
  }

  function ensureDialog() {
    let dlg = document.getElementById('perfCenterDialog');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'perfCenterDialog';
    dlg.style.cssText = 'max-width:900px;width:95vw;border:none;border-radius:14px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.22);font-family:inherit;';
    document.body.appendChild(dlg);
    return dlg;
  }

  function fmtVal(v, suffix = '') {
    return (v === null || v === undefined) ? 'Sin datos disponibles' : `${v}${suffix}`;
  }

  function updateActiveBadge() {
    let badge = document.getElementById('perfCenterActiveBadge');
    if (pcState.status === 'ejecutando' && hasValidTeacherSession()) {
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'perfCenterActiveBadge';
        badge.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:9990;background:#0f172a;color:#fff;padding:6px 12px;border-radius:99px;font-size:12px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;';
        badge.textContent = '⚡ Diagnóstico activo';
        badge.onclick = () => { if (typeof showView === 'function') showView('perf-center'); openPerfCenter(); };
        document.body.appendChild(badge);
      }
      badge.style.display = 'block';
    } else if (badge) {
      badge.style.display = 'none';
    }
  }

  function renderPanel() {
    updateActiveBadge();
    const root = document.getElementById('perfCenterRoot');
    if (!root) return;
    const r = buildReport();
    if (!r) {
      root.innerHTML = '<div class="panel"><p class="muted">Inicie sesión docente para acceder al Centro de Rendimiento y Mantenimiento.</p></div>';
      return;
    }
    const detail=r.modules.find(m=>m.name==='Evaluaciones trimestrales');
    const mods = r.modules.map(m => {
      const light = getTrafficLight(m.openMs, 'initialLoad');
      const color = light === 'verde' ? '#16a34a' : light === 'amarillo' ? '#d97706' : light === 'rojo' ? '#dc2626' : '#64748b';
      return `<tr>
        <td>${m.name}</td><td>${fmtVal(m.openMs, ' ms')}</td><td>${fmtVal(m.renderMs, ' ms')}</td><td>${m.rpcs}</td><td>${m.errors}</td>
        <td><span style="display:inline-block;padding:2px 8px;border-radius:99px;background:${color};color:#fff;font-size:11px;font-weight:700;">${light.toUpperCase()}</span></td>
      </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;color:#64748b;">Sin datos disponibles (pulse Iniciar).</td></tr>';

    root.innerHTML = `
      <div class="page-head">
        <div><p class="eyebrow">ADMINISTRACIÓN</p><h1>Centro de Rendimiento y Mantenimiento</h1><p class="muted">Diagnóstico local, recuperación automática y semáforo por módulo.</p></div>
      </div>
      <div class="panel" style="margin-bottom:16px;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <button type="button" id="pcStartBtn" class="btn primary">Iniciar</button>
          <button type="button" id="pcPauseBtn" class="btn">Pausar</button>
          <button type="button" id="pcResumeBtn" class="btn">Reanudar</button>
          <button type="button" id="pcStopBtn" class="btn">Finalizar</button>
          <button type="button" id="pcExportBtn" class="btn">Exportar JSON</button>
          <button type="button" id="pcClearBtn" class="btn">Limpiar</button>
          <button type="button" id="pcRecToggleBtn" class="btn">Recuperación: ${r.autoRecovery ? 'Activa' : 'Inactiva'}</button>
          <button type="button" id="pcOptToggleBtn" class="btn">Optimización: ${r.autoOpt ? 'Activa' : 'Inactiva'}</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:14px;font-size:13px;">
          <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Diagnóstico:</strong> ${r.status}</div>
          <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Promedio:</strong> ${fmtVal(r.summary.avgLoadMs, ' ms')}</div>
          <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Consultas a Google:</strong> ${r.summary.totalRpcs}</div>
          <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Errores / Recup.:</strong> ${r.summary.errors} / ${r.summary.recoveries}</div>
        </div>
        ${detail?`<p>Evaluaciones · Meses y paquetes reutilizados: ${detail.cacheHits??'—'} · Sin caché: ${detail.cacheMisses??'—'} · Solicitudes compartidas: ${detail.deduped} · Cálculos reutilizados: ${detail.reusedCalculations||0}</p>
        <details><summary>Últimos cambios de pantalla en Evaluaciones</summary>${(detail.samples||[]).slice(-15).reverse().map(x=>`<p>T${x.trimester} · ${x.kind} · ${x.tab||''} · ${x.elapsedMs} ms ${x.ok?'':'(incompleto)'}</p>`).join('')}</details>`:''}
        <p>Preparación mide trabajo inicial. Apertura incluye las consultas de entrada de Evaluaciones. Promedio por consulta.</p>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead><tr style="text-align:left;border-bottom:1px solid #cbd5e1;"><th>Módulo</th><th>Apertura</th><th>Preparación de pantalla</th><th>Consultas a Google</th><th>Errores</th><th>Semáforo</th></tr></thead>
            <tbody>${mods}</tbody>
          </table>
        </div>
      </div>`;
    root.querySelector('#pcStartBtn').onclick = startDiagnosis;
    root.querySelector('#pcPauseBtn').onclick = pauseDiagnosis;
    root.querySelector('#pcResumeBtn').onclick = resumeDiagnosis;
    root.querySelector('#pcStopBtn').onclick = stopDiagnosis;
    root.querySelector('#pcExportBtn').onclick = exportReportJson;
    root.querySelector('#pcClearBtn').onclick = clearMeasurements;
    root.querySelector('#pcRecToggleBtn').onclick = () => setAutoRecovery(!pcState.autoRecovery);
    root.querySelector('#pcOptToggleBtn').onclick = () => setAutoOpt(!pcState.autoOpt);
  }

  function openPerfCenter() {
    if (!syncSessionBoundary()) return false;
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
  window.actions['open-perf-center'] = openPerfCenter;
  window.CarpetaPerfCenter = {
    measureJ, countJ, optJ:()=>pcState.autoOpt && hasValidTeacherSession(),
    KNOWN_MODULES,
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
