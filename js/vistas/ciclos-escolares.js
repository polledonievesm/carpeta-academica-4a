/* 15/12/2026 · 9.2.K–M · Preparación anual independiente. Nunca activa ni cierra ciclos.
 * Revisión del asistente de 14/12/2026. Depende de state-api, calendar-config y la vista docente. */
(()=>{
'use strict'
/* 15/12/2026 · 9.2.K · Reglas comunes, sin E/S. Fechas civiles, datos de borrador y revisión. */
function mcModel52_(){
  const fields=['school','teacher','cct','shift','grade','group','entity','municipality','zone','sector','town','level','timeZone']
  const extras=['captureStart','captureEnd','resultsStart','resultsEnd','commStart','commEnd','delivery']
  const options=['criteria','percentages','tasks','behavior','participation','contacts','files']
  /** Crea valores independientes para no copiar la escuela anterior por defecto. */
  function fresh(from){
    const y=Number(from.slice(0,4))+1
    return {cycle:y+'-'+(y+1),...Object.fromEntries(fields.map(k=>[k,''])),start:'',end:'',target:'',
      terms:[{},{},{}],events:[],studentMode:'',selectedStudentIds:[],newNames:[],keepConfig:{},step:1,status:'Borrador',assignment:''}
  }
  function valid(x){
    return typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
  }
  /** Limita el recorrido a un curso. Las coincidencias de eventos se descuentan una sola vez. */
  function dates(start,end){
    if(!valid(start)||!valid(end)||start>end||Date.parse(end)-Date.parse(start)>366*86400000)return []
    let out=[]
    for(let i=Date.parse(start);i<=Date.parse(end);i+=86400000)out.push(new Date(i).toISOString().slice(0,10))
    return out
  }
  function analyze(d){
    const issues=[],counts=[0,0,0],days=dates(d.start,d.end),map=new Map()
    if(!days.length||d.start.slice(0,4)!==d.cycle.slice(0,4)||d.end.slice(0,4)!==d.cycle.slice(-4))issues.push('Revisa las fechas del ciclo.')
    const inside=x=>valid(x)&&x>=d.start&&x<=d.end
    d.terms.forEach((t,i)=>{
      if(!inside(t.start)||!inside(t.end)||t.start>t.end||(i&&d.terms[i-1].end>=t.start))issues.push('Revisa los límites de T'+(i+1)+'.')
      if(extras.some(k=>t[k]&&!inside(t[k]))||['capture','results','comm'].some(k=>t[k+'End']&&(!t[k+'Start']||t[k+'Start']>t[k+'End'])))issues.push('Revisa las fechas adicionales de T'+(i+1)+'.')
    })
    for(const e of d.events){
      if(!inside(e.start)||!inside(e.end)||e.start>e.end){issues.push('Hay un evento fuera del ciclo.');continue}
      for(const x of dates(e.start,e.end)){
        if(!map.has(x))map.set(x,[])
        map.get(x).push(e)
      }
    }
    let total=0,gaps=0
    const work=x=>{
      const list=map.get(x)||[]
      return !list.some(e=>e.effect==='off')&&(list.some(e=>e.effect==='on')||![0,6].includes(new Date(x).getUTCDay()))
    }
    for(const x of days){
      const a=map.get(x)||[]
      if(a.some(e=>e.effect==='on')&&a.some(e=>e.effect==='off'))issues.push('Eventos incompatibles en '+x.split('-').reverse().join('/'))
      if(!work(x))continue
      total++
      const i=d.terms.findIndex(t=>t.start<=x&&x<=t.end)
      if(i<0)gaps++;else counts[i]++
    }
    if(gaps)issues.push(gaps+' días lectivos sin trimestre.')
    if(d.target&&+d.target!==total)issues.push('Los días calculados no coinciden con la referencia.')
    return {issues:[...new Set(issues)],counts,total,days,map,work}
  }
  /** Solo admite campos del asistente. Nunca acepta un estado activo ni archivado. */
  function normalize(raw,from){
    const d=fresh(from)
    const ensure=b=>{if(!b)throw Error('Borrador incompatible. Revisa los datos.')}
    const txt=(x,n=160)=>{if(x==null)return '';ensure(typeof x==='string'&&x.length<=n&&!/[\x00-\x1f]/.test(x));return x.trim()}
    ensure(raw&&raw.cycle===d.cycle&&['Borrador','Preparado'].includes(raw.status))
    for(const k of [...fields,'start','end','target','studentMode'])d[k]=txt(raw[k])
    ensure(['','all','mixed','new','later'].includes(d.studentMode))
    ensure(!d.target||/^[1-9]\d{0,2}$/.test(d.target))
    d.assignment=txt(raw.assignment)
    ensure(['','Misma escuela','Otra escuela','Por definir'].includes(d.assignment))
    if(d.assignment!=='Misma escuela'&&['mixed','all'].includes(d.studentMode))ensure(false)
    if(raw.status==='Preparado')ensure(['Misma escuela','Otra escuela'].includes(d.assignment))
    d.step=raw.step||1;ensure(Number.isInteger(d.step)&&d.step>=1&&d.step<=5)
    if(raw.terms){ensure(Array.isArray(raw.terms)&&raw.terms.length===3);d.terms=raw.terms.map(t=>Object.fromEntries(['start','end',...extras].map(k=>[k,txt(t[k],10)])))}
    for(const k of ['events','selectedStudentIds','newNames'])ensure(!raw[k]||(Array.isArray(raw[k])&&raw[k].length<=250))
    d.events=(raw.events||[]).map(e=>{
      ensure(['off','on','note'].includes(e.effect)&&valid(e.start)&&valid(e.end)&&e.start<=e.end&&txt(e.label))
      return {label:txt(e.label),effect:e.effect,start:e.start,end:e.end}
    })
    for(const k of ['selectedStudentIds','newNames']){d[k]=(raw[k]||[]).map(x=>txt(x));ensure(d[k].every(Boolean))}
    ensure(new Set(d.selectedStudentIds).size===d.selectedStudentIds.length)
    if(!['mixed','all'].includes(d.studentMode))ensure(!d.selectedStudentIds.length)
    if(!['new','mixed'].includes(d.studentMode))ensure(!d.newNames.length)
    for(const k of options)d.keepConfig[k]=raw.keepConfig?.[k]===true
    if(!d.selectedStudentIds.length)d.keepConfig.contacts=d.keepConfig.files=false
    d.status=raw.status
    if(d.status==='Preparado'){
      ensure(['school','teacher','shift','grade','group','timeZone','studentMode'].every(k=>d[k])&&!analyze(d).issues.length)
      ensure(d.studentMode==='later'||(d.studentMode==='new'?d.newNames.length:d.selectedStudentIds.length))
    }
    return d
  }
  return {fields,extras,options,fresh,valid,dates,analyze,normalize}
}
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
const M=mcModel52_(), root=()=>document.getElementById('schoolCyclesRoot')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=x=>M.valid(x)?x.split('-').reverse().join('/'):'Sin configurar'
const names=['Información general','Calendario','Grupo','Configuraciones','Revisión']
const fields=['Escuela','Docente','CCT','Turno','Grado','Grupo','Entidad','Municipio','Zona escolar','Sector','Localidad','Nivel educativo','Zona horaria']
const opt=['Criterios','Porcentajes','Escalas de tareas','Conducta','Participación','Contactos autorizados','Expedientes autorizados']
const modes={all:'Conservar grupo',new:'Grupo nuevo',mixed:'Grupo mixto',later:'Inscribir después'}
const labels=['Inicio de captura','Fin de captura','Inicio de registro','Fin de registro','Inicio de comunicación','Fin de comunicación','Entrega de boletas']
const btn=(k,t,primary=false)=>`<button type="button" data-k="${k}" class="btn ${primary?'primary':''}">${esc(t)}</button>`
const box=(k,t,v,disabled=false)=>`<label class="kc-check"><input type="checkbox" data-flag="${k}" ${v?'checked':''} ${disabled?'disabled':''}>${esc(t)}</label>`
function input(key,label,value,type='text'){
 const field=Array.isArray(type)?`<select class="input" data-field="${key}"><option value="">Seleccionar</option>${type.map(v=>`<option ${value===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`:
 `<input class="input" type="${type}" data-field="${key}" value="${esc(value)}" maxlength="160">`
 return `<label>${label}${field}</label>`
}
const auth=()=>typeof sessionToken==='string'&&!!sessionToken.trim()&&!(typeof familySessionToken!=='undefined'&&familySessionToken)&&!window.__familyDemoActive
const session=()=>typeof getSessionGeneration==='function'?getSessionGeneration():0
let cur,d,saved,rev,busy,msg,archives,month,dirty,gen,epoch=0,event,editing,ready
const cal=()=>window.CarpetaCalendarConfig?.getConfig?.()||{}
function reset(){
 epoch++;gen=session();d=saved=rev=event=null;editing=-1;month='';archives=[];busy=dirty=ready=false;msg=''
 const c=cal()
 cur={cycle:c.cycle||'2026-2027',start:c.cycleStart,end:c.cycleEnd,officialDays:c.officialDays,entity:c.entity,timeZone:c.timeZone}
 if(root())root().replaceChildren()
}
reset()
/** Nombre visible alineado con Evaluaciones. Nunca usar el ID como nombre. */
function roster(){
 return (window.state?.students||[]).filter(s=>s&&s.activo!==false&&s.active!==false).map(s=>({
   id:String(s.id??''),n:s.numeroLista??'',name:(typeof fullName==='function'&&fullName(s))||s.nombreCompleto||
     [s.apellidoPaterno||s.apellidos,s.apellidoMaterno,s.nombres].filter(Boolean).join(' ')||s.name||s.nombre||'Nombre pendiente'
 }))
}
/** KLMN23 · 15/12/2026 · Reutiliza la configuración docente del ciclo en curso sin copiarla al nuevo. */
function actual(){
 const c=window.state?.config||{}
 if(c.cicloEscolar&&c.cicloEscolar!==cur.cycle)return
 const map={school:'escuela',gradeGroup:'gradoGrupo',teacher:'docente',shift:'turno',cct:'cct',municipality:'municipio',zone:'zonaEscolar',sector:'sector',grade:'grado',group:'grupo'}
 for(const [k,key] of Object.entries(map))if(!cur[k]&&c[key])cur[k]=String(c[key])
}
/** Calcula requisitos, no visitas. Las preferencias son opcionales. */
function checks(){
 const info=['Misma escuela','Otra escuela'].includes(d.assignment)&&['school','teacher','shift','grade','group','timeZone'].every(k=>d[k]?.trim())
 let group=d.studentMode==='later'||(d.studentMode==='new'&&d.newNames.length>0)
 if(['mixed','all'].includes(d.studentMode)){
  const ids=new Set(roster().map(s=>s.id))
  group=d.assignment==='Misma escuela'&&d.selectedStudentIds.length>0&&d.selectedStudentIds.every(id=>ids.has(id))&&(d.studentMode==='mixed'||ids.size===d.selectedStudentIds.length)
 }
 return [info,!M.analyze(d).issues.length,group]
}
function avance(){return checks().filter(Boolean).length+' de 3 requisitos completos · Preferencias opcionales'}
function actualiza(){
 const p=root().querySelector('#avance52')
 if(p&&d){p.value=checks().filter(Boolean).length;root().querySelector('#texto52').textContent=avance()}
}
/** Importa una columna de nombres en memoria. Ninguna alta real. */
async function csv(el){
 const f=el.files[0],draft=d,stamp=epoch
 if(!f)return
 if(f.size>150000)throw Error()
 const rows=(await f.text()).trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>{
  const m=x.trim().match(/^"((?:[^"]|"")*)"$/)
  if(!m&&/[,";\t]/.test(x))throw Error()
  const v=(m?m[1].replaceAll('""','"'):x).trim()
  if(!v||v.length>160||/^[=+@-]|[\u0000-\u001f\ufffd]/.test(v))throw Error()
  return v
 })
 if(rows.shift()?.toLowerCase()!=='nombre'||!rows.length||rows.length+draft.newNames.length>250)throw Error()
 if(!auth()||gen!==session()||stamp!==epoch||d!==draft||busy||d.step!==3||!['new','mixed'].includes(d.studentMode))return
 if(confirm('¿Añadir '+rows.length+' propuestas para revisar?')){d.newNames.push(...rows);dirty=true;draw()}
}
/** Verifica solo el formato parcial producido localmente. Reconstruir el ZIP detecta contenido adicional. */
async function comprobarZip52(buf){
 const a=new Uint8Array(buf),v=new DataView(buf),dec=new TextDecoder('utf-8',{fatal:true})
 if(buf.byteLength>16000000)throw Error()
 const files={};let i=0
 for(const n of ['Parcial.json','Parcial.pdf','Parcial.xlsx','Manifiesto.json']){
  const size=v.getUint32(i+18,true),k=i+30+v.getUint16(i+26,true)
  if(dec.decode(a.slice(i+30,k))!==n||k+size>a.length)throw Error()
  files[n]=a.slice(k,k+size);i=k+size
 }
 const canonical=zip52(files)
 if(canonical.length!==a.length||a.some((x,j)=>x!==canonical[j]))throw Error()
 const p=JSON.parse(dec.decode(files['Parcial.json'])),m=JSON.parse(dec.decode(files['Manifiesto.json']))
 if(m.partial!==true||m.restorable!==false||p.restorable!==false||p.formatVersion!=='partial-52'||!Array.isArray(p.students)||p.manifest.students!==p.students.length||p.calendar.cycle!==p.cycle)throw Error()
 for(const n of Object.keys(files).slice(0,3)){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',files[n])),x=>x.toString(16).padStart(2,'0')).join('')
  if(hash!==m.sha256[n])throw Error()
 }
 return p.students.length
}
function verificaZip(){
 const el=root().querySelector('#kc-zip'),stamp=epoch
 el.value=''
 el.onchange=async()=>{
  const f=el.files[0];if(!f)return
  let msg='ZIP incompatible o alterado.'
  try{if(f.size<=16000000)msg='Exportación parcial coherente · '+await comprobarZip52(await f.arrayBuffer())+' alumnos. Sin firma. No restaura el ciclo.'}catch{}
  if(stamp===epoch&&auth()&&gen===session())alert(msg)
 }
 el.click()
}

function panel(){
 actual()
 return `<div class="kc-grid"><article><small>● CICLO ACTUAL</small><h2>${esc(cur.cycle)} · ${esc(cur.gradeGroup||'Sin configurar')}</h2>
 <p>${esc(cur.school||'Escuela sin configurar')} · ${esc(cur.teacher||'Docente sin configurar')}</p>
 <p>${fmt(cur.start)} – ${fmt(cur.end)}</p><b>${roster().length} activos · ${esc(cur.officialDays??'—')} días de referencia</b></article>
 <article><small>→ PRÓXIMO CICLO</small><h2>${esc(saved?.cycle||M.fresh(cur.cycle).cycle)}</h2>
 <p>${saved?esc(saved.status)+' · Paso '+saved.step+' de 5':rev?'Sin borrador':'Sin consulta confirmada'}</p>
 ${btn('start',saved?'Continuar preparación':'Preparar nuevo ciclo',true)} ${saved?btn('delete','Eliminar borrador'):''} ${btn('reload','Consultar servidor')}</article>
 <article><small>↓ EXPORTACIÓN DOCENTE</small><h3>Lista y calendario</h3><p>Solo los datos visibles y el calendario de referencia. No restaura el ciclo. Cierre bloqueado.</p>
 ${['PDF','XLSX','JSON','ZIP'].map(k=>btn('file'+k,k)).join(' ')} ${btn('verify','Verificar ZIP parcial')}<input type="file" hidden id="kc-zip" accept=".zip"></article>
 <article><small>◷ ARCHIVO HISTÓRICO</small><h3>Índice de ciclos</h3>${archives.length?archives.map(a=>`<p>${esc(a.cycle)} · ${esc(a.gradeGroup)} · Solo lectura</p>`).join(''):rev?'Sin ciclos archivados.':'Historial sin consultar.'}</article></div>`
}
function general(){
 return `<p>El grupo vigente se conserva. Si retomas un borrador anterior sin escuela elegida, vuelve a seleccionar los alumnos antes de guardar.</p>${input("assignment","¿Dónde trabajarás?",d.assignment,["Misma escuela","Otra escuela","Por definir"])}<div class="kc-fields">${input('cycle','Ciclo siguiente',d.cycle).replace('<input ','<input readonly ')}
 ${M.fields.map((k,i)=>input(k,fields[i],d[k],k==='grade'?['1.º','2.º','3.º','4.º','5.º','6.º']:k==='shift'?['Matutino','Vespertino','Tiempo completo','Otro']:'text')).join('')}</div>
 <details ${d.assignment==="Misma escuela"?"":"hidden"}><summary>Recuperar información del ciclo actual</summary>${M.fields.filter(k=>cur[k]).map(k=>box(k,fields[M.fields.indexOf(k)]+' · '+cur[k],false)).join('')}${btn('copy','Copiar selección')}</details>`
}
function calendar(){
 const a=M.analyze(d), months=[...new Set(a.days.map(x=>x.slice(0,7)))]
 if(!months.includes(month))month=months[0]
 const first=month?(new Date(month+'-01').getUTCDay()+6)%7:0
 const count=month?new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate():0
 return `<div class="kc-fields">${input('start','Inicio',d.start,'date')}${input('end','Fin',d.end,'date')}${input('target','Días de referencia',d.target,'number')}</div>
 <p class="kc-note">${a.days.length?"":"Indica el inicio y fin para calcular los días."}<span ${a.days.length?"":"hidden"}>${a.total} días lectivos · T1 / T2 / T3 &nbsp; ${a.counts.join(' / ')} · ${a.days.length-a.total} días sin clase</span></p>
 ${month?`<div class="kc-grid"><article>${input('month','Mes',month,months)}
 <div class="kc-days">${['L','M','X','J','V','S','D'].map(x=>'<b>'+x+'</b>').join('')}${'<i></i>'.repeat(first)}
 ${Array.from({length:count},(_,i)=>{
 const x=month+'-'+String(i+1).padStart(2,'0')
 return `<button type="button" data-k="day${x}" aria-label="${fmt(x)}" class="${a.work(x)?'yes':'no'}" ${a.days.includes(x)?'':'disabled'}>${i+1}${a.map.has(x)?'•':''}</button>`
 }).join('')}</div><p>Verde · Lectivo &nbsp; Gris · Sin clase &nbsp; • Evento</p></article>
 <article><b>${editing<0?'Nuevo evento':'Editar evento'}</b>
 ${input('ev.label','Motivo',event.label).replace('<input ','<input list="kc-types" ')}<datalist id="kc-types"><option>Vacaciones</option><option>CTE</option><option>Suspensión</option><option>Evaluación</option><option>Descarga administrativa</option><option>Festivo</option></datalist>
 <div class="kc-fields">${input('ev.start','Desde',event.start,'date')}${input('ev.end','Hasta',event.end,'date')}</div>
 ${input('effect','Cómputo',{off:'Sin clase',on:'Con clase',note:'Informativo'}[event.effect],['Sin clase','Con clase','Informativo'])}
 ${btn('event','Aceptar evento',true)} ${btn('clearEvent','Limpiar')}</article></div>`:''}
 ${d.events.map((e,i)=>`<p>${fmt(e.start)} – ${fmt(e.end)} · ${esc(e.label)} · ${esc({off:'Sin clase',on:'Con clase',note:'Informativo'}[e.effect])} ${btn('edit'+i,'Editar')} ${btn('remove'+i,'Quitar')}</p>`).join('')}
 <h3>Trimestres</h3>${btn('recalc','Recalcular días')}<div class="kc-terms">${d.terms.map((t,i)=>`<section><b>T${i+1}</b><div class="kc-fields">${['start','end'].map((k,j)=>input(i+'.'+k,['Inicio','Fin'][j],t[k],'date')).join('')}</div>
 <details><summary>Captura, registro y boletas</summary><div class="kc-fields">${M.extras.map((k,j)=>input(i+'.'+k,labels[j],t[k],'date')).join('')}</div></details></section>`).join('')}
 </div>${d.start&&d.end&&d.terms.every(t=>t.start&&t.end)?a.issues.map(esc).join(' '):'Completa los tres periodos para revisar el calendario.'}`
}
function tally(){
 if(!d.studentMode||d.studentMode==='later')return roster().length+' alumnos actuales · Selección pendiente'
 return `Continúan ${d.selectedStudentIds.length} · No continúan ${roster().length-d.selectedStudentIds.length} · Nuevos ${d.newNames.length} · Total ${d.selectedStudentIds.length+d.newNames.length}`
}
function group(){
 const mixed=d.studentMode==='mixed',add=mixed||d.studentMode==='new'
 return `<div class="kc-fields">${Object.keys(modes).filter(k=>d.assignment==="Misma escuela"||!["all","mixed"].includes(k)).map(k=>btn('mode'+k,modes[k],k===d.studentMode)).join('')}</div>
 ${!d.assignment?"<p>Elige la escuela en el paso 1 para conservar alumnos.</p>":""}<p class="kc-note" id="kc-total">${tally()}</p>
 ${mixed?`<input class="input" placeholder="Buscar nombre o número" data-search>${btn('all','Todos')} ${btn('none','Ninguno')}
 <div class="kc-list">${roster().map((s,i)=>box('id'+i,(s.n||'—')+' · '+s.name,d.selectedStudentIds.includes(s.id))).join('')}</div>`:''}
 ${add?`<label>Altas propuestas · un nombre por línea. Puedes pegar una columna de Excel<textarea data-add class="input" rows="5">${esc(d.newNames.join('\n'))}</textarea></label><p>Se guardan como propuesta, sin inscribir todavía.</p><p id="kc-dup"></p><label>Importar CSV de una columna con encabezado Nombre<input type="file" data-csv accept=".csv"></label>`:''}
 ${d.studentMode==='later'?'Completarás las inscripciones cuando recibas la lista.':''}`
}
function prefs(){
 return `<p>Preferencias para la transición futura. No se transfieren datos ahora.</p><div class="kc-prefs">${M.options.map((k,i)=>box(k,opt[i],d.keepConfig[k],i>=5&&!d.selectedStudentIds.length)).join('')}
 </div><p>Los nuevos registros de calificaciones, asistencias, tareas, pagos, observaciones y mensajes empezarán vacíos. Los permisos familiares requieren revisión independiente.</p>`
}
function review(){
 const listo=checks().every(Boolean)
 const a=M.analyze(d)
 return `<h3>${esc(cur.cycle)} → ${esc(d.cycle)}</h3><div class="kc-row"><b>Dato</b><strong>Vigente</strong><strong>Propuesto</strong></div>${M.fields.map((k,i)=>`<div class="kc-row"><b>${fields[i]}</b><span>${esc(cur[k]||'—')}</span><span>${esc(d[k]||'Pendiente')}</span></div>`).join('')}
 <p>${fmt(d.start)} – ${fmt(d.end)} · ${a.total} días · ${a.counts.join(' / ')}</p>
 <p>${esc(modes[d.studentMode]||'Grupo pendiente')} · ${tally()}</p>
 <p>Conservar · ${M.options.map((k,i)=>d.keepConfig[k]?opt[i]:null).filter(Boolean).join(', ')||'Nada seleccionado'}</p>
 <p>${a.issues.map(esc).join(' ')}</p>${checks().map((ok,i)=>ok?"":btn("go"+(i+1),"Revisar "+names[i])).join("")}<button type="button" class="btn primary" data-k="prepare" ${listo?"":"disabled"}>Marcar como preparado</button>`
}
/** 15/12/2026 · Exportación privada y parcial. Sin servicios externos ni escritura en Sheets. */
function partial52(){
 const students=roster().map(({name,n})=>({name,n}))
 const calendar=cal()
 if(calendar.cycle!==cur.cycle)throw Error('Calendario no disponible')
 return {formatVersion:'partial-52',restorable:false,cycle:cur.cycle,students,calendar,manifest:{students:students.length,partial:true}}
}
const bytes=s=>new TextEncoder().encode(s)
/** ZIP almacenado con CRC32 y directorio central para listas pequeñas. */
function zip52(files){
 const chunks=[],central=[]
 function pack(...sizes){
  const a=[]
  for(const [v,n] of sizes)for(let j=0;j<n;j++)a.push((v>>>(8*j))&255)
  return Uint8Array.from(a)
 }
 const u=n=>[n,2],v=n=>[n,4]
 let offset=0
 for(const [name,raw] of Object.entries(files)){
  const path=bytes(name),data=typeof raw==='string'?bytes(raw):raw
  let crc=-1
  for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const fields=[u(20),u(2048),u(0),u(0),u(33),v(~crc),v(data.length),v(data.length),u(path.length),u(0)]
  const local=pack(v(0x04034b50),...fields)
  chunks.push(local,path,data)
  central.push(pack(v(0x02014b50),u(20),...fields,u(0),u(0),u(0),v(0),v(offset)),path)
  offset+=local.length+path.length+data.length
 }
 const count=central.length/2
 chunks.push(...central,pack(v(0x06054b50),u(0),u(0),u(count),u(count),v(central.reduce((a,b)=>a+b.length,0)),v(offset),u(0)))
 const out=new Uint8Array(chunks.reduce((a,b)=>a+b.length,0));let i=0
 for(const b of chunks){out.set(b,i);i+=b.length}
 return out
}
/** XLSX con cadenas literales. Ningún nombre se evalúa como fórmula. */
function xlsx52(tables){
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',main='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
 const relation=items=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([k,t],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${k}" Target="${t}"/>`).join('')}</Relationships>`
 const ns=Object.keys(tables)
 const files={
 '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${ns.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
 '_rels/.rels':relation([['officeDocument','xl/workbook.xml']]),
 'xl/workbook.xml':`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${ns.map((k,i)=>`<sheet name="${k}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':relation(ns.map((_,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml']))}
 ns.forEach((k,i)=>{
  files['xl/worksheets/sheet'+(i+1)+'.xml']=`<worksheet xmlns="${main}"><cols><col min="1" max="1" width="22" customWidth="1"/><col min="2" max="3" width="54" customWidth="1"/></cols><sheetData>${tables[k].map((row,j)=>`<row r="${j+1}">${row.map((x,h)=>`<c r="${String.fromCharCode(65+h)}${j+1}" t="inlineStr"><is><t>${esc(x).replace(/[\x00-\x1f]/g,' ')}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`
 })
 return zip52(files)
}
/** Informe carta con saltos de página. Texto latino WinAnsi para acentos y ñ. */
function pdf52(tables,cycle){
 const pages=[]
 for(const [name,rows] of Object.entries(tables)){
   const lines=rows.slice(1).flatMap(row=>row.join('   |   ').replace(/\s+/g,' ').match(/.{1,72}/gu)||[''])
   do{pages.push([name,rows[0].join('   |   '),...lines.splice(0,36)])}while(lines.length)
 }
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',`<< /Type /Pages /Kids [${pages.map((_,i)=>(4+2*i)+' 0 R').join(' ')}] /Count ${pages.length} >>`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']
 const literal=s=>s.normalize('NFC').replace(/[^\x20-\xff]/g,'?').replace(/[\\()]/g,'\\$&')
 pages.forEach((lines,i)=>{
   let stream='BT /F1 15 Tf 40 750 Td (Carpeta Académica   /   '+literal(cycle)+'   /   Informe parcial) Tj\n/F1 10 Tf\n'
   for(const line of lines)stream+='0 -17 Td ('+literal(line)+') Tj\n'
   stream+='ET\nBT /F1 9 Tf 40 35 Td (Uso docente   -   No restaurable   -   '+(i+1)+' / '+pages.length+') Tj ET\n'
   objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5+2*i} 0 R >>`,`<< /Length ${stream.length} >>\nstream\n${stream}endstream`)
 })
 let s='%PDF-1.4\n',xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'
 objects.forEach((o,i)=>{xref+=String(s.length).padStart(10,'0')+' 00000 n \n';s+=(i+1)+' 0 obj\n'+o+'\nendobj\n'})
 s+=xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+s.length+'\n%%EOF'
 return Uint8Array.from(s,c=>c.charCodeAt(0))
}
async function files52(p,kind){
 const c=p.calendar
 const tables={Lista:[['N.º','Nombre'],...p.students.map(s=>[s.n,s.name])],Calendario:[['Periodo','Inicio','Fin'],[p.cycle,fmt(c.cycleStart),fmt(c.cycleEnd)],...Object.entries(c.trimesters||{}).map(([k,t])=>['T'+k,fmt(t.start),fmt(t.end)])]}
 const sources={JSON:()=>bytes(JSON.stringify(p,null,2)),PDF:()=>pdf52(tables,p.cycle),XLSX:()=>xlsx52(tables)}
 if(kind!=='ZIP')return sources[kind]()
 const files={},manifest={partial:true,restorable:false,sha256:{}}
 for(const [k,f] of Object.entries(sources)){
  const name='Parcial.'+k.toLowerCase(),data=f()
  files[name]=data
  manifest.sha256[name]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('')
 }
 files['Manifiesto.json']=JSON.stringify(manifest,null,2)
 return zip52(files)
}
async function export52(kind){
 const stamp=epoch
 if(!auth()||!confirm('Exportación parcial con nombres. Guarda el archivo en un lugar privado. ¿Descargar?'))return
 const data=await files52(partial52(),kind)
 if(!auth()||epoch!==stamp||gen!==session())return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
 a.download='Parcial_'+cur.cycle+'.'+kind.toLowerCase()
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
/** Estado aislado por sesión. Una respuesta tardía nunca sustituye la edición actual. */
function draw(){
 const r=root()
 if(!r)return
 if(!auth()||session()!==gen){reset();return}
 r.innerHTML=`<fieldset class="kc" ${busy?'disabled':''}><p role="status" class="kc-note">${esc(msg|| (rev?'Borradores conectados':'Modo temporal · se pierde al recargar'))}</p>${!d?panel():`<article><small>${esc(d.cycle)} · PASO ${d.step} DE 5</small>
 <nav>${names.map((n,i)=>btn('go'+(i+1),(i+1)+' · '+n,d.step===i+1)).join('')}</nav>
 <progress id="avance52" aria-label="Requisitos completos" max="3" value="${checks().filter(Boolean).length}"></progress><small id="texto52">${avance()}</small><h2>${names[d.step-1]}</h2>
 ${[general,calendar,group,prefs,review][d.step-1]()}
 <footer>${btn('cancel','Cancelar')} ${d.step>1?btn('prev','Anterior'):''} ${btn('save',rev?'Guardar borrador':'Guardar temporalmente')} ${d.step<5?btn('next','Siguiente',true):''}</footer></article>`}</fieldset>`
 r.oninput=e=>{change(e);actualiza()}
 r.onchange=e=>{
  if(e.target.hasAttribute('data-csv')){csv(e.target).catch(()=>alert('Revisa el archivo. Usa CSV UTF-8 con una columna Nombre.'));return}
  if(e.target.dataset.field==='assignment')draw()
  if(e.target.dataset.field==='start'||e.target.dataset.field==='end'||e.target.dataset.field==='month')draw()
 }
 r.onclick=e=>{
  const key=e.target.closest('[data-k]')?.dataset.k
  if(key&&!busy&&auth()&&gen===session())action(key).catch(()=>{if(gen===session())window.alert('No se completó la operación. Revisa los datos.')})
 }
}
function change(e){
 if(!d||busy||!auth()||gen!==session())return
 const el=e.target,k=el.dataset.field,f=el.dataset.flag
 if(el.hasAttribute('data-search')){
  root().querySelectorAll('.kc-list label').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(el.value.toLowerCase()));return
 }
 dirty=true
 if(k==='assignment'){
   if(d.assignment!==el.value&&(d.assignment||d.newNames.length||d.selectedStudentIds.length)&& !confirm('Cambiar de asignación limpia los datos de escuela y la propuesta del grupo. ¿Continuar?')){el.value=d.assignment;return}
   if(d.assignment!==el.value){
    if(d.assignment)for(const key of M.fields)d[key]=''
    d.assignment=el.value;d.selectedStudentIds=[];d.newNames=[];d.studentMode='';d.keepConfig.contacts=d.keepConfig.files=false
   }
 }else if(k==='month')month=el.value
 else if(k==='effect')event.effect={'Sin clase':'off','Con clase':'on',Informativo:'note'}[el.value]
 else if(k?.startsWith('ev.'))event[k.slice(3)]=el.value
 else if(k?.includes('.'))d.terms[+k[0]][k.slice(2)]=el.value
 else if(k)d[k]=el.value
 if(el.hasAttribute('data-add')){
   d.newNames=el.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
   root().querySelector('#kc-dup').textContent=duplicate()?'Revisa coincidencias de nombres. No se fusionarán.':''
 }
 if(f?.startsWith('id')){
   const id=roster()[+f.slice(2)].id
   d.selectedStudentIds=d.selectedStudentIds.filter(x=>x!==id)
   if(el.checked)d.selectedStudentIds.push(id)
 }else if(f&&d.step===4)d.keepConfig[f]=el.checked
 if(d.step===3){
   if(!d.selectedStudentIds.length)d.keepConfig.contacts=d.keepConfig.files=false
   root().querySelector('#kc-total').textContent=tally()
 }
}
function duplicate(){
 const list=d.newNames.map(n=>n.toLowerCase())
 return new Set(list).size!==list.length
}
function clearEvent(){event={start:'',end:'',effect:'off',label:''};editing=-1}
function pendingEvent(){return event&&(event.label||event.start||event.end)}
async function request(name,payload){
 const stamp=epoch
 busy=true;msg='Consultando…';draw()
 try{
  const response=await window.server(name,...(payload?[payload]:[]))
  if(stamp!==epoch||!auth()||session()!==gen)return
  const res=response?.data?.ok===true?response.data:response
  if(!res?.ok||typeof res.revision!=='string')throw Error()
  const read=name==='getSchoolCyclesState'
  if(read){
   if(res.contract!=='K52.1'||res.activeCycle?.cycle!==cal().cycle)throw Error()
   cur={...cur,...res.activeCycle};archives=res.archivedCycles||[]
  }else if(res.cycle!==payload.cycle||res.revision===rev||
   (name==='deleteNextCycleDraft'?res.deleted!==true:!res.nextCycleDraft))throw Error()
  saved=res.nextCycleDraft?M.normalize(res.nextCycleDraft,cur.cycle):null
  rev=res.revision
  d=null;dirty=false;msg=read?'Consulta completa':saved?'Borrador verificado en el servidor.':'Borrador eliminado.'
 }catch(err){
  if(stamp!==epoch)return
  msg=payload||rev?'No se pudo confirmar el cambio. Conserva tu edición y revisa posibles cambios en otro dispositivo.':'Sin conexión verificada a v52. Modo temporal · se pierde al recargar.'
 }finally{if(stamp===epoch){busy=false;draw()}}
}
async function sync(){
 if(!auth()||busy||d)return false
 if(gen!==session())reset()
 if(saved&&!rev&&!confirm('¿Descartar la copia temporal y consultar el servidor?'))return false
 ready=true
 await request('getSchoolCyclesState')
 return !!rev
}
function start(){
 if(!auth()||busy)return false
 if(gen!==session())reset()
 actual();d=saved?JSON.parse(JSON.stringify(saved)):M.fresh(cur.cycle)
 clearEvent();month='';dirty=false;msg='';draw();return true
}
async function action(k){
 if(k==='start')return start()
 if(k==='reload')return sync()
 if(k==='verify')return verificaZip()
 if(k.startsWith('file'))return export52(k.slice(4))
 if(k==='delete'){
  if(!saved||!confirm('¿Eliminar solo el borrador '+saved.cycle+'? El ciclo actual se conserva.'))return
  if(rev)return request('deleteNextCycleDraft',{revision:rev,cycle:saved.cycle})
  saved=null;msg='Se quitó el borrador temporal.';draw();return
 }
 if(!d)return
 const old=d.step
 if(k==='cancel'){
   if(dirty&&!confirm('¿Salir y descartar solo los cambios sin guardar?'))return
   d=null;dirty=false;msg=''
 }else if(k==='save'||k==='prepare'){
   if(pendingEvent())return alert('Acepta o limpia el evento pendiente.')
   let draft
   try{
    draft=M.normalize({...d,status:k==='prepare'?'Preparado':'Borrador'},cur.cycle)
    if(k==='prepare'&&['all','mixed'].includes(d.studentMode))mcRoster52(cur.cycle,roster(),draft)
   }catch(e){return alert('Revisa escuela, turno, docente, grado, grupo, zona horaria, fechas, trimestres y alumnos antes de preparar. Puedes guardar un borrador incompleto.')}
   if(duplicate()&&!confirm('Hay nombres iguales. ¿Confirmas que son personas distintas?'))return
   if(!confirm('¿Guardar '+draft.cycle+(rev?' en el servidor':' solo en esta pestaña hasta recargar')+'? El ciclo actual se conserva.'))return
   if(rev)return request('saveNextCycleDraft',{revision:rev,cycle:draft.cycle,draft})
   saved=draft;msg='Guardado temporal. Se pierde al recargar.';d=null;dirty=false
 }else{
   dirty=true
   if(k==='next'||k==='prev'||k.startsWith('go')){
    if(pendingEvent())return alert('Acepta o limpia el evento pendiente.')
    d.step=k==='next'?old+1:k==='prev'?old-1:+k.slice(2)
   }
   if(k==='copy'&&d.assignment==='Misma escuela'&&confirm('¿Sustituir los campos seleccionados?'))root().querySelectorAll('[data-flag]:checked').forEach(el=>{const key=el.dataset.flag;d[key]=cur[key]})
   if(k.startsWith('mode')||k==='all'||k==='none'){
    if(k.startsWith('mode')){
     const mode=k.slice(4);if(['mixed','all'].includes(mode)&&d.assignment!=='Misma escuela')return;if(mode===d.studentMode)return
     if(!['mixed','new'].includes(mode)&&d.newNames.length){
      if(!confirm('¿Quitar las altas propuestas?'))return
      d.newNames=[]
     }
     d.studentMode=mode
    }
    d.selectedStudentIds=k==='all'||d.studentMode==='all'?roster().map(x=>x.id):[]
    if(!d.selectedStudentIds.length)d.keepConfig.contacts=d.keepConfig.files=false
   }
   if(k.startsWith('day')){
     const x=k.slice(3)
     if(!event.start||event.end&&event.end!==event.start||x<event.start)event.start=x
     event.end=x
   }
   if(k==='event'){
     if(!event.effect||!event.label.trim()||!M.dates(event.start,event.end).length||event.start<d.start||event.end>d.end)return alert('Indica el motivo y un intervalo dentro del ciclo.')
     if(editing<0)d.events.push(event);else d.events[editing]=event
     clearEvent()
   }
   if(k==='clearEvent')clearEvent()
   if(k.startsWith('edit')){editing=+k.slice(4);event={...d.events[editing]}}
   if(k.startsWith('remove')&&confirm('¿Quitar este evento?')){d.events.splice(+k.slice(6),1);clearEvent()}
 }
 draw()
 if(old!==d?.step)root().scrollIntoView?.({block:'start'})
}
function mount(){
 const sec=document.getElementById('school-cycles')
 if(!sec)return
 function update(){
  if(!sec.classList.contains('active'))return
  if(!auth()||gen!==session())reset()
  if(!auth())return
  if(!ready&&!d)sync();else draw()
 }
 new MutationObserver(update).observe(sec,{attributes:true,attributeFilter:['class']})
 window.addEventListener('beforeunload',e=>{if(dirty||busy||saved&&!rev){e.preventDefault();e.returnValue=''}})
 update()
}
window.CarpetaSchoolCycles={reset,render:draw,startWizard:start,syncFromServer:sync,
 suggestNextCycle:x=>M.fresh(x).cycle,buildBackupPackage:()=>auth()?partial52():null,
 getState:()=>auth()&&gen===session()?JSON.parse(JSON.stringify({activeCycle:cur,nextCycleDraft:saved,wizardData:d,wizardStep:d?.step,archivedCycles:archives})):null}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount()
})()
