/**
 * ============================================================================
 * ARCHIVO: js/vistas/ciclos-escolares.js
 * MÓDULO: Gestión Multiciclo Escolar, Transición Anual y Archivo Histórico (Bloque 9.2.K)
 * PROPÓSITO:
 *   Administración de ciclos escolares (ciclo actual, próximo ciclo en borrador,
 *   asistente de 5 pasos, cierre seguro con respaldo JSON+Manifiesto y archivo
 *   histórico en solo lectura), protegido por sesión docente.
 * FECHA DE CREACIÓN: 14/12/2026
 * DEPENDENCIAS: state, CarpetaCalendarConfig, showView, sessionToken.
 * ============================================================================
 */
(function () {
  'use strict';

// 9.2.K · Validación compartida para simulación local.
function mcRoster52(current, students, d) {
  const year=Number(current.slice(0,4))+1;
  if(d.cycle!==year+'-'+(year+1)) throw Error('Revisa el ciclo escolar siguiente.');
  for(const [date,y] of [[d.start,year],[d.end,year+1]]){
    const t=Date.parse(date+'T00:00:00Z');
    if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||date.slice(0,4)!==String(y))
      throw Error('Revisa las fechas del ciclo.');
  }
  const active=students.filter(s=>s&&s.activo!==false);
  const index=new Map(active.map(s=>[String(s.id),s]));
  const ids=d.selectedStudentIds;
  if(active.some(s=>s.id==null||!String(s.id).trim())||index.size!==active.length||
    !Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!index.has(id))||
    !['new','mixed','all'].includes(d.studentMode)||
    (d.studentMode==='new'?ids.length!==0:!ids.length)||
    (d.studentMode==='all'&&ids.length!==active.length)) throw Error('Revisa los alumnos seleccionados.');
  return ids.map(id=>({id:index.get(id).id,nombre:index.get(id).nombre||index.get(id).name||'',activo:true}));
}
  const esc52=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const CYCLE_STATES = ['Borrador', 'Preparado', 'Activo', 'En proceso de cierre', 'Archivado', 'Recuperación pendiente'];

  function formatDateDDMMYYYY(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || 'Sin configurar');
  }

  const mcState = {
    activeCycle: {
      cycle: '2026-2027',
      school: '',
      cct: '',
      shift: '',
      teacher: '',
      gradeGroup: '4.º A',
      start: '2026-08-31',
      end: '2027-07-09',
      officialDays: 185,
      status: 'Activo'
    },
    nextCycleDraft: null,
    archivedCycles: [],
    selectedArchive: null,
    wizardOpen: false,
    wizardStep: 1,
    wizardData: null
  };

  function isFamilyContext() {
    try { if (typeof familySessionToken === 'string' && familySessionToken.trim()) return true; } catch (_) {}
    return Boolean(typeof window !== 'undefined' && window.__familyDemoActive);
  }

  function hasTeacherSession() {
    if (isFamilyContext()) return false;
    try { if (typeof sessionToken === 'string' && sessionToken.trim()) return true; } catch (_) {}
    try { if (typeof window !== 'undefined' && window.state && window.state.session && window.state.session.token) return true; } catch (_) {}
    return false;
  }

  function getActiveStudentsSummary() {
    const list = (typeof window !== 'undefined' && window.state && Array.isArray(window.state.students))
      ? window.state.students : [];
    const active = list.filter(s => s && s.activo !== false).length;
    return { total: list.length, active, inactive: list.length - active, list };
  }

  function suggestNextCycle(currentCycle) {
    const m = /^(\d{4})-(\d{4})$/.exec(String(currentCycle || '2026-2027'));
    if (!m) return '2027-2028';
    return `${Number(m[1]) + 1}-${Number(m[2]) + 1}`;
  }

  function buildBackupPackage(cycleObj) {
    if(!hasTeacherSession())throw Error('Sesión docente requerida');
    const students = getActiveStudentsSummary();
    const cal = (window.CarpetaCalendarConfig && window.CarpetaCalendarConfig.getConfig()) || {};
    const manifest = {
      formatVersion: 'partial-52',
      generatedAt: new Date().toISOString(),
      cycle: cycleObj.cycle,
      gradeGroup: cycleObj.gradeGroup,
      counts: {
        students: students.total,
        vacations: (cal.vacations || []).length,
        suspensions: (cal.suspensions || []).length
      },
      partial: true
    };
    const jsonBackup = {
      formatVersion: 'partial-52',
      cycle: cycleObj,
      calendar: cal,
      students: students.list.map(s => ({ id: s.id, nombre: s.nombre || s.name || '', activo: s.activo !== false })),
      manifest
    };
    return { jsonBackup, manifest };
  }

  function downloadJsonFile(filename, dataObj) {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function startWizard() {
    if (!hasTeacherSession()) return false;
    const students = getActiveStudentsSummary();
    mcState.wizardOpen = true;
    mcState.wizardStep = 1;
    mcState.wizardData = mcState.nextCycleDraft
      ? JSON.parse(JSON.stringify(mcState.nextCycleDraft))
      : {
          cycle: suggestNextCycle(mcState.activeCycle.cycle),
          school: mcState.activeCycle.school,
          shift: 'Vespertino',
          grade: '5.º',
          group: 'A',
          teacher: '',
          entity: 'Quintana Roo',
          timeZone: 'America/Cancun',
          start: '',
          end: '',
          studentMode: 'all', // 'all' | 'new' | 'mixed'
          selectedStudentIds: students.list.map(s => String(s.id)),
          keepConfig: { institutional: true, criteria: true, percentages: true, contacts: true },
          status: 'Borrador'
        };
    renderSchoolCycles();
    return true;
  }

  function renderWizardHtml() {
    const d = mcState.wizardData;
    const step = mcState.wizardStep;
    const students = getActiveStudentsSummary();
    let body = '';

    if (step === 1) {
      body = `
        <h4>Paso 1 de 5 · Información General</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
          <label>Ciclo escolar<input id="wzCycle" class="input" value="${esc52(d.cycle)}"></label>
          <label>Escuela<input id="wzSchool" class="input" value="${esc52(d.school)}"></label>
          <label>Grado<input id="wzGrade" class="input" value="${esc52(d.grade)}"></label>
          <label>Grupo<input id="wzGroup" class="input" value="${esc52(d.group)}"></label>
          <label>Zona horaria<input id="wzTz" class="input" value="${esc52(d.timeZone)}"></label>
        </div>`;
    } else if (step === 2) {
      body = `
        <h4>Paso 2 de 5 · Calendario Escolar</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
          <label>Inicio del ciclo<input type="date" id="wzStart" class="input" value="${d.start}"></label>
          <label>Fin del ciclo<input type="date" id="wzEnd" class="input" value="${d.end}"></label>
        </div>
        <p class="muted" style="margin-top:8px;">Calendario detallado pendiente. Introduce las fechas del siguiente ciclo.</p>`;
    } else if (step === 3) {
      body = `
        <h4>Paso 3 de 5 · Selección de Alumnos</h4>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
          <label><input type="radio" name="wzStuMode" value="all" ${d.studentMode === 'all' ? 'checked' : ''}> Continuar con mis alumnos (${students.active})</label>
          <label><input type="radio" name="wzStuMode" value="new" ${d.studentMode === 'new' ? 'checked' : ''}> Grupo completamente nuevo</label>
          <label><input type="radio" name="wzStuMode" value="mixed" ${d.studentMode === 'mixed' ? 'checked' : ''}> Conservar algunos e incorporar nuevos</label>
        </div>
        <div id="mcMixed"><p>Marca quiénes continúan. Las altas nuevas quedan pendientes.</p>
        ${students.list.filter(s=>s&&s.activo!==false).map(s=>`<label style="display:block"><input type="checkbox" class="mcChoice" value="${esc52(s.id)}" ${d.selectedStudentIds.includes(String(s.id))?'checked':''}> ${esc52(s.nombre||s.name||s.id)}</label>`).join('')}</div>
        <p id="mcCount" aria-live="polite"></p>`;
    } else if (step === 4) {
      body = `
        <h4>Paso 4 de 5 · Configuraciones a Conservar</h4>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <label><input type="checkbox" id="wzKeepInst" ${d.keepConfig.institutional ? 'checked' : ''}> Datos institucionales y del docente</label>
          <label><input type="checkbox" id="wzKeepCrit" ${d.keepConfig.criteria ? 'checked' : ''}> Criterios y porcentajes de evaluación</label>
          <label><input type="checkbox" id="wzKeepCont" ${d.keepConfig.contacts ? 'checked' : ''}> Contactos familiares autorizados (de alumnos que continúan)</label>
        </div>
        <p class="muted" style="margin-top:8px;">Inician limpios: asistencias, calificaciones, tareas, proyectos, pagos y borradores.</p>`;
    } else {
      body = `
        <h4>Paso 5 de 5 · Resumen y Confirmación</h4>
        <ul style="font-size:13px;line-height:1.6;">
          <li><strong>Ciclo propuesto:</strong> ${esc52(d.cycle)} (${esc52(d.grade)} ${esc52(d.group)})</li>
          <li><strong>Fechas:</strong> ${d.start} al ${d.end} (${esc52(d.timeZone)})</li>
          <li><strong>Alumnos que continúan:</strong> ${d.studentMode === 'new' ? 0 : d.selectedStudentIds.length}</li>
        </ul>`;
    }

    return `
      <div class="panel" style="margin-top:16px;border:2px solid var(--teal);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong>Asistente de Nuevo Ciclo Escolar (Paso ${step}/5)</strong>
          <button type="button" id="wzCancelBtn" class="btn">Cancelar</button>
        </div>
        ${body}
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
          ${step > 1 ? '<button type="button" id="wzPrevBtn" class="btn">Anterior</button>' : ''}
          ${step < 5 ? '<button type="button" id="wzNextBtn" class="btn primary">Siguiente</button>' : '<button type="button" id="wzSaveDraftBtn" class="btn primary">Guardar borrador</button>'}
        </div>
      </div>`;
  }

  function saveWizardStepInputs(root) {
    const d = mcState.wizardData;
    const s = mcState.wizardStep;
    if (s === 1) {
      d.cycle = root.querySelector('#wzCycle')?.value || '';
      d.school = root.querySelector('#wzSchool')?.value || '';
      d.grade = root.querySelector('#wzGrade')?.value || '';
      d.group = root.querySelector('#wzGroup')?.value || '';
      d.timeZone = root.querySelector('#wzTz')?.value || '';
    } else if (s === 2) {
      d.start = root.querySelector('#wzStart')?.value || '';
      d.end = root.querySelector('#wzEnd')?.value || '';
    } else if (s === 3) {
      const checked = root.querySelector('input[name="wzStuMode"]:checked');
      if (checked) d.studentMode = checked.value;
      d.selectedStudentIds=d.studentMode==='new'?[]:d.studentMode==='all'?
        getActiveStudentsSummary().list.filter(s=>s&&s.activo!==false).map(s=>String(s.id)):
        Array.from(root.querySelectorAll('.mcChoice:checked'),el=>el.value);
    } else if (s === 4) {
      d.keepConfig.institutional = Boolean(root.querySelector('#wzKeepInst')?.checked);
      d.keepConfig.criteria = Boolean(root.querySelector('#wzKeepCrit')?.checked);
      d.keepConfig.percentages = d.keepConfig.criteria;
      d.keepConfig.contacts = Boolean(root.querySelector('#wzKeepCont')?.checked);
    }
  }

  function renderSchoolCycles() {
    const root = document.getElementById('schoolCyclesRoot');
    if (!root) return;
    if (!hasTeacherSession()) {
      root.innerHTML = '<div class="panel"><p class="muted">Inicie sesión docente para acceder a Gestión de ciclos escolares.</p></div>';
      return;
    }

    const stu = getActiveStudentsSummary();
    const ac = mcState.activeCycle;
    const next = mcState.nextCycleDraft;

    const archiveHtml = mcState.archivedCycles.length
      ? mcState.archivedCycles.map((c, idx) => `
          <div style="padding:10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
            <div><strong>${c.cycle}</strong> · ${c.gradeGroup} · Cerrado: ${c.closedAt.slice(0, 10)}</div>
            <button type="button" class="btn mc-view-arch" data-idx="${idx}">Consultar (Solo lectura)</button>
          </div>`).join('')
      : '<p class="muted">No existen ciclos escolares archivados todavía.</p>';

    const selectedArchBanner = mcState.selectedArchive
      ? `<div class="panel" style="margin-top:12px;border-left:4px solid #d97706;background:#fffbeb;">
           <strong>Estás consultando un ciclo escolar archivado: ${mcState.selectedArchive.cycle} (${mcState.selectedArchive.gradeGroup})</strong>
           <p class="muted" style="margin:4px 0 0;">Modo solo lectura. No es posible modificar registros históricos.</p>
         </div>`
      : '';

    root.innerHTML = `
      <div class="page-head">
        <div><p class="eyebrow">ADMINISTRACIÓN</p><h1>Gestión de ciclos escolares</h1><p class="muted">Prueba local. El borrador se pierde al recargar. Cierre y archivo deshabilitados.</p></div>
      </div>
      <div class="dashboard-grid">
        <div class="panel">
          <h3>Ciclo escolar actual</h3>
          <p><strong>${ac.cycle}</strong> · ${ac.school} · ${ac.gradeGroup}</p>
          <p class="muted">${ac.start} al ${ac.end} · ${ac.officialDays} días lectivos · Alumnos: ${stu.total} (${stu.active} activos)</p>
        </div>
        <div class="panel">
          <h3>Próximo ciclo escolar</h3>
          ${next ? `<p><strong>${next.cycle}</strong> (${esc52(next.grade)} ${esc52(next.group)}) · Estado: ${next.status}</p>` : '<p class="muted">Sin borrador preparado todavía.</p>'}
          <button type="button" id="mcStartWizardBtn" class="btn primary">${next ? 'Continuar preparación' : 'Preparar nuevo ciclo'}</button>
        </div>
        <div class="panel">
          <h3>Cierre y respaldo</h3>
          <p class="muted">Solo lista y calendario. No permite restaurar el ciclo.</p>
          <button type="button" id="mcDownloadBackupBtn" class="btn">Descargar lista y calendario (JSON parcial)</button>
        </div>
        <div class="panel">
          <h3>Archivo histórico</h3>
          ${archiveHtml}
        </div>
      </div>
      ${selectedArchBanner}
      ${mcState.wizardOpen ? renderWizardHtml() : ''}`;

    root.querySelector('#mcStartWizardBtn').onclick = startWizard;
    root.querySelector('#mcDownloadBackupBtn').onclick = () => {
      const pkg = buildBackupPackage(ac);
      downloadJsonFile(`Carpeta_Academica_${ac.cycle}_Parcial.json`, pkg.jsonBackup);
    };
    root.querySelectorAll('.mc-view-arch').forEach(btn => {
      btn.onclick = () => {
        mcState.selectedArchive = mcState.archivedCycles[Number(btn.dataset.idx)] || null;
        renderSchoolCycles();
      };
    });

    if (mcState.wizardOpen) {
      root.querySelector('#wzCancelBtn').onclick = () => { mcState.wizardOpen = false; renderSchoolCycles(); };
      function validate(){
        if(!hasTeacherSession())return false;
        saveWizardStepInputs(root);
        const d=mcState.wizardData;
        try{
          if(d.cycle!==suggestNextCycle(ac.cycle)||![d.school,d.grade,d.group,d.timeZone].every(x=>x.trim()))
            throw Error('Completa los datos y revisa el ciclo.');
          if(mcState.wizardStep>=2)mcRoster52(ac.cycle,getActiveStudentsSummary().list,
            mcState.wizardStep===2?{...d,studentMode:'new',selectedStudentIds:[]}:d);
          return true;
        }catch(e){window.alert(e.message);return false;}
      }
      if(mcState.wizardStep===3){
        const refresh=()=>{
          saveWizardStepInputs(root);
          root.querySelector('#mcMixed').hidden=mcState.wizardData.studentMode!=='mixed';
          root.querySelector('#mcCount').textContent='Continúan '+mcState.wizardData.selectedStudentIds.length+' alumnos';
        };
        root.querySelectorAll('[name=wzStuMode],.mcChoice').forEach(el=>el.onchange=refresh);
        refresh();
      }
      const prev = root.querySelector('#wzPrevBtn');
      if (prev) prev.onclick = () => { saveWizardStepInputs(root); mcState.wizardStep -= 1; renderSchoolCycles(); };
      const nextBtn = root.querySelector('#wzNextBtn');
      if (nextBtn) nextBtn.onclick = () => { if(!validate())return; mcState.wizardStep += 1; renderSchoolCycles(); };
      const saveBtn = root.querySelector('#wzSaveDraftBtn');
      if (saveBtn) saveBtn.onclick = () => {
        if(!validate())return;
        mcState.wizardData.status = 'Borrador temporal';
        mcState.nextCycleDraft = JSON.parse(JSON.stringify(mcState.wizardData));
        mcState.wizardOpen = false;
        renderSchoolCycles();
      };
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (ev) => {
      const nav = ev.target && ev.target.closest ? ev.target.closest('[data-view="school-cycles"]') : null;
      if (nav) setTimeout(renderSchoolCycles, 20);
    });
    const initObs = () => {
      const sec = document.getElementById('school-cycles');
      if (!sec) return;
      if (sec.classList.contains('active')) renderSchoolCycles();
      if (typeof MutationObserver === 'function') {
        new MutationObserver(() => { if (sec.classList.contains('active')) renderSchoolCycles(); })
          .observe(sec, { attributes: true, attributeFilter: ['class'] });
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initObs);
    else initObs();
  }

  async function syncFromServer() {
    if (!hasTeacherSession() || typeof window.server !== 'function') return false;
    try {
      const resp = await window.server('getSchoolCyclesState');
      if (resp && resp.ok === true) {
        if (resp.nextCycleDraft) mcState.nextCycleDraft = resp.nextCycleDraft;
        if (Array.isArray(resp.archivedCycles)) mcState.archivedCycles = resp.archivedCycles;
        renderSchoolCycles();
        return true;
      }
    } catch (_) {}
    return false;
  }

  window.CarpetaSchoolCycles = {
    CYCLE_STATES,
    render: renderSchoolCycles,
    syncFromServer,
    startWizard,
    buildBackupPackage,
    suggestNextCycle,
    getState: () => JSON.parse(JSON.stringify(mcState))
  };
})();
