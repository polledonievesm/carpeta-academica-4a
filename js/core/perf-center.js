/**
 * ============================================================================
 * ARCHIVO: js/core/perf-center.js
 * MÓDULO: Centro de Rendimiento y Mantenimiento (Etapa 9.2.H)
 * PROPÓSITO:
 *   Infraestructura modular de diagnóstico, recuperación segura ante errores
 *   transitorios y panel visual administrativo, desactivada por defecto (0 PII).
 * FECHA DE CREACIÓN: 13/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 13/12/2026
 * DEPENDENCIAS:
 *   - js/core/state-api.js (window.server, familySessionToken)
 *   - js/core/perf-telemetry.js (window.carpetaPerf, opcional)
 * HISTORIAL:
 *   - 13/12/2026 | Creación | Centro de Rendimiento y Mantenimiento | Etapa 9.2.H.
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

  const THRESHOLDS = {
    initialLoad: { green: 4000, yellow: 10000 },
    tabSwitch: { green: 1000, yellow: 3000 }
  };

  const pcState = {
    status: 'idle', // 'idle' | 'running' | 'paused' | 'stopped'
    autoRecovery: true,
    startedAt: 0,
    rpcs: [],
    incidents: [],
    modules: {},
    cacheHits: 0,
    cacheMisses: 0,
    deduped: 0,
    recoveries: 0,
    origServer: null
  };

  function isFamilyContext() {
    return Boolean(
      (typeof window.familySessionToken === 'string' && window.familySessionToken) ||
      window.__familyDemoActive
    );
  }

  function getTrafficLight(ms, kind = 'initialLoad') {
    if (typeof ms !== 'number' || ms <= 0) return 'gris';
    const t = THRESHOLDS[kind] || THRESHOLDS.initialLoad;
    if (ms <= t.green) return 'verde';
    if (ms <= t.yellow) return 'amarillo';
    return 'rojo';
  }

  function ensureModule(name) {
    const key = String(name || 'general');
    if (!pcState.modules[key]) {
      pcState.modules[key] = { name: key, openMs: 0, renderMs: 0, rpcs: 0, errors: 0, lastAt: 0 };
    }
    return pcState.modules[key];
  }

  function recordRpc(action, durationMs, ok, recovered = false) {
    if (pcState.status !== 'running') return;
    if (pcState.rpcs.length >= MAX_EVENTS) pcState.rpcs.shift();
    pcState.rpcs.push({
      action: String(action || ''),
      durationMs: +Number(durationMs || 0).toFixed(1),
      ok: Boolean(ok),
      recovered: Boolean(recovered),
      tMs: +(performance.now() - pcState.startedAt).toFixed(1)
    });
    const mod = ensureModule(inferModuleFromAction(action));
    mod.rpcs += 1;
    if (!ok) mod.errors += 1;
    mod.openMs = Math.max(mod.openMs, +Number(durationMs || 0).toFixed(1));
    mod.lastAt = Date.now();
    if (recovered) pcState.recoveries += 1;
  }

  function inferModuleFromAction(action) {
    const a = String(action || '');
    if (a.includes('TrimesterEvaluation') || a.includes('EvaluationHistory')) return 'Evaluaciones Trimestrales';
    if (a.includes('Attendance')) return 'Asistencia';
    if (a.includes('Directory') || a.includes('Family')) return 'Directorio y Familias';
    if (a.includes('Daily')) return 'Registro Diario';
    return 'General / Bootstrap';
  }

  function isTransientError(err) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('session') || msg.includes('auth') || msg.includes('permiso') || msg.includes('valid')) return false;
    return msg.includes('timeout') || msg.includes('network') || msg.includes('fetch') || msg.includes('temporal');
  }

  function installHook() {
    if (pcState.origServer || typeof window.server !== 'function') return;
    pcState.origServer = window.server;
    window.server = async function (action, ...args) {
      const act = String(action || '');
      const t0 = performance.now();
      let attempts = 0;
      const maxAttempts = (pcState.autoRecovery && READ_ONLY_RETRY_ALLOWLIST.has(act)) ? 2 : 1;

      while (attempts < maxAttempts) {
        attempts += 1;
        try {
          const res = await pcState.origServer.apply(this, [action, ...args]);
          recordRpc(act, performance.now() - t0, true, attempts > 1);
          return res;
        } catch (err) {
          if (attempts < maxAttempts && isTransientError(err)) {
            if (pcState.incidents.length < MAX_EVENTS) {
              pcState.incidents.push({ action: act, attempt: attempts, type: 'transient_retry', tMs: +(performance.now() - pcState.startedAt).toFixed(1) });
            }
            await new Promise(r => setTimeout(r, 300 * attempts));
            continue;
          }
          recordRpc(act, performance.now() - t0, false, false);
          throw err;
        }
      }
    };
  }

  function startDiagnosis() {
    if (isFamilyContext()) return false;
    installHook();
    pcState.status = 'running';
    if (!pcState.startedAt) pcState.startedAt = performance.now();
    renderPanel();
    return true;
  }

  function pauseDiagnosis() {
    if (pcState.status === 'running') pcState.status = 'paused';
    renderPanel();
  }

  function resumeDiagnosis() {
    if (pcState.status === 'paused') pcState.status = 'running';
    renderPanel();
  }

  function stopDiagnosis() {
    pcState.status = 'stopped';
    renderPanel();
  }

  function clearMeasurements() {
    pcState.rpcs = [];
    pcState.incidents = [];
    pcState.modules = {};
    pcState.cacheHits = 0;
    pcState.cacheMisses = 0;
    pcState.deduped = 0;
    pcState.recoveries = 0;
    pcState.startedAt = pcState.status === 'running' ? performance.now() : 0;
    renderPanel();
  }

  function buildReport() {
    const totalRpcs = pcState.rpcs.length;
    const avgMs = totalRpcs ? +(pcState.rpcs.reduce((s, r) => s + r.durationMs, 0) / totalRpcs).toFixed(1) : 0;
    const errors = pcState.rpcs.filter(r => !r.ok).length;
    return {
      stage: '9.2.H',
      status: pcState.status,
      exportedAt: new Date().toISOString(),
      summary: {
        avgLoadMs: avgMs,
        totalRpcs,
        deduped: pcState.deduped,
        cacheHits: pcState.cacheHits,
        cacheMisses: pcState.cacheMisses,
        errors,
        recoveries: pcState.recoveries
      },
      modules: Object.values(pcState.modules),
      rpcs: pcState.rpcs,
      incidents: pcState.incidents
    };
  }

  function exportReportJson() {
    if (isFamilyContext()) return null;
    const report = buildReport();
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'centro_rendimiento_92h.json';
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
    dlg.style.cssText = 'max-width:860px;width:94vw;border:none;border-radius:14px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.22);font-family:inherit;';
    document.body.appendChild(dlg);
    return dlg;
  }

  function renderPanel() {
    const dlg = document.getElementById('perfCenterDialog');
    if (!dlg || !dlg.open) return;
    const r = buildReport();
    const mods = r.modules.map(m => {
      const light = getTrafficLight(m.openMs, 'initialLoad');
      const color = light === 'verde' ? '#16a34a' : light === 'amarillo' ? '#d97706' : light === 'rojo' ? '#dc2626' : '#64748b';
      return `<tr>
        <td>${m.name}</td><td>${m.openMs} ms</td><td>${m.rpcs}</td><td>${m.errors}</td>
        <td><span style="display:inline-block;padding:2px 8px;border-radius:99px;background:${color};color:#fff;font-size:11px;font-weight:700;">${light.toUpperCase()}</span></td>
      </tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center;color:#64748b;">Sin mediciones registradas (inicie diagnóstico).</td></tr>';

    dlg.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;color:#0f172a;">Centro de Rendimiento y Mantenimiento</h3>
        <button type="button" id="pcCloseBtn" style="border:none;background:#e2e8f0;border-radius:8px;padding:6px 12px;cursor:pointer;">Cerrar</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <button type="button" id="pcStartBtn" class="btn btn-primary">Iniciar</button>
        <button type="button" id="pcPauseBtn" class="btn">Pausar</button>
        <button type="button" id="pcResumeBtn" class="btn">Reanudar</button>
        <button type="button" id="pcStopBtn" class="btn">Finalizar</button>
        <button type="button" id="pcExportBtn" class="btn">Exportar JSON</button>
        <button type="button" id="pcClearBtn" class="btn">Limpiar</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:14px;font-size:13px;">
        <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Estado:</strong> ${r.status}</div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Promedio:</strong> ${r.summary.avgLoadMs} ms</div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>RPCs:</strong> ${r.summary.totalRpcs}</div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;"><strong>Errores / Recup.:</strong> ${r.summary.errors} / ${r.summary.recoveries}</div>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead><tr style="text-align:left;border-bottom:1px solid #cbd5e1;"><th>Módulo</th><th>Máx. ms</th><th>RPCs</th><th>Errores</th><th>Semáforo</th></tr></thead>
          <tbody>${mods}</tbody>
        </table>
      </div>`;
    dlg.querySelector('#pcCloseBtn').onclick = () => dlg.close();
    dlg.querySelector('#pcStartBtn').onclick = startDiagnosis;
    dlg.querySelector('#pcPauseBtn').onclick = pauseDiagnosis;
    dlg.querySelector('#pcResumeBtn').onclick = resumeDiagnosis;
    dlg.querySelector('#pcStopBtn').onclick = stopDiagnosis;
    dlg.querySelector('#pcExportBtn').onclick = exportReportJson;
    dlg.querySelector('#pcClearBtn').onclick = clearMeasurements;
  }

  function openPerfCenter() {
    if (isFamilyContext()) return false;
    const dlg = ensureDialog();
    dlg.showModal();
    renderPanel();
    return true;
  }

  window.actions = window.actions || {};
  window.actions['open-perf-center'] = openPerfCenter;
  window.CarpetaPerfCenter = {
    start: startDiagnosis,
    pause: pauseDiagnosis,
    resume: resumeDiagnosis,
    stop: stopDiagnosis,
    clear: clearMeasurements,
    exportReport: exportReportJson,
    getReport: buildReport,
    getTrafficLight,
    open: openPerfCenter
  };
})();
