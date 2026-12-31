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
        <h2 style="margin-top:0;">Sin ciclo escolar activo</h2>
        <p class="muted">El ciclo anterior fue archivado y aún no se ha iniciado el nuevo ciclo escolar. No se muestran fechas del ciclo anterior.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button type="button" class="btn primary" onclick="window.showView?.('school-cycles')">Ir a Gestión de ciclos escolares</button>
        </div>
      </div>${renderTeacherIdentityCardHtml()}${renderLogoSettingsCardHtml()}`;
      bindTeacherIdentityCard(root);
      bindLogoSettingsCard(root);
      return;
    }
    if (cfg.calendarPending) {
      root.innerHTML = `
      <div class="panel" style="margin-top:16px;">
        <h2 style="margin-top:0;">Calendario Escolar (${cfg.cycle}) — Calendario pendiente</h2>
        <p class="muted">Este ciclo aún no tiene calendario oficial cargado. No se copian fechas del ciclo anterior.</p>
        <p>Las operaciones que no dependen del calendario (alumnos, expedientes, proyectos, directorio y pagos) siguen habilitadas; las asistencias, evaluaciones trimestrales y reportes fechados se activarán al cargar el calendario.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button type="button" class="btn primary" onclick="window.showView?.('school-cycles')">Agregar calendario después</button>
        </div>
      </div>${renderTeacherIdentityCardHtml()}${renderLogoSettingsCardHtml()}`;
      bindTeacherIdentityCard(root);
      bindLogoSettingsCard(root);
      return;
    }
    const counts=schoolDays(cfg);
    root.innerHTML = `
      <div class="panel" style="margin-top:16px;">
        <h2 style="margin-top:0;">Calendario Escolar y Periodos de Evaluación (${cfg.cycle})</h2>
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
      </div>${renderTeacherIdentityCardHtml()}${renderLogoSettingsCardHtml()}`;
    bindTeacherIdentityCard(root);
    bindLogoSettingsCard(root);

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
  // ============================================================================
  // BLOQUE A (29/12/2026) · CONTROLADOR CENTRALIZADO DE LOGOTIPO ESCOLAR OPCIONAL
  // Almacenamiento privado en Google Drive. Sin logotipo -> en blanco sin marcos.
  // ============================================================================
  const LOGO_MAX_BYTES = 512000; // 500 KB
  const LOGO_ALLOWED_MIMES = ['image/png', 'image/jpeg', 'image/webp'];
  let logoState = {
    loaded: false,
    confirmedByServer: false,
    hasLogo: false,
    explicitNone: false,
    fileId: '',
    mimeType: '',
    fileName: '',
    bytes: 0,
    dataUrl: '',
    busy: false,
    statusMsg: '',
    statusError: false,
    serverSupported: true
  };

  function escLogoAttr(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatLogoBytes(n) {
    const num = Number(n || 0);
    if (!num) return '';
    return num >= 1024 ? (num / 1024).toFixed(1) + ' KB' : num + ' B';
  }

  function validateAndReadLogoFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('Selecciona una imagen PNG, JPG o WebP.'));
      const mime = String(file.type || '').toLowerCase();
      if (!LOGO_ALLOWED_MIMES.includes(mime)) {
        return reject(new Error('Formato no permitido. Usa únicamente PNG, JPG o WebP.'));
      }
      if (!file.size || file.size > LOGO_MAX_BYTES) {
        return reject(new Error('La imagen supera el límite de 500 KB. Reduce su tamaño e intenta de nuevo.'));
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!/^data:image\/(?:png|jpeg|webp);base64,/i.test(dataUrl)) {
          return reject(new Error('No se pudo leer la imagen seleccionada.'));
        }
        resolve({
          dataUrl,
          mimeType: mime,
          fileName: String(file.name || 'logotipo').slice(0, 120),
          bytes: file.size
        });
      };
      reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
      reader.readAsDataURL(file);
    });
  }

  function applySchoolLogoToDom() {
    if (typeof document === 'undefined') return;
    // 1. Barra superior docente: mostrar SOLO si hay logotipo; si no, eliminar sin dejar marco.
    const topbar = document.querySelector('.topbar');
    if (topbar) {
      const existing = document.getElementById('teacherTopbarSchoolLogo');
      if (logoState.hasLogo && logoState.dataUrl) {
        let img = existing;
        if (!img) {
          img = document.createElement('img');
          img.id = 'teacherTopbarSchoolLogo';
          img.className = 'school-logo-topbar';
          img.alt = 'Logotipo de la escuela';
          img.setAttribute('data-school-logo', '1');
          const contextEl = topbar.querySelector('.current-page-context');
          if (contextEl) topbar.insertBefore(img, contextEl);
          else topbar.prepend(img);
        }
        img.src = logoState.dataUrl;
        img.hidden = false;
        img.style.display = '';
      } else if (existing) {
        existing.remove();
      }
    }

    // 2. Portal Familiar, acceso docente/familiar e inscripción: actualizar o dejar en blanco sin marcos.
    const imgs = document.querySelectorAll('img[src*="school-logo"], img[data-school-logo="1"]');
    imgs.forEach(img => {
      if (img.id === 'teacherTopbarSchoolLogo') return;
      if (logoState.hasLogo && logoState.dataUrl) {
        img.setAttribute('data-school-logo', '1');
        img.src = logoState.dataUrl;
        img.hidden = false;
        img.style.display = '';
      } else if (logoState.confirmedByServer) {
        img.setAttribute('data-school-logo', '1');
        img.hidden = true;
        img.style.display = 'none';
      }
    });

    try {
      window.dispatchEvent(new CustomEvent('carpeta-school-logo-changed', { detail: getLogoState() }));
    } catch (_) {}
  }

  function getLogoState() {
    return Object.assign({}, logoState);
  }

  function getLogoSrc(legacyFallbackSrc) {
    if (logoState.hasLogo && logoState.dataUrl) return logoState.dataUrl;
    if (logoState.confirmedByServer) return '';
    return legacyFallbackSrc || '';
  }

  function getPrintLogoImgHtml(opts) {
    const o = opts || {};
    const src = getLogoSrc(o.legacyFallbackSrc || '');
    if (!src) return '';
    const alt = escLogoAttr(o.alt || 'Logotipo de la escuela');
    const cls = o.className ? ' class="' + escLogoAttr(o.className) + '"' : '';
    const width = o.width ? ' width="' + escLogoAttr(o.width) + '"' : '';
    const height = o.height ? ' height="' + escLogoAttr(o.height) + '"' : '';
    const style = o.style ? ' style="' + escLogoAttr(o.style) + '"' : ' style="max-height:48px;max-width:64px;width:auto;height:auto;object-fit:contain;display:block;border:0;"';
    return '<img src="' + escLogoAttr(src) + '" alt="' + alt + '"' + cls + width + height + style + ' onerror="this.style.display=\'none\'">';
  }

  function applyServerLogoPayload(raw) {
    const res = raw && raw.data && raw.data.ok === true ? raw.data : raw;
    if (!res || res.ok !== true) return false;
    logoState.loaded = true;
    logoState.confirmedByServer = true;
    logoState.serverSupported = true;
    logoState.hasLogo = Boolean(res.hasLogo && res.dataUrl);
    logoState.explicitNone = Boolean(res.explicitNone);
    logoState.fileId = logoState.hasLogo ? String(res.fileId || '') : '';
    logoState.mimeType = logoState.hasLogo ? String(res.mimeType || '') : '';
    logoState.fileName = logoState.hasLogo ? String(res.fileName || '') : '';
    logoState.bytes = logoState.hasLogo ? Number(res.bytes || 0) : 0;
    logoState.dataUrl = logoState.hasLogo ? String(res.dataUrl || '') : '';
    applySchoolLogoToDom();
    renderCalendarSettingsUI();
    return true;
  }

  async function loadSchoolLogoFromServer() {
    if (typeof window.server !== 'function') return getLogoState();
    const hasTeacherSession = typeof sessionToken === 'string' && sessionToken.trim().length > 0;
    if (!hasTeacherSession) return getLogoState();
    // 31/12/2026 · Etapa B · Evitar consultas repetidas a getSchoolLogo cuando la versión desplegada (ej. v51) ya informó que no la soporta.
    if (window.CarpetaSyncState?.isActionUnsupported?.('getSchoolLogo')) {
      logoState.serverSupported = false;
      logoState.loaded = true;
      return getLogoState();
    }
    try {
      const res = await window.server('getSchoolLogo');
      applyServerLogoPayload(res);
    } catch (err) {
      const msg = String((err && err.message) || '');
      if (/acción solicitada no está permitida|no está permitida|no disponible|unknown action/i.test(msg)) {
        logoState.serverSupported = false;
        logoState.loaded = true;
      }
    }
    return getLogoState();
  }

  async function uploadSchoolLogoFile(file) {
    const parsed = await validateAndReadLogoFile(file);
    if (typeof window.server !== 'function') {
      throw new Error('Conexión con Google Apps Script no disponible.');
    }
    logoState.busy = true;
    logoState.statusError = false;
    logoState.statusMsg = 'Guardando logotipo en Google Drive…';
    renderCalendarSettingsUI();
    try {
      const res = await window.server('saveSchoolLogo', {
        dataUrl: parsed.dataUrl,
        mimeType: parsed.mimeType,
        fileName: parsed.fileName
      });
      if (!applyServerLogoPayload(res) || !logoState.hasLogo) {
        throw new Error('El servidor no confirmó el guardado del logotipo.');
      }
      logoState.statusError = false;
      logoState.statusMsg = 'Logotipo guardado en Google Drive y aplicado en encabezados y reportes.';
      return getLogoState();
    } catch (err) {
      const msg = String((err && err.message) || 'No se pudo guardar el logotipo.');
      logoState.statusError = true;
      logoState.statusMsg = /no está permitida/i.test(msg)
        ? 'Actualiza el proyecto de Google Apps Script (Bloque A) para guardar el logotipo en Google Drive.'
        : msg;
      throw err;
    } finally {
      logoState.busy = false;
      renderCalendarSettingsUI();
    }
  }

  async function removeSchoolLogoFromServer() {
    if (typeof window.server !== 'function') {
      throw new Error('Conexión con Google Apps Script no disponible.');
    }
    logoState.busy = true;
    logoState.statusError = false;
    logoState.statusMsg = 'Quitando logotipo…';
    renderCalendarSettingsUI();
    try {
      const res = await window.server('removeSchoolLogo');
      if (!applyServerLogoPayload(res) || logoState.hasLogo) {
        throw new Error('El servidor no confirmó la eliminación del logotipo.');
      }
      logoState.statusError = false;
      logoState.statusMsg = 'Logotipo quitado. Los encabezados y reportes quedan en blanco, sin marcos.';
      return getLogoState();
    } catch (err) {
      const msg = String((err && err.message) || 'No se pudo quitar el logotipo.');
      logoState.statusError = true;
      logoState.statusMsg = /no está permitida/i.test(msg)
        ? 'Actualiza el proyecto de Google Apps Script (Bloque A) para gestionar el logotipo desde el servidor.'
        : msg;
      throw err;
    } finally {
      logoState.busy = false;
      renderCalendarSettingsUI();
    }
  }

  function syncFromFamilyPortalData(portalData) {
    if (portalData && portalData.schoolLogo && portalData.schoolLogo.ok === true) {
      applyServerLogoPayload(portalData.schoolLogo);
    } else {
      applySchoolLogoToDom();
    }
  }

  function resetSchoolLogoSession() {
    logoState = {
      loaded: false,
      confirmedByServer: false,
      hasLogo: false,
      explicitNone: false,
      fileId: '',
      mimeType: '',
      fileName: '',
      bytes: 0,
      dataUrl: '',
      busy: false,
      statusMsg: '',
      statusError: false,
      serverSupported: true
    };
    const topLogo = typeof document !== 'undefined' ? document.getElementById('teacherTopbarSchoolLogo') : null;
    if (topLogo) topLogo.remove();
  }

  function renderTeacherIdentityCardHtml() {
    const info = window.PortafolioIdentity?.get?.() || {
      teacherOfficial: '',
      teacherVisible: 'Docente',
      hasCustomVisible: false,
      gradeGroup: '',
      cycle: '',
      summaryLine: ''
    };
    const localVal = window.PortafolioIdentity?.readLocalVisibleName?.() || (info.hasCustomVisible ? info.teacherVisible : '');
    return `
      <div class="panel" id="teacherIdentitySettingsPanel" style="margin-top:16px;">
        <h2 style="margin-top:0;">Identidad visible del docente (Portafolio Docente)</h2>
        <p class="muted" style="margin-bottom:12px;">
          Configura cómo aparece tu nombre en la interfaz sin modificar tu nombre oficial para boletas y reportes. Esta preferencia es opcional, compatible con el servidor actual, corresponde únicamente a esta cuenta y a este navegador, y <strong>no se sincroniza automáticamente entre dispositivos</strong> ni modifica Google Sheets.
        </p>
        <div class="form-grid two" style="margin-bottom:12px;">
          <label>Nombre oficial (documentos y reportes)
            <input type="text" class="input" id="teacherOfficialReadonly" readonly value="${escLogoAttr(info.teacherOfficial || 'Sin registrar en servidor')}">
          </label>
          <label>Nombre visible en interfaz (campo opcional docenteVisible)
            <input type="text" class="input" id="teacherVisibleInput" maxlength="80" placeholder="Ej. Nombre y apellido visible" value="${escLogoAttr(localVal)}">
          </label>
        </div>
        <div class="identity-preview-strip" id="teacherIdentityPreview" style="margin-bottom:12px;padding:10px 14px;border-radius:10px;background:rgba(144,213,195,0.22);border:1px solid #90D5C3;color:#073242;font-size:13px;">
          <strong>Vista previa en barra superior:</strong> <span id="teacherIdentityPreviewText">${escLogoAttr(info.summaryLine || 'PORTAFOLIO DOCENTE')}</span>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <button type="button" id="saveTeacherVisibleBtn" class="btn primary" style="min-height:44px;">Guardar nombre visible</button>
          <button type="button" id="resetTeacherVisibleBtn" class="btn" style="min-height:44px;">Usar nombre oficial</button>
        </div>
        <p role="status" id="teacherIdentityStatus" style="margin:10px 0 0;font-size:13px;font-weight:600;"></p>
      </div>`;
  }

  function bindTeacherIdentityCard(root) {
    if (!root) return;
    const input = root.querySelector('#teacherVisibleInput');
    const saveBtn = root.querySelector('#saveTeacherVisibleBtn');
    const resetBtn = root.querySelector('#resetTeacherVisibleBtn');
    const statusEl = root.querySelector('#teacherIdentityStatus');
    const previewEl = root.querySelector('#teacherIdentityPreviewText');
    if (input && previewEl) {
      input.oninput = () => {
        const info = window.PortafolioIdentity?.get?.() || {};
        const typed = String(input.value || '').trim() || info.teacherOfficial || 'Docente';
        previewEl.textContent = [typed, info.gradeGroup, info.cycle ? ('Ciclo escolar ' + info.cycle) : ''].filter(Boolean).join(' · ');
      };
    }
    if (saveBtn && input) {
      saveBtn.onclick = () => {
        const res = window.PortafolioIdentity?.saveLocalVisibleName?.(input.value);
        if (statusEl) {
          statusEl.style.color = res && res.ok ? '#073242' : '#a32929';
          statusEl.textContent = res && res.ok
            ? (res.value ? `Nombre visible aplicado: ${res.value}. El nombre oficial permanece intacto.` : 'Se restableció el nombre oficial configurado.')
            : ((res && res.reason) || 'No se pudo actualizar el nombre visible.');
        }
        if (previewEl) {
          const info = window.PortafolioIdentity?.get?.() || {};
          previewEl.textContent = info.summaryLine || 'PORTAFOLIO DOCENTE';
        }
      };
    }
    if (resetBtn && input) {
      resetBtn.onclick = () => {
        input.value = '';
        const res = window.PortafolioIdentity?.saveLocalVisibleName?.('');
        if (statusEl) {
          statusEl.style.color = '#073242';
          statusEl.textContent = res && res.ok ? 'Se muestra nuevamente el nombre oficial configurado.' : 'No se pudo restablecer.';
        }
        if (previewEl) {
          const info = window.PortafolioIdentity?.get?.() || {};
          previewEl.textContent = info.summaryLine || 'PORTAFOLIO DOCENTE';
        }
      };
    }
  }

  function renderLogoSettingsCardHtml() {
    const has = Boolean(logoState.hasLogo && logoState.dataUrl);
    const metaInfo = has ? [logoState.fileName, formatLogoBytes(logoState.bytes)].filter(Boolean).join(' · ') : '';
    const statusHtml = logoState.statusMsg
      ? `<p role="status" id="schoolLogoSettingsStatus" style="margin:10px 0 0;font-size:13px;font-weight:600;color:${logoState.statusError ? '#a32929' : '#166534'};">${escLogoAttr(logoState.statusMsg)}</p>`
      : `<p role="status" id="schoolLogoSettingsStatus" style="margin:10px 0 0;font-size:13px;"></p>`;
    return `
      <div class="panel" id="schoolLogoSettingsPanel" style="margin-top:16px;">
        <h2 style="margin-top:0;">Logotipo de la escuela (opcional)</h2>
        <p class="muted" style="margin-bottom:12px;">
          Si tu escuela cuenta con logotipo, puedes subirlo aquí (PNG, JPG o WebP · máx. 500 KB) y se mostrará en el encabezado, Portal Familiar y reportes PDF. Si no se carga ninguno, el espacio permanece en blanco sin marcos.
        </p>
        ${has ? `<div class="school-logo-active-row" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px;">
          <img src="${escLogoAttr(logoState.dataUrl)}" alt="Logotipo de la escuela" style="max-height:56px;max-width:120px;width:auto;height:auto;object-fit:contain;display:block;border:0;">
          <div style="min-width:0;">
            <strong style="display:block;font-size:14px;">Logotipo activo en Google Drive</strong>
            ${metaInfo ? `<span class="muted" style="font-size:12px;">${escLogoAttr(metaInfo)}</span>` : ''}
          </div>
        </div>` : `<p class="muted" style="margin:0 0 12px;font-size:13px;"><strong>Sin logotipo cargado</strong> · Los encabezados y reportes se muestran en blanco, sin marcos.</p>`}
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <label class="btn ${has ? '' : 'primary'}" style="display:inline-flex;align-items:center;justify-content:center;min-height:44px;cursor:pointer;margin:0;">
            <span>${has ? 'Cambiar logotipo' : 'Subir logotipo (opcional)'}</span>
            <input type="file" id="schoolLogoSettingsInput" accept="image/png,image/jpeg,image/webp" style="display:none;" ${logoState.busy ? 'disabled' : ''}>
          </label>
          ${has ? `<button type="button" id="schoolLogoSettingsRemoveBtn" class="btn danger" style="min-height:44px;" ${logoState.busy ? 'disabled' : ''}>Quitar logotipo</button>` : ''}
        </div>
        ${statusHtml}
      </div>`;
  }

  function bindLogoSettingsCard(root) {
    if (!root) return;
    const inputEl = root.querySelector('#schoolLogoSettingsInput');
    const removeBtn = root.querySelector('#schoolLogoSettingsRemoveBtn');
    const statusEl = root.querySelector('#schoolLogoSettingsStatus');
    if (inputEl) {
      inputEl.onchange = async () => {
        const file = inputEl.files && inputEl.files[0];
        inputEl.value = '';
        if (!file) return;
        try {
          await uploadSchoolLogoFile(file);
        } catch (err) {
          if (statusEl) {
            statusEl.style.color = '#a32929';
            statusEl.textContent = (err && err.message) || 'No se pudo cargar el logotipo.';
          }
        }
      };
    }
    if (removeBtn) {
      removeBtn.onclick = async () => {
        if (!window.confirm('¿Quitar el logotipo de la escuela? Los encabezados y reportes quedarán en blanco, sin marcos.')) return;
        try {
          await removeSchoolLogoFromServer();
        } catch (err) {
          if (statusEl) {
            statusEl.style.color = '#a32929';
            statusEl.textContent = (err && err.message) || 'No se pudo quitar el logotipo.';
          }
        }
      };
    }
  }

  window.CarpetaSchoolLogo = {
    MAX_BYTES: LOGO_MAX_BYTES,
    ALLOWED_MIMES: LOGO_ALLOWED_MIMES.slice(),
    getState: getLogoState,
    hasLogo: () => Boolean(logoState.hasLogo && logoState.dataUrl),
    getDataUrl: () => (logoState.hasLogo && logoState.dataUrl) ? logoState.dataUrl : '',
    getLogoSrc,
    getPrintLogoImgHtml,
    validateAndReadFile: validateAndReadLogoFile,
    loadFromServer: loadSchoolLogoFromServer,
    uploadFile: uploadSchoolLogoFile,
    removeLogo: removeSchoolLogoFromServer,
    syncFromFamilyPortalData,
    applyServerPayload: applyServerLogoPayload,
    applyToDom: applySchoolLogoToDom,
    reset: resetSchoolLogoSession
  };

  if(typeof document!=='undefined'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderCalendarSettingsUI();applySchoolLogoToDom();});
    else {renderCalendarSettingsUI();applySchoolLogoToDom();}
    for(const event of ['carpeta-session-ended','carpeta-session-changed'])window.addEventListener(event,()=>{
      currentConfig=JSON.parse(JSON.stringify(DEFAULT_CALENDAR_2026_2027));
      resetSchoolLogoSession();
      renderCalendarSettingsUI();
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
