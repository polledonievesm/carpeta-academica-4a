/**
 * ============================================================================
 * ARCHIVO: js/core/utils.js
 * MÓDULO: Utilidades, Formularios, Borradores Aislados y Notificaciones Toast
 * PROPÓSITO GENERAL:
 *   Provee utilidades transversales de formularios, sanitización de fórmulas/payloads,
 *   manejo aislado de borradores locales vinculados a identidad autenticada y ámbito
 *   académico, envoltorio de acciones de red (runAction) y notificaciones.
 *
 * FECHA DE CREACIÓN: Fecha de creación no registrada (Código base del proyecto).
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * ÍNDICE DE SECCIONES:
 *   1. Formularios de catálogo y sanitización (openStudent, openProject, sanitizePayload).
 *   2. Gestión aislada de borradores locales por usuario y ámbito académico (getDraftStorageContext,
 *      getScopedDraftKey, saveDraftRecord, readDraft, writeDraft, scheduleDraftSave, clearDraft, markDraftState).
 *   3. Ejecución controlada de acciones de red con control de sesión (runAction).
 *   4. Utilidades de formato, carga y notificaciones (sortStudentsAlphabetically, setLoading, toast).
 *
 * FUNCIONES PRINCIPALES:
 *   openStudent, openProject, saveStudentForm, saveProjectForm, sanitizePayload,
 *   getDraftStorageContext, getScopedDraftKey, saveDraftRecord, readDraft, writeDraft,
 *   scheduleDraftSave, clearDraft, markDraftState, runAction, setLoading, toast, escapeHtml.
 *
 * DEPENDENCIAS:
 *   state-api.js (state, sessionToken, DRAFT_KEYS, server, clearTeacherSession,
 *   getSessionGeneration, parseSessionTokenIdentity), auth-boot.js (isSessionError).
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Implementación base de utilidades y borradores.
 *   - 04/12/2026 (Modificación funcional y de seguridad — Seguridad Transversal):
 *     * Documentación JSDoc conforme a Regla 6 de GEMINI.md.
 *     * Integración de 'runAction' con 'clearTeacherSession' y 'getSessionGeneration' para
 *       descartar fallos de sesiones anteriores y limpiar completamente la sesión al expirar.
 *   - 05/12/2026 (Modificación funcional y de seguridad — Etapa 7B Pendientes de Seguridad):
 *     * Aislamiento estricto de borradores ('DRAFT_KEYS') por identidad autenticada y ámbito
 *       académico ('cicloEscolar' y 'grupo') mediante clave compuesta y validación de propietario.
 *     * Bloqueo total de persistencia académica bajo sesiones anónimas o sin ámbito válido.
 *     * Prohibición de lectura o migración automática de borradores heredados de propietario desconocido.
 *     * Protección de 'scheduleDraftSave' con 'getSessionGeneration' frente a cierres de sesión.
 * ============================================================================
 */

// ============================================================================
// SECCIÓN 1: FORMULARIOS DE CATÁLOGO Y SANITIZACIÓN
// ============================================================================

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

// ============================================================================
// SECCIÓN 2: GESTIÓN AISLADA DE BORRADORES LOCALES POR IDENTIDAD Y ÁMBITO
// ============================================================================

const DRAFT_STORAGE_PREFIX = 'carpeta_draft_v2';
const DRAFT_SCHEMA_VERSION = 2;

