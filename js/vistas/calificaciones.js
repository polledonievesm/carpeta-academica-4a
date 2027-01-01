/* ==========================================================================
   MÓDULO DE VISTA: EVALUACIÓN, CALIFICACIONES, TRIMESTRES Y REPORTES CONSOLIDADOS
   Última modificación: 01/01/2027 (Etapa J P4: caché RAM aislada con TTL, deduplicación
   in-flight e invalidación automática por escrituras/asistencia sin revalidación redundante)
   ========================================================================== */
let gradeReportReqSeq = 0;
const GRADES_INIT_TTL_MS = 300000;
const GRADES_WEIGHTS_TTL_MS = 180000;
const GRADES_REPORT_TTL_MS = 120000;

function invalidateGradesCaches_() {
  gradeReportCache.clear();
  if (typeof window !== 'undefined' && window.PortafolioRamCache) {
    window.PortafolioRamCache.invalidateMany(['gradesReport', 'gradesWeights', 'gradesConsolidated']);
  }
}

if (typeof window !== 'undefined' && !window._gradesInvalidationBound) {
  window._gradesInvalidationBound = true;
  window.addEventListener('attendance-updated', () => {
    gradeReportCache.clear();
    window.PortafolioRamCache?.invalidateMany?.(['gradesReport', 'gradesConsolidated']);
  });
  window.addEventListener('carpeta-session-ended', () => {
    gradeReportReqSeq += 1;
    gradeReportCache.clear();
  });
  window.addEventListener('carpeta-session-changed', () => {
    gradeReportReqSeq += 1;
    gradeReportCache.clear();
  });
}

