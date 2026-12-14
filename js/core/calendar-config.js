/**
 * ============================================================================
 * ARCHIVO: js/core/calendar-config.js
 * MÓDULO: Calendario Escolar Centralizado y Periodos de Evaluación (Bloque 9.2.J)
 * PROPÓSITO:
 *   Fuente centralizada del calendario escolar 2026-2027 (Quintana Roo, 185 días,
 *   America/Cancun), periodos trimestrales configurables, fechas de captura/entrega
 *   y panel administrativo en Administración -> Configuración.
 * FECHA DE CREACIÓN: 14/12/2026
 * DEPENDENCIAS: state, showView, toast (opcionales).
 * ============================================================================
 */
(function () {
  'use strict';

  const DEFAULT_CALENDAR_2026_2027 = {
    cycle: '2026-2027',
    entity: 'Quintana Roo',
    officialDays: 185,
    timeZone: 'America/Cancun',
    cycleStart: '2026-08-31',
    cycleEnd: '2027-07-09',
    trimesters: {
      1: {
        name: 'Primer Trimestre',
        start: '2026-08-31',
        end: '2026-11-30',
        captureStart: '2026-11-20',
        resultsStart: '2026-11-23',
        resultsEnd: '2026-11-24',
        commStart: '2026-11-25',
        commEnd: '2026-11-26'
      },
      2: {
        name: 'Segundo Trimestre',
        start: '2026-12-01',
        end: '2027-03-31',
        captureStart: '2027-03-12',
        resultsStart: '2027-03-16',
        resultsEnd: '2027-03-17',
        commStart: '2027-03-18',
        commEnd: '2027-03-19'
      },
      3: {
        name: 'Tercer Trimestre',
        start: '2027-04-01',
        end: '2027-07-09',
        captureStart: '2027-07-02',
        resultsStart: '2027-07-05',
        resultsEnd: '2027-07-06',
        commStart: '2027-07-07',
        commEnd: '2027-07-08'
      }
    },
    vacations: [
      { name: 'Vacaciones de Invierno', start: '2026-12-21', end: '2027-01-05' },
      { name: 'Vacaciones de Semana Santa', start: '2027-03-22', end: '2027-04-02' }
    ],
    suspensions: [
      { date: '2026-09-16', reason: 'Independencia de México' },
      { date: '2026-11-16', reason: 'Revolución Mexicana' },
      { date: '2027-02-01', reason: 'Constitución Mexicana' },
      { date: '2027-03-15', reason: 'Natalicio de Benito Juárez' },
      { date: '2027-05-05', reason: 'Batalla de Puebla' }
    ],
    cte: [
      '2026-09-25', '2026-10-30', '2026-11-27', '2027-01-29',
      '2027-02-26', '2027-04-30', '2027-05-28', '2027-06-25'
    ],
    history: []
  };

  let currentConfig = JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027));

  function isValidIsoDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    if (!m) return false;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === mo && dt.getUTCDate() === d;
  }

  function validateCalendarConfig(cfg) {
    const errors = [];
    if (!isValidIsoDate(cfg.cycleStart) || !isValidIsoDate(cfg.cycleEnd) || cfg.cycleStart > cfg.cycleEnd) {
      errors.push('Las fechas de inicio y fin del ciclo escolar son inválidas.');
    }
    const t1 = cfg.trimesters[1], t2 = cfg.trimesters[2], t3 = cfg.trimesters[3];
    [1, 2, 3].forEach(n => {
      const t = cfg.trimesters[n];
      if (!isValidIsoDate(t.start) || !isValidIsoDate(t.end) || t.start > t.end) {
        errors.push(`Trimestre ${n}: rango de fechas inválido.`);
      }
      if (t.start < cfg.cycleStart || t.end > cfg.cycleEnd) {
        errors.push(`Trimestre ${n}: debe estar dentro del ciclo escolar.`);
      }
    });
    if (t1.end >= t2.start || t2.end >= t3.start) {
      errors.push('Los trimestres no deben superponerse.');
    }
    return { ok: errors.length === 0, errors };
  }

  function getTrimesterForDate(iso) {
    if (!isValidIsoDate(iso)) return 0;
    for (const n of [1, 2, 3]) {
      const t = currentConfig.trimesters[n];
      if (iso >= t.start && iso <= t.end) return n;
    }
    return 0;
  }

  function renderCalendarSettingsUI() {
    const root = document.getElementById('calendarSettingsRoot');
    if (!root) return;
    const cfg = currentConfig;
    root.innerHTML = `
      <div class="panel" style="margin-top:16px;">
        <h2 style="margin-top:0;">📅 Calendario Escolar y Periodos de Evaluación (${cfg.cycle})</h2>
        <p class="muted">Entidad: ${cfg.entity} · Días oficiales: ${cfg.officialDays} · Zona horaria: ${cfg.timeZone}</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:12px 0;">
          <div><label>Inicio Ciclo<input type="date" id="calCycleStart" class="input" value="${cfg.cycleStart}"></label></div>
          <div><label>Fin Ciclo<input type="date" id="calCycleEnd" class="input" value="${cfg.cycleEnd}"></label></div>
          <div><label>T1 Inicio<input type="date" id="calT1Start" class="input" value="${cfg.trimesters[1].start}"></label></div>
          <div><label>T1 Fin<input type="date" id="calT1End" class="input" value="${cfg.trimesters[1].end}"></label></div>
          <div><label>T2 Inicio<input type="date" id="calT2Start" class="input" value="${cfg.trimesters[2].start}"></label></div>
          <div><label>T2 Fin<input type="date" id="calT2End" class="input" value="${cfg.trimesters[2].end}"></label></div>
          <div><label>T3 Inicio<input type="date" id="calT3Start" class="input" value="${cfg.trimesters[3].start}"></label></div>
          <div><label>T3 Fin<input type="date" id="calT3End" class="input" value="${cfg.trimesters[3].end}"></label></div>
        </div>
        <div id="calValidationMsg" style="margin:8px 0;font-size:13px;"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="calSaveBtn" class="btn primary">Guardar cambios</button>
          <button type="button" id="calResetBtn" class="btn">Restablecer 2026-2027</button>
        </div>
      </div>`;

    root.querySelector('#calSaveBtn').onclick = () => {
      const draft = JSON.parse(JSON.stringify(currentConfig));
      draft.cycleStart = root.querySelector('#calCycleStart').value;
      draft.cycleEnd = root.querySelector('#calCycleEnd').value;
      draft.trimesters[1].start = root.querySelector('#calT1Start').value;
      draft.trimesters[1].end = root.querySelector('#calT1End').value;
      draft.trimesters[2].start = root.querySelector('#calT2Start').value;
      draft.trimesters[2].end = root.querySelector('#calT2End').value;
      draft.trimesters[3].start = root.querySelector('#calT3Start').value;
      draft.trimesters[3].end = root.querySelector('#calT3End').value;
      const v = validateCalendarConfig(draft);
      const msgEl = root.querySelector('#calValidationMsg');
      if (!v.ok) {
        msgEl.style.color = '#dc2626';
        msgEl.textContent = v.errors.join(' | ');
        return false;
      }
      draft.history.unshift({ at: new Date().toISOString(), action: 'actualizacion_manual' });
      currentConfig = draft;
      msgEl.style.color = '#16a34a';
      msgEl.textContent = '✓ Configuración guardada en memoria del ciclo.';
      return true;
    };

    root.querySelector('#calResetBtn').onclick = () => {
      currentConfig = JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027));
      renderCalendarSettingsUI();
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', renderCalendarSettingsUI);
    } else {
      renderCalendarSettingsUI();
    }
  }

  window.CarpetaCalendarConfig = {
    getDefaults: () => JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027)),
    getConfig: () => JSON.parse(JSON.stringify(currentConfig)),
    validate: validateCalendarConfig,
    getTrimesterForDate,
    isValidIsoDate,
    renderUI: renderCalendarSettingsUI
  };
})();