/**
 * TÍTULO: Normalización segura de segmentos de clave de borrador
 * NOMBRE TÉCNICO: normalizeDraftScopeSegment
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE: Normaliza usuario, ciclo escolar o grupo eliminando diacríticos, símbolos y espacios.
 * PARA QUÉ SIRVE: Garantizar claves de almacenamiento estables y homogéneas (ej. '4°A' -> '4A').
 * POR QUÉ SE CREÓ: Evitar colisiones o fragmentación de borradores por variaciones tipográficas.
 * PARÁMETROS: @param {string} value Valor a normalizar.
 * RESULTADO: @return {string} Segmento normalizado o cadena vacía.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function normalizeDraftScopeSegment(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[°º]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '');
}

/**
 * TÍTULO: Resolución de la identidad docente autenticada vigente para borradores
 * NOMBRE TÉCNICO: getAuthenticatedDraftIdentity
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Exige sesión docente activa (token no vacío) y obtiene el identificador de usuario
 *   desde 'state.user' o, en su defecto, del payload decodificado del token vigente.
 *   Devuelve null para sesiones anónimas o cerradas.
 *
 * PARA QUÉ SIRVE: Impedir que sesiones anónimas o usuarios distintos compartan borradores.
 * POR QUÉ SE CREÓ: Cumplimiento del aislamiento de borradores (Pendiente 2.1 y Regla 7).
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {string|null} Identificador normalizado del usuario autenticado o null.
 * DEPENDENCIAS: sessionToken, state, parseSessionTokenIdentity.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function getAuthenticatedDraftIdentity() {
  try {
    const activeToken = (typeof sessionToken !== 'undefined' && sessionToken)
      ? String(sessionToken).trim()
      : (typeof window !== 'undefined' && window.sessionToken ? String(window.sessionToken).trim() : '');
    if (!activeToken) return null;

    const userObj = (typeof state !== 'undefined' && state && state.user)
      ? state.user
      : (typeof window !== 'undefined' && window.state && window.state.user ? window.state.user : null);

    let rawIdentity = userObj ? (userObj.username || userObj.id || userObj.email || '') : '';
    if (!rawIdentity && typeof parseSessionTokenIdentity === 'function') {
      const parsed = parseSessionTokenIdentity(activeToken);
      if (parsed && parsed.expired) return null;
      if (parsed && parsed.user && parsed.user.username) rawIdentity = parsed.user.username;
    }

    const normalized = normalizeDraftScopeSegment(rawIdentity);
    return normalized || null;
  } catch (_) {
    return null;
  }
}

/**
 * TÍTULO: Resolución del ámbito académico activo (ciclo escolar y grupo) para borradores
 * NOMBRE TÉCNICO: getDraftAcademicScope
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Extrae y normaliza 'cicloEscolar' y 'grupo' del estado global ('state.config' o 'state').
 *   Si falta cualquiera de los dos datos, devuelve null para impedir almacenamiento fuera de ámbito.
 *
 * PARA QUÉ SIRVE: Vincular cada borrador al ciclo escolar y grupo correspondientes.
 * POR QUÉ SE CREÓ: Evitar cruces de borradores entre distintos grupos o ciclos escolares.
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {{ cicloEscolar: string, grupo: string }|null}
 * DEPENDENCIAS: state, normalizeDraftScopeSegment.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function getDraftAcademicScope() {
  try {
    const st = (typeof state !== 'undefined' && state)
      ? state
      : (typeof window !== 'undefined' && window.state ? window.state : null);
    if (!st) return null;
    const cfg = (st.config && typeof st.config === 'object') ? st.config : {};
    const rawCiclo = cfg.cicloEscolar || cfg.cycle || st.cicloEscolar || '';
    const rawGrupo = cfg.gradoGrupo || cfg.group || cfg.grupo || st.grupo || '';
    const cicloEscolar = normalizeDraftScopeSegment(rawCiclo);
    const grupo = normalizeDraftScopeSegment(rawGrupo);
    if (!cicloEscolar || !grupo) return null;
    return { cicloEscolar, grupo };
  } catch (_) {
    return null;
  }
}

/**
 * TÍTULO: Resolución del contexto y clave aislada de almacenamiento de un borrador
 * NOMBRE TÉCNICO: getDraftStorageContext
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Combina la identidad docente autenticada, el ámbito académico y la clave base de 'DRAFT_KEYS'
 *   para producir una clave única aislada. Retorna null si la sesión es anónima o incompleta.
 *
 * PARA QUÉ SIRVE: Centralizar el direccionamiento seguro de todos los borradores generales.
 * POR QUÉ SE CREÓ: Evitar accesos directos a claves globales compartidas en localStorage.
 * PARÁMETROS:
 *   @param {string} key Clave base (ej. DRAFT_KEYS.project, DRAFT_KEYS.classRecord, DRAFT_KEYS.instrument).
 * RESULTADO:
 *   @return {{ baseKey: string, owner: string, cicloEscolar: string, grupo: string, storageKey: string }|null}
 * DEPENDENCIAS: getAuthenticatedDraftIdentity, getDraftAcademicScope.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function getDraftStorageContext(key) {
  const baseKey = String(key || '').trim();
  if (!baseKey) return null;
  const owner = getAuthenticatedDraftIdentity();
  if (!owner) return null;
  const scope = getDraftAcademicScope();
  if (!scope) return null;
  return {
    baseKey,
    owner,
    cicloEscolar: scope.cicloEscolar,
    grupo: scope.grupo,
    storageKey: `${DRAFT_STORAGE_PREFIX}_u_${owner}_${scope.cicloEscolar}_${scope.grupo}__${baseKey}`
  };
}

/**
 * TÍTULO: Obtención de la clave aislada en localStorage para un borrador
 * NOMBRE TÉCNICO: getScopedDraftKey
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE: Devuelve la clave aislada vigente o null si no existe sesión autenticada y ámbito válido.
 * PARA QUÉ SIRVE: Permitir inspección o direccionamiento seguro desde vistas compatibles.
 * POR QUÉ SE CREÓ: Complemento público de 'getDraftStorageContext'.
 * PARÁMETROS: @param {string} key Clave base de 'DRAFT_KEYS'.
 * RESULTADO: @return {string|null}
 * DEPENDENCIAS: getDraftStorageContext.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function getScopedDraftKey(key) {
  const ctx = getDraftStorageContext(key);
  return ctx ? ctx.storageKey : null;
}

/**
 * TÍTULO: Persistencia aislada de un objeto de borrador con metadatos de propietario y ámbito
 * NOMBRE TÉCNICO: saveDraftRecord
 * FECHA DE CREACIÓN: 05/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Valida sesión autenticada y ámbito académico, adjunta metadatos de propiedad ('owner',
 *   'scope', '__draftVersion') y escribe únicamente en la clave aislada del usuario actual.
 *   Jamás persiste información bajo sesiones anónimas ni en claves globales heredadas.
 *
 * PARA QUÉ SIRVE: Garantizar aislamiento real en escrituras directas e indirectas de borradores.
 * POR QUÉ SE CREÓ: Unificar la persistencia segura tanto de 'writeDraft'/'markDraftState' como de vistas.
 * PARÁMETROS:
 *   @param {string} key Clave base de 'DRAFT_KEYS'.
 *   @param {Object} draftPayload Contenido estructurado del borrador.
 * RESULTADO:
 *   @return {boolean} true si se persistió correctamente bajo sesión autenticada; false si se bloqueó.
 * DEPENDENCIAS: getDraftStorageContext, localStorage.
 * HISTORIAL DE MODIFICACIONES:
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Creación inicial.
 */
