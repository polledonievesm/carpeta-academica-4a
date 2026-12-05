/**
 * ============================================================================
 * ARCHIVO: js/core/utils.js
 * MÓDULO: Utilidades, Formularios, Borradores y Notificaciones Toast
 * PROPÓSITO GENERAL:
 *   Provee utilidades transversales de formularios, sanitización de fórmulas/payloads,
 *   manejo de borradores locales, envoltorio de acciones de red (runAction) y notificaciones.
 *
 * FECHA DE CREACIÓN: Fecha de creación no registrada (Código base del proyecto).
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * ÍNDICE DE SECCIONES:
 *   1. Formularios de catálogo y sanitización (openStudent, openProject, sanitizePayload).
 *   2. Gestión de borradores locales (readDraft, writeDraft, clearDraft).
 *   3. Ejecución controlada de acciones de red con control de sesión (runAction).
 *   4. Utilidades de formato, carga y notificaciones (sortStudentsAlphabetically, setLoading, toast).
 *
 * FUNCIONES PRINCIPALES:
 *   openStudent, openProject, saveStudentForm, saveProjectForm, sanitizePayload,
 *   readDraft, writeDraft, clearDraft, runAction, setLoading, toast, escapeHtml.
 *
 * DEPENDENCIAS:
 *   state-api.js (state, server, clearTeacherSession, getSessionGeneration), auth-boot.js (isSessionError).
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base de utilidades y borradores.
 *   - 04/12/2026 (Modificación funcional y de seguridad — Seguridad Transversal):
 *     * Documentación JSDoc conforme a Regla 6 de GEMINI.md.
 *     * Integración de 'runAction' con 'clearTeacherSession' y 'getSessionGeneration' para
 *       descartar fallos de sesiones anteriores y limpiar completamente la sesión al expirar.
 * ============================================================================
 */
