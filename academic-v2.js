/* Actualización integral v2.0: borradores, observaciones y asistencia general. */
(()=>{
  const draftDefinitions=[
    {key:DRAFT_KEYS.classRecord,type:'Actividad del Registro diario',name:d=>d.data?.actividad||'Actividad sin título',action:'draft-open-class'},
    {key:DRAFT_KEYS.project,type:'Proyecto',name:d=>d.data?.nombre||'Proyecto sin título',action:'draft-open-project'},
    {key:DRAFT_KEYS.instrument,type:'Rúbrica o instrumento',name:d=>d.data?.titulo||'Instrumento sin título',action:'draft-open-instrument'}
  ];
  let observationBank=[];
  let observationBankLoadedAt=0;
  let observationReqSeq=0;
  let attendanceCycleData=null;
  let attendanceCycleLoading=false;

  function localDateTime(value){if(!value)return 'Sin fecha';try{return new Date(value).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})}catch(error){return value}}
  function draftRows(){return draftDefinitions.map(def=>{const draft=readDraft(def.key);return draft?{...def,draft}:null}).filter(Boolean)}
  function updateDraftBadge(){const rows=draftRows(),badge=$('#draftNavBadge');if(badge){badge.textContent=rows.length;badge.classList.toggle('hidden-control',!rows.length)}renderDrafts();return rows}
  function draftMeta(row){const d=row.draft.data||{};return [d.fecha?formatDateShort(d.fecha):'',d.proyectoId?'Proyecto vinculado':'',row.draft.error||''].filter(Boolean).join(' · ')}
  function renderDrafts(){const host=$('#draftsList');if(!host)return;const rows=draftRows();host.innerHTML=rows.length?rows.map(row=>`<article class="panel draft-card"><div><span class="badge ${row.draft.status==='Pendiente de guardar'?'warning':''}">${escapeHtml(row.draft.status||'Borrador')}</span><p class="eyebrow">${escapeHtml(row.type)}</p><h2>${escapeHtml(row.name(row.draft))}</h2><p class="muted">Último cambio: ${escapeHtml(localDateTime(row.draft.updatedAt))}</p><p>${escapeHtml(draftMeta(row))}</p></div><div class="button-row"><button class="btn primary" data-action="${row.action}">Continuar editando</button>${row.draft.status==='Pendiente de guardar'?`<button class="btn" data-action="draft-retry" data-key="${row.key}">Reintentar guardado</button>`:''}<button class="btn danger" data-action="draft-discard" data-key="${row.key}">Descartar</button></div></article>`).join(''):'<article class="panel empty-history"><strong>No hay borradores pendientes</strong><p>Las actividades, proyectos e instrumentos guardados correctamente desaparecerán de esta lista.</p></article>'}
  function showDraftStartupNotice(){const rows=updateDraftBadge();if(!rows.length||$('#draftStartupNotice'))return;const pending=rows.filter(row=>row.draft.status==='Pendiente de guardar');const box=document.createElement('article');box.id='draftStartupNotice';box.className='panel draft-startup-notice';box.innerHTML=`<div><b>${pending.length?'Tienes información pendiente de guardar':'Tienes trabajo guardado como borrador'}</b><p>${pending.length?escapeHtml(pending[0].name(pending[0].draft))+' no pudo sincronizarse. No necesitas volver a capturarlo.':`${rows.length} elemento(s) pueden continuarse en este dispositivo.`}</p></div><button class="btn primary" data-action="open-drafts">Ver borradores</button>`;$('#dashboard .welcome')?.after(box)}
  async function openDraft(row){if(!row)return;if(row.key===DRAFT_KEYS.classRecord){await openClassForm(row.draft.data?.proyectoId||'',row.draft.data?.id||'');return}if(row.key===DRAFT_KEYS.project){openProject(row.draft.data||{});return}if(row.key===DRAFT_KEYS.instrument){actions['new-instrument']?.();return}}
  async function scanDuplicates(){await runAction(async()=>{const result=await server('findTechnicalDuplicates'),host=$('#duplicateReview');host.innerHTML=result.groups.length?result.groups.map(group=>`<article class="duplicate-group"><div><span class="badge">${escapeHtml(group.type)}</span><h3>${escapeHtml(group.records[0].label)}</h3><p class="muted">${group.records.length} registros coincidentes. Revisa las fechas antes de eliminar una copia.</p></div><div class="duplicate-records">${group.records.map((row,index)=>`<label><input type="radio" name="keep-${escapeHtml(group.key)}" value="${escapeHtml(row.id)}" ${index===0?'checked':''}> Conservar · ${escapeHtml(row.id)} · ${escapeHtml(localDateTime(row.createdAt))}</label>`).join('')}</div><button class="btn danger" data-action="remove-duplicate-copy" data-type="${escapeHtml(group.type)}" data-key="${escapeHtml(group.key)}">Eliminar la otra copia</button></article>`).join(''):'<p class="success-note">No se encontraron duplicados técnicos exactos.</p>'})}
  async function removeDuplicate(button){const group=button.closest('.duplicate-group'),selected=group?.querySelector('input[type="radio"]:checked'),all=[...group.querySelectorAll('input[type="radio"]')];if(!selected||all.length!==2)return toast('Para eliminar desde esta vista debe haber exactamente dos copias.',true);const remove=all.find(input=>input.value!==selected.value);if(!confirm(`Se conservará ${selected.value} y se eliminará definitivamente ${remove.value}. ¿Continuar?`))return;await runAction(async()=>{const result=await server('removeTechnicalDuplicate',{type:button.dataset.type,keepId:selected.value,removeId:remove.value});toast(result.message);await scanDuplicates()})}

  async function loadObservations(force=false){
    const alreadyActive=Boolean(document.getElementById('observations')?.classList.contains('active'));
    if(!alreadyActive && typeof showView==='function')showView('observations');
    const reqGen=typeof getSessionGeneration==='function'?getSessionGeneration():0;
    const form=$('#observationRecordForm');
    if(form && form.elements.fecha && !form.elements.fecha.value){
      form.elements.fecha.value = todayCancun();
    }
    const select=$('#observationRecordForm select[name="alumnoId"]'),current=select?.value||'';
    if(select){
      select.innerHTML='<option value="">Selecciona un alumno</option>'+state.students.map(row=>`<option value="${escapeHtml(row.id)}">${escapeHtml(fullName(row))}</option>`).join('');
      select.value=current;
    }
    if(!observationBank.length || force){
      if(!Array.isArray(window.BANCO_OBSERVACIONES_CONDUCTA) && typeof window.cargarBanco==='function'){
        try{await window.cargarBanco('conducta')}catch(_){}
      }
      if(typeof getSessionGeneration==='function' && getSessionGeneration()!==reqGen)return;
      if(window.BANCO_OBSERVACIONES_CONDUCTA && window.BANCO_OBSERVACIONES_CONDUCTA.length){
        observationBank = window.BANCO_OBSERVACIONES_CONDUCTA.map((item, idx) => ({
          id: 'COND-' + (item.numero || (idx + 1)),
          categoria: item.categoria,
          tipo: item.nivel,
          nivel: item.nivel,
          texto: item.texto,
          recomendacion: '',
          favorita: false
        }));
      } else {
        observationBank = await server('getObservationBank');
        if(typeof getSessionGeneration==='function' && getSessionGeneration()!==reqGen)return;
      }
      observationBankLoadedAt = Date.now();
    }
    renderObservationBank();
    if(current) await loadObservationRecords().catch(()=>{});
  }
  window.loadObservations = loadObservations;
  window.updateDraftBadge = updateDraftBadge;
  function observationCategories(){return [...new Set(observationBank.map(row=>row.categoria).filter(Boolean))]}
  function renderObservationBank(){
    const category=$('#observationCategory'),current=category.value;
    if(category.options.length<=1){
      category.innerHTML='<option value="">Todas las categorías (5)</option>'+observationCategories().map(value=>`<option>${escapeHtml(value)}</option>`).join('');
      category.value=current;
    }
    const q=String($('#observationSearch').value||'').toLowerCase();
    const filter=category.value;
    const type=$('#observationType').value;
    const rows=observationBank.filter(row=>(!filter||row.categoria===filter)&&(!type||row.tipo===type||row.nivel===type)&&(!q||`${row.categoria} ${row.tipo||row.nivel} ${row.texto}`.toLowerCase().includes(q)));
    const displayRows = (!q && !filter && !type) ? rows.slice(0, 50) : rows;
    $('#observationBank').innerHTML=displayRows.length?displayRows.map(row=>`<button type="button" class="observation-choice" data-action="select-observation" data-id="${escapeHtml(row.id)}"><span>${row.favorita===true||String(row.favorita)==='true'?'★ ':''}${escapeHtml(row.categoria)} · ${escapeHtml(row.tipo||row.nivel)}</span><b>${escapeHtml(row.texto)}</b>${row.recomendacion?`<small>${escapeHtml(row.recomendacion)}</small>`:''}</button>`).join('') + (rows.length > displayRows.length ? `<p class="muted" style="text-align:center;padding:8px;font-size:0.8rem;">Mostrando 50 de ${rows.length} observaciones. Filtra por categoría o busca por palabra clave.</p>` : ''):'<p class="muted">No se encontraron observaciones coincidentes.</p>';
  }
  function selectObservation(id){const row=observationBank.find(item=>String(item.id)===String(id)),form=$('#observationRecordForm');if(!row||!form)return;form.elements.observacionId.value=row.id;form.elements.categoria.value=row.categoria;form.elements.tipo.value=row.tipo;form.elements.texto.value=row.texto;form.elements.recomendacion.value=row.recomendacion||'';form.elements.favorita.checked=row.favorita===true||String(row.favorita)==='true';$$('.observation-choice').forEach(button=>button.classList.toggle('selected',String(button.dataset.id)===String(id)));form.scrollIntoView({behavior:'smooth',block:'center'})}
  async function saveCustomObservation(){const form=$('#observationRecordForm'),payload=formData(form);payload.favorita=form.elements.favorita.checked;const ok=await runAction(async()=>{const result=await server('saveObservationTemplate',payload);const index=observationBank.findIndex(row=>String(row.id)===String(result.observation.id));if(index<0)observationBank.unshift(result.observation);else observationBank[index]=result.observation;form.elements.observacionId.value=result.observation.id;renderObservationBank();toast(result.message)});return ok}
  async function saveObservation(event){event.preventDefault();const form=event.currentTarget;if(form.dataset.saving==='1')return;const payload=formData(form);setFormSaving(form,true);const ok=await runAction(async()=>{let result=await server('saveObservationOccurrence',payload);if(result.duplicate&&confirm(result.message)){payload.confirmarOcurrencia=true;result=await server('saveObservationOccurrence',payload)}if(result.duplicate)return;form.elements.evidencia.value='';toast(result.message);await loadObservationRecords()});setFormSaving(form,false);if(ok)form.elements.observacionId.value=''}
  async function loadObservationRecords(fullHistory=false){
    const form=$('#observationRecordForm'),studentId=form?.elements.alumnoId.value||'',date=form?.elements.fecha.value||todayCancun();
    if(!studentId){$('#observationRecords').innerHTML='<p class="muted">Selecciona un alumno para consultar sus observaciones.</p>';return}
    const seq=++observationReqSeq;
    const reqGen=typeof getSessionGeneration==='function'?getSessionGeneration():0;
    const filters={alumnoId:studentId};if(!fullHistory)filters.semanaInicio=weekMonday(date);
    const rows=await server('getObservationRecords',filters);
    if(seq!==observationReqSeq||(typeof getSessionGeneration==='function'&&getSessionGeneration()!==reqGen))return;
    $('#observationRecords').dataset.scope=fullHistory?'history':'week';
    $('#observationRecords').innerHTML=rows.length?rows.map(row=>`<article class="observation-record"><div><span class="badge">${escapeHtml(row.categoria)}</span><b>${escapeHtml(row.texto)}</b><p class="muted">${escapeHtml(formatDateShort(row.fecha))} · ${row.ocurrencias?.length||1} ocurrencia(s)${row.evidencia?' · '+escapeHtml(row.evidencia):''}</p></div><label class="check"><input type="checkbox" data-authorize-observation="${escapeHtml(row.id)}" ${row.autorizada===true||String(row.autorizada)==='true'?'checked':''}> Incluir en reporte familiar</label></article>`).join(''):`<p class="muted">${fullHistory?'No hay observaciones registradas para este alumno.':'No hay observaciones registradas para esta selección y semana.'}</p>`;
  }
  function weekMonday(value){const [y,m,d]=String(value||todayCancun()).split('-').map(Number),date=new Date(y,m-1,d,12),offset=(date.getDay()+6)%7;date.setDate(date.getDate()-offset);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}

  function selectedAttendanceMetrics(){return $$('.attendance-metric-checks input:checked').map(input=>input.value)}
  function monthOptions(){const names=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];const start=Number($('#attendanceCycleYear')?.value||2026),rows=[];for(let i=0;i<11;i++){const raw=8+i,year=start+Math.floor(raw/12),month=raw%12;rows.push({key:`${year}-${String(month+1).padStart(2,'0')}`,label:names[month]})}return rows}
  async function loadAttendanceCycle(){
    const alreadyActive=Boolean(document.getElementById('attendance-reports')?.classList.contains('active'));
    if(!alreadyActive && typeof showView==='function')showView('attendance-reports');
    if(attendanceCycleLoading)return;
    const reqGen=typeof getSessionGeneration==='function'?getSessionGeneration():0;
    const mode=$('#attendanceCycleMode').value,month=$('#attendanceCycleMonth').value||monthOptions()[0].key;
    attendanceCycleLoading=true;
    try{
      await runAction(async()=>{
        const data=mode==='month'?await server('getGroupAttendanceMonthReport',{month}):await server('getGroupAttendanceCycleReport',{startYear:Number($('#attendanceCycleYear').value)});
        if(typeof getSessionGeneration==='function'&&getSessionGeneration()!==reqGen)return;
        attendanceCycleData=data;
        renderAttendanceCycle();
      });
    }finally{attendanceCycleLoading=false}
  }
  window.ensureAttendanceCycleLoaded=()=>{if(!attendanceCycleData&&!attendanceCycleLoading)loadAttendanceCycle()};
  function metricLabel(key){return {A:'A',F:'F',R:'R',J:'J'}[key]||key}
  function futureMonth(key){return attendanceCycleData?.today&&key>String(attendanceCycleData.today).slice(0,7)}
  function renderAttendanceCycle(){const host=$('#attendanceCycleReport');if(!attendanceCycleData)return;const metrics=selectedAttendanceMetrics();if(attendanceCycleData.month){const report=attendanceCycleData;host.innerHTML=`<div class="report-title-row"><div><p class="eyebrow">${escapeHtml(report.month.label)}</p><h2>Asistencia general del grupo</h2></div><span class="badge">${report.rows.length} alumnos</span></div><div class="table-wrap"><table><thead><tr><th>Alumno</th>${metrics.map(key=>`<th>${metricLabel(key)}</th>`).join('')}<th>Total registrado</th></tr></thead><tbody>${report.rows.map(row=>`<tr><td>${escapeHtml(row.name)}</td>${metrics.map(key=>`<td>${Number(row[key]||0)}</td>`).join('')}<td>${Number(row.total||0)}</td></tr>`).join('')}</tbody></table></div>`;return}const months=attendanceCycleData.months||[];host.innerHTML=`<div class="report-title-row"><div><p class="eyebrow">CICLO ${attendanceCycleData.cycle}</p><h2>Asistencias y faltas por mes</h2><p class="muted">A = asistencia · F = falta · R = retardo · J = falta justificada</p></div></div><div class="table-wrap attendance-cycle-table"><table><thead><tr><th rowspan="2">Alumno</th>${months.map(month=>`<th colspan="${metrics.length}">${escapeHtml(month.label)}</th>`).join('')}</tr><tr>${months.map(()=>metrics.map(key=>`<th>${metricLabel(key)}</th>`).join('')).join('')}</tr></thead><tbody>${attendanceCycleData.rows.map(row=>`<tr><td>${escapeHtml(row.name)}</td>${months.map(month=>metrics.map(key=>`<td>${futureMonth(month.key)?'—':Number(row.months[month.key]?.[key]||0)}</td>`).join('')).join('')}</tr>`).join('')}</tbody></table></div>`}
  function attendanceReportHtml(print=false){const host=$('#attendanceCycleReport');const logoHtml=window.CarpetaSchoolLogo?.getPrintLogoImgHtml({style:'max-height:42px;max-width:58px;object-fit:contain;border:0;flex:0 0 auto;'})||'';return `<!doctype html><html><head><meta charset="utf-8"><title>Reporte de asistencia</title><style>@page{size:letter landscape;margin:10mm}body{font:10pt Arial;color:#111}h1{font-size:16pt;margin:0 0 2mm}p{margin:0 0 4mm}table{border-collapse:collapse;width:100%;font-size:8pt}th,td{border:.5pt solid #777;padding:3px;text-align:center}th:first-child,td:first-child{text-align:left;white-space:nowrap}thead{display:table-header-group}.eyebrow{font-weight:bold}.badge{float:right}</style></head><body><div style="${logoHtml?'display:flex;align-items:center;gap:10px;margin-bottom:4mm;':''}">${logoHtml}<div><h1>${escapeHtml(state.config.escuela||'Escuela Primaria Francisco Hoil Torres T.V.')}</h1><p>${escapeHtml(state.config.gradoGrupo||'4° A')} · ${escapeHtml(state.config.cicloEscolar||'2026-2027')} · ${escapeHtml(state.config.docente||'')}</p></div></div>${host.innerHTML}<script>${print?'window.onload=()=>window.print()':''}<\/script></body></html>`}
  function printAttendance(){if(!attendanceCycleData)return toast('Primero genera el reporte.',true);const win=window.open('','_blank');win.document.write(attendanceReportHtml(true));win.document.close()}
  function exportAttendance(){if(!attendanceCycleData)return toast('Primero genera el reporte.',true);const blob=new Blob(['\ufeff'+attendanceReportHtml(false)],{type:'application/vnd.ms-excel;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`asistencia_${attendanceCycleData.cycle||attendanceCycleData.month?.key||'reporte'}.xls`;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}

  document.addEventListener('DOMContentLoaded',()=>{
    Object.assign(actions,{
      'open-drafts':()=>showView('drafts'),'refresh-drafts':updateDraftBadge,
      'draft-open-class':()=>openDraft(draftRows().find(row=>row.key===DRAFT_KEYS.classRecord)),
      'draft-open-project':()=>openDraft(draftRows().find(row=>row.key===DRAFT_KEYS.project)),
      'draft-open-instrument':()=>openDraft(draftRows().find(row=>row.key===DRAFT_KEYS.instrument)),
      'draft-retry':async button=>{const row=draftRows().find(item=>item.key===button.dataset.key);await openDraft(row);setTimeout(()=>{if(row?.key===DRAFT_KEYS.classRecord)$('#classForm')?.requestSubmit();else if(row?.key===DRAFT_KEYS.project)$('#projectForm')?.requestSubmit();else $('#instrumentForm')?.requestSubmit()},100)},
      'draft-discard':button=>{const def=draftDefinitions.find(row=>row.key===button.dataset.key);if(def)discardDraft(def.key);updateDraftBadge()},
      'scan-duplicates':scanDuplicates,'remove-duplicate-copy':removeDuplicate,
      'refresh-observations':()=>loadObservations(true),'select-observation':button=>selectObservation(button.dataset.id),'save-custom-observation':saveCustomObservation,
      'open-observation-bank':()=>{writeDraft($('#classForm'),DRAFT_KEYS.classRecord,()=>({evaluations:state.classEvaluations}),'classDraftStatus');loadObservations()},
      'load-attendance-cycle':loadAttendanceCycle,'print-attendance-cycle':printAttendance,'export-attendance-excel':exportAttendance
    });
    const studentSelect=$('#observationRecordForm select[name="alumnoId"]');if(studentSelect)studentSelect.innerHTML='<option value="">Selecciona un alumno</option>'+state.students.map(row=>`<option value="${escapeHtml(row.id)}">${escapeHtml(fullName(row))}</option>`).join('');
    const date=$('#observationRecordForm input[name="fecha"]');if(date)date.value=todayCancun();
    $('#observationRecordForm')?.addEventListener('submit',saveObservation);
    $('#observationSearch')?.addEventListener('input',renderObservationBank);$('#observationCategory')?.addEventListener('change',renderObservationBank);$('#observationType')?.addEventListener('change',renderObservationBank);
    $('#observationRecordForm select[name="alumnoId"]')?.addEventListener('change',()=>loadObservationRecords().catch(error=>toast(error.message,true)));
    $('#observationRecordForm input[name="fecha"]')?.addEventListener('change',()=>loadObservationRecords().catch(error=>toast(error.message,true)));
    $('#observationRecords')?.addEventListener('change',async event=>{const input=event.target.closest('[data-authorize-observation]');if(!input)return;await runAction(async()=>{const result=await server('authorizeObservation',input.dataset.authorizeObservation,input.checked);toast(result.message)})});
    const month=$('#attendanceCycleMonth');if(month)month.innerHTML=monthOptions().map(row=>`<option value="${row.key}">${row.label} ${row.key.slice(0,4)}</option>`).join('');
    $('#attendanceCycleMode')?.addEventListener('change',event=>$('#attendanceCycleMonthWrap').classList.toggle('hidden-control',event.target.value!=='month'));
    $$('.attendance-metric-checks input').forEach(input=>input.addEventListener('change',renderAttendanceCycle));
    document.addEventListener('click',event=>{const action=event.target.closest('[data-action]')?.dataset.action;if(action==='observation-current-week')runAction(()=>loadObservationRecords(false));if(action==='observation-full-history')runAction(()=>loadObservationRecords(true))});
    ['carpeta-session-ended','carpeta-session-changed'].forEach(ev=>window.addEventListener(ev,()=>{observationReqSeq++;attendanceCycleData=null;attendanceCycleLoading=false;observationBank=[];observationBankLoadedAt=0;updateDraftBadge()}));
    window.addEventListener('drafts-updated',updateDraftBadge);
    window.addEventListener('attendance-updated',()=>{attendanceCycleData=null});
    setTimeout(showDraftStartupNotice,900);
  });
})();