function saveDraftRecord(key, draftPayload) {
  try {
    const ctx = getDraftStorageContext(key);
    if (!ctx || !draftPayload || typeof draftPayload !== 'object') return false;
    const record = Object.assign({}, draftPayload, {
      __draftVersion: DRAFT_SCHEMA_VERSION,
      owner: ctx.owner,
      scope: {
        cicloEscolar: ctx.cicloEscolar,
        grupo: ctx.grupo
      }
    });
    localStorage.setItem(ctx.storageKey, JSON.stringify(record));
    return true;
  } catch (error) {
    console.warn('No fue posible guardar el borrador.', error);
    return false;
  }
}

/**
 * TÍTULO: Lectura aislada y validada de borradores locales del usuario autenticado
 * NOMBRE TÉCNICO: readDraft
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Lee únicamente el borrador perteneciente al usuario autenticado y ámbito académico actual,
 *   verificando versión, propietario y ámbito. Nunca lee ni migra automáticamente borradores
 *   heredados de propietario desconocido ni devuelve datos bajo sesión anónima.
 *
 * PARA QUÉ SIRVE: Recuperar exclusivamente los borradores legítimos del docente en sesión.
 * POR QUÉ SE CREÓ: Proteger borradores de proyectos, actividades e instrumentos contra fugas entre usuarios.
 * PARÁMETROS: @param {string} key Clave base de 'DRAFT_KEYS'.
 * RESULTADO: @return {Object|null} Borrador válido del usuario actual o null.
 * DEPENDENCIAS: getDraftStorageContext, localStorage.
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Lectura directa sin aislamiento.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Aislamiento estricto por usuario y ámbito;
 *     cero lectura en sesión anónima y cero migración automática de claves heredadas.
 */