function openGrades(){
  const alreadyActive = Boolean(document.getElementById('grades')?.classList.contains('active'));
  if (!alreadyActive && typeof showView === 'function') showView('grades');
  loadGrades(false);
}
async function loadGrades(force=false){
  // Mostrar materias ya cargadas en bootstrap sin esperar RPC
  renderGradeOptions();
  if (force === true) {
    // 01/01/2027 · Etapa K (§8) · Recarga manual invalida también reportes/ponderaciones en RAM
    // para reflejar cambios hechos desde otro dispositivo.
    invalidateGradesCaches_();
  }
  if(state.grades&&!force){
    window.CarpetaPerfCenter?.markVisitCacheHit?.('grades');
    return;
  }
  await runAction(async()=>{
    const data = (typeof window !== 'undefined' && window.PortafolioRamCache)
      ? await window.PortafolioRamCache.getOrFetch(
          'gradesInitial',
          'init',
          () => server('getGradesInitialData'),
          { ttlMs: GRADES_INIT_TTL_MS, force: Boolean(force), viewId: 'grades' }
        )
      : await server('getGradesInitialData');
    state.grades = data;
    renderGradeOptions();
  });
  if (force === true && $('#gradeSubject')?.value && state.gradeReport) {
    await generateGradeReport(true);
  }
}
function renderGradeOptions(){const select=$('#gradeSubject');if(!select)return;const current=select.value;const list=(state.grades&&Array.isArray(state.grades.subjects))?state.grades.subjects:(Array.isArray(state.subjects)?state.subjects:[]);select.innerHTML='<option value="">Selecciona</option>'+list.map(s=>`<option>${escapeHtml(s.nombre||s.name||'')}</option>`).join('');if([...select.options].some(o=>o.value===current))select.value=current}
async function loadGradeWeights(force=false){
  const trimester=$('#gradeTrimester').value,subject=$('#gradeSubject').value;
  if(!subject)return toast('Selecciona un campo formativo.',true);
  const wKey = `${trimester}|${subject}`;
  if (!force && typeof window !== 'undefined' && window.PortafolioRamCache) {
    const hit = window.PortafolioRamCache.get('gradesWeights', wKey);
    if (hit.hit && Array.isArray(hit.value)) {
      state.gradeWeights = hit.value;
      renderGradeWeights();
      $('#gradeWeightsPanel').classList.remove('hidden-control');
      window.CarpetaPerfCenter?.markVisitCacheHit?.('grades');
      return;
    }
  }
  await runAction(async()=>{
    const weights = (typeof window !== 'undefined' && window.PortafolioRamCache)
      ? await window.PortafolioRamCache.getOrFetch(
          'gradesWeights',
          wKey,
          () => server('getGradeWeights', trimester, subject),
          { ttlMs: GRADES_WEIGHTS_TTL_MS, force: Boolean(force), viewId: 'grades' }
        )
      : await server('getGradeWeights', trimester, subject);
    state.gradeWeights = weights;
    renderGradeWeights();
    $('#gradeWeightsPanel').classList.remove('hidden-control');
  });
}
function renderGradeWeights(){const host=$('#gradeWeightsList');host.innerHTML='';state.gradeWeights.forEach(addGradeCriterion);updateGradeWeightTotal()}
function addGradeCriterion(row={}){const automatic=['Tareas','Asistencia','Participación','Conducta','Puntualidad'];const wrapper=document.createElement('div');wrapper.className='grade-weight-row';wrapper.dataset.id=row.id||'';wrapper.innerHTML=`<input class="input" data-grade-name value="${escapeHtml(row.criterio||'')}" placeholder="Nombre del criterio"><select data-grade-type><option value="MANUAL">Captura manual</option><option value="AUTOMATICO">Cálculo automático</option></select><input data-grade-percent type="number" min="0" max="100" step="0.5" value="${row.porcentaje??0}"><span>%</span><button type="button" class="btn danger small" data-action="remove-grade-criterion">Quitar</button>`;wrapper.querySelector('[data-grade-type]').value=row.tipo||(automatic.includes(row.criterio)?'AUTOMATICO':'MANUAL');$('#gradeWeightsList').appendChild(wrapper);updateGradeWeightTotal()}
function updateGradeWeightTotal(){const total=$$('[data-grade-percent]').reduce((sum,input)=>sum+Number(input.value||0),0);const badge=$('#gradeWeightTotal');badge.textContent=total+'%';badge.classList.toggle('danger-state',Math.abs(total-100)>.001)}
function collectGradeWeights(){return $$('.grade-weight-row').map(row=>({id:row.dataset.id||'',criterio:row.querySelector('[data-grade-name]').value.trim(),tipo:row.querySelector('[data-grade-type]').value,porcentaje:Number(row.querySelector('[data-grade-percent]').value||0)}))}
async function saveGradeWeights(){
  const payload={trimester:Number($('#gradeTrimester').value),subject:$('#gradeSubject').value,criteria:collectGradeWeights()};
  await runAction(async()=>{
    const result=await server('saveGradeWeights',payload);
    invalidateGradesCaches_();
    state.gradeWeights=result.weights;
    if (window.PortafolioRamCache) {
      window.PortafolioRamCache.set('gradesWeights', `${payload.trimester}|${payload.subject}`, result.weights, { ttlMs: GRADES_WEIGHTS_TTL_MS });
    }
    renderGradeWeights();
    toast(result.message);
  });
}
async function generateGradeReport(force=false){
  const trimester=$('#gradeTrimester').value,subject=$('#gradeSubject').value;
  if(!subject)return toast('Selecciona un campo formativo.',true);
  const reqSeq = ++gradeReportReqSeq;
  const reqGen = typeof getSessionGeneration === 'function' ? getSessionGeneration() : 0;
  const isCurrentReq = () => reqSeq === gradeReportReqSeq && (typeof getSessionGeneration !== 'function' || getSessionGeneration() === reqGen);
  const cacheKey=`${trimester}_${subject}`;
  const forceRefresh = force === true;

  // 01/01/2027 · Etapa J (P4) · Reutilizar caché RAM vigente (TTL 2 min) con 0 RPC redundantes;
  // toda escritura en ponderaciones, calificaciones manuales o asistencia invalida esta caché.
  let cachedReport = null;
  if (!forceRefresh && typeof window !== 'undefined' && window.PortafolioRamCache) {
    const hit = window.PortafolioRamCache.get('gradesReport', cacheKey);
    if (hit.hit && hit.value && Array.isArray(hit.value.rows)) cachedReport = hit.value;
  }
  if (cachedReport) {
    state.gradeReport=cachedReport;
    state.gradeWeights=cachedReport.weights;
    renderGradeWeights();
    renderManualGrades();
    $('#gradeWeightsPanel').classList.remove('hidden-control');
    $('#manualGradesPanel').classList.remove('hidden-control');
    $('#gradeReportPanel').classList.remove('grade-report-empty');
    $('#gradeReportPanel').innerHTML=gradeReportHtml(state.gradeReport,true);
    window.CarpetaPerfCenter?.markVisitCacheHit?.('grades');
    return;
  }
  await runAction(async()=>{
    const report = (typeof window !== 'undefined' && window.PortafolioRamCache)
      ? await window.PortafolioRamCache.getOrFetch(
          'gradesReport',
          cacheKey,
          () => server('getQuarterlyGradeReport', trimester, subject),
          { ttlMs: GRADES_REPORT_TTL_MS, force: forceRefresh, viewId: 'grades', validate: (r) => Boolean(r && Array.isArray(r.rows)) }
        )
      : await server('getQuarterlyGradeReport', trimester, subject);
    if(!isCurrentReq())return;
    state.gradeReport=report;
    gradeReportCache.set(cacheKey,state.gradeReport);
    state.gradeWeights=state.gradeReport.weights;
    if (window.PortafolioRamCache && Array.isArray(state.gradeWeights)) {
      window.PortafolioRamCache.set('gradesWeights', `${trimester}|${subject}`, state.gradeWeights, { ttlMs: GRADES_WEIGHTS_TTL_MS });
    }
    renderGradeWeights();
    renderManualGrades();
    $('#gradeWeightsPanel').classList.remove('hidden-control');
    $('#manualGradesPanel').classList.remove('hidden-control');
    $('#gradeReportPanel').classList.remove('grade-report-empty');
    $('#gradeReportPanel').innerHTML=gradeReportHtml(state.gradeReport,true);
  });
}
function renderManualGrades(){const report=state.gradeReport;if(!report)return;const manual=report.weights.filter(w=>String(w.tipo).toUpperCase()!=='AUTOMATICO');$('#manualGradesPanel').classList.toggle('hidden-control',!manual.length);$('#manualGradesTable').innerHTML=manual.length?`<table><thead><tr><th>Alumno</th>${manual.map(w=>`<th>${escapeHtml(w.criterio)}</th>`).join('')}</tr></thead><tbody>${report.rows.map(row=>`<tr><td>${escapeHtml(row.name)}</td>${manual.map(w=>`<td><input type="number" min="0" max="10" step="0.1" data-manual-grade data-student="${escapeHtml(row.studentId)}" data-criterion="${escapeHtml(w.criterio)}" value="${row.scores[w.criterio]??''}"></td>`).join('')}</tr>`).join('')}</tbody></table>`:''}
async function saveManualGrades(){if(!state.gradeReport)return;const groups={};$$('[data-manual-grade]').forEach(input=>{(groups[input.dataset.criterion]||(groups[input.dataset.criterion]=[])).push({studentId:input.dataset.student,grade:input.value})});await runAction(async()=>{for(const criterion of Object.keys(groups))await server('saveManualGrades',{trimester:state.gradeReport.trimester,subject:state.gradeReport.subject,criterion,values:groups[criterion]});invalidateGradesCaches_();toast('Calificaciones manuales guardadas.');await generateGradeReport(true)})}
function chunks(array,size){const result=[];for(let i=0;i<array.length;i+=size)result.push(array.slice(i,i+size));return result}
function gradeHead(report,title){const logoHtml=window.CarpetaSchoolLogo?.getPrintLogoImgHtml({style:'max-height:40px;max-width:54px;object-fit:contain;border:0;flex:0 0 auto;'})||'';return `<header class="grade-print-head" style="${logoHtml?'display:flex;align-items:center;gap:10px;padding-bottom:6px;':''}">${logoHtml}<div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(report.config.escuela||'')} · ${escapeHtml(report.config.gradoGrupo||'')} · ${escapeHtml(report.config.cicloEscolar||'')} · Trimestre ${report.trimester}</p></div></header>`}
function gradeReportHtml(report,controls=false){const weightNames=report.weights.map(w=>w.criterio);let html=controls?'<div class="button-row no-print"><button class="btn primary" data-action="print-grade-report">Imprimir / guardar PDF tamaño carta</button></div>':'';chunks(report.rows,20).forEach((rows,page)=>{html+=`<section class="grade-print-page">${gradeHead(report,`Reporte trimestral · ${report.subject}`)}<h2>Calificaciones${page?' (continuación)':''}</h2><table><thead><tr><th>Núm.</th><th>Alumno</th>${weightNames.map(name=>`<th>${escapeHtml(name)}</th>`).join('')}<th>Final</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${page*20+index+1}</td><td>${escapeHtml(row.name)}</td>${weightNames.map(name=>`<td>${row.scores[name]==null?'—':Number(row.scores[name]).toFixed(1)}</td>`).join('')}<td><b>${row.final==null?'—':Number(row.final).toFixed(1)}</b></td></tr>`).join('')}</tbody></table><p class="grade-foot">Ponderaciones: ${report.weights.map(w=>`${escapeHtml(w.criterio)} ${w.porcentaje}%`).join(' · ')}</p></section>`});const activityChunks=chunks(report.activities,10);activityChunks.forEach((activities,activityPage)=>{chunks(report.rows,18).forEach((rows,studentPage)=>{html+=`<section class="grade-print-page">${gradeHead(report,`Tareas del trimestre · ${report.subject}`)}<h2>Actividades ${activities[0]?.code||'—'} a ${activities[activities.length-1]?.code||'—'}${studentPage?' · continuación':''}</h2><table><thead><tr><th>Núm.</th><th>Alumno</th>${activities.map(a=>`<th>${escapeHtml(a.code)}</th>`).join('')}</tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${studentPage*18+index+1}</td><td>${escapeHtml(row.name)}</td>${activities.map(a=>`<td>${escapeHtml(row.taskMarks[report.activities.indexOf(a)]||'—')}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="grade-foot">✓ Completa · I Incompleta · NR No realizó · F Falta · — Sin evaluación</p></section>`})});chunks(report.activities,12).forEach((activities,page)=>{html+=`<section class="grade-print-page">${gradeHead(report,`Catálogo de actividades · ${report.subject}`)}<h2>Detalle de actividades${page?' (continuación)':''}</h2><table><thead><tr><th>Clave</th><th>Fecha</th><th>Horario</th><th>Actividad</th><th>Proyecto</th></tr></thead><tbody>${activities.map(a=>`<tr><td>${escapeHtml(a.code)}</td><td>${escapeHtml(formatDateShort(a.date))}</td><td>${escapeHtml(formatTime(a.start))}–${escapeHtml(formatTime(a.end))}</td><td>${escapeHtml(a.name)}</td><td>${escapeHtml(a.project)}</td></tr>`).join('')}</tbody></table></section>`});return html}
function printGradeReport(){if(!state.gradeReport)return;printHtmlDocument(gradeReportHtml(state.gradeReport,false),'landscape')}
async function generateConsolidatedReport(force=false){
  const trimester=$('#gradeTrimester').value;
  await runAction(async()=>{
    const report = (typeof window !== 'undefined' && window.PortafolioRamCache)
      ? await window.PortafolioRamCache.getOrFetch(
          'gradesConsolidated',
          String(trimester),
          () => server('getConsolidatedGradeReport', trimester),
          { ttlMs: GRADES_REPORT_TTL_MS, force: force === true, viewId: 'grades' }
        )
      : await server('getConsolidatedGradeReport', trimester);
    const logoHtml=window.CarpetaSchoolLogo?.getPrintLogoImgHtml({style:'max-height:40px;max-width:54px;object-fit:contain;border:0;flex:0 0 auto;'})||'';
    const content=chunks(report.rows,20).map((rows,page)=>`<section class="grade-print-page"><header class="grade-print-head" style="${logoHtml?'display:flex;align-items:center;gap:10px;padding-bottom:6px;':''}">${logoHtml}<div><h1>Reporte general trimestral</h1><p>${escapeHtml(report.config.escuela||'')} · Trimestre ${report.trimester}</p></div></header><table><thead><tr><th>Núm.</th><th>Alumno</th>${report.subjects.map(s=>`<th>${escapeHtml(s)}</th>`).join('')}</tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${page*20+index+1}</td><td>${escapeHtml(row.name)}</td>${row.grades.map(g=>`<td>${g==null?'—':Number(g).toFixed(1)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('');
    printHtmlDocument(content,'landscape');
  });
}
async function setPaymentEventActive(eventId,active){if(!confirm(active?'¿Reactivar este evento?':'¿Archivar este evento? Su historial se conservará.'))return;await runAction(async()=>{const result=await server('setPaymentEventActive',eventId,active);paymentEventCache.delete(String(eventId));window.PortafolioRamCache?.invalidateMany?.(['paymentDetail','paymentsInitial']);state.paymentsInitial=await server('getPaymentsInitialData');state.paymentsLoadedAt=Date.now();backPaymentEvents();toast(result.message)})}
async function syncPaymentStudents(){if(!confirm('¿Sincronizar la lista actual de alumnos con el Control de pagos? El historial anterior se conservará.'))return;await runAction(async()=>{const result=await server('syncPaymentStudents');state.paymentsInitial=result.initialData;state.paymentsLoadedAt=Date.now();paymentEventCache.clear();window.PortafolioRamCache?.invalidateMany?.(['paymentDetail','paymentsInitial']);renderPaymentsHome();toast(result.message)})}