function openStudent(s={}){const f=$('#studentForm');f.reset();Object.entries(s).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v??''});ensureRequestKey(f,'ALU',true);$('#studentModalTitle').textContent=s.id?'Editar alumno':'Nuevo alumno';$('#studentDialog').showModal()}
function openProject(p={}){renderProjectSubjectOptions();const f=$('#projectForm');f.reset();Object.entries(p).forEach(([k,v])=>{if(!f.elements[k]||k==='ejes')return;if(f.elements[k].type==='checkbox')f.elements[k].checked=Boolean(v);else f.elements[k].value=v??''});const selected=new Set(String(p.ejes||'').split('|').map(x=>x.trim()).filter(Boolean));$$('input[name="ejes"]',f).forEach(input=>input.checked=selected.has(input.value));const draft=readDraft(DRAFT_KEYS.project),canRestore=draft&&((!p.id&&!draft.data?.id)||(p.id&&String(draft.data?.id)===String(p.id)));if(canRestore){restoreFormDraft(f,draft.data);showDraftStatus('projectDraftStatus',draft.updatedAt)}else $('#projectDraftStatus')?.classList.add('hidden-control');ensureRequestKey(f,'PRO',canRestore);$('#projectDialog').showModal();if(canRestore)toast('Se recuperó el borrador del proyecto.')}
function openSubjectForm(subject={}){const f=$('#subjectForm');f.reset();f.elements.id.value=subject.id||'';f.elements.nombre.value=subject.nombre||'';$('#subjectDialog').showModal()}
async function saveSubjectForm(e){e.preventDefault();const payload=formData(e.currentTarget);await runAction(async()=>{const result=await server('saveSubject',payload);const index=state.subjects.findIndex(x=>x.id===result.subject.id);if(index<0)state.subjects.push(result.subject);else state.subjects[index]=result.subject;$('#subjectDialog').close();renderSubjects();renderFields();renderClassOptions();renderProjectSubjectOptions();toast(result.message)})}
async function deleteSubject(id){if(!confirm('¿Eliminar este campo formativo? Solo será posible si no tiene proyectos ni actividades.'))return;await runAction(async()=>{const result=await server('deleteSubject',id);state.subjects=state.subjects.filter(x=>x.id!==id);renderSubjects();renderFields();renderClassOptions();renderProjectSubjectOptions();toast(result.message)})}
async function saveStudentForm(e){e.preventDefault();const form=e.target;if(form.dataset.saving==='1')return;const payload=formData(form);payload.requestKey=ensureRequestKey(form,'ALU');setFormSaving(form,true);const ok=await runAction(async()=>{const r=await server('saveStudent',payload),index=state.students.findIndex(student=>String(student.id)===String(r.student.id));if(index<0)state.students.push(r.student);else state.students[index]=Object.assign({},state.students[index],r.student);state.students.sort((a,b)=>fullName(a).localeCompare(fullName(b),'es'));state.stats.students=state.students.length;state.directory=null;form.closest('dialog').close();renderAll();toast(r.temporaryPassword?`Alumno guardado. Usuario: ${r.student.tutorUsuario} · Contraseña inicial: ${r.temporaryPassword}`:'Alumno actualizado.')});setFormSaving(form,false);if(ok)resetRequestKey(form)}
async function saveProjectForm(e){e.preventDefault();const form=e.target;if(form.dataset.saving==='1')return;const payload=formData(form);payload.requestKey=ensureRequestKey(form,'PRO');payload.ejes=$$('input[name="ejes"]:checked',form).map(input=>input.value).join(' | ');payload.sinProductoFinal=form.elements.sinProductoFinal.checked;writeDraft(form,DRAFT_KEYS.project,null,'projectDraftStatus');setFormSaving(form,true);markDraftState(DRAFT_KEYS.project,'Guardando','');const ok=await runAction(async()=>{const r=await server('saveProject',payload);clearDraft(DRAFT_KEYS.project,'projectDraftStatus');const i=state.projects.findIndex(x=>x.id===r.project.id);if(i<0)state.projects.unshift(r.project);else state.projects[i]=r.project;state.stats.projects=state.projects.filter(x=>x.estado==='Activo').length;form.closest('dialog').close();renderAll();toast('Proyecto guardado correctamente.')});setFormSaving(form,false);if(ok)resetRequestKey(form);else markDraftState(DRAFT_KEYS.project,'Pendiente de guardar',window.__lastActionError||'No fue posible guardar el proyecto.')}
function sanitizeFormulaInput(val){if(typeof val!=='string')return val;const t=val.trim();return(/^[=+\-@]/.test(t)&&isNaN(Number(t)))?"'"+val:val}
function sanitizePayload(obj){if(!obj||typeof obj!=='object')return obj;if(Array.isArray(obj))return obj.map(sanitizePayload);const out={};for(const [k,v] of Object.entries(obj)){out[k]=typeof v==='string'?sanitizeFormulaInput(v):(typeof v==='object'&&v!==null?sanitizePayload(v):v)}return out}
function formData(form){const raw=Object.fromEntries(new FormData(form).entries());return sanitizePayload(raw)}
function serializeFormDraft(form){const data={};[...form.elements].forEach(control=>{if(!control.name||control.disabled||['button','submit','file','password'].includes(control.type))return;if(control.type==='checkbox'){if(!Array.isArray(data[control.name]))data[control.name]=[];if(control.checked)data[control.name].push(control.value||'on')}else if(control.type==='radio'){if(control.checked)data[control.name]=control.value}else data[control.name]=control.value});return data}
function restoreFormDraft(form,data={}){Object.entries(data).forEach(([name,value])=>{const controls=[...form.elements].filter(control=>control.name===name);controls.forEach(control=>{if(control.type==='checkbox')control.checked=Array.isArray(value)&&value.includes(control.value||'on');else if(control.type==='radio')control.checked=String(control.value)===String(value);else control.value=value??''})})}
function readDraft(key){try{const value=JSON.parse(localStorage.getItem(key)||'null');return value&&value.data?value:null}catch(error){return null}}
function writeDraft(form,key,extraProvider,statusId){try{const previous=readDraft(key)||{};const draft={updatedAt:new Date().toISOString(),status:previous.status==='Pendiente de guardar'?'Pendiente de guardar':'Borrador',error:previous.error||'',data:serializeFormDraft(form),extra:typeof extraProvider==='function'?extraProvider():{}};localStorage.setItem(key,JSON.stringify(draft));showDraftStatus(statusId,draft.updatedAt);window.dispatchEvent(new CustomEvent('drafts-updated'))}catch(error){console.warn('No fue posible guardar el borrador.',error)}}
function scheduleDraftSave(form,key,extraProvider,statusId){clearTimeout(draftTimers.get(key));draftTimers.set(key,setTimeout(()=>writeDraft(form,key,extraProvider,statusId),350))}
function installDraftAutosave(form,key,extraProvider,statusId){if(!form)return;['input','change'].forEach(type=>form.addEventListener(type,()=>scheduleDraftSave(form,key,extraProvider,statusId)))}
function showDraftStatus(statusId,updatedAt=''){const box=$(`#${statusId}`);if(!box)return;const label=$('span',box);if(label){const time=updatedAt?new Date(updatedAt).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'}):'';label.textContent=`✓ Borrador guardado${time?' · '+time:''} en este dispositivo`}box.classList.remove('hidden-control')}
function clearDraft(key,statusId){clearTimeout(draftTimers.get(key));draftTimers.delete(key);localStorage.removeItem(key);$(`#${statusId}`)?.classList.add('hidden-control');window.dispatchEvent(new CustomEvent('drafts-updated'))}
function discardDraft(key,statusId){if(!confirm('¿Descartar este borrador guardado? Los datos que aún no se hayan registrado se perderán.'))return;clearDraft(key,statusId);toast('Borrador descartado.')}
/**
 * TÍTULO: Ejecución controlada de acciones autenticadas con limpieza unificada de sesión
 * NOMBRE TÉCNICO: runAction
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
 *
 * QUÉ HACE:
 *   Ejecuta una operación asíncrona mostrando indicador de carga; ante error de sesión
 *   invoca la limpieza unificada 'clearTeacherSession' y descarta errores obsoletos de
 *   generaciones de sesión anteriores.
 *
 * PARA QUÉ SIRVE:
 *   Garantizar comportamiento homogéneo ante expiración de sesión desde cualquier vista.
 *
 * POR QUÉ SE CREÓ:
 *   Centralizar manejo de carga, errores amigables y caducidad de sesión.
 *
 * PARÁMETROS:
 *   @param {Function} fn Función asíncrona a ejecutar.
 * RESULTADO:
 *   @return {Promise<boolean>} true si tuvo éxito, false si falló o se descartó.
 *
 * DEPENDENCIAS: setLoading, getSessionGeneration, isSessionError, clearTeacherSession, toast.
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base.
 *   - 04/12/2026 (Seguridad Transversal): Control de generación de sesión y limpieza unificada.
 */
async function runAction(fn){
  const reqGen = (typeof getSessionGeneration === 'function') ? getSessionGeneration() : 0;
  const isCurrentGen = () => (typeof getSessionGeneration !== 'function') || getSessionGeneration() === reqGen;
  setLoading(true,'Guardando o consultando información…');
  window.__lastActionError='';
  try{
    await fn();
    return isCurrentGen();
  }catch(e){
    if(!isCurrentGen() || /SESSION_STALE/i.test(String(e&&e.message||''))) return false;
    window.__lastActionError=String(e&&e.message||'Error desconocido');
    if(isSessionError(e.message)){
      if(typeof clearTeacherSession === 'function'){
        clearTeacherSession({reason:'session_expired_action',message:e.message,showLoginModal:true,reload:false});
      }else{
        sessionToken='';
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
        showLogin(e.message);
      }
    }else toast(friendlySaveError(e.message),true);
    return false;
  }finally{
    setLoading(false);
  }
}
function friendlySaveError(message){const text=String(message||'');if(/candado|otro proceso|utilizada por otro/i.test(text))return 'Google Sheets está ocupado. Tu información permanece protegida como borrador.';if(/tardó demasiado|tiempo de espera/i.test(text))return 'Google tardó más de lo habitual. Tu información permanece protegida y puedes reintentar.';if(/conex/i.test(text))return 'No se pudo conectar con Google. Revisa internet; tu información permanece protegida.';return text||'No fue posible completar la operación.'}
function ensureRequestKey(form,prefix='REQ',keep=false){let input=form.elements.requestKey;if(!input){input=document.createElement('input');input.type='hidden';input.name='requestKey';form.appendChild(input)}if(!keep||!input.value)input.value=`${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;return input.value}
function resetRequestKey(form){const input=form.elements.requestKey;if(input)input.value=''}
function setFormSaving(form,saving){form.dataset.saving=saving?'1':'0';$$('button[type="submit"]',form).forEach(button=>{if(saving){button.dataset.originalText=button.textContent;button.textContent='Guardando…';button.disabled=true}else{button.textContent=button.dataset.originalText||button.textContent;button.disabled=false;delete button.dataset.originalText}})}
function markDraftState(key,status,error=''){const draft=readDraft(key);if(!draft)return;draft.status=status;draft.error=error;draft.updatedAt=new Date().toISOString();localStorage.setItem(key,JSON.stringify(draft));window.dispatchEvent(new CustomEvent('drafts-updated'))}
function showPendingSaveDialog(key){const draft=readDraft(key);toast(`La actividad quedó ${String(draft?.status||'pendiente').toLowerCase()}. Puedes reintentar desde Borradores.`,true)}
function sortStudentsAlphabetically(list){
  return (list || []).slice().sort((a, b) => {
    const nameA = String(a.name || a.nombreCompleto || (typeof fullName === 'function' ? fullName(a) : '') || '').trim();
    const nameB = String(b.name || b.nombreCompleto || (typeof fullName === 'function' ? fullName(b) : '') || '').trim();
    return nameA.localeCompare(nameB, 'es', { sensitivity: 'base' });
  });
}
window.sortStudentsAlphabetically = sortStudentsAlphabetically;

function fullName(s){return s.nombreCompleto||[s.apellidoPaterno,s.apellidoMaterno,s.nombres].filter(Boolean).join(' ')}
function setLoading(v,message='Cargando información…',retry=null){
  const legacy=$('#loading'),overlay=$('#operationLoader'),retryButton=$('#operationLoaderRetry');
  if(legacy)legacy.classList.add('hidden');
  clearTimeout(loadingShowTimer);clearTimeout(loadingSlowTimer);
  if(!overlay)return;
  if(!v){overlay.classList.add('hidden-control');retryButton?.classList.add('hidden-control');lastActionRetry=null;return}
  lastActionRetry=typeof retry==='function'?retry:null;
  $('#operationLoaderTitle').textContent=message;
  $('#operationLoaderStatus').textContent='La página continúa funcionando. Espera un momento.';
  retryButton?.classList.add('hidden-control');
  // Si Apps Script responde rápido no se interrumpe la pantalla con un aviso.
  loadingShowTimer=setTimeout(()=>overlay.classList.remove('hidden-control'),550);
  loadingSlowTimer=setTimeout(()=>{overlay.classList.remove('hidden-control');$('#operationLoaderStatus').textContent='Google está tardando más de lo habitual. Puedes esperar o volver a intentar.';if(lastActionRetry)retryButton?.classList.remove('hidden-control')},14000)
}
function toast(msg,error=false){const t=$('#toast');t.textContent=msg;t.style.background=error?'#9f2d2d':'';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),5000)}
function escapeHtml(v){return String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
window.sanitizeFormulaInput = sanitizeFormulaInput;
window.sanitizePayload = sanitizePayload;