function readDraft(key) {
  try {
    const ctx = getDraftStorageContext(key);
    if (!ctx) return null;
    const raw = localStorage.getItem(ctx.storageKey);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !value.data) return null;
    if (value.__draftVersion !== DRAFT_SCHEMA_VERSION) return null;
    if (value.owner !== ctx.owner) return null;
    if (!value.scope || value.scope.cicloEscolar !== ctx.cicloEscolar || value.scope.grupo !== ctx.grupo) {
      return null;
    }
    return value;
  } catch (_) {
    return null;
  }
}

/**
 * TÍTULO: Guardado aislado de borrador desde un formulario de la SPA
 * NOMBRE TÉCNICO: writeDraft
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Serializa los campos del formulario y los persiste mediante 'saveDraftRecord' únicamente
 *   si existe una sesión docente autenticada y un ámbito académico válido.
 *
 * PARA QUÉ SIRVE: Resguardar cambios en progreso del docente actual sin fugas entre usuarios.
 * POR QUÉ SE CREÓ: Centralizar el guardado de borradores de formularios escolares.
 * PARÁMETROS:
 *   @param {HTMLFormElement} form Formulario fuente.
 *   @param {string} key Clave base de 'DRAFT_KEYS'.
 *   @param {Function|null} extraProvider Proveedor opcional de datos complementarios.
 *   @param {string} statusId ID del indicador visual de borrador.
 * RESULTADO: @return {boolean} true si se guardó; false si se omitió por sesión anónima/incompleta.
 * DEPENDENCIAS: readDraft, serializeFormDraft, saveDraftRecord, showDraftStatus.
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Guardado directo en clave global.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Delegación en 'saveDraftRecord' y bloqueo anónimo.
 */
function writeDraft(form, key, extraProvider, statusId) {
  try {
    if (!form) return false;
    const ctx = getDraftStorageContext(key);
    if (!ctx) return false;
    const previous = readDraft(key) || {};
    const draft = {
      updatedAt: new Date().toISOString(),
      status: previous.status === 'Pendiente de guardar' ? 'Pendiente de guardar' : 'Borrador',
      error: previous.error || '',
      data: serializeFormDraft(form),
      extra: typeof extraProvider === 'function' ? extraProvider() : {}
    };
    const saved = saveDraftRecord(key, draft);
    if (!saved) return false;
    showDraftStatus(statusId, draft.updatedAt);
    window.dispatchEvent(new CustomEvent('drafts-updated'));
    return true;
  } catch (error) {
    console.warn('No fue posible guardar el borrador.', error);
    return false;
  }
}

/**
 * TÍTULO: Programación diferida de guardado de borrador con control de generación de sesión
 * NOMBRE TÉCNICO: scheduleDraftSave
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Programa el guardado diferido (350 ms) asociándolo a la generación de sesión actual;
 *   si la sesión cierra o cambia antes de vencer el temporizador, descarta el guardado.
 *
 * PARA QUÉ SIRVE: Evitar que un temporizador pendiente escriba un borrador tras cerrar sesión.
 * POR QUÉ SE CREÓ: Debounce de autoguardado de formularios con seguridad de sesión.
 * PARÁMETROS:
 *   @param {HTMLFormElement} form Formulario fuente.
 *   @param {string} key Clave base de 'DRAFT_KEYS'.
 *   @param {Function|null} extraProvider Proveedor opcional de datos extra.
 *   @param {string} statusId ID del indicador visual.
 * RESULTADO: @return {void}
 * DEPENDENCIAS: draftTimers, getSessionGeneration, writeDraft.
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Temporizador simple.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Validación de 'sessionGeneration' al ejecutar.
 */
function scheduleDraftSave(form, key, extraProvider, statusId) {
  const scheduledGen = (typeof getSessionGeneration === 'function') ? getSessionGeneration() : 0;
  clearTimeout(draftTimers.get(key));
  draftTimers.set(key, setTimeout(() => {
    if (typeof getSessionGeneration === 'function' && getSessionGeneration() !== scheduledGen) return;
    writeDraft(form, key, extraProvider, statusId);
  }, 350));
}

function installDraftAutosave(form, key, extraProvider, statusId) {
  if (!form) return;
  ['input', 'change'].forEach(type => form.addEventListener(type, () => scheduleDraftSave(form, key, extraProvider, statusId)));
}

