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

  const CYCLE_STATES = ['Borrador', 'Preparado', 'Activo', 'En proceso de cierre', 'Archivado', 'Recuperación pendiente'];

  const mcState = {
    activeCycle: {
      cycle: '2026-2027',
      school: 'IA Polledo',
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
    const students = getActiveStudentsSummary();
    const cal = (window.CarpetaCalendarConfig && window.CarpetaCalendarConfig.getConfig()) || {};
    const manifest = {
      formatVersion: '1.0',
      generatedAt: new Date().toISOString(),
      cycle: cycleObj.cycle,
      gradeGroup: cycleObj.gradeGroup,
      counts: {
        students: students.total,
        vacations: (cal.vacations || []).length,
        suspensions: (cal.suspensions || []).length
      },
      files: ['respaldo_ciclo.json', 'manifiesto_integridad.json']
    };
    const jsonBackup = {
      formatVersion: '1.0',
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
          shift: 'Matutino',
          grade: '5.º',
          group: 'A',
          teacher: '',
          entity: 'Quintana Roo',
          timeZone: 'America/Cancun',
          start: '2027-08-30',
          end: '2028-07-07',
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
          <label>Ciclo escolar<input id="wzCycle" class="input" value="${d.cycle}"></label>
          <label>Escuela<input id="wzSchool" class="input" value="${d.school}"></label>
          <label>Grado<input id="wzGrade" class="input" value="${d.grade}"></label>
          <label>Grupo<input id="wzGroup" class="input" value="${d.group}"></label>
          <label>Zona horaria<input id="wzTz" class="input" value="${d.timeZone}"></label>
        </div>`;
    } else if (step === 2) {
      body = `
        <h4>Paso 2 de 5 · Calendario Escolar</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
          <label>Inicio del ciclo<input type="date" id="wzStart" class="input" value="${d.start}"></label>
          <label>Fin del ciclo<input type="date" id="wzEnd" class="input" value="${d.end}"></label>
        </div>
        <p class="muted" style="margin-top:8px;">Los días lectivos se calculan dinámicamente según el calendario configurado.</p>`;
    } else if (step === 3) {
      body = `
        <h4>Paso 3 de 5 · Selección de Alumnos</h4>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
          <label><input type="radio" name="wzStuMode" value="all" ${d.studentMode === 'all' ? 'checked' : ''}> Continuar con mis alumnos (${students.total})</label>
          <label><input type="radio" name="wzStuMode" value="new" ${d.studentMode === 'new' ? 'checked' : ''}> Grupo completamente nuevo</label>
          <label><input type="radio" name="wzStuMode" value="mixed" ${d.studentMode === 'mixed' ? 'checked' : ''}> Conservar algunos e incorporar nuevos</label>
        </div>
        <p class="muted">Seleccionados actualmente: <strong>${d.studentMode === 'new' ? 0 : d.selectedStudentIds.length}</strong></p>`;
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
          <li><strong>Ciclo propuesto:</strong> ${d.cycle} (${d.grade} ${d.group})</li>
          <li><strong>Fechas:</strong> ${d.start} al ${d.end} (${d.timeZone})</li>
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
      d.cycle = root.querySelector('#wzCycle')?.value || d.cycle;
      d.school = root.querySelector('#wzSchool')?.value || d.school;
      d.grade = root.querySelector('#wzGrade')?.value || d.grade;
      d.group = root.querySelector('#wzGroup')?.value || d.group;
      d.timeZone = root.querySelector('#wzTz')?.value || d.timeZone;
    } else if (s === 2) {
      d.start = root.querySelector('#wzStart')?.value || d.start;
      d.end = root.querySelector('#wzEnd')?.value || d.end;
    } else if (s === 3) {
      const checked = root.querySelector('input[name="wzStuMode"]:checked');
      if (checked) d.studentMode = checked.value;
    } else if (s === 4) {
      d.keepConfig.institutional = Boolean(root.querySelector('#wzKeepInst')?.checked);
      d.keepConfig.criteria = Boolean(root.querySelector('#wzKeepCrit')?.checked);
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
        <div><p class="eyebrow">ADMINISTRACIÓN</p><h1>Gestión de ciclos escolares</h1><p class="muted">Transición anual, respaldo integral y archivo histórico.</p></div>
      </div>
      <div class="dashboard-grid">
        <div class="panel">
          <h3>Ciclo escolar actual</h3>
          <p><strong>${ac.cycle}</strong> · ${ac.school} · ${ac.gradeGroup}</p>
          <p class="muted">${ac.start} al ${ac.end} · ${ac.officialDays} días lectivos · Alumnos: ${stu.total} (${stu.active} activos)</p>
        </div>
        <div class="panel">
          <h3>Próximo ciclo escolar</h3>
          ${next ? `<p><strong>${next.cycle}</strong> (${next.grade} ${next.group}) · Estado: ${next.status}</p>` : '<p class="muted">Sin borrador preparado todavía.</p>'}
          <button type="button" id="mcStartWizardBtn" class="btn primary">${next ? 'Continuar preparación' : 'Preparar nuevo ciclo'}</button>
        </div>
        <div class="panel">
          <h3>Cierre y respaldo</h3>
          <p class="muted">Descargue el respaldo integral antes de confirmar el cierre del ciclo.</p>
          <button type="button" id="mcDownloadBackupBtn" class="btn">Descargar respaldo JSON + Manifiesto</button>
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
      downloadJsonFile(`Carpeta_Academica_${ac.cycle}_Respaldo.json`, pkg.jsonBackup);
    };
    root.querySelectorAll('.mc-view-arch').forEach(btn => {
      btn.onclick = () => {
        mcState.selectedArchive = mcState.archivedCycles[Number(btn.dataset.idx)] || null;
        renderSchoolCycles();
      };
    });

    if (mcState.wizardOpen) {
      root.querySelector('#wzCancelBtn').onclick = () => { mcState.wizardOpen = false; renderSchoolCycles(); };
      const prev = root.querySelector('#wzPrevBtn');
      if (prev) prev.onclick = () => { saveWizardStepInputs(root); mcState.wizardStep -= 1; renderSchoolCycles(); };
      const nextBtn = root.querySelector('#wzNextBtn');
      if (nextBtn) nextBtn.onclick = () => { saveWizardStepInputs(root); mcState.wizardStep += 1; renderSchoolCycles(); };
      const saveBtn = root.querySelector('#wzSaveDraftBtn');
      if (saveBtn) saveBtn.onclick = () => {
        saveWizardStepInputs(root);
        mcState.wizardData.status = 'Preparado';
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

  window.CarpetaSchoolCycles = {
    CYCLE_STATES,
    render: renderSchoolCycles,
    startWizard,
    buildBackupPackage,
    suggestNextCycle,
    getState: () => JSON.parse(JSON.stringify(mcState))
  };
})();
