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
    // 14/12/2026 · SEQ Quintana Roo · Suspensiones y ajustes estatales faltantes.
    suspensions: [
      ...['2026-11-02','2027-01-06','2027-02-08','2027-02-09','2027-05-14']
        .map(date => ({date, reason:date < '2027-02' ? 'Suspensión oficial' : 'Ajuste estatal'})),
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

  function parseServerEvents(events) {
    const vacations = [], suspensions = [], cte = [];
    if (!Array.isArray(events)) return { vacations, suspensions, cte };
    for (const ev of events) {
      if (!ev || ev.effect !== 'off' || !isValidIsoDate(ev.start) || !isValidIsoDate(ev.end)) continue;
      const label = String(ev.label || 'Suspensión').trim();
      if (/vacaci/i.test(label) || ev.start !== ev.end) {
        vacations.push({ name: label, start: ev.start, end: ev.end });
      } else if (/cte|consejo\s+t[eé]cnico/i.test(label)) {
        if (!cte.includes(ev.start)) cte.push(ev.start);
      } else {
        suspensions.push({ date: ev.start, reason: label });
      }
    }
    return { vacations, suspensions, cte };
  }

  function setActiveCycleContext(meta) {
    if (meta === null) {
      currentConfig = {
        cycle: '',
        entity: '',
        officialDays: 0,
        timeZone: 'America/Cancun',
        cycleStart: '',
        cycleEnd: '',
        noActiveCycle: true,
        calendarPending: true,
        trimesters: {
          1: { name: 'Primer Trimestre', start: '', end: '' },
          2: { name: 'Segundo Trimestre', start: '', end: '' },
          3: { name: 'Tercer Trimestre', start: '', end: '' }
        },
        vacations: [],
        suspensions: [],
        cte: [],
        history: []
      };
      renderCalendarSettingsUI();
      return;
    }
    if (meta === undefined || (meta.cycle === DEFAULT_CALENDAR_2026_2027.cycle && !meta.calendarPending)) {
      currentConfig = JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027));
      currentConfig.noActiveCycle = false;
      currentConfig.calendarPending = false;
      renderCalendarSettingsUI();
      return;
    }
    const cal = meta.calendar && typeof meta.calendar === 'object' ? meta.calendar : {};
    const start = String(cal.start || meta.start || '').trim();
    const end = String(cal.end || meta.end || '').trim();
    const pending = Boolean(meta.calendarPending) || !isValidIsoDate(start) || !isValidIsoDate(end);
    const termNames = ['Primer Trimestre', 'Segundo Trimestre', 'Tercer Trimestre'];
    let trimesters = {
      1: { name: termNames[0], start: '', end: '' },
      2: { name: termNames[1], start: '', end: '' },
      3: { name: termNames[2], start: '', end: '' }
    };
    let parsedEvents = { vacations: [], suspensions: [], cte: [] };
    if (!pending) {
      if (Array.isArray(cal.terms) && cal.terms.length === 3) {
        [0, 1, 2].forEach(idx => {
          const t = cal.terms[idx] || {};
          trimesters[idx + 1] = {
            name: termNames[idx],
            start: String(t.start || ''),
            end: String(t.end || ''),
            captureStart: String(t.captureStart || ''),
            captureEnd: String(t.captureEnd || ''),
            resultsStart: String(t.resultsStart || ''),
            resultsEnd: String(t.resultsEnd || ''),
            commStart: String(t.commStart || ''),
            commEnd: String(t.commEnd || ''),
            delivery: String(t.delivery || '')
          };
        });
      } else if (meta.trimesters && typeof meta.trimesters === 'object') {
        trimesters = JSON.parse(JSON.stringify(meta.trimesters));
      }
      if (Array.isArray(cal.events)) {
        parsedEvents = parseServerEvents(cal.events);
      } else {
        parsedEvents = {
          vacations: Array.isArray(meta.vacations) ? meta.vacations : [],
          suspensions: Array.isArray(meta.suspensions) ? meta.suspensions : [],
          cte: Array.isArray(meta.cte) ? meta.cte : []
        };
      }
    }
    const nextCfg = {
      cycle: String(meta.cycle || ''),
      entity: String(meta.entity || 'Quintana Roo'),
      officialDays: 0,
      timeZone: String(meta.timeZone || 'America/Cancun'),
      cycleStart: pending ? '' : start,
      cycleEnd: pending ? '' : end,
      noActiveCycle: false,
      calendarPending: pending,
      trimesters: trimesters,
      vacations: parsedEvents.vacations,
      suspensions: parsedEvents.suspensions,
      cte: parsedEvents.cte,
      history: []
    };
    if (!pending) {
      const targetNum = Number(cal.target || meta.officialDays || 0);
      nextCfg.officialDays = targetNum > 0 ? targetNum : schoolDays(nextCfg).reduce((a, b) => a + b, 0);
    }
    currentConfig = nextCfg;
    renderCalendarSettingsUI();
  }

  function isCalendarPending() {
    return Boolean(currentConfig && currentConfig.calendarPending);
  }

  function hasNoActiveCycle() {
    return Boolean(currentConfig && currentConfig.noActiveCycle);
  }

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
    if (!errors.length && (t1.start !== cfg.cycleStart || t3.end !== cfg.cycleEnd ||
        Date.parse(t2.start)-Date.parse(t1.end)!==86400000 || Date.parse(t3.start)-Date.parse(t2.end)!==86400000))
      errors.push('Revisa los días sin trimestre. Los tres periodos deben cubrir el ciclo completo.');
    return { ok: errors.length === 0, errors };
  }

  function getTrimesterForDate(iso) {
    if (currentConfig.calendarPending || currentConfig.noActiveCycle || !isValidIsoDate(iso)) return 0;
    for (const n of [1, 2, 3]) {
      const t = currentConfig.trimesters[n];
      if (t && t.start && t.end && iso >= t.start && iso <= t.end) return n;
    }
    return 0;
  }

  /** 14/12/2026 · Contar días de referencia sin duplicar fines de semana ni suspensiones. */
  function schoolDays(cfg) {
    if (!cfg || cfg.calendarPending || cfg.noActiveCycle || !isValidIsoDate(cfg.cycleStart) || !isValidIsoDate(cfg.cycleEnd)) {
      return [0, 0, 0];
    }
    const counts=[0,0,0,0];
    for(let d=Date.parse(cfg.cycleStart);d<=Date.parse(cfg.cycleEnd);d+=86400000){
      const dt=new Date(d), iso=dt.toISOString().slice(0,10);
      if(dt.getUTCDay()%6===0 || (cfg.cte||[]).includes(iso) || (cfg.suspensions||[]).some(x=>x.date===iso)
          || (cfg.vacations||[]).some(x=>x.start<=iso && iso<=x.end)) continue;
      const n=[1,2,3].find(i=>cfg.trimesters[i]&&cfg.trimesters[i].start<=iso && iso<=cfg.trimesters[i].end);
      if(n)counts[n]++;
    }
    return counts.slice(1);
  }
  /** 14/12/2026 · Abrir el calendario del docente sin sustituir borradores de evaluación. */
  function renderCalendarSettingsUI() {
    if (typeof document === 'undefined') return;
    const root = document.getElementById('calendarSettingsRoot');
    if (!root) return;
    const cfg = currentConfig;
    if (cfg.noActiveCycle) {
      root.innerHTML = `
      <div class="panel" style="margin-top:16px;">
        <h2 style="margin-top:0;">📅 Sin ciclo escolar activo</h2>
        <p class="muted">El ciclo anterior fue archivado y aún no se ha iniciado el nuevo ciclo escolar. No se muestran fechas del ciclo anterior.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button type="button" class="btn primary" onclick="window.showView?.('school-cycles')">Ir a Gestión de ciclos escolares</button>
        </div>
      </div>`;
      return;
    }
    if (cfg.calendarPending) {
      root.innerHTML = `
      <div class="panel" style="margin-top:16px;">
        <h2 style="margin-top:0;">📅 Calendario Escolar (${cfg.cycle}) — Calendario pendiente</h2>
        <p class="muted">Este ciclo aún no tiene calendario oficial cargado. No se copian fechas del ciclo anterior.</p>
        <p>Las operaciones que no dependen del calendario (alumnos, expedientes, proyectos, directorio y pagos) siguen habilitadas; las asistencias, evaluaciones trimestrales y reportes fechados se activarán al cargar el calendario.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button type="button" class="btn primary" onclick="window.showView?.('school-cycles')">Agregar calendario después</button>
        </div>
      </div>`;
      return;
    }
    const counts=schoolDays(cfg);
    root.innerHTML = `
      <div class="panel" style="margin-top:16px;">
        <h2 style="margin-top:0;">📅 Calendario Escolar y Periodos de Evaluación (${cfg.cycle})</h2>
        <p class="muted">Entidad: ${cfg.entity} · Días lectivos de referencia: ${counts.reduce((a,b)=>a+b,0)} · T1, T2 y T3: ${counts.join(" / ")} · Zona horaria: ${cfg.timeZone}</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:12px 0;">
          <div><label>Inicio Ciclo<input type="date" readonly id="calCycleStart" class="input" value="${cfg.cycleStart}"></label></div>
          <div><label>Fin Ciclo<input type="date" readonly id="calCycleEnd" class="input" value="${cfg.cycleEnd}"></label></div>
          <div><label>T1 Inicio<input type="date" id="calT1Start" class="input" value="${cfg.trimesters[1].start}"></label></div>
          <div><label>T1 Fin<input type="date" id="calT1End" class="input" value="${cfg.trimesters[1].end}"></label></div>
          <div><label>T2 Inicio<input type="date" id="calT2Start" class="input" value="${cfg.trimesters[2].start}"></label></div>
          <div><label>T2 Fin<input type="date" id="calT2End" class="input" value="${cfg.trimesters[2].end}"></label></div>
          <div><label>T3 Inicio<input type="date" id="calT3Start" class="input" value="${cfg.trimesters[3].start}"></label></div>
          <div><label>T3 Fin<input type="date" id="calT3End" class="input" value="${cfg.trimesters[3].end}"></label></div>
        </div>
        <details><summary>Fechas de referencia SEQ y días sin clase</summary>
          ${Object.values(cfg.trimesters).map(t=>`<p>${t.name} · Captura desde ${t.captureStart} · Registro ${t.resultsStart} a ${t.resultsEnd} · Comunicación ${t.commStart} a ${t.commEnd}</p>`).join('')}
          <p>Vacaciones · ${cfg.vacations.map(x=>x.start+' a '+x.end).join(' / ')}</p>
          <p>CTE · ${cfg.cte.join(' · ')}</p><p>Suspensiones fuera de vacaciones · ${cfg.suspensions.map(x=>x.date).sort().join(' · ')}</p>
        </details>
        <p>El ciclo es fijo en esta revisión. Carga tus periodos antes de editar. Para aplicarlos, revisa el borrador en Evaluaciones → Criterios y periodos, guarda y sincroniza allí.</p>
        <button type="button" id="calRead" class="btn">Cargar periodos de Evaluaciones</button>
        <div role="status" id="calValidationMsg"  style="margin:8px 0;font-size:13px;"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="calSaveBtn" class="btn primary">Preparar borrador en Evaluaciones</button>
          <button type="button" id="calResetBtn" class="btn">Ver fechas originales</button>
        </div>
      </div>`;

    const msg=root.querySelector('#calValidationMsg');
    const prepare=root.querySelector('#calSaveBtn');
    prepare.disabled=true;
    let base='';
    root.querySelector('#calRead').onclick=async()=>{
      prepare.disabled=true;
      msg.textContent='Consultando periodos…';
      try {
        const source=await window.readCalendarPeriodsJ();
        base=JSON.stringify(source);
        for(const i of [1,2,3]){
          root.querySelector('#calT'+i+'Start').value=source[i].inicio;
          root.querySelector('#calT'+i+'End').value=source[i].fin;
        }
        prepare.disabled=false;
        msg.textContent='Periodos cargados. Revisa los límites antes de preparar cambios.';
      } catch(_){msg.textContent='No fue posible cargar los periodos. Revisa la conexión y los borradores pendientes en Evaluaciones.';}
    };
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
      const totals=schoolDays(draft);
      if(!base || !window.confirm('Días de referencia por trimestre: '+totals.join(' / ')+'. Cambiar fechas puede modificar los cálculos. ¿Preparar un borrador sin enviar datos a Google?')) return false;
      try {
        window.prepareCalendarPeriodsJ(draft,base);
        currentConfig=draft;
        prepare.disabled=true;
        msgEl.style.color='#166534';
        msgEl.textContent='Borrador local. Revisa, guarda y sincroniza desde Criterios y periodos.';
      } catch(_){msgEl.textContent='No se aplicó el cambio. Revisa el estado de los periodos, el almacenamiento y los borradores existentes.';}
    };
    root.querySelector('#calResetBtn').onclick=()=>{
      for(const i of [1,2,3]){
        root.querySelector('#calT'+i+'Start').value=DEFAULT_CALENDAR_2026_2027.trimesters[i].start;
        root.querySelector('#calT'+i+'End').value=DEFAULT_CALENDAR_2026_2027.trimesters[i].end;
      }
      msg.textContent='Solo vista previa. Ningún registro modificado.';
    };
  }
  if(typeof document!=='undefined'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderCalendarSettingsUI);
    else renderCalendarSettingsUI();
    for(const event of ['carpeta-session-ended','carpeta-session-changed'])window.addEventListener(event,()=>{
      currentConfig=JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027));renderCalendarSettingsUI();
    });
  }

  window.CarpetaCalendarConfig = {
    schoolDays,
    getDefaults: () => JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027)),
    getConfig: () => JSON.parse(JSON.stringify(currentConfig)),
    setActiveCycleContext,
    isCalendarPending,
    hasNoActiveCycle,
    validate: validateCalendarConfig,
    getTrimesterForDate,
    isValidIsoDate,
    renderUI: renderCalendarSettingsUI
  };
})();