function showDraftStatus(statusId, updatedAt = '') {
  const box = $(`#${statusId}`);
  if (!box) return;
  const label = $('span', box);
  if (label) {
    const time = updatedAt ? new Date(updatedAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '';
    label.textContent = `✓ Borrador guardado${time ? ' · ' + time : ''} en este dispositivo`;
  }
  box.classList.remove('hidden-control');
}

/**
 * TÍTULO: Eliminación aislada de borrador del usuario autenticado
 * NOMBRE TÉCNICO: clearDraft
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Cancela el temporizador activo y elimina exclusivamente la clave aislada del usuario
 *   y ámbito vigentes sin afectar borradores de otros usuarios ni claves heredadas.
 *
 * PARA QUÉ SIRVE: Limpiar un borrador propio tras guardarse en servidor o descartarse manualmente.
 * POR QUÉ SE CREÓ: Garantizar que un usuario jamás borre borradores ajenos.
 * PARÁMETROS:
 *   @param {string} key Clave base de 'DRAFT_KEYS'.
 *   @param {string} [statusId] ID del indicador visual a ocultar.
 * RESULTADO: @return {void}
 * DEPENDENCIAS: draftTimers, getDraftStorageContext, localStorage.
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Eliminación directa por clave global.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Eliminación restringida a la clave aislada vigente.
 */
function clearDraft(key, statusId) {
  clearTimeout(draftTimers.get(key));
  draftTimers.delete(key);
  const ctx = getDraftStorageContext(key);
  if (ctx) {
    try { localStorage.removeItem(ctx.storageKey); } catch (_) {}
  }
  $(`#${statusId}`)?.classList.add('hidden-control');
  window.dispatchEvent(new CustomEvent('drafts-updated'));
}

function discardDraft(key, statusId) {
  if (!confirm('¿Descartar este borrador guardado? Los datos que aún no se hayan registrado se perderán.')) return;
  clearDraft(key, statusId);
  toast('Borrador descartado.');
}

// ============================================================================
// SECCIÓN 3: EJECUCIÓN CONTROLADA DE ACCIONES DE RED (runAction)
// ============================================================================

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
    }else{
      const isWriteErr=Boolean(window.CarpetaSyncState&&typeof window.CarpetaSyncState.getSnapshot==='function'&&window.CarpetaSyncState.getSnapshot().activeError?.isWrite);
      toast(friendlySaveError(e.message),true,{stickySave:isWriteErr});
    }
    return false;
  }finally{
    setLoading(false);
  }
}

// ============================================================================
// SECCIÓN 4: UTILIDADES DE FORMATO, CARGA Y NOTIFICACIONES
// ============================================================================

function friendlySaveError(message){const text=String(message||'');if(/candado|otro proceso|utilizada por otro/i.test(text))return 'Google Sheets está ocupado. Tu información permanece protegida como borrador.';if(/tardó demasiado|tiempo de espera/i.test(text))return 'Google tardó más de lo habitual. Tu información permanece protegida y puedes reintentar.';if(/conex/i.test(text))return 'No se pudo conectar con Google. Revisa internet; tu información permanece protegida.';return text||'No fue posible completar la operación.'}
function ensureRequestKey(form,prefix='REQ',keep=false){let input=form.elements.requestKey;if(!input){input=document.createElement('input');input.type='hidden';input.name='requestKey';form.appendChild(input)}if(!keep||!input.value)input.value=`${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;return input.value}
function resetRequestKey(form){const input=form.elements.requestKey;if(input)input.value=''}
function setFormSaving(form,saving){form.dataset.saving=saving?'1':'0';$$('button[type="submit"]',form).forEach(button=>{if(saving){button.dataset.originalText=button.textContent;button.textContent='Guardando…';button.disabled=true}else{button.textContent=button.dataset.originalText||button.textContent;button.disabled=false;delete button.dataset.originalText}})}

/**
 * TÍTULO: Actualización segura del estado de guardado de un borrador aislado
 * NOMBRE TÉCNICO: markDraftState
 * FECHA DE CREACIÓN: Fecha de creación no registrada
 * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
 *
 * QUÉ HACE:
 *   Actualiza 'status', 'error' y 'updatedAt' sobre el borrador aislado del usuario actual
 *   mediante 'saveDraftRecord', sin escribir nunca en claves globales ni sesiones anónimas.
 *
 * PARA QUÉ SIRVE: Reflejar estados 'Guardando' o 'Pendiente de guardar' manteniendo aislamiento.
 * POR QUÉ SE CREÓ: Trazar fallos transitorios de guardado sin perder el borrador legítimo.
 * PARÁMETROS:
 *   @param {string} key Clave base de 'DRAFT_KEYS'.
 *   @param {string} status Nuevo estado textual.
 *   @param {string} [error=''] Detalle de error si aplica.
 * RESULTADO: @return {void}
 * DEPENDENCIAS: readDraft, saveDraftRecord.
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha de creación no registrada: Escritura directa en clave global.
 *   - 05/12/2026 (Etapa 7B Pendientes de Seguridad): Escritura exclusiva mediante 'saveDraftRecord'.
 */
function markDraftState(key, status, error = '') {
  const draft = readDraft(key);
  if (!draft) return;
  draft.status = status;
  draft.error = error;
  draft.updatedAt = new Date().toISOString();
  if (saveDraftRecord(key, draft)) {
    window.dispatchEvent(new CustomEvent('drafts-updated'));
  }
}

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
let toastHideTimer = 0;
function toast(msg,error=false,options={}){const t=$('#toast');if(!t)return;clearTimeout(toastHideTimer);t.textContent=msg;t.dataset.isError=error?'1':'0';t.dataset.isSaveError=(error&&options&&options.stickySave)?'1':'0';t.style.background=error?'#9f2d2d':'';t.classList.add('show');toastHideTimer=setTimeout(()=>{t.classList.remove('show');t.dataset.isError='0';t.dataset.isSaveError='0'},options&&options.stickySave?7500:5000)}
function clearErrorToast(){const t=$('#toast');if(t&&t.dataset.isError==='1'&&t.dataset.isSaveError!=='1'){clearTimeout(toastHideTimer);t.classList.remove('show');t.dataset.isError='0'}}
if(typeof window!=='undefined')window.clearErrorToast=clearErrorToast;
function escapeHtml(v){return String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
window.sanitizeFormulaInput = sanitizeFormulaInput;
window.sanitizePayload = sanitizePayload;
window.getDraftStorageContext = getDraftStorageContext;
window.getScopedDraftKey = getScopedDraftKey;
window.getAuthenticatedDraftIdentity = getAuthenticatedDraftIdentity;
window.getDraftAcademicScope = getDraftAcademicScope;
window.normalizeDraftScopeSegment = normalizeDraftScopeSegment;
window.saveDraftRecord = saveDraftRecord;
window.readDraft = readDraft;
window.writeDraft = writeDraft;
window.clearDraft = clearDraft;
window.markDraftState = markDraftState;

// ============================================================================
// SECCIÓN 5: IDENTIDAD DINÁMICA DE PORTAFOLIO DOCENTE Y DETECCIÓN DE CAMBIOS
// ============================================================================

const DOCENTE_VISIBLE_STORAGE_PREFIX = 'portafolio_docente_visible_v1::';

/**
 * TÍTULO: Resolución de clave local aislada por usuario para nombre visible
 * NOMBRE TÉCNICO: getVisibleTeacherStorageKey
 * FECHA DE CREACIÓN: 31/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 31/12/2026
 * QUÉ HACE: Devuelve una clave aislada por identidad autenticada para almacenar
 *           la preferencia local opcional de 'docenteVisible' sin alterar producción.
 * PARÁMETROS: Ninguno.
 * RESULTADO: @return {string|null} Clave aislada o null si no hay sesión autenticada.
 */
function getVisibleTeacherStorageKey() {
  const userId = getAuthenticatedDraftIdentity();
  return userId ? (DOCENTE_VISIBLE_STORAGE_PREFIX + userId) : null;
}

/**
 * TÍTULO: Resolución dinámica de identidad docente y contexto escolar activo
 * NOMBRE TÉCNICO: PortafolioIdentity
 * FECHA DE CREACIÓN: 31/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 31/12/2026
 * QUÉ HACE:
 *   Obtiene dinámicamente el nombre visible del docente (campo opcional docenteVisible o
 *   nombre oficial configurado sin inventar apellidos ni abreviaturas), inicial para avatar,
 *   grado/grupo y ciclo escolar activo. Actualiza barra superior, menú de usuario y textos.
 * PARA QUÉ SIRVE:
 *   Permitir que Portafolio Docente se adapte a cualquier maestro, escuela, grado y ciclo
 *   sin valores fijos en el código y sin sobrescribir el nombre oficial de reportes.
 * DEPENDENCIAS: state, window.CarpetaCalendarConfig, localStorage, getAuthenticatedDraftIdentity.
 */
const PortafolioIdentity = (function () {
  function readLocalVisibleName() {
    try {
      const k = getVisibleTeacherStorageKey();
      if (!k) return '';
      return String(localStorage.getItem(k) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function saveLocalVisibleName(name) {
    const clean = String(name || '').trim().slice(0, 80);
    const k = getVisibleTeacherStorageKey();
    if (!k) return { ok: false, reason: 'Sin sesión docente activa.' };
    try {
      if (clean) localStorage.setItem(k, clean);
      else localStorage.removeItem(k);
    } catch (_) {
      return { ok: false, reason: 'No se pudo escribir en el almacenamiento local.' };
    }
    if (typeof state !== 'undefined' && state && state.config && typeof state.config === 'object') {
      if (clean) state.config.docenteVisible = clean;
      else delete state.config.docenteVisible;
    }
    applyToDom();
    if (typeof renderGreeting === 'function') {
      try { renderGreeting(); } catch (_) {}
    }
    return { ok: true, value: clean };
  }

  function computeInitial(displayName) {
    const stripped = String(displayName || '')
      .trim()
      .replace(/^(?:prof(?:\.|esor(?:a)?)?|mtro\.?|mtra\.?|lic\.?|docente)\s+/i, '')
      .trim();
    const source = stripped || String(displayName || '').trim();
    const match = source.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/);
    return match ? match[0].toUpperCase() : 'D';
  }

  function get() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    const cfg = (st && st.config && typeof st.config === 'object') ? st.config : {};
    const cal = (typeof window !== 'undefined' && window.CarpetaCalendarConfig && typeof window.CarpetaCalendarConfig.getConfig === 'function')
      ? window.CarpetaCalendarConfig.getConfig()
      : null;

    const teacherOfficial = String(cfg.docente || cfg.maestro || cfg.profesor || '').trim();
    const serverVisible = String(cfg.docenteVisible || '').trim();
    const localVisible = readLocalVisibleName();
    const userFallback = String((st.user && (st.user.nombre || st.user.username)) || '').trim();
    const teacherVisible = serverVisible || localVisible || teacherOfficial || userFallback || 'Docente';
    const hasCustomVisible = Boolean(serverVisible || localVisible);

    const gradeGroup = String(cfg.gradoGrupo || cfg.group || cfg.grupo || '').trim();
    const noActiveCycle = Boolean(cal && cal.noActiveCycle);
    // Priorizar el ciclo realmente configurado del docente (cfg.cicloEscolar) antes del
    // valor por defecto del calendario local, evitando arrastrar ciclos anteriores al cambiar de docente.
    const cycle = noActiveCycle
      ? ''
      : String(cfg.cicloEscolar || cfg.cycle || (cal && cal.cycle && !cal.noActiveCycle ? cal.cycle : '')).trim();
    const school = String(cfg.escuela || '').trim();
    const rawRole = String((st.user && st.user.role) || 'docente').toLowerCase();
    const roleLabel = rawRole.includes('famil') ? 'Familia' : 'Docente';

    return {
      appName: 'PORTAFOLIO DOCENTE',
      teacherOfficial,
      teacherVisible,
      hasCustomVisible,
      initial: computeInitial(teacherVisible),
      gradeGroup,
      cycle,
      school,
      roleLabel,
      summaryLine: [teacherVisible, gradeGroup, cycle ? ('Ciclo escolar ' + cycle) : ''].filter(Boolean).join(' · ')
    };
  }

  function applyToDom() {
    if (typeof document === 'undefined') return get();
    const info = get();
    const topMeta = document.getElementById('topbarIdentityMeta');
    if (topMeta) {
      topMeta.textContent = info.summaryLine || info.appName;
      topMeta.title = info.summaryLine || info.appName;
    }
    const avatarInit = document.getElementById('userAvatarInitial');
    if (avatarInit) avatarInit.textContent = info.initial;
    const avatarLg = document.getElementById('userMenuAvatarLg');
    if (avatarLg) avatarLg.textContent = info.initial;
    const menuName = document.getElementById('userMenuName');
    if (menuName) menuName.textContent = info.teacherVisible;
    const menuRole = document.getElementById('userMenuRole');
    if (menuRole) menuRole.textContent = info.roleLabel;
    const menuMeta = document.getElementById('userMenuMeta');
    if (menuMeta) {
      const metaParts = [info.gradeGroup, info.cycle ? ('Ciclo ' + info.cycle) : ''].filter(Boolean);
      menuMeta.textContent = metaParts.join(' · ');
      menuMeta.style.display = metaParts.length ? '' : 'none';
    }
    const menuBtn = document.getElementById('userMenuBtn');
    if (menuBtn) {
      menuBtn.setAttribute('aria-label', `Menú de usuario: ${info.teacherVisible}`);
      menuBtn.title = `${info.teacherVisible} (${info.roleLabel})`;
    }
    const settingsCycle = document.getElementById('settingsCycleLabel');
    if (settingsCycle) settingsCycle.textContent = info.cycle || 'Sin ciclo configurado';
    const settingsGroup = document.getElementById('settingsGroupLabel');
    if (settingsGroup) settingsGroup.textContent = info.gradeGroup || 'Sin grupo configurado';
    return info;
  }

  return {
    get,
    applyToDom,
    saveLocalVisibleName,
    readLocalVisibleName,
    computeInitial
  };
})();

/**
 * TÍTULO: Comprobación real de cambios o borradores locales sin guardar
 * NOMBRE TÉCNICO: getRealUnsavedChangesStatus
 * FECHA DE CREACIÓN: 31/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 31/12/2026
 * QUÉ HACE: Inspecciona en tiempo real los borradores aislados (DRAFT_KEYS), borradores de
 *           jornada en memoria, avisos activos de evaluaciones y errores de guardado pendientes.
 * PARA QUÉ SIRVE: Mostrar en el menú de usuario y al cerrar sesión un estado verificado
 *                 realmente (nunca un texto fijo sin comprobar).
 * RESULTADO: @return {{ checked: boolean, count: number, details: string[] }}
 */
function getRealUnsavedChangesStatus() {
  try {
    const hasSession = Boolean(getAuthenticatedDraftIdentity());
    if (!hasSession) {
      return { checked: false, count: 0, details: [] };
    }
    const details = [];
    const draftLabels = {
      project: 'Borrador de proyecto',
      classRecord: 'Borrador de registro de clase',
      instrument: 'Borrador de instrumento',
      createBatch: 'Borrador de jornada'
    };
    const keysObj = (typeof DRAFT_KEYS !== 'undefined' && DRAFT_KEYS) ? DRAFT_KEYS : (window.DRAFT_KEYS || {});
    Object.entries(draftLabels).forEach(([prop, label]) => {
      const k = keysObj[prop];
      if (k && typeof readDraft === 'function' && readDraft(k)) {
        details.push(label);
      }
    });
    if (typeof window !== 'undefined' && window.dailyState && Array.isArray(window.dailyState.createDraftActivities) && window.dailyState.createDraftActivities.length > 0) {
      if (!details.includes('Borrador de jornada')) details.push(`Jornada (${window.dailyState.createDraftActivities.length})`);
    }
    if (typeof document !== 'undefined') {
      const evalUnsaved = document.getElementById('evalUnsavedNotice');
      if (evalUnsaved && evalUnsaved.style.display !== 'none' && !evalUnsaved.classList.contains('hidden-control')) {
        details.push('Configuración de evaluaciones sin guardar');
      }
      const evalActUnsaved = document.getElementById('evalActUnsavedNotice');
      if (evalActUnsaved && evalActUnsaved.style.display !== 'none' && !evalActUnsaved.classList.contains('hidden-control')) {
        details.push('Selección de actividades sin guardar');
      }
    }
    const syncSnap = window.CarpetaSyncState?.getSnapshot?.();
    if (syncSnap && syncSnap.activeError && syncSnap.activeError.isWrite) {
      details.push('Guardado pendiente de confirmar');
    }
    return { checked: true, count: details.length, details };
  } catch (_) {
    return { checked: false, count: 0, details: [] };
  }
}

window.PortafolioIdentity = PortafolioIdentity;
window.getRealUnsavedChangesStatus = getRealUnsavedChangesStatus;
