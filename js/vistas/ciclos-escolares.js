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
    d.calendarPending=Boolean(raw.calendarPending)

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

    if(!['mixed','all','later'].includes(d.studentMode))ensure(!d.selectedStudentIds.length)

    if(!['new','mixed','later'].includes(d.studentMode))ensure(!d.newNames.length)

    for(const k of options)d.keepConfig[k]=raw.keepConfig?.[k]===true

    if(!d.selectedStudentIds.length)d.keepConfig.contacts=d.keepConfig.files=false

    d.status=raw.status

    if(d.status==='Preparado'){

      ensure(['school','teacher','shift','grade','group','timeZone','studentMode'].every(k=>d[k])&&(Boolean(d.calendarPending)||!analyze(d).issues.length))

      ensure(d.studentMode==='later'||(d.studentMode==='new'?d.newNames.length:d.selectedStudentIds.length))

    }

    return d

  }

  return {fields,extras,options,fresh,valid,dates,analyze,normalize}

}

function mcRoster52(current, students, d) {

  const year=Number(current.slice(0,4))+1;

  if(d.cycle!==year+'-'+(year+1)) throw Error('Revisa el ciclo escolar siguiente.');

  if(!d.calendarPending){
    for(const [date,y] of [[d.start,year],[d.end,year+1]]){

      const t=Date.parse(date+'T00:00:00Z');

      if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||date.slice(0,4)!==String(y))

        throw Error('Revisa las fechas del ciclo.');

    }
  }

  const active=students.filter(s=>s&&s.activo!==false);

  const index=new Map(active.map(s=>[String(s.id),s]));

  const ids=Array.isArray(d.selectedStudentIds)?d.selectedStudentIds:[];

  

  if(active.some(s=>s.id==null||!String(s.id).trim())||index.size!==active.length||

    !Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!index.has(id))||

    !['new','mixed','all','later'].includes(d.studentMode)||

    (d.studentMode==='new'?ids.length!==0:d.studentMode==='later'?false:!ids.length)||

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

/** 15/12/2026 · Guía del calendario. Solo trabaja sobre la propuesta docente.

 * La referencia identificada se comprueba por SHA-256. Nunca traslada fechas a otro ciclo. */

// 15/12/2026 · Propuestas verificables. No interpretar colores ni símbolos como fechas.
function leerFechas(texto){
 const t=texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[–—]/g,'-')
 const meses='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
 const ciclos=[...t.matchAll(/ciclo\s+(?:escolar\s*)?[: ]*\b(20\d\d)\s*[-/]\s*(20\d\d)\b/g)].map(m=>m[1]+'-'+m[2])
 const dias=[...t.matchAll(/\b([12]\d\d)\s+dias\b/g)].map(m=>m[1])
 const inicio=[],fin=[]
 for(const l of t.split(/\n/)){
  const re=/\b(inicio|comienzo|fin|termino|finalizacion|ultimo dia)\s+(?:de(?:l)?\s+)?(?:clases|curso|ciclo(?: escolar)?)\s*[:.-]?\s*(\d{1,2})(?:\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*|\s+(?:de\s+)?([a-z]+)\s+(?:de[l]?\s+)?)(20\d\d)\b/g
  for(const m of l.matchAll(re)){
   const mes=+m[3]||meses.indexOf(m[4])+1
   const iso=m[5]+'-'+String(mes).padStart(2,'0')+'-'+m[2].padStart(2,'0')
   if(mes&&Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso)(['inicio','comienzo'].includes(m[1])?inicio:fin).push(iso)
  }
 }
 const single=arr=>new Set(arr).size===1?arr[0]:''
 return {cycle:single(ciclos),start:single(inicio),end:single(fin),target:single(dias),multiple:new Set(ciclos).size>1}
}
// Reconocimiento local de PDF e imágenes. El modelo se carga bajo demanda.
function ocrBytes325(name){const el=document.getElementById('asset-'+name);if(!el)throw Error('Motor OCR local no disponible');return Uint8Array.from(atob(el.textContent),c=>c.charCodeAt(0))}
function jsURL(data){return URL.createObjectURL(new Blob([data],{type:'text/javascript'}))}
async function ocr325(img,onTick){
 if(!document.getElementById('asset-worker')){
  if(typeof window!=='undefined'&&(!window.Tesseract||typeof window.Tesseract.recognize!=='function')&&typeof window.ensureTesseractLoaded==='function'){
   try{await window.ensureTesseractLoaded()}catch(_){}
  }
  if(typeof window!=='undefined'&&window.Tesseract&&typeof window.Tesseract.recognize==='function'){
   const runOne=async(item,idx,total)=>{
    const input=item instanceof Blob?item:new Blob([item],{type:'image/png'})
    const res=await window.Tesseract.recognize(input,'spa',{logger:m=>{
     if(m&&m.status==='recognizing text'&&typeof m.progress==='number'){
      onTick?.(Math.round(((idx+m.progress)/total)*100))
     }
    }})
    return res&&res.data&&res.data.text?res.data.text:''
   }
   if(Array.isArray(img)){
    const out=[]
    for(let i=0;i<img.length;i++)out.push(await runOne(img[i],i,img.length))
    return out
   }
   return await runOne(img,0,1)
  }
  throw Error('Motor OCR no disponible')
 }
 const u=jsURL(ocrBytes325('worker'))
 let w
 try{
  w=new Worker(u)
  return await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('Tiempo agotado')),90000)
   w.onerror=()=>{clearTimeout(timeout);reject(Error('Motor no disponible'))}
   w.onmessage=e=>{if(Number.isInteger(e.data.progress)){onTick?.(e.data.progress);return}clearTimeout(timeout);e.data.error?reject(Error('OCR')):resolve(e.data.text)}
   const wasm=ocrBytes325('wasm'),lang=ocrBytes325('lang')
   w.postMessage({wasm,lang,img},[wasm.buffer,lang.buffer,...(Array.isArray(img)?img.map(x=>x.buffer):[img.buffer])])
  })
 }finally{w?.terminate();URL.revokeObjectURL(u)}
}
// 18/12/2026 · Lectura medida por bytes locales, independiente del reconocimiento.
async function readBytes(file,update){
 const bytes=new Uint8Array(file.size)
 if(!file.size)throw Error('Archivo vacío')
 let loaded=0,last=-1
 while(loaded<file.size){
 const block=new Uint8Array(await file.slice(loaded,loaded+262144).arrayBuffer())
 if(!block.length)throw Error('Lectura incompleta')
 bytes.set(block,loaded);loaded+=block.length
 const p=Math.floor(100*loaded/file.size)
 if(p!==last){update(p);last=p}
 }
 return bytes
}
async function read325(file,notify){
 const bytes=await readBytes(file,p=>notify('Leyendo archivo local',p))
 notify('Preparando la página…',null)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 let text=''
 if(file.type==='application/pdf'){
  let u=null,wu=null,job=null
  try{
   let pdf=null
   if(document.getElementById('asset-pdf')&&document.getElementById('asset-pdfworker')){
    u=jsURL(ocrBytes325('pdf'));wu=jsURL(ocrBytes325('pdfworker'))
    pdf=await import(u);pdf.GlobalWorkerOptions.workerSrc=wu
   }else{
    if(typeof window!=='undefined'&&!window.pdfjsLib&&typeof window.ensurePdfJsLoaded==='function'){
     try{await window.ensurePdfJsLoaded()}catch(_){}
    }
    if(typeof window!=='undefined'&&window.pdfjsLib){
     pdf=window.pdfjsLib
     if(pdf.GlobalWorkerOptions&&!pdf.GlobalWorkerOptions.workerSrc){
      pdf.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
     }
    }else{
     throw Error('Lector PDF no disponible')
    }
   }
   job=pdf.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,enableXfa:false,maxImageSize:40000000})
   job.onPassword=()=>job.destroy()
   const doc=await job.promise,page=await doc.getPage(1),size=page.getViewport({scale:1})
   const view=page.getViewport({scale:2100/Math.max(size.width,size.height)})
   canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height)
   const words=await page.getTextContent()
   text=words.items.map(i=>(i.str||'')+(i.hasEOL?'\n':' ')).join('')
   await page.render({canvasContext:ctx,viewport:view}).promise
  }finally{await job?.destroy();if(u)URL.revokeObjectURL(u);if(wu)URL.revokeObjectURL(wu)}
 }else{
  const bitmap=await createImageBitmap(new Blob([bytes],{type:file.type}))
  const scale=Math.min(2,2100/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.ceil(bitmap.width*scale);canvas.height=Math.ceil(bitmap.height*scale)
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 }
 if(!leerFechas(text).start||!leerFechas(text).end){
  notify('Preparando el reconocimiento…',null)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  try{text+='\n'+await ocr325(new Uint8Array(await blob.arrayBuffer()),p=>notify('Reconociendo texto',p))}catch(e){if(!text.trim())throw e}
 }
 notify('Comprobando fechas, símbolos y días de clase…',null);await paintPause()
 const out=leerFechas(text)
 if(!out.multiple&&Math.abs(canvas.width/canvas.height-1320/1020)<.02){
 const mini=document.createElement('canvas');mini.width=1320;mini.height=1020
 const g=mini.getContext('2d');g.drawImage(canvas,0,0,1320,1020)
 const v=proposalVisual(scan(g.getImageData(0,0,1320,1020).data,out.cycle))
 if(v){
 v.cycle=out.cycle;v.target=out.target||''
 proposed(v).forEach((t,i)=>Object.assign(v.terms[i],t))
 out.visual=v;out.preview=canvas.toDataURL('image/jpeg',.94)
 }
 }
 return out
}

// 18/12/2026 · Importación local reversible en el único formulario del borrador.
// 18/12/2026 · Firma de lectura local. Cada avance corresponde a una etapa terminada.
function penText(n,label){return Number.isFinite(n)?label+' · '+n+' %':label}
function showPen(el,n,label){
 const art=el.querySelector('.penArt')
 if(!art||art.dataset.phase!==label){el.innerHTML=pencil(n,label);return}
 art.style.setProperty('--filled',(n??0)+'%')
 art.nextElementSibling.textContent=penText(n,label)
}
function pencil(stage,label){
 return '<div class="penLoad" role="status"><div aria-hidden="true" class="penArt'+(stage==null?' waiting':'')+'" data-phase="'+esc(label)+'" style="--filled:'+(stage??0)+'%"><svg viewBox="0 0 180 24"><rect x="1" y="2" width="26" height="20" rx="6" fill="#ef7782"/><path fill="#ffc237" d="M24 2H155L179 12 155 22H24Z"/><path fill="#d78214" d="M24 16H155V22H24Z"/><path fill="#ffe797" d="M24 2H155V7H24Z"/><path fill="#f5d1a5" d="M155 2L179 12 155 22 151 17 155 12 151 7Z"/><path fill="#12354b" d="M168 7.5L179 12 168 16.5Z"/><rect x="15" y="2" width="13" height="20" fill="#87bac0"/><path stroke="#386872" stroke-width="2" d="M18 2V22M25 2V22"/><path fill="none" stroke="#72532c" stroke-width="1.2" d="M7 2H155L179 12 155 22H7Q1 22 1 16V8Q1 2 7 2Z"/></svg></div><span>'+esc(penText(stage,label))+'</span></div>'
}
const paintPause=()=>new Promise(resolve=>setTimeout(resolve,16))
function fileMark(el){
 const node=document.createElement('div');el.after(node)
 return (n,text)=>{if(!text)node.remove();else showPen(node,n,text)}
}
// 18/12/2026 · Avisos compartidos. Escape y la acción secundaria conservan el estado.
function ask(message,yes='',no='Cancelar',title=''){
 const target=document.activeElement, token=gen
 return new Promise(resolve=>{
 const panel=document.createElement('dialog')
 const danger=/^(Eliminar|Quitar|Salir|Descartar|Reemplazar|Cambiar)/.test(yes)
 const good=message.startsWith('Exportación parcial coherente')
 panel.className='inkDialog'+(danger?' caution':'')
 panel.setAttribute('aria-labelledby','inkTitle')
 panel.setAttribute('aria-describedby','inkBody')
 panel.innerHTML='<header><span aria-hidden="true">'+(good?'✓':yes?'?':'!')+'</span><h2 id="inkTitle">'+(good?'Verificación terminada':yes?(yes==='Descargar'?'Descarga privada':'Confirma el cambio'):'Revisa este detalle')+'</h2></header><p id="inkBody"></p><footer></footer>'
 panel.querySelector('p').textContent=message
 if(title){panel.querySelector('h2').textContent=title;panel.querySelector('header span').textContent='?';panel.querySelector('p').style.whiteSpace='pre-line'}
 const add=(label,ok)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>panel.close(ok?'ok':'cancel');panel.querySelector('footer').append(b)}
 if(yes)add(no,false)
 add(yes||'Entendido',true)
 panel.onclose=()=>{panel.remove();if(target?.isConnected)target.focus({preventScroll:true});resolve(panel.returnValue==='ok'&&token===gen&&auth()&&session()===gen)}
 document.body.append(panel);panel.showModal()
 })
}

function askWith(label,text){return ask(text,label,label==='Reemplazar'?'Conservar':'Cancelar')}
let ink=null,reading=false;let sourceURL='',sourceText='',sourceEpoch=0,previous=null
function releaseSource(){
 sourceEpoch++
 if(sourceURL)URL.revokeObjectURL(sourceURL)
 reading=false;sourceURL=sourceText='';previous=null
}
async function fillCalendar(p,file){
 const v=p.visual||p
 if(!p.cycle&&!v.cycle)return 'No se pudo identificar el ciclo o sus fechas. Se conserva tu calendario.'
 if(p.multiple||p.cycle!==d.cycle||v.cycle!==d.cycle)return 'Ciclo distinto al propuesto. Se conserva tu calendario.'
 if((v.start&&v.start.slice(0,4)!==d.cycle.slice(0,4))||(v.end&&v.end.slice(0,4)!==d.cycle.slice(-4))||(v.start&&v.end&&v.start>v.end))return 'Fechas incompatibles. Revisa el documento.'
 const changes={}
 for(const k of ['start','end','target'])if(v[k])changes[k]=v[k]
 if(!Object.keys(changes).length)return 'Sin datos reconocibles. Puedes continuar manualmente.'
 if(p.visual){changes.events=v.events;changes.terms=v.terms}
 const {start,end,target,terms,events}=d
 if(pendingEvent())return 'Termina de editar el evento y vuelve a cargar el archivo.'
 if((start||end||target||events.length||terms.some(t=>Object.values(t).some(Boolean)))&&!await askWith('Reemplazar',p.visual?'¿Reemplazar las fechas, periodos y eventos del borrador local?':'¿Actualizar los datos detectados y conservar los demás? Revisa los eventos y periodos existentes.'))return 'Se conservó tu borrador.'
 const url=URL.createObjectURL(file)
 previous=JSON.parse(JSON.stringify({start,end,target,terms,events}))
 if(sourceURL)URL.revokeObjectURL(sourceURL)
 sourceURL=url
 Object.assign(d,changes);month=d.start.slice(0,7);dirty=true;clearEvent()
 return p.visual?'✓ Calendario cargado. Verifica las fechas y revisa Trimestres.':'Lectura parcial. Revisa los campos y completa los eventos y periodos pendientes.'
}
async function loadSource(file){

 if(!file||!d||d.step!==2)return

 if(!['application/pdf','image/png','image/jpeg','image/webp'].includes(file.type)||file.size>32*1024*1024)return ask('Usa un PDF, PNG, JPEG o WebP de hasta 32 MB.')


 const id=++sourceEpoch,owner=d
 const vigente=()=>id===sourceEpoch&&d===owner&&auth()&&session()===gen
 const notice=(x,n)=>{if(vigente()){ink=n;sourceText=x;const el=root().querySelector('#lector-estado');if(el)showPen(el,n,x)}}
 ink=null;reading=true;sourceText='Abriendo el documento en este dispositivo…';draw()
 try{
  await new Promise(done=>setTimeout(done,16));if(!vigente())return;const p=await read325(file,notice)
  if(!vigente())return

 if(d.step!==2){reading=false;sourceText='Lectura interrumpida. Vuelve a elegir el archivo.';return}
 notice('Revisando los datos del calendario…',null)
 const result=await fillCalendar(p,file)
 if(!vigente())return
 if(result.startsWith('✓')||result.startsWith('Lectura parcial')){notice(result.startsWith('✓')?'✓ Calendario leído':'✓ Lectura parcial terminada',100);await new Promise(done=>setTimeout(done,300))}
 if(!vigente())return
 reading=false;sourceText=result
 }catch(e){if(!vigente())return;reading=false;sourceText='No se pudo completar la lectura. Puedes continuar manualmente.'}
 if(d.step===2)draw()
}

function rules324(){
 const current=d.cycle==='2026-2027'
 return ask(current?'Quintana Roo · Referencia 2026–2027, pp. 128 y 140.\n\nT1 · Inicio del ciclo a noviembre.\nT2 · Diciembre a marzo.\nT3 · Abril al cierre del ciclo.\n\nPara captura y comunicación a familias, revisa las fechas de cada trimestre con la guía vigente y tu escuela.':'Falta la guía de este ciclo. Confirma las fechas con tu escuela antes de usar las sugerencias.','','','Guía operativa · '+d.cycle)
}

function sourceCard(){
 if(reading)return '<div id="lector-estado">'+pencil(ink,sourceText)+'</div>'
 return '<div class="vx">'+btn('chooseDoc',sourceURL?'Cambiar documento':'Cargar PDF o imagen',true)+(!rangeOK()?btn('deferCalendar','Agregar después'):'')+'<input type="file" data-school-source hidden style="display:none" accept="application/pdf,image/png,image/jpeg,image/webp" aria-label="Calendario escolar">'+(sourceURL?'<a target="_blank" rel="noopener" href="'+esc(sourceURL)+'">Ver archivo cargado</a>':'')+'</div><p id="lector-estado" role="status">'+esc(sourceText||'Usa la página completa de la SEQ o escribe las fechas. Solo se lee la primera página en este dispositivo.')+'</p>'
}

function rangeOK(){

 return M.dates(d.start,d.end).length>0&&d.start.slice(0,4)===d.cycle.slice(0,4)&&d.end.slice(0,4)===d.cycle.slice(-4)

}

function proposed(draft=d){
 return bounds(draft)
}
function bounds(d){

 const [y,z]=d.cycle.split('-')

 const a=M.analyze(d)

 // Los días con clase solo aproximan los hábiles administrativos. Validar con la escuela.

 const last=x=>a.days.filter(day=>day<=x&&day.slice(0,7)===x.slice(0,7)&&a.work(day)).pop()||''

 return [{start:d.start,end:last(y+'-11-30')},{start:y+'-12-01',end:last(z+'-03-31')},{start:z+'-04-01',end:a.days.filter(a.work).pop()||''}]

}

function resultText(){

 if(!rangeOK())return 'Calendario pendiente. Indica el inicio y el fin de '+d.cycle+' o elige Agregar después.'

 const a=M.analyze(d),ready=d.terms.every(t=>t.start&&t.end)

 const delta=a.total-Number(d.target)

 const ref=!d.target?'Sin meta indicada.':delta===0?'Coincide con la referencia.':Math.abs(delta)+' días '+(delta>0?'por encima':'por debajo')+' de la referencia de '+d.target+'.'

 const gaps=ready?a.days.filter(x=>a.work(x)&&!d.terms.some(t=>t.start<=x&&x<=t.end)):[]

 return [a.total+' días lectivos provisionales · '+(a.days.length-a.total)+' sin clase.',ref,ready?'T1 / T2 / T3 · '+a.counts.join(' / '):'Trimestres pendientes. Puedes usar la propuesta por meses.',gaps.length?'Sin trimestre · '+gaps.slice(0,8).map(fmt).join(', ')+(gaps.length>8?' y '+(gaps.length-8)+' más.':''):'',...a.issues.filter(x=>!x.includes('sin trimestre')&&!x.includes('no coinciden')&&(ready||!x.startsWith('Revisa los límites'))),pendingEvent()?'El evento pendiente no se ha contado. Pulsa Aceptar evento.':''].filter(Boolean).join(' ')

}

function refreshCount(manual=false){

 const out=root()?.querySelector?.('#kc-count')

 if(!out)return

 out.textContent=(manual?(rangeOK()?'Recalculado · ':'Faltan fechas · '):'')+resultText()

 if(manual){out.focus?.({preventScroll:true});out.scrollIntoView?.({block:'nearest'})}

}




let cur,d,saved,rev,busy,msg,archives,month,dirty,gen,epoch=0,event,editing,ready,wizardVisible=false,rosterReady=false,teacherLookupStarted=false
let confirmedNoActive=false,startNewCycleMode=false,draftLogoPayload=null,draftLogoMsg='',draftLogoErr=false,confirmCycleDialog=null,serverUnsupported=false
/** Fase 2 · Consulta del ZIP histórico dentro de la vista docente habitual.
 * Los datos son memoria de la sesión; no usan localStorage ni el padrón activo.
 * La tabla se construye con textContent, nunca con HTML devuelto por el servidor.
 */
let archivedDialog=null
function closeArchive52(){
 const dialog=archivedDialog
 archivedDialog=null
 if(dialog){dialog.__dispose?.();if(dialog.open)dialog.close();dialog.remove()}
}
async function archiveRpc52(payload){
 const r=await window.server('getArchivedCycleData',payload)
 const data=r?.data?.ok===true?r.data:r
 if(!data||data.ok!==true||data.readOnly!==true||data.contract!=='K52.ARCHIVE.2'||
    data.cycle!==payload.cycle||data.mode!==(payload.mode||'summary'))
  throw Error('El servidor no confirmó una consulta histórica válida.')
 return data
}
function openArchived52(record){
 if(!auth()||session()!==gen||!record||!/^20\d{2}-20\d{2}$/.test(String(record.cycle)))return
 closeArchive52()
 const stamp=epoch, token=gen, oldFocus=document.activeElement
 const dialog=document.createElement('dialog')
 archivedDialog=dialog
 dialog.className='kc-history-dialog'
 dialog.setAttribute('aria-labelledby','kc-history-title')
 dialog.innerHTML=`<style>
.kc-history-dialog{box-sizing:border-box;width:min(1120px,95vw);max-width:none;max-height:92vh;overflow:auto;border:1px solid #d3e0e5;border-radius:18px;padding:0;background:#fff;color:#14334b;font-family:inherit;box-shadow:0 24px 80px #0b27435c}
.kc-history-dialog::backdrop{background:#09293f9c}
.kc-history-dialog *{box-sizing:border-box}
.kc-history-dialog .kh-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;background:#123c5b;color:#fff;padding:22px 26px}
.kc-history-dialog .kh-top h2{font-size:clamp(20px,3vw,27px);margin:4px 0;color:#fff;line-height:1.25}
.kc-history-dialog .kh-top p{font-size:13px;margin:0;color:#d4e6eb}
.kc-history-dialog .kh-body{padding:20px 26px 24px;display:grid;gap:16px}
.kc-history-dialog .kh-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.kc-history-dialog .kh-metrics div{border:1px solid #d8e7e9;background:#f5faf9;padding:12px;border-radius:12px;display:grid;gap:4px}
.kc-history-dialog .kh-metrics small{font-size:12px;color:#34576c}
.kc-history-dialog .kh-metrics strong{font-size:24px;font-weight:750;color:#096d75}
.kc-history-dialog .kh-tools{display:flex;align-items:end;gap:8px;flex-wrap:wrap}
.kc-history-dialog label{font-size:12px;color:#34576c;font-weight:650;display:grid;gap:5px;flex:1;min-width:155px}
.kc-history-dialog button,.kc-history-dialog input,.kc-history-dialog select{font:inherit;font-size:14px;border:1px solid #bed0d7;border-radius:8px;min-height:40px;padding:8px 12px;background:#fff;color:#123c5b}
.kc-history-dialog button{white-space:nowrap;cursor:pointer;font-weight:650}
.kc-history-dialog button:disabled{opacity:.45;cursor:default}
.kc-history-dialog button.kh-primary{background:#087f85;color:#fff;border-color:#087f85}
.kc-history-dialog button:focus-visible,.kc-history-dialog input:focus-visible,.kc-history-dialog select:focus-visible{outline:3px solid #e3b530;outline-offset:2px}
.kc-history-dialog .kh-state{font-size:13px;color:#34576c;min-height:20px;margin:0}
.kc-history-dialog .kh-state[data-error=true]{color:#a22b38}
.kc-history-dialog .kh-scroll{border:1px solid #d7e3e7;border-radius:10px;overflow:auto;max-height:48vh}
.kc-history-dialog table{border-collapse:collapse;width:100%;font-size:13px;text-align:left}
.kc-history-dialog th,.kc-history-dialog td{padding:10px 12px;border-bottom:1px solid #e0eaed;vertical-align:top;max-width:400px;overflow-wrap:anywhere;min-width:90px}
.kc-history-dialog th{position:sticky;top:0;background:#e8f1f3;color:#193e56;z-index:1}
.kc-history-dialog tr:nth-child(even) td{background:#f8fbfc}
.kc-history-dialog .kh-foot{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap;font-size:13px;color:#34576c}
.kc-history-dialog .kh-pages{display:flex;align-items:center;gap:8px}
.kc-history-dialog .kh-empty{padding:28px;text-align:center;color:#34576c;margin:0}
@media(max-width:620px){.kc-history-dialog .kh-top,.kc-history-dialog .kh-body{padding:14px}.kc-history-dialog .kh-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.kc-history-dialog .kh-tools label{min-width:100%;width:100%}.kc-history-dialog .kh-tools button{flex:1}.kc-history-dialog .kh-foot{justify-content:center}.kc-history-dialog .kh-scroll{max-height:40vh}}
</style><div class="kh-top"><div><p>Gestión de ciclos escolares · Solo lectura</p><h2 id="kc-history-title"></h2><p id="kh-meta"></p></div><button type="button" id="kh-close" aria-label="Cerrar archivo">Cerrar ×</button></div>
<div class="kh-body"><div class="kh-metrics" aria-label="Resumen del archivo"></div>
<div class="kh-tools"><label>Información archivada<select id="kh-table" disabled></select></label><label>Buscar registro<input id="kh-search" type="search" maxlength="80" placeholder="Escribe para buscar" disabled></label><button type="button" id="kh-go" disabled>Buscar</button><button type="button" class="kh-primary" id="kh-download" disabled>Descargar ZIP original</button></div>
<p class="kh-state" id="kh-state" role="status" aria-live="polite">Verificando respaldo…</p>
<div class="kh-scroll" tabindex="0" aria-label="Registros archivados"><table hidden><thead></thead><tbody></tbody></table><p class="kh-empty">Consultando el archivo histórico.</p></div>
<div class="kh-foot"><span id="kh-count"></span><div class="kh-pages"><button type="button" id="kh-prev" disabled>Anterior</button><span id="kh-page">—</span><button type="button" id="kh-next" disabled>Siguiente</button></div></div></div>`
 const q=s=>dialog.querySelector(s)
 const table=q('#kh-table'), search=q('#kh-search'), go=q('#kh-go'), download=q('#kh-download'), prev=q('#kh-prev'), next=q('#kh-next')
 let catalog=[],page=1,pages=1,query='',currentKey='',seq=0,downloading=false,loading=false,disposed=false,sessionTimer=null
 const valid=()=>!disposed&&archivedDialog===dialog&&dialog.isConnected&&stamp===epoch&&token===gen&&auth()&&session()===token&&Boolean(document.getElementById('school-cycles')?.classList.contains('active'))
 const status=(message,error=false)=>{q('#kh-state').textContent=message;q('#kh-state').dataset.error=String(error)}
 const setControls=()=>{table.disabled=!catalog.length;search.disabled=!catalog.length;go.disabled=!catalog.length||loading;download.disabled=!catalog.length||downloading;prev.disabled=loading||page<=1;next.disabled=loading||!currentKey||page>=pages}
 const truncateTable=()=>{q('thead').replaceChildren();q('tbody').replaceChildren();q('table').hidden=true;q('.kh-empty').hidden=false;q('.kh-empty').textContent='Consultando registros…';q('#kh-count').textContent='';q('#kh-page').textContent='—'}
 function renderTable(data){
  if(!Array.isArray(data.columns)||!data.columns.every(c=>typeof c==='string')||!Array.isArray(data.rows)||
      data.rows.length>50||data.rows.some(r=>!Array.isArray(r)||r.length!==data.columns.length)||
      !Number.isInteger(data.page)||!Number.isInteger(data.pages)||data.page<1||data.pages<data.page||
      !Number.isInteger(data.filteredTotal)||!Number.isInteger(data.total)||data.filteredTotal<0||data.total<data.filteredTotal)
   throw Error('Tabla histórica inválida.')
  const head=document.createElement('tr')
  for(const c of data.columns){const th=document.createElement('th');th.scope='col';th.textContent=c;head.append(th)}
  q('thead').replaceChildren(head)
  const body=document.createDocumentFragment()
  for(const row of data.rows){
   const tr=document.createElement('tr')
   for(const value of row){const td=document.createElement('td');td.textContent=value==null?'':typeof value==='boolean'?(value?'Sí':'No'):String(value);tr.append(td)}
   body.append(tr)
  }
  q('tbody').replaceChildren(body)
  q('table').hidden=!data.rows.length;q('.kh-empty').hidden=!!data.rows.length
  if(!data.rows.length)q('.kh-empty').textContent=data.total?'No hay registros que coincidan con tu búsqueda.':'Esta tabla no tiene registros archivados.'
  page=data.page;pages=data.pages
  q('#kh-count').textContent=data.filteredTotal+' de '+data.total+' registros'
  q('#kh-page').textContent='Página '+page+' de '+pages
  status(data.name+' · Respaldo verificado')
 }
 async function load(pageNum=1){
  if(!valid()||!catalog.some(t=>t.key===table.value))return
  const serial=++seq,key=table.value
  loading=true;currentKey=key;truncateTable();status('Consultando registros…');setControls()
  try{
   const data=await archiveRpc52({cycle:record.cycle,mode:'table',table:key,page:pageNum,limit:25,search:query})
   if(!valid()||serial!==seq||table.value!==key)return
   if(data.table!==key)throw Error('La tabla recibida no coincide.')
   renderTable(data)
  }catch(e){
   if(valid()&&serial===seq){truncateTable();q('.kh-empty').textContent='No se pudo consultar la tabla.';status('La consulta no se confirmó. Intenta nuevamente.',true);page=pages=1;currentKey=''}
  }finally{if(valid()&&serial===seq){loading=false;setControls()}}
 }
 async function initial(){
  try{
   const data=await archiveRpc52({cycle:record.cycle,mode:'summary'})
   if(!valid())return
   if(!data.archive||data.archive.cycle!==record.cycle||data.archive.status!=='Archivado'||!data.coverage||!Array.isArray(data.tables)||
      !data.tables.length||data.tables.some(t=>typeof t.key!=='string'||typeof t.name!=='string'||typeof t.category!=='string'||!Number.isInteger(t.total)||t.total<0))
     throw Error('Índice de archivo incompatible.')
   catalog=data.tables
   q('#kh-meta').textContent=[data.archive.school,data.archive.gradeGroup,data.archive.closedAt?'Cierre: '+String(data.archive.closedAt).slice(0,10):''].filter(Boolean).join(' · ')
   const metrics=[['Alumnos',catalog.find(t=>t.key==='academic:Alumnos')?.total??'—'],['Registros de asistencia',catalog.find(t=>t.key==='academic:Registro')?.total??'—'],['Hojas del respaldo',data.coverage.academic+data.coverage.payments],['Fotos en el ZIP',data.coverage.photos]]
   const boxes=metrics.map(([label,value])=>{const box=document.createElement('div');const a=document.createElement('small'),b=document.createElement('strong');a.textContent=label;b.textContent=String(value);box.append(a,b);return box})
   q('.kh-metrics').replaceChildren(...boxes)
   const groups=new Map()
   for(const item of catalog){if(!groups.has(item.category)){const g=document.createElement('optgroup');g.label=item.category;table.append(g);groups.set(item.category,g)}const o=document.createElement('option');o.value=item.key;o.textContent=item.name+' ('+item.total+')';groups.get(item.category).append(o)}
   table.value=catalog.some(t=>t.key==='academic:Alumnos')?'academic:Alumnos':catalog[0].key
   setControls();await load()
  }catch(e){if(valid()){status('No se pudo verificar el archivo histórico. Cierra y vuelve a consultar.',true);q('.kh-empty').textContent='Archivo no disponible.'}}
 }
 async function saveZip(){
  if(!valid()||downloading)return
  if(!window.confirm('Este ZIP contiene información escolar privada. ¿Deseas descargar una copia?'))return
  downloading=true;setControls();status('Preparando ZIP original…')
  try{
   const data=await archiveRpc52({cycle:record.cycle,mode:'download'})
   if(!valid())return
   if(data.name!=='Respaldo_escolar_'+record.cycle+'.zip'||!Number.isInteger(data.bytes)||data.bytes<4||data.bytes>6291456||typeof data.base64!=='string'||data.base64.length>8388608)throw Error('ZIP inválido.')
   const bytes=Uint8Array.from(atob(data.base64),c=>c.charCodeAt(0))
   if(bytes.length!==data.bytes||bytes[0]!==80||bytes[1]!==75||bytes[2]!==3||bytes[3]!==4)throw Error('ZIP inválido.')
   if(!valid())return
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),link=document.createElement('a')
   link.href=url;link.download=data.name;document.body.append(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(url),10000)
   status('ZIP original descargado. Consérvalo en un lugar privado.')
  }catch(e){if(valid())status('No se pudo descargar el respaldo original.',true)}
  finally{if(valid()){downloading=false;setControls()}}
 }
 dialog.__dispose=()=>{disposed=true;seq++;clearInterval(sessionTimer);q('thead').replaceChildren();q('tbody').replaceChildren();catalog=[]}
 dialog.onclose=()=>{if(archivedDialog===dialog)closeArchive52();if(oldFocus?.isConnected&&auth()&&session()===token)oldFocus.focus({preventScroll:true})}
 q('#kh-close').onclick=()=>dialog.close()
 table.onchange=()=>{query='';search.value='';load(1)}
 go.onclick=()=>{query=search.value;load(1)}
 search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!go.disabled)go.click()}}
 prev.onclick=()=>load(page-1);next.onclick=()=>load(page+1);download.onclick=saveZip
 q('#kc-history-title').textContent='Archivo histórico '+record.cycle
 document.body.append(dialog);dialog.showModal()
 sessionTimer=setInterval(()=>{if(!valid())closeArchive52()},250)
 initial()
}


const cal=()=>window.CarpetaCalendarConfig?.getConfig?.()||{}

let activeEditMode='',activeEditOpId=''

function reset(){

 closeArchive52();closeConfirmDialog52();confirmedNoActive=false;startNewCycleMode=false;draftLogoPayload=null;draftLogoMsg='';draftLogoErr=false;activeEditMode='';activeEditOpId='';serverUnsupported=false;releaseSource()

 epoch++;wizardVisible=false;rosterReady=false;teacherLookupStarted=false;gen=session();d=saved=rev=event=null;editing=-1;month='';archives=[];busy=dirty=ready=false;msg=''

 const c=cal()

 cur={cycle:c.cycle||'2026-2027',start:c.cycleStart,end:c.cycleEnd,officialDays:c.officialDays,entity:c.entity,timeZone:c.timeZone}

 if(root())root().replaceChildren()

}

reset()

/** Nombre visible alineado con Evaluaciones. Nunca usar el ID como nombre. */

function roster(){
 if(cur?.phase3Isolation===true)return cur.initialRoster.map(s=>({id:s.id,n:'',name:s.name}));
 return (window.state?.students||[]).filter(s=>s&&s.activo!==false&&s.active!==false).map(s=>({

   id:String(s.id??''),n:s.numeroLista??'',name:(typeof fullName==='function'&&fullName(s))||s.nombreCompleto||

     [s.apellidoPaterno||s.apellidos,s.apellidoMaterno,s.nombres].filter(Boolean).join(' ')||s.name||s.nombre||'Nombre pendiente'

 }))

}

/** KLMN23 · 15/12/2026 · Reutiliza la configuración docente del ciclo en curso sin copiarla al nuevo. */

function actual(){
 if(cur?.phase3Isolation===true)return;

 // 19/12/2026 · Consultar el calendario al mostrar la vista, incluso si cargó después del asistente.
 const reference=cal()
 if(reference.cycle===cur.cycle){
  for(const [key,source] of Object.entries({start:'cycleStart',end:'cycleEnd',officialDays:'officialDays',entity:'entity',timeZone:'timeZone'})){
   if((cur[key]==null||cur[key]==='')&&reference[source]!=null&&reference[source]!=='')cur[key]=reference[source]
  }
 }

 const c=window.state?.config||{}
 const cycle=String(c.cicloEscolar??'').trim().replace(/\s*[-–]\s*/g,'-')
 if(cycle&&cycle!==cur.cycle)return

 const map={school:'escuela',gradeGroup:'gradoGrupo',teacher:'docente',shift:'turno',cct:'cct',municipality:'municipio',zone:'zonaEscolar',sector:'sector',grade:'grado',group:'grupo'}
 for(const [k,key] of Object.entries(map))if(!cur[k]&&c[key])cur[k]=String(c[key])
 if(!cur.start&&c.cycleStart)cur.start=String(c.cycleStart)
 if(!cur.end&&c.cycleEnd)cur.end=String(c.cycleEnd)

}

/** Calcula requisitos, no visitas. Las preferencias son opcionales. */

function checks(){

 const info=['Misma escuela','Otra escuela'].includes(d.assignment)&&['school','teacher','shift','grade','group','timeZone'].every(k=>d[k]?.trim())

 let group=d.studentMode==='later'||(d.studentMode==='new'&&d.newNames.length>0)

 if(['mixed','all'].includes(d.studentMode)){

  const ids=new Set(roster().map(s=>s.id))

  group=d.assignment==='Misma escuela'&&d.selectedStudentIds.length>0&&d.selectedStudentIds.every(id=>ids.has(id))&&(d.studentMode==='mixed'||ids.size===d.selectedStudentIds.length)

 }

 return [info,Boolean(d.calendarPending)||!M.analyze(d).issues.length,group]

}

// El avance cuenta decisiones resueltas, no archivos transferidos.
function avance(){
 const n=checks().filter(Boolean).length
 return pencil(n*100/3,'').replace(/<span>.*?<\/span>/,'<span>'+n+' de 3 '+(d.studentMode==='later'?'· Inscripción aplazada':'apartados listos')+'</span>')
}
// Autoguardado de la prueba. Agrupa escrituras y guarda solo cuando cambia el borrador.
let queuedSnapshot='',draftTimer,lastSnapshot='',draftState=''
const draftScope=()=>{
 const u=window.state?.user?.username||window.state?.user?.usuario||window.state?.user?.email||''
 const s=window.state?.config?.escuela||'sin-escuela'
 return {teacher:String(u).trim(),school:String(s).trim()}
}
const draftKey=(cycle)=>{
 const sc=draftScope()
 return 'carpeta.ciclos.autoguardado.v1.'+encodeURIComponent(sc.teacher)+'.'+encodeURIComponent(sc.school)+'.'+String(cycle||d?.cycle||'')
}
function loadLocalDraft(cycle){
 try{
  const sc=draftScope()
  if(!sc.teacher)return null
  const raw=sessionStorage.getItem(draftKey(cycle))
  if(!raw)return null
  const parsed=JSON.parse(raw)
  if(!parsed||typeof parsed!=='object'||!parsed.draft)return null
  if(parsed.teacher!==sc.teacher||parsed.school!==sc.school||parsed.cycle!==cycle)return null
  if(parsed.rev){
   if(!ready||!rev||String(parsed.rev)!==String(rev))return null
  }else if(rev){
   return null
  }
  return M.normalize(parsed.draft,cur.cycle)
 }catch{return null}
}
function flushDraft(){
 clearTimeout(draftTimer)
 const sc=draftScope()
 if(!d||!sc.teacher||!auth()||session()!==gen)return
 const payload={draft:d,rev:rev||null,teacher:sc.teacher,school:sc.school,cycle:d.cycle,savedAt:Date.now()}
 const snapshot=JSON.stringify(payload)
 if(snapshot===lastSnapshot)return
 let durable=true
 try{sessionStorage.setItem(draftKey(d.cycle),snapshot)}catch{durable=false}
 lastSnapshot=snapshot
 draftState=durable?'saved':'memory'
 const disk=root()?.querySelector('#draftDisk')
 if(disk){disk.dataset.state=durable?'saved':'memory';disk.title=durable?'Guardado en esta pestaña':'En memoria. Se pierde al recargar.';disk.setAttribute('aria-label',disk.title)}
 const notice=root()?.querySelector('fieldset > p')
 if(!durable&&notice)notice.textContent='Borrador en memoria · se pierde al recargar'
}
function queueDraft(){
 // Conservar el guardado programado al navegar o volver a dibujar la vista.
 const snapshot=d?JSON.stringify(d):''
 if(snapshot===queuedSnapshot)return
 queuedSnapshot=snapshot
 clearTimeout(draftTimer)
 draftTimer=setTimeout(flushDraft,900)
}
function actualiza(){
 queueDraft()
 const p=root().querySelector('#avance52')
 if(p&&d)p.innerHTML=avance()
}

/** Importa una columna de nombres en memoria. Ninguna alta real. */

async function csv(el){

 const f=el.files[0],draft=d,stamp=epoch

 if(!f)return

 const mark=fileMark(el);mark(0,'Leyendo CSV');try{
 if(f.size>150000)throw Error()

 const rows=new TextDecoder().decode(await readBytes(f,n=>mark(n,'Leyendo CSV'))).trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>{

  const m=x.trim().match(/^"((?:[^"]|"")*)"$/)

  if(!m&&/[,";\t]/.test(x))throw Error()

  const v=(m?m[1].replaceAll('""','"'):x).trim()

  if(!v||v.length>160||/^[=+@-]|[\u0000-\u001f\ufffd]/.test(v))throw Error()

  return v

 })

 if(rows.shift()?.toLowerCase()!=='nombre'||!rows.length||rows.length+draft.newNames.length>250)throw Error()

 if(!auth()||gen!==session()||stamp!==epoch||d!==draft||busy||d.step!==3||!['','new','mixed'].includes(d.studentMode))return

 mark(100,'✓ Lista leída');await paintPause();
 if(await askWith('Añadir','¿Añadir '+rows.length+' propuestas para revisar?')){if(!d.studentMode)d.studentMode='new';d.newNames.push(...rows);dirty=true;draw()}
 }finally{mark(0)}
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

  const mark=fileMark(el);mark(null,'Comprobando el archivo…');let msg='ZIP incompatible o alterado.'

  try{if(f.size<=16000000){const data=await readBytes(f,n=>mark(n,'Leyendo ZIP'));mark(null,'Verificando contenido…');msg='Exportación parcial coherente · '+await comprobarZip52(data.buffer)+' alumnos. Sin firma. No restaura el ciclo.'}}catch{}

  if(msg.startsWith('Exportación')){mark(100,'✓ Verificación terminada');await paintPause()}mark(0);if(stamp===epoch&&auth()&&gen===session())ask(msg)

 }

 el.click()

}



// 20/12/2026 · Descargar el ZIP desde la sesión docente y liberar el enlace temporal.
async function downloadBackup92L(){
 const status=root()?.querySelector('#kc-backup-status')
 const button=root()?.querySelector('[data-k=downloadBackup]')
 const stamp=epoch
 if(!auth()||!button||button.disabled||!status)return
 button.disabled=true
 try{
  if(!await askWith('Descargar','El ZIP incluye datos escolares, pagos y fotos. ¿Guardar una copia privada?'))return
  if(stamp!==epoch||gen!==session()||!auth()||!status.isConnected)return
  status.textContent='Preparando el respaldo…'
  const response=await window.server('downloadSchoolCycleBackup')
  if(stamp!==epoch||gen!==session()||!auth()||!status.isConnected)return
  const data=response?.data?.ok===true?response.data:response
  if(!data?.ok||!/^Respaldo_escolar_20[0-9]{2}-20[0-9]{2}\.zip$/.test(data.name)||
     typeof data.base64!=='string'||data.base64.length>8388608)throw Error('Respuesta de respaldo inválida.')
  const bytes=Uint8Array.from(atob(data.base64),c=>c.charCodeAt(0))
  if(bytes.length<4||bytes[0]!==80||bytes[1]!==75||bytes[2]!==3||bytes[3]!==4)throw Error('El archivo recibido no es un ZIP válido.')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}))
  link.download=data.name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),20000)
  status.textContent='ZIP recibido. Revisa tus descargas.'
 }catch(error){
  if(stamp===epoch&&gen===session()&&auth()&&status.isConnected)
   status.textContent='No se generó la descarga. '+(error?.message||'Revisa la conexión con Apps Script.')
 }finally{button.disabled=false}
}

async function checkBackup92L(button){
 const stamp=epoch
 const status=root().querySelector('#kc-backup-status')
 if(!status||!auth())return
 button.disabled=true
 status.textContent='Consultando los libros de prueba…'
 try{
  const response=await window.server('getSchoolCycleBackupReadiness')
  if(stamp!==epoch||gen!==session()||!auth()||!status.isConnected)return
  const result=response?.data?.ok===true?response.data:response
  if(!result?.ok)throw Error()
  const messages={
   disabled:'Configura los libros ficticios en el servidor de prueba.',
   invalid:'Revisa la configuración de los tres libros de prueba.',
   unavailable:'No se pudieron abrir los libros. Revisa sus permisos.',
   ready:'Se encontraron las hojas del piloto. El cierre anual sigue bloqueado.'
  }
  status.textContent=result.state==='missing'&&Array.isArray(result.missing)
   ?'Hojas pendientes: '+result.missing.join(', ')+'.'
   :messages[result.state]||'El servidor no confirmó la cobertura.'
 }catch{
  if(stamp===epoch&&gen===session()&&status.isConnected)
   status.textContent='La consulta no está disponible. Revisa la conexión con el servidor de prueba.'
 }finally{button.disabled=false}
}

// 20/12/2026 · Actualiza el resumen cuando el padrón común termina de cargar.
function currentStudentCount52(){
 const count=roster().length
 return rosterReady||count?count+' alumnos activos':'Padrón pendiente de cargar'
}

// 20/12/2026 · Leer el nombre que ya publica Asistencia para el mismo ciclo.
function teacherFromAttendance52(config){
 const cycle=String(config?.cycle??'').trim().replace(/\s*[-–]\s*/g,'-')
 const teacher=String(config?.teacher??'').trim()
 return cycle===cur.cycle?teacher:''
}

function refreshCurrentTeacher52(){
 if(!auth()||gen!==session())return
 const label=root()?.querySelector('#kc-current-teacher')
 if(!label)return
 actual()
 if(!cur.teacher)cur.teacher=teacherFromAttendance52(window.state?.attendance?.config)
 if(cur.teacher){label.textContent=cur.teacher;return}
 if(!rosterReady||teacherLookupStarted||typeof window.server!=='function')return
 teacherLookupStarted=true
 const stamp=epoch
 const cycle=cur.cycle
 window.server('getInitialData').then(response=>{
  if(stamp!==epoch||gen!==session()||!auth()||cur.cycle!==cycle)return
  const teacher=teacherFromAttendance52(response?.data?.config||response?.config)
  if(!teacher||cur.teacher)return
  cur.teacher=teacher
  const currentLabel=root()?.querySelector('#kc-current-teacher')
  if(currentLabel)currentLabel.textContent=teacher
 }).catch(()=>{})
}

function refreshCurrentRoster52(){
 if(!auth()||gen!==session())return
 rosterReady=true
 const count=root()?.querySelector('#kc-current-student-count')
 if(count)count.textContent=currentStudentCount52()
 refreshCurrentTeacher52()
}

function isIsolatedTestEnv(){
 return (location.hostname==='localhost'||location.hostname==='127.0.0.1')&&String(window.CARPETA_ACADEMICA_CONFIG?.apiUrl||'').includes('AKfycbyoQ-UXNXRuP2DLQiMJshNq2-U_G9XxmYHi-7Qcm-wpBrYPr65Yt6e_heMvLY7nV4kp')
}

function panel(){
 if(cur?.phase3Isolation===true&&!confirmedNoActive){
  const previous=archives.map((a,i)=>`<p>${esc(a.cycle)} · ${esc(a.gradeGroup||'Sin configurar')} ${btn('viewArchive'+i,'Consultar',true)}</p>`).join('');
  const pupils=cur.initialRoster.length?'<ol>'+cur.initialRoster.map(s=>'<li>'+esc(s.name)+'</li>').join('')+'</ol>':'<p>Aún no hay alumnos inscritos.</p>';
  return `<div class="kc-grid"><article><small>CICLO ACTIVO · PRUEBA AISLADA</small><h2>${esc(cur.cycle)} · ${esc(cur.gradeGroup)}</h2>
    <p>${esc(cur.school)} · ${esc(cur.teacher)}</p><p>${esc(cur.shift)} · ${esc(cur.timeZone)}</p>
    <p><strong>${cur.calendarPending?'Calendario pendiente':fmt(cur.start)+' – '+fmt(cur.end)}</strong></p>
    <p>${cur.rosterPending?'Inscripción pendiente · puedes completar la lista después':'Lista inicial confirmada'}</p>
    <p>${cur.calendarPending?'Configuración guardada en el servidor. Los módulos dependientes del calendario permanecen en espera hasta cargar el calendario.':'Calendario y configuración guardados en el servidor para este ciclo.'}</p>
    ${btn('editActiveCalendar',cur.calendarPending?'Agregar calendario':'Actualizar calendario',cur.calendarPending)} ${btn('editActiveRoster','Agregar alumnos',!cur.calendarPending&&cur.rosterPending)} ${btn('reload','Consultar servidor')}</article>
    <article><small>LISTA INICIAL · ${cur.studentCount} ALUMNOS</small><h3>Alumnos del nuevo ciclo</h3>${pupils}</article>
    <article><small>ARCHIVO HISTÓRICO · SOLO LECTURA</small><h3>Ciclos archivados</h3>${previous||'Sin ciclos archivados.'}</article></div>`
 }

 if(confirmedNoActive)return `<div class="kc-grid"><article><small>GESTIÓN DE CICLOS ESCOLARES</small><h2>Sin ciclo activo</h2><p>El ciclo anterior está archivado en modo solo lectura. Cuando conozcas tu escuela, grado y grupo, puedes iniciar el nuevo ciclo en un par limpio de libros de Google Sheets.</p><div class="kc-action-row">${btn('startNewCycle','Iniciar nuevo ciclo escolar',true)} ${btn('reload','Consultar servidor')}</div></article><article><small>◷ ARCHIVO HISTÓRICO</small><h3>Ciclos archivados · Solo lectura</h3>${archives.length?archives.map((a,i)=>`<p>${esc(a.cycle)} · ${esc(a.gradeGroup||'Sin configurar')} ${btn('viewArchive'+i,'Consultar',true)}</p>`).join(''):'Sin ciclos archivados.'}</article></div>`

 actual()
 const isolated=isIsolatedTestEnv()
 const calPending=!cur.start||!cur.end||cur.calendarPending
 const logoApi=window.CarpetaSchoolLogo
 const logoSt=logoApi?.getState?.()||{hasLogo:false}

 return `<div class="kc-grid"><article><small>● CICLO ACTUAL</small><h2>${esc(cur.cycle)} · ${esc(cur.gradeGroup||'Sin configurar')}</h2>

 <p>${esc(cur.school||'Escuela sin configurar')} · <span id="kc-current-teacher">${esc(cur.teacher||'Docente sin confirmar')}</span></p>

 <p>${calPending?'<strong>Calendario pendiente</strong>':fmt(cur.start)+' – '+fmt(cur.end)}</p>
 <p>${esc(cur.shift||'Turno pendiente')} · ${esc(cur.timeZone||'Zona horaria pendiente')}</p>
 <b><span id="kc-current-student-count">${currentStudentCount52()}</span> · ${esc(cur.officialDays??'—')} días de referencia</b>
 <p>${logoSt.hasLogo?'Logotipo escolar activo en Google Drive.':'Sin logotipo escolar configurado (se muestra en blanco, sin marcos).'}</p>
 <p>${rev?'Datos consultados en el servidor de ciclos.':'Datos disponibles en esta sesión. Las fechas de referencia se revisan en Configuración.'}</p>
 <div class="kc-action-row">${btn('openCurrentSettings','Revisar calendario y logotipo')} ${btn('openCurrentStudents','Ver lista de alumnos')} <button type="button" data-k="closeCycle" class="btn danger">Cerrar ciclo escolar</button></div></article>

 <article><small>→ PRÓXIMO CICLO</small><h2>${esc(saved?.cycle||M.fresh(cur.cycle).cycle)}</h2>

 <p>${saved?esc(saved.status)+' · Paso '+saved.step+' de 5':rev?'Sin borrador':serverUnsupported?'Pendiente de activar el módulo multiciclo en el servidor':'Sin consulta confirmada'}</p>

 ${btn('start',(d||saved)?'Continuar preparación':'Preparar próximo ciclo',true)} ${saved?btn('delete','Eliminar borrador'):''} ${btn('reload',serverUnsupported?'Volver a comprobar servidor':'Consultar servidor')}</article>

 <article><small>↓ EXPORTACIÓN DOCENTE</small><h3>Lista y calendario</h3><p>Solo los datos visibles y el calendario de referencia. No restaura el ciclo. ${isolated?'Entorno aislado de prueba.':'Cierre bloqueado.'}</p>

 ${['PDF','XLSX','JSON','ZIP'].map(k=>btn('file'+k,k)).join(' ')} ${btn('verify','Verificar ZIP parcial')}${btn('backupReadiness','Comprobar libros de respaldo')} ${btn('downloadBackup','Descargar respaldo escolar (ZIP)')}<p id="kc-backup-status" role="status"></p><input type="file" hidden id="kc-zip" accept=".zip"></article>

 <article><small>◷ ARCHIVO HISTÓRICO</small><h3>Índice de ciclos</h3>${archives.length?archives.map((a,i)=>`<p>${esc(a.cycle)} · ${esc(a.gradeGroup||'Sin configurar')} · Solo lectura ${btn('viewArchive'+i,'Consultar')}</p>`).join(''):rev?'Sin ciclos archivados.':serverUnsupported?'Disponible al activar el módulo multiciclo en Apps Script (el ciclo vigente sigue protegido).':'Historial sin consultar.'}</article></div>`

}

let eventPage=0,tabCal=0; function general(){

 const field=(k,i)=>input(k,fields[i],d[k],k==='grade'?['1.º','2.º','3.º','4.º','5.º','6.º']:k==='shift'?['Matutino','Vespertino','Tiempo completo','Otro']:'text')
 const groupFields=['teacher','shift','grade','group','timeZone']
 const hasDraftLogo=Boolean(draftLogoPayload&&draftLogoPayload.dataUrl)
 return `<div class="generalBlocks"><section><strong>Escuela</strong><div class="general">${input("assignment","¿Dónde trabajarás?",d.assignment,["Misma escuela","Otra escuela","Por definir"])}${input('cycle','Ciclo propuesto',d.cycle).replace('<input ','<input readonly ')}

 ${M.fields.map((k,i)=>groupFields.includes(k)?'':field(k,i)).join('')}</div></section><section><strong>Grupo y docente</strong><div class="general">${groupFields.map(k=>field(k,M.fields.indexOf(k))).join('')}</div></section></div>

 <section class="kc-logo-section"><strong>Logotipo de la escuela (opcional)</strong>
 <p class="muted">Si la escuela cuenta con logotipo (PNG, JPG o WebP · máx. 500 KB), se guardará en Google Drive y aparecerá en encabezados, Portal Familiar y reportes PDF. Si no se carga ninguno, el espacio queda en blanco sin marcos.</p>
 ${hasDraftLogo?`<img class="kc-logo-preview" src="${esc(draftLogoPayload.dataUrl)}" alt="Vista previa del logotipo de la escuela"><p class="muted">${esc(draftLogoPayload.fileName||'Logotipo seleccionado')}</p>`:`<p class="muted">Sin logotipo seleccionado · se mostrará en blanco, sin marcos.</p>`}
 <div class="kc-action-row"><label class="btn ${hasDraftLogo?'':'primary'}" style="display:inline-flex;align-items:center;cursor:pointer;margin:0"><span>${hasDraftLogo?'Cambiar logotipo':'Subir logotipo (opcional)'}</span><input type="file" data-draft-logo accept="image/png,image/jpeg,image/webp" hidden style="display:none"></label>${hasDraftLogo?btn('clearDraftLogo','Quitar logotipo'):''}</div>
 ${draftLogoMsg?`<p role="status" style="margin:6px 0 0;font-size:13px;font-weight:600;color:${draftLogoErr?'#a32929':'#166534'}">${esc(draftLogoMsg)}</p>`:''}
 </section>

 <details ${d.assignment==="Misma escuela"?"":"hidden"}><summary>Recuperar información del ciclo actual</summary>${M.fields.filter(k=>cur[k]).map(k=>box(k,fields[M.fields.indexOf(k)]+' · '+cur[k],false)).join('')}${btn('copy','Copiar selección')}</details>`

}

// Guía del calendario · 18/12/2026. Comparte las etiquetas entre mes y lista.
function marks(from,to=from){
 return d.terms.map((t,i)=>t.start&&t.end&&from<=t.end&&to>=t.start?'<span class="termTag tone'+i+'">T'+(i+1)+'</span>':'').join('')
}
// Ayuda por tarea. El diálogo no desplaza el formulario.
function guide(){
 return btn('helpCal','? Ayuda')
}
const evTypes=[['C','CTE','#f9cce9'],['F','Festivo','#ffe49b'],['S','Suspensión','#ffc7c0'],['V','Vacaciones','#b9efdb'],['A','Ajuste','#fed4ac'],['E','Evaluación','#c5e3ff'],['•','Otro','#dce1ed']]
function kind(e){
 const n=e.label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 return evTypes[[/cte|consejo tecnico/,/festiv|feriado/,/suspens/,/vacacion|receso/,/ajuste/,/evaluac|registro|boleta|calific/,/.*/].findIndex(r=>r.test(n))]
}
function badge(t){return '<span class="tagEv" style="background:'+t[2]+'">'+t[0]+' · '+t[1]+'</span>'}
function monthArrow(months, delta, arrow, label, limit){
 const next=months[months.indexOf(month)+delta]
 return `<button type="button" class="btn" data-k="month:${next||''}" aria-label="${next?label:limit}" title="${next?label:limit}" ${next?'':'disabled'}>${arrow}</button>`
}
function eventPageSize(){
 return window.matchMedia('(min-width: 1150px)').matches?14:8
}
function eventPageButton(page,label,limit,atEnd=false){
 const disabled=page<0||atEnd
 return `<button type="button" class="btn" data-k="pageEv${page}" ${disabled?`disabled title="${limit}" aria-label="${label}. ${limit}"`:''}>${label}</button>`
}
function calendar(){
 const size=eventPageSize(),lastPage=Math.max(0,Math.ceil(d.events.length/size)-1)
 eventPage=Math.min(lastPage,eventPage)


 const a=M.analyze(d), months=[...new Set(a.days.map(x=>x.slice(0,7)))]

 if(!months.includes(month))month=months[0]

 const first=month?(new Date(month+'-01').getUTCDay()+6)%7:0

 const count=month?new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate():0

 return `<div class="calShell"><aside class="calSide" aria-label="Secciones del calendario">${['Fechas' ,'Trimestres','Eventos','Listado'].map((t,i)=>btn('tabCal'+i,t,tabCal===i).replace('<button ','<button aria-pressed="'+(tabCal===i)+'" ')).join('')}</aside><div class="calBody"><p class="sectionHint"><strong>${['Fechas','Trimestres','Eventos','Listado'][tabCal]}</strong><span>${['Revisa el inicio y el fin del ciclo. Puedes cargar un PDF o una imagen como referencia.','Verifica los límites de los tres trimestres y las fechas de evaluación que tengas disponibles.','Marca días especiales y decide si cuentan como días de clase.','Consulta, edita o quita los eventos del calendario.'][tabCal]}</span></p><div class="calScroll" tabindex="0" role="region" aria-label="Contenido del submenú del calendario"><div class="pane" ${tabCal?'hidden':''}><div class="paperBox"><strong>Documento de referencia</strong>${sourceCard()}</div><div class="dateBox"><strong>Fechas del ciclo</strong>

 <div class="kc-fields">${input('start','Inicio',d.start,'date')}${input('end','Fin',d.end,'date')}${input('target','Días de referencia (opcional)',d.target,'number')}</div>

 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${btn('recalc','Recalcular días',true)}<span>${d.start&&d.end?'Recalcula solo si cambiaste las fechas.':'Puedes completar las fechas después.'}</span></div></div></div>

 <p role="status" aria-live="polite" tabindex="-1" class="kc-note" id="kc-count" ${tabCal===0?'':'hidden'}>${esc(resultText())}</p>

 <div id="kc-dynamic">${tabCal&&!rangeOK()?'<p>Completa Inicio y Fin en Fechas para abrir esta sección.</p>':''}<div class="pane" ${tabCal===1?'':'hidden'}>${rangeOK()?`<p>Revisa los tres periodos. Si están correctos, pulsa Siguiente. Los detalles adicionales son opcionales.</p><div class="tabs">${btn('guideYear','Guía operativa · '+d.cycle)}${d.terms.some(t=>!t.start||!t.end)?btn('suggest','Sugerir fechas faltantes'):''}</div>` : ''}

${rangeOK()?`<div class="kc-terms">${d.terms.map((t,i)=>`<section class="tone${i} termCard"><b>Trimestre ${i+1}</b><div class="kc-fields">${['start','end'].map((k,j)=>input(i+'.'+k,['Inicio','Fin'][j],t[k],'date')).join('')}</div>

 <details ><summary>Captura, registro y boletas</summary><div class="kc-fields">${M.extras.map((k,j)=>input(i+'.'+k,labels[j],t[k],'date')).join('')}</div></details></section>`).join('')}

 </div></div><div class="pane" ${tabCal===2?'':'hidden'}><p><b>Opcional.</b> Añade una suspensión, vacaciones o un aviso que falte. Si ya figura en Listado, no lo repitas. Solo puedes marcar días del ciclo.</p> ${month?`<div class="kc-grid"><article><div class="monthNav">
 ${monthArrow(months, -1, '←', 'Mes anterior', 'Primer mes del ciclo')}
 <strong aria-live="polite">${new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'))}</strong>
 ${monthArrow(months, 1, '→', 'Mes siguiente', 'Último mes del ciclo')}
 </div>

 <div class="kc-days">${['L','M','X','J','V','S','D'].map(x=>'<b>'+x+'</b>').join('')}${'<i></i>'.repeat(first)}

 ${Array.from({length:count},(_,i)=>{

 const x=month+'-'+String(i+1).padStart(2,'0')

 const types=[...new Set((a.map.get(x)||[]).map(kind))]
 const attr=types.length?'style="background:'+types[0][2]+'!important;color:#152d42!important;font-weight:700"':''
 return `<button ${attr} type="button" data-k="day${x}" title="${esc((a.map.get(x)||[]).map(e=>e.label).join(' · '))}" aria-label="${fmt(x)} ${a.days.includes(x)?(a.work(x)?'con clase':'sin clase'):'fuera del ciclo'} ${esc((a.map.get(x)||[]).map(e=>e.label).join(' · '))}" class="${a.work(x)?'yes':'no'} ${a.days.includes(x)?'tone'+d.terms.findIndex(t=>t.start&&x>=t.start&&x<=t.end):'outside'}" ${a.days.includes(x)?'':'disabled'}>${i+1}${types.length?' '+types[0][0]+(types.length>1?'+':''):''}${a.days.includes(x)&&!a.work(x)?' –':''}</button>`

 }).join('')}</div><p><span class="termTag tone0">T1</span> <span class="termTag tone1">T2</span> <span class="termTag tone2">T3</span> · – Sin clase · Gris fuera del ciclo</p><div class="keys">${[...new Set(d.events.map(kind))].map(badge).join('')}</div></article>

 <article><b>${editing<0?'Nuevo evento':'Editar evento'}</b>

 ${input('ev.label','Motivo',event.label).replace('<input ','<input list="kc-types" ')}<datalist id="kc-types"><option>Vacaciones</option><option>CTE</option><option>Suspensión</option><option>Evaluación</option><option>Descarga administrativa</option><option>Festivo</option></datalist>

 <div class="kc-fields">${input('ev.start','Desde',event.start,'date')}${input('ev.end','Hasta',event.end,'date')}</div>

 ${input('effect','¿Cómo afecta al conteo de clases?',{off:'Sin clase',on:'Con clase',note:'Informativo'}[event.effect],['Sin clase','Con clase','Informativo'])}

 <p>Sin clase descuenta el día. Con clase lo cuenta. Informativo mantiene el total.</p>${btn('event','Aceptar evento',true)} ${btn('clearEvent','Limpiar')}</article></div>`:''}

</div><div class="pane eventList" ${tabCal===3?'':'hidden'}><strong style="grid-column:1/-1">${d.events.length?d.events.length+' eventos en el borrador':'Aún no hay eventos.'}</strong> ${d.events.slice(size*eventPage,size*(eventPage+1)).map((e,offset)=>{const i=size*eventPage+offset;return `<p class="oneEv"><span>${marks(e.start,e.end)} ${fmt(e.start)}${e.start===e.end?'':' – '+fmt(e.end)} · <span class="tagEv" style="background:${kind(e)[2]}">${esc(e.label)}</span> · ${esc({off:'Sin clase',on:'Con clase',note:'Informativo'}[e.effect])}</span> ${btn('edit'+i,'Editar')} ${btn('remove'+i,'Quitar')}</p>`}).join('')}${d.events.length>size?'<div class="eventSpacer" aria-hidden="true"></div>'.repeat(size-d.events.slice(size*eventPage,size*(eventPage+1)).length):''} ${d.events.length?`<div class="eventPager" aria-label="Páginas de eventos">
 ${eventPageButton(eventPage-1,'← Atrás','Primera página')}
 <span aria-live="polite">Página ${eventPage+1} de ${lastPage+1}</span>
 ${eventPageButton(eventPage+1,'Adelante →','Última página',eventPage===lastPage)}
 </div>`:''}
</div>
` : '</div>'}</div></div></div></div>`

}

function tally(){

 if(!d.studentMode)return roster().length+' alumnos actuales · Selección pendiente'
 if(d.studentMode==='later')return (d.selectedStudentIds.length+d.newNames.length)+' alumnos propuestos · Inscripción pendiente'

 return `Continúan ${d.selectedStudentIds.length} · No continúan ${roster().length-d.selectedStudentIds.length} · Nuevos ${d.newNames.length} · Total ${d.selectedStudentIds.length+d.newNames.length}`

}

// 18/12/2026 · Lectura local de una columna impresa. Solo se incorporan filas revisadas.
function photoControls(){
 return '<section class="ph photoBox"><strong>Leer lista de una o varias hojas</strong><p>Toma una foto o elige imágenes. Selecciona la columna de nombres en cada hoja y revisa la lista antes de añadirla.</p><div class="vx"><label class="btn">Tomar foto<input type="file" accept="image/*" capture="environment" data-photo></label><label class="btn">Elegir imágenes<input multiple type="file" accept="image/jpeg,image/png,image/webp" data-photo></label></div></section>'
}
function cleanRows(text){
 return text.split(/\r?\n/).map(x=>x.trim().replace(/^\d{1,3}[\s.)\-:]+/,'').replace(/\s+/g,' ')).filter(Boolean)
}
function safeName(x){
 return x.length<=120&&/^[\p{L}\p{M}]+(?:[ ’'\-][\p{L}\p{M}]+)+$/u.test(x)&&!/\b(nivel|primaria|matr[ií]cula|mes|d[ií]as|h[aá]biles|turno|curp|domicilio|nombre[s]?|apellidos|asistencia|grado|grupo|salud|observaciones|tel[eé]fono|correo|faltas|alumnos|escuela|lista|calificaciones)\b/i.test(x)
}
// 18/12/2026 · Separa líneas impresas tras retirar los trazos largos de la tabla.
function splitRows(p,w,h){
 const density=new Uint32Array(h)
 const dark=i=>p[4*i]<175
 function clear(i){p.fill(255,4*i,4*i+4)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=y*w+x,k=4*i
 p[k]=p[k+1]=p[k+2]=Math.min(255,Math.max(0,(p[k]*.3+p[k+1]*.6+p[k+2]*.1-120)*1.65+90))
 if(dark(i))density[y]++
 }
 for(let y=0;y<h;y++)if(density[y]>w*.55)for(let x=0;x<w;x++)clear(y*w+x)
 for(let x=0;x<w;x++){
 let n=0;for(let y=0;y<h;y++)if(dark(y*w+x))n++
 if(n>h*.7)for(let y=0;y<h;y++)clear(y*w+x)
 }
 const spans=[]
 for(let y=0;y<h;y++){
 let n=0;for(let x=0;x<w;x++)if(dark(y*w+x))n++
 if(n<Math.max(2,w*.004))continue
 const last=spans.at(-1)
 if(last&&y-last[1]<=Math.max(2,Math.round(w/220)))last[1]=y
 else spans.push([y,y])
 }
 return spans.filter(([a,b])=>b-a>=3)
}
// 18/12/2026 · Explicar cada bloqueo sin exigir movimientos artificiales.
function cropHint(ok,checked,full){
 if(!ok)return {ready:false,message:'Amplía el área clara con las barras. Los bordes no deben cruzarse.'}
 if(!checked)return {ready:false,message:full?'Está seleccionada toda la foto. Si ya está recortada, marca la casilla para continuar.':'Revisa el recorte y marca la casilla para activar el botón.'}
 return {ready:true,message:full?'Se leerá toda la foto.':'Se leerá solo el recorte.'}
}
async function photoList(el){
 const queue=Array.from(el.files),owner=d,sessionId=gen
 el.value=''
 if(!queue.length||!owner||owner.step!==3)return
 const box=document.createElement('dialog')
 box.className='reviewPhoto'
 box.innerHTML='<h2>Lista del grupo</h2><p role="status"></p><div id="stage"></div><div id="review"></div><p id="count"></p><div class="ph" id="more" hidden><div class="vx"><label class="btn">Otra foto<input type="file" accept="image/*" capture="environment"></label><label class="btn">Más imágenes<input type="file" multiple accept="image/jpeg,image/png,image/webp"></label></div><button id="finish" class="btn primary">Añadir nombres revisados</button></div><button class="btn" id="discard">Cancelar lectura</button>'
 document.body.append(box)
 const q=s=>box.querySelector(s),status=q('[role=status]'),stage=q('#stage'),review=q('#review'),more=q('#more')
 let image,page=0,processing=false
 const valid=()=>box.open&&owner===d&&d.step===3&&auth()&&session()===sessionId&&['','new','mixed'].includes(d.studentMode)
 function free(){image?.close();image=null;stage.replaceChildren()}
 box.onclose=()=>{free();queue.length=0;box.replaceChildren();box.remove()}
 q('#discard').onclick=()=>box.close()
 box.showModal()
 let photoPage=0
 const pager=document.createElement('div')
 pager.className='photoPager'
 review.before(pager)
 function showRows(){
 const rows=[...review.querySelectorAll('.studentRow')]
 const size=6,total=Math.max(1,Math.ceil(rows.length/size))
 photoPage=Math.max(0,Math.min(photoPage,total-1))
 review.hidden=processing;pager.hidden=processing||total===1
 rows.forEach((row,i)=>row.hidden=Math.floor(i/size)!==photoPage)
 for(const s of review.querySelectorAll('section')){
 s.hidden=!!s.querySelector('.studentRow')&&!s.querySelector('.studentRow:not([hidden])')
 s.nextElementSibling.hidden=s.hidden
 }
 pager.replaceChildren()
 const nav=(label,n)=>{const button=document.createElement('button');button.className='btn';button.textContent=label;button.onclick=()=>{photoPage=n;showRows();box.scrollTop=0};pager.append(button)}
 if(photoPage)nav('Filas anteriores',photoPage-1)
 pager.append(' Página '+(photoPage+1)+' de '+total+' ')
 if(photoPage+1<total)nav('Más filas',photoPage+1)
 }
 function count(){
 showRows()

 const list=[],seen=new Set(owner.newNames.map(key))
 function key(s){return s.normalize('NFD').replace(/\p{M}/gu,'').trim().replace(/\s+/g,' ').toUpperCase()}
 let pending=0
 for(const row of review.querySelectorAll('.studentRow')){
 const name=row.querySelector('input').value.trim().replace(/\s+/g,' '),dup=seen.has(key(name)),ok=safeName(name)
 row.querySelector('small').textContent=!ok?'Corrige o quita este renglón':dup?'Posible homónimo o repetición':''
 if(!ok)pending++
 list.push(name);seen.add(key(name))
 }
 q('#count').textContent=page+' hojas leídas · '+list.length+' filas · '+pending+' pendientes'+(list.length+owner.newNames.length>250?' · Máximo 250':'')
 q('#finish').disabled=processing||!list.length||pending>0||list.length+owner.newNames.length>250
 q('#finish').setAttribute('aria-describedby','count')
 if(!processing&&q('#finish').disabled)q('#count').textContent+=!list.length?' · Añade una hoja con nombres.':pending?' · Corrige o quita las filas pendientes.':' · Reduce la lista a 250 nombres en total.'

 return list
 }
 q('#finish').onclick=async()=>{
 const rows=count()
 if(!valid()||q('#finish').disabled)return
 if(!await askWith('Añadir al grupo','¿Revisaste las '+rows.length+' filas contra el original, incluyendo acentos y coincidencias?'))return
 if(!owner.studentMode)owner.studentMode='new';owner.newNames.push(...rows);dirty=true;box.close();draw()
 }
 more.onchange=e=>{if(!e.target.files?.length)return;queue.push(...e.target.files);e.target.value='';next()}
 function addRow(section,name,pic){
 const row=document.createElement('div')
 row.className='studentRow'
 row.innerHTML='<div><input class="input" autocomplete="off" spellcheck="false" aria-label="Nombre y apellidos"><small></small></div><button class="btn">Quitar</button>'
 if(pic)row.prepend(pic)
 const field=row.querySelector('input')
 field.value=name;field.oninput=count
 row.querySelector('button').onclick=()=>{row.remove();count()}
 section.append(row)
 }
 async function next(){
 free();if(!valid())return
 processing=!!queue.length;more.hidden=processing;count()
 if(!processing){status.textContent='Compara cada renglón con su imagen. Corrige nombres, ñ y acentos. Las coincidencias no se fusionan.';box.scrollTop=0;return}
 const file=queue.shift()
 box.scrollTop=0
 status.innerHTML=pencil(null,'Abriendo hoja…');await paintPause()
 try{
 if(file.size>16000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error()
 const imageBytes=await readBytes(file,p=>showPen(status,p,'Leyendo imagen'));showPen(status,null,'Preparando imagen…');const img=await createImageBitmap(new Blob([imageBytes],{type:file.type}))
 if(!valid()){img.close();return}
 status.innerHTML=pencil(100,'✓ Imagen abierta');await paintPause();image=img
 if(img.width*img.height>50000000)throw Error()
 stage.innerHTML='<div class="parts adjust"><canvas aria-label="La zona clara es la que se leerá"></canvas><div><b>1 · Deja solo los nombres</b><p>Mueve las barras para ocultar encabezado, matrícula, CURP y asistencias. Si la foto ya contiene solo nombres, pasa al punto 2.</p><div class="edges">'+['Izquierda','Derecha','Arriba','Abajo'].map((s,i)=>'<label>'+s+'<input type="range" min="0" max="1000" value="'+(i%2?1000:0)+'"></label>').join('')+'</div><label class="privacy"><input type="checkbox"><span>2 · Confirmo que en el área clara solo hay nombres</span></label><p id="tip" role="status"></p><div class="buttons"><button type="button" class="btn primary" id="read" aria-describedby="tip" disabled>Leer columna</button><button class="btn" id="skip">Omitir hoja</button></div></div></div>'
 const preview=stage.querySelector('canvas'),sliders=[...stage.querySelectorAll('[type=range]')],check=stage.querySelector('[type=checkbox]'),read=q('#read')
 q('#skip').onclick=next
 const scale=Math.min(1,1600/img.width,2000/img.height)
 preview.width=img.width*scale;preview.height=img.height*scale
 let rect
 function update(){
 const [l,r,t,b]=sliders.map(e=>Number(e.value)/1000)
 const w=preview.width,h=preview.height,c=preview.getContext('2d')
 c.drawImage(image,0,0,w,h);c.fillStyle='#092640dd';c.fillRect(0,0,w,h)
 rect=[l*img.width,t*img.height,(r-l)*img.width,(b-t)*img.height]
 const ok=rect[2]>55&&rect[3]>15
 if(ok)c.drawImage(img,...rect,l*w,t*h,(r-l)*w,(b-t)*h)
 if(ok){c.strokeStyle='#00847a';c.lineWidth=Math.max(3,w/220);c.strokeRect(l*w,t*h,(r-l)*w,(b-t)*h)}
 const state=cropHint(ok,check.checked,r-l===1&&b-t===1)
 check.disabled=!ok
 read.disabled=!state.ready
 q('#tip').textContent=state.message
 q('#tip').classList.toggle('ready',state.ready)
 status.textContent='Hoja '+(page+1)+' de '+(page+1+queue.length)+' · Solo se leerá el área clara.'
 }
 sliders.forEach(e=>e.oninput=()=>{check.checked=false;update()});check.onchange=update;update()
 read.onclick=async()=>{
 if(read.disabled)return
 stage.replaceChildren();status.innerHTML=pencil(null,'Separando renglones de la hoja '+(page+1)+'…');await paintPause()
 try{
 const part=document.createElement('canvas'),s=Math.min(4,1500/rect[2],6000/rect[3])
 part.width=rect[2]*s;part.height=rect[3]*s
 const w=part.width,h=part.height,c=part.getContext('2d')
 c.fillStyle='white';c.fillRect(0,0,w,h);c.drawImage(img,...rect,0,0,w,h)
 const pixels=c.getImageData(0,0,w,h),spans=splitRows(pixels.data,w,h)
 if(!spans.length||spans.length>100)throw Error()
 c.putImageData(pixels,0,0)
 const pics=[],batch=[]
 for(const [a,b] of spans){
 const pic=document.createElement('canvas'),factor=Math.min(3,44/(b-a+1),2000/w)
 pic.width=w*factor+30;pic.height=(b-a+1)*factor+26
 const g=pic.getContext('2d');g.fillStyle='white';g.fillRect(0,0,pic.width,pic.height);g.drawImage(part,0,a,w,b-a+1,15,13,pic.width-30,pic.height-26)
 pics.push(pic)
 const blob=await new Promise(done=>pic.toBlob(done))
 if(!valid())return
 batch.push(new Uint8Array(await blob.arrayBuffer()))
 }
 showPen(status,null,'Preparando reconocimiento…');const results=await ocr325(batch,p=>showPen(status,p,'Reconociendo nombres'))
 if(!valid())return
 status.innerHTML=pencil(100,'✓ Hoja leída');await paintPause();if(!valid())return;const section=document.createElement('section')
 section.innerHTML='<h3>Hoja '+(++page)+' · '+pics.length+' renglones detectados</h3>'
 review.append(section)
 pics.forEach((pic,i)=>{const n=cleanRows(results[i]||'').join(' ');addRow(section,safeName(n)?n:'',pic)})
 const button=document.createElement('button');button.className='btn';button.textContent='Agregar nombre omitido';button.onclick=()=>{addRow(section,'');const row=section.lastElementChild;photoPage=Math.floor([...review.querySelectorAll('.studentRow')].indexOf(row)/6);count();row.querySelector('input').focus()};review.append(button)
 next()
 }catch{if(valid()){status.textContent='No se completó la lectura. Prueba una imagen recta y más nítida.';stage.innerHTML='<button class="btn">Continuar</button>';stage.firstChild.onclick=next}}
 }
 }catch{status.textContent='Usa JPG, PNG o WebP de hasta 16 MB.';stage.innerHTML='<button class="btn">Continuar</button>';stage.firstChild.onclick=next}
 }
 await next()
}
// Captura visible desde la entrada. Solo crear la propuesta al añadir nombres.
function group(){

 const mixed=d.studentMode==='mixed'||(d.studentMode==='later'&&d.assignment==='Misma escuela'),add=!d.studentMode||mixed||['new','later'].includes(d.studentMode)

 return `<div class="tabs">${Object.keys(modes).filter(k=>d.assignment==="Misma escuela"||!["all","mixed"].includes(k)).map(k=>btn('mode'+k,modes[k],k===d.studentMode)).join('')}</div>

 ${!d.assignment?"<p>Si quieres conservar alumnos, elige la escuela en Información general.</p>":""}<p class="kc-note" id="kc-total">${tally()}</p>

<div class="groupGrid"> ${mixed?`<div><input class="input" placeholder="Buscar nombre o número" data-search>${btn('all','Todos')} ${btn('none','Ninguno')}

 <div class="kc-list">${roster().map((s,i)=>box('id'+i,(s.n||'—')+' · '+s.name,d.selectedStudentIds.includes(s.id))).join('')}</div></div>`:''}

 ${add?`<div class="addNames"><label>Escribe o pega desde Excel · un nombre por línea<textarea data-add class="input" rows="6">${esc(d.newNames.join('\n'))}</textarea></label><p>Se guardan como propuesta, sin inscribir todavía.</p><p id="kc-dup"></p></div><div class="imports"><label class="csvBox">Importar CSV · columna «Nombre»<input type="file" data-csv accept=".csv"></label>${photoControls()}</div>`:''}</div>

 ${d.studentMode==='later'?'Completarás las inscripciones cuando recibas la lista.':''}`

}

function prefs(){

 const choices=M.options.map((k,i)=>box(k,opt[i],d.keepConfig[k],i>=5&&!d.selectedStudentIds.length))
 return `<div class="generalBlocks"><section><strong>Evaluación y seguimiento</strong><div class="kc-prefs">${choices.slice(0,5).join('')}</div></section><section><strong>Contactos y expedientes</strong>${d.selectedStudentIds.length?'':'<p>Para habilitarlos, selecciona en Grupo a los alumnos que continúan.</p>'}<div class="kc-prefs">${choices.slice(5).join('')}</div></section></div><p>Los nuevos registros de calificaciones, asistencias, tareas, pagos, observaciones y mensajes empezarán vacíos. Los permisos familiares requieren revisión independiente.</p>`

}

function review(){

 const ready=checks(),listo=ready.every(Boolean)
 const missing=[!d.assignment?'Tipo de escuela':'',...['school','teacher','shift','grade','group','timeZone'].filter(k=>!d[k]?.trim()).map(k=>fields[M.fields.indexOf(k)])].filter(Boolean)
 const notes=[ready[0]?d.school:'Falta completar '+missing.join(', '),d.calendarPending?'Calendario pendiente · completar después':ready[1]?M.analyze(d).total+' días de clase · '+d.events.length+' eventos':M.analyze(d).issues.join(' '),d.studentMode==='later'?(d.selectedStudentIds.length+d.newNames.length)+' alumnos propuestos · inscripción pendiente':ready[2]?'Lista propuesta · '+(d.selectedStudentIds.length+d.newNames.length)+' alumnos':'Elige el grupo o Inscribir después',M.options.map((k,i)=>d.keepConfig[k]?opt[i]:null).filter(Boolean).join(', ')||'Sin preferencias']


 const a=M.analyze(d)

 return `<div class="reviewGrid"><div class="compareCycle"><h3>${esc(cur.cycle)} → ${esc(d.cycle)}</h3><div class="kc-row"><b>Dato</b><strong>Vigente</strong><strong>Propuesto</strong></div>${M.fields.map((k,i)=>`<div class="kc-row"><b>${fields[i]}</b><span>${esc(cur[k]||'—')}</span><span>${esc(d[k]||(['school','teacher','shift','grade','group','timeZone'].includes(k)?'Pendiente':'Opcional'))}</span></div>`).join('')}</div><div>



 <div class="summaryCards">${notes.map((txt,i)=>`<button type="button" data-k="go${i+1}" class="rowCheck ${i===3||i===2&&d.studentMode==='later'?'later':ready[i]?'ok':'todo'}"><strong>${names[i]} ›</strong><b>${i===3?'Opcional':i===2&&d.studentMode==='later'?'Para después':ready[i]?'✓ Listo':'Pendiente'}</b><span>${esc(txt)}</span></button>`).join('')}</div>
 <p id="why">${listo?(startNewCycleMode?'Todo listo para iniciar el nuevo ciclo en un par limpio de libros de Google Sheets.':d.studentMode==='later'?'Puedes preparar el ciclo e inscribir después.':'Puedes marcar el ciclo como preparado.'):'Pulsa un pendiente para completarlo o continúa después en esta pestaña.'}</p><div class="kc-action-row">${startNewCycleMode?`<button aria-describedby="why" type="button" class="btn primary" data-k="confirmStartNewCycle" ${listo?"":"disabled"}>Iniciar nuevo ciclo escolar</button>`:`<button aria-describedby="why" type="button" class="btn primary" data-k="prepare" ${listo?"":"disabled"}>Marcar como preparado</button>`}</div> </div></div>`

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

 if(!auth()||!await askWith('Descargar','Exportación parcial con nombres. Guarda el archivo en un lugar privado. ¿Descargar?'))return

 const data=await files52(partial52(),kind)

 if(!auth()||epoch!==stamp||gen!==session())return

 const a=document.createElement('a')

 a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))

 a.download='Parcial_'+cur.cycle+'.'+kind.toLowerCase()

 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)

}

/** Estado aislado por sesión. Una respuesta tardía nunca sustituye la edición actual. */

const stepGuidance=[
 'Revisa los datos de la escuela y del grupo. Corrige lo que haya cambiado.',
 'Carga el calendario o captura las fechas. Después revisa los trimestres y los días especiales.',
 'Escribe o pega los nombres, importa un CSV o lee una lista en fotos. Si aún no tienes la lista, puedes inscribir después.',
 'Elige qué configuraciones quieres conservar para el próximo ciclo. Este apartado es opcional.',
 'Comprueba qué está listo, qué falta y qué decidiste dejar para después. Pulsa un apartado para ajustarlo.'
]
// 19/12/2026 · Mantener el asistente dentro de su vista y conservar su borrador.
function cyclesViewRoot(){
 const section=document.getElementById('school-cycles')
 const content=root()
 if(!section||!content)return null
 if(content.parentElement!==section)section.appendChild(content)
 const active=section.classList.contains('active')
 content.hidden=!active
 if(active)content.style.removeProperty('display')
 else content.style.setProperty('display','none','important')
 return active?content:null
}

function draw(){

 const r=cyclesViewRoot()

 if(!r)return

 if(!auth()||session()!==gen){reset();return}

 r.innerHTML=`<fieldset class="kc" ${busy?'disabled':''}><p role="status" class="kc-note">${esc(msg|| (rev?'Borradores conectados':'Borrador de prueba · autoguardado en esta pestaña'))}</p>${!d||!wizardVisible?panel():activeEditMode?`<article class="wizard">${btn('backToCurrent','Volver al ciclo actual')} ${activeEditMode==='calendar'?btn('saveActiveCalendar','Guardar calendario en servidor',true):btn('saveActiveRoster','Guardar alumnos en servidor',true)+' '+btn('saveActiveRosterComplete','Guardar y marcar lista completa')}<p class="stepGuidance" id="stepGuidance">${activeEditMode==='calendar'?'Carga un PDF o imagen del calendario o captura las fechas y trimestres. Solo se habilitarán los módulos fechados tras confirmar el guardado en el servidor.':'Agrega alumnos nuevos de forma manual, por CSV o por fotografía. Se sincronizarán en el ciclo activo y en Pagos.'}</p><div class="task" aria-label="${activeEditMode==='calendar'?'Calendario del ciclo activo':'Lista del ciclo activo'}" aria-describedby="stepGuidance">${activeEditMode==='calendar'?calendar():group()}</div></article>`:`<article class="wizard">${btn('backToCurrent','Volver al ciclo actual')} ${btn('save',rev?'Guardar borrador':'Guardar borrador en esta pestaña')}<div class="top"><nav>${names.map((n,i)=>btn('go'+(i+1),(i+1)+' · '+n,d.step===i+1)).join('')}</nav><div class="draftHead"><div id="avance52">${avance()}</div><span id="draftDisk" data-state="${draftState}" title="${draftState==='saved'?'Guardado en esta pestaña':draftState==='memory'?'En memoria':'Autoguardado'}" role="status" aria-label="Autoguardado">💾</span></div></div>
<p class="stepGuidance" id="stepGuidance">${stepGuidance[d.step-1]}</p>
<div class="task" aria-label="${names[d.step-1]}" aria-describedby="stepGuidance"> ${[general,calendar,group,prefs,review][d.step-1]()}</div>

</article>`}</fieldset>`


 refreshCurrentTeacher52()
 if(reading)r.querySelectorAll('input,select,textarea').forEach(field=>field.disabled=true)
 if(draftState==='memory'){const note=r.querySelector('fieldset > p');if(note)note.textContent='Borrador en memoria · se pierde al recargar'}
 queueDraft()
 r.oninput=async e=>{if(e.target.hasAttribute("data-photo"))return;if(e.target.hasAttribute('data-school-source'))return;if(e.target.dataset.field==="assignment"){await change(e);draw();return}change(e);actualiza();if(d?.step===2)refreshCount()}

 r.onchange=e=>{if(e.target.hasAttribute('data-photo'))return photoList(e.target)

  if(e.target.hasAttribute('data-draft-logo')){handleDraftLogoSelect52(e.target);return}

  if(e.target.hasAttribute('data-school-source')){loadSource(e.target.files[0]).catch(()=>ask('No se pudo abrir el calendario.'));return}

  if(e.target.hasAttribute('data-csv')){csv(e.target).catch(()=>ask('Revisa el archivo. Usa CSV UTF-8 con una columna Nombre.'));return}

  if(e.target.dataset.field==='assignment')return

  if(e.target.dataset.field==='month')draw()

  if(['start','end'].includes(e.target.dataset.field)){

   const area=r.querySelector('#kc-dynamic')

   if(area){const temp=document.createElement('template');temp.innerHTML=calendar();area.replaceChildren(...temp.content.querySelector('#kc-dynamic').childNodes)}

   refreshCount()

  }

 }

 r.onclick=e=>{

  const key=e.target.closest('[data-k]')?.dataset.k

  if(key&&reading){ask('Espera a que termine la lectura del calendario para continuar.');return}
  if(key&&!busy&&auth()&&gen===session())action(key).catch(()=>{if(gen===session())ask('No se completó la operación. Revisa los datos.')})

 }

}

async function change(e){

 if(!d||busy||!auth()||gen!==session())return

 const el=e.target,k=el.dataset.field,f=el.dataset.flag

 if(el.hasAttribute('data-search')){

  root().querySelectorAll('.kc-list label').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(el.value.toLowerCase()));return

 }

 dirty=true

 if(k==='assignment'){

   if(d.assignment!==el.value&&(d.assignment||d.newNames.length||d.selectedStudentIds.length)&& !await askWith('Cambiar','Cambiar de asignación limpia los datos de escuela y la propuesta del grupo. ¿Continuar?')){el.value=d.assignment;return}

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
   if(el.value.trim()&&!d.studentMode){
    d.studentMode='new'
    root().querySelector('[data-k="modenew"]')?.classList.add('primary')
   }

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

  if(res?.ok!==true||typeof res.revision!=='string')throw Error()

  const read=name==='getSchoolCyclesState'

  if(read){

   if(res.contract!=='K52.1'||!Array.isArray(res.archivedCycles))throw Error()
   const noActive=res.activeCycle===null
   if(!noActive){
    const a=res.activeCycle
    if(a?.phase3Isolation===true){
     if(a.cycle!=='2027-2028'||a.status!=='Activo'||typeof a.operationalReady!=='boolean'||
        typeof a.calendarPending!=='boolean'||typeof a.rosterPending!=='boolean'||
        !Array.isArray(a.initialRoster)||a.initialRoster.length!==a.studentCount||
        a.initialRoster.some(s=>typeof s.id!=='string'||typeof s.name!=='string')||
        (a.calendarPending&&(a.operationalReady!==false||a.start||a.end))||
        (!a.calendarPending&&(!a.start||!a.end)))throw Error()
     // No mezclar con la configuración o el padrón que existían antes.
     cur=JSON.parse(JSON.stringify(a))
    }else{
     if(cur?.phase3Isolation===true||a?.cycle!==(cal().cycle||cur.cycle))throw Error()
     cur={...cur,...Object.fromEntries(Object.entries(a).filter(([,value])=>value!=null&&value!==''))}
    }
   }
   confirmedNoActive=noActive
   archives=res.archivedCycles
   window.CarpetaCalendarConfig?.setActiveCycleContext?.(noActive?null:cur)


  }else if(res.cycle!==payload.cycle||res.revision===rev||

   (name==='deleteNextCycleDraft'?res.deleted!==true:!res.nextCycleDraft))throw Error()

  saved=!confirmedNoActive&&!cur?.phase3Isolation&&res.nextCycleDraft?M.normalize(res.nextCycleDraft,cur.cycle):null

  rev=res.revision
  serverUnsupported=false

  d=null;dirty=false;msg=read?'Consulta completa':saved?'Borrador verificado en el servidor.':'Borrador eliminado.'

 }catch(err){

  if(stamp!==epoch)return
  const rawErr=String((err&&err.message)||err||'')
  const isUnsupported=/acci[oó]n\s+solicitada\s+no\s+est[aá]\s+permitida|no\s+reconocida|no\s+disponible|unknown action/i.test(rawErr)
  const isSessionErr=/sesi[oó]n|venci[oó]/i.test(rawErr)
  if(isUnsupported&&!payload){
   serverUnsupported=true
   const activeCycleLabel=cur?.cycle?' ('+cur.cycle+')':''
   msg='Las funciones de gestión multiciclo aún no están disponibles en la versión actual del servidor. Tu ciclo escolar vigente'+activeCycleLabel+' continúa activo y protegido; puedes preparar un borrador local temporal en esta sesión mientras se actualiza el servidor.'
  }else if(isSessionErr){
   msg='Tu sesión venció. Inicia sesión nuevamente para consultar Gestión de ciclos escolares.'
  }else{
   msg=payload||rev?'No se pudo confirmar el cambio. Conserva tu edición y revisa posibles cambios en otro dispositivo.':'No se pudo conectar con el servicio de ciclos en el servidor. Puedes revisar tu conexión o trabajar un borrador temporal en esta sesión.'
  }

 }finally{if(stamp===epoch){busy=false;draw()}}

}

async function sync(manual=false){

 if(!auth()||busy||d)return false

 if(gen!==session())reset()

 if(!manual&&(serverUnsupported||window.CarpetaSyncState?.isActionUnsupported?.('getSchoolCyclesState'))){
  serverUnsupported=true
  ready=true
  const activeCycleLabel=cur?.cycle?' ('+cur.cycle+')':''
  if(!msg)msg='Las funciones de gestión multiciclo aún no están disponibles en la versión actual del servidor. Tu ciclo escolar vigente'+activeCycleLabel+' continúa activo y protegido; puedes preparar un borrador local temporal en esta sesión mientras se actualiza el servidor.'
  draw()
  return false
 }

 if(manual){
  serverUnsupported=false
  window.CarpetaSyncState?.clearUnsupportedAction?.('getSchoolCyclesState')
 }

 if(saved&&!rev&&!await askWith('Descartar','¿Descartar la copia temporal y consultar el servidor?'))return false

 ready=true

 await request('getSchoolCyclesState')

 return !!rev

}

function start(){

 if(confirmedNoActive||cur?.phase3Isolation===true||!auth()||busy||!cyclesViewRoot())return false

 if(gen!==session())reset()
 wizardVisible=true
 if(d){draw();return true}

 tabCal=0;eventPage=0;releaseSource();actual();
 const base=saved?JSON.parse(JSON.stringify(saved)):M.fresh(cur.cycle);
 const recovered=loadLocalDraft(base.cycle);
 d=recovered||base;

 clearEvent();month='';dirty=false;msg='';draw();return true

}

// 15/12/2026 · Localiza marcas en la retícula SEQ de agosto a julio.
function scan(p,cycle){
 if(!/^20\d\d-20\d\d$/.test(cycle))return
 const y=+cycle.slice(0,4)
 if(y+1!==+cycle.slice(5))return
 const rgb=(x,j)=>{let i=4*(j*1320+x);return [p[i],p[i+1],p[i+2]]}
 for(let i=0;i<12;i++){
 const [r,g,b]=rgb(Math.round(76+i%4*196.3),310+194*Math.floor(i/4))
 if(r-g<70||r-b<50)return
 }
 if(rgb(903,772)[2]<170||rgb(903,772)[0]>80||rgb(903,793)[2]>140)return
 const cells=[]
 for(let m=0;m<12;m++){
 const n=new Date(Date.UTC(y,m+8,0)).getUTCDate(),first=new Date(Date.UTC(y,m+7,1)).getUTCDay()
 for(let k=0;k<n;k++){
 const w=(first+k)%7,x=Math.round(72.5+m%4*196.3+w*25.15),j=Math.round(350+Math.floor(m/4)*194+(Math.floor((first+k)/7)+.5)*125.5/Math.ceil((n+first)/7))
 let black=0,gray=0,pink=0,green=0,blue=0,yellow=0,dash=0
 for(let a=-10;a<=10;a++)for(let h=-9;h<=9;h++){
 const [r,g,b]=rgb(x+a,j+h)
 if(Math.max(r,g,b)<60)black++
 if(Math.max(r,g,b)-Math.min(r,g,b)<16&&g>=196&&g<224)gray++
 if(r>150&&r-g>42&&g>65&&b>g+4&&b>90)pink++
 if(g>r+15&&g>b+14)green++
 if(b>155&&g>90&&r<70&&b>g+20)blue++
 if(r>205&&g>145&&b<132)yellow++
 if(Math.abs(h)>=5&&Math.max(r,g,b)<165&&Math.max(r,g,b)-Math.min(r,g,b)<30)dash++
 }
 const mark=black>110?'Suspensión':gray>115?'Vacaciones':pink>140?'CTE':blue>70?'Captura':yellow>65?'Ajuste estatal':green>8?'Comunicación':''
 cells.push({date:new Date(Date.UTC(y,m+7,k+1)).toISOString().slice(0,10),mark,dash,w,m})
 }}
 return cells
}
function proposalVisual(c){
 if(!c)return
 let limits=c.filter(x=>x.mark==='Suspensión'),start=limits[0]?.date,end=limits.at(-1)?.date
 if(limits[0]?.m!==0||limits.at(-1)?.m!==11)return
 const rows=c.filter(x=>x.date>start&&x.date<end),events=[],terms=[{},{},{}]
 for(let x of rows){
 if(!['CTE','Vacaciones','Ajuste estatal','Suspensión'].includes(x.mark))continue
 let prev=events.at(-1)
 if(prev?.label===x.mark&&Date.parse(x.date)-Date.parse(prev.end)===86400000)prev.end=x.date
 else events.push({label:x.mark,start:x.date,end:x.date,effect:'off'})
 }
 for(let i=0;i<3;i++){
 let group=rows.filter(x=>Math.floor(x.m/4)===i),cap=group.filter(x=>x.mark==='Captura')
 if(cap.length!==1)continue
 let t=terms[i];t.captureStart=cap[0].date
 let next=group.slice(group.indexOf(cap[0])+1,group.indexOf(cap[0])+11)
 for(let [key,dates] of [['results',next.filter(x=>!x.mark&&x.dash>=15)],['comm',next.filter(x=>x.mark==='Comunicación')]]){
 if(dates.length===2){t[key+'Start']=dates[0].date;t[key+'End']=dates[1].date}
 }
 }
 return {start,end,events,terms}
}

async function submitActiveCycleUpdate52(patch){
 if(!auth()||busy||!cur||cur.phase3Isolation!==true)return false
 const stamp=epoch
 if(!activeEditOpId)activeEditOpId='UI_'+Date.now()+'_'+Math.random().toString(36).slice(2,10)
 const reqPayload=Object.assign({cycle:cur.cycle,revision:String(cur.activeRevision||''),operationId:activeEditOpId},patch)
 busy=true;msg='Guardando y verificando en el servidor…';draw()
 try{
  const raw=await window.server('updateActiveSchoolCycle',reqPayload)
  if(stamp!==epoch||gen!==session()||!auth())return false
  const res=raw?.data&&raw.ok===undefined?raw.data:(raw?.data?.ok===true?raw.data:raw)
  if(!res||res.ok!==true||!res.activeCycle||res.activeCycle.cycle!==cur.cycle)
   throw Error(res?.error||'El servidor no confirmó el guardado.')
  cur=JSON.parse(JSON.stringify(res.activeCycle))
  window.CarpetaCalendarConfig?.setActiveCycleContext?.(cur)
  activeEditMode='';activeEditOpId='';d=null;wizardVisible=false;dirty=false
  msg='Cambios confirmados y sincronizados en el servidor.'
  return true
 }catch(err){
  if(stamp!==epoch)return false
  msg=err?.message||'No se pudo confirmar el cambio en el servidor. Se conserva tu edición para reintentar.'
  return false
 }finally{if(stamp===epoch){busy=false;draw()}}
}

function closeConfirmDialog52(){
 const dlg=confirmCycleDialog
 confirmCycleDialog=null
 if(dlg){if(dlg.open)dlg.close();dlg.remove()}
}

async function handleDraftLogoSelect52(inputEl){
 const file=inputEl.files&&inputEl.files[0]
 inputEl.value=''
 if(!file)return
 const api=window.CarpetaSchoolLogo
 if(!api||typeof api.validateAndReadFile!=='function'){
  draftLogoErr=true;draftLogoMsg='Validador de logotipo no disponible.';draw();return
 }
 try{
  const parsed=await api.validateAndReadFile(file)
  draftLogoPayload=parsed;draftLogoErr=false;draftLogoMsg='Logotipo listo para guardarse en el nuevo ciclo.'
 }catch(err){
  draftLogoErr=true;draftLogoMsg=(err&&err.message)||'Archivo de logotipo no válido.'
 }
 draw()
}

/**
 * 29/12/2026 · Bloque A · Diálogo de confirmación escrita para cierre anual (CERRAR <ciclo>)
 * o apertura de nuevo ciclo en libros limpios (INICIAR <ciclo>).
 * Jamás simula éxito ni altera el estado local sin confirmación real del servidor (ok === true).
 */
function openTypedCycleDialog52(config){
 if(!auth()||session()!==gen)return
 closeConfirmDialog52()
 const stamp=epoch, token=gen, oldFocus=document.activeElement
 const phrase=String(config.phrase||'').trim()
 const dlg=document.createElement('dialog')
 confirmCycleDialog=dlg
 dlg.className='kc-confirm-dialog'+(config.mode==='activate'?' is-activate':'')
 dlg.setAttribute('aria-labelledby','kcConfirmTitle')
 dlg.innerHTML=`<header><span class="kc-confirm-icon" aria-hidden="true">${config.mode==='activate'?'✓':'!'}</span><h2 id="kcConfirmTitle"></h2></header>
 <p id="kcConfirmLead"></p>
 <ul id="kcConfirmList"></ul>
 <div class="kc-phrase-box">
  <label for="kcConfirmInput">Para confirmar, escribe exactamente: <strong id="kcConfirmPhrase"></strong>
   <input type="text" id="kcConfirmInput" autocomplete="off" spellcheck="false" placeholder="">
  </label>
  <p class="kc-confirm-status" id="kcConfirmStatus" role="status" aria-live="polite"></p>
 </div>
 <footer><button type="button" id="kcConfirmCancel">Cancelar</button><button type="button" id="kcConfirmSubmit" class="kc-confirm-submit" disabled></button></footer>`
 const q=s=>dlg.querySelector(s)
 q('#kcConfirmTitle').textContent=config.title
 q('#kcConfirmLead').textContent=config.lead
 for(const item of config.bullets){const li=document.createElement('li');li.textContent=item;q('#kcConfirmList').append(li)}
 q('#kcConfirmPhrase').textContent=phrase
 const inp=q('#kcConfirmInput'), submitBtn=q('#kcConfirmSubmit'), cancelBtn=q('#kcConfirmCancel'), st=q('#kcConfirmStatus')
 inp.placeholder=phrase
 submitBtn.textContent=config.submitLabel
 let running=false
 const setStatus=(text,isErr=false,isOk=false)=>{st.textContent=text;st.dataset.error=String(isErr);st.dataset.ok=String(isOk)}
 const syncBtn=()=>{submitBtn.disabled=running||inp.value.trim()!==phrase}
 inp.addEventListener('input',()=>{
  syncBtn()
  if(!running&&inp.value.trim()&&inp.value.trim()!==phrase)setStatus('Escribe exactamente: '+phrase,false,false)
  else if(!running&&inp.value.trim()===phrase)setStatus('Frase de confirmación correcta.',false,true)
  else if(!running)setStatus('')
 })
 cancelBtn.onclick=()=>{if(!running)dlg.close()}
 dlg.onclose=()=>{
  if(confirmCycleDialog===dlg)confirmCycleDialog=null
  dlg.remove()
  if(oldFocus?.isConnected&&auth()&&session()===token)oldFocus.focus({preventScroll:true})
 }
 submitBtn.onclick=async()=>{
  if(running||inp.value.trim()!==phrase||stamp!==epoch||session()!==token||!auth())return
  running=true;inp.disabled=true;cancelBtn.disabled=true;syncBtn()
  setStatus(config.pendingLabel||'Comunicando con Google Apps Script…')
  try{
   const result=await config.onConfirm(phrase)
   if(stamp!==epoch||session()!==token||!auth()){dlg.close();return}
   setStatus(result?.message||'Operación confirmada en el servidor.',false,true)
   await new Promise(r=>setTimeout(r,350))
   dlg.close()
   if(typeof config.onDone==='function')config.onDone(result)
  }catch(err){
   if(stamp!==epoch||session()!==token||!auth()){dlg.close();return}
   const rawMsg=String((err&&err.message)||'No se pudo completar la operación en el servidor.')
   const friendly=/bloqueada|MULTICICLO_ALLOW_TRANSITION|protegida|autorizada/i.test(rawMsg)
    ?'Protección activa en el servidor: el cierre y la apertura anual están bloqueados durante el ciclo escolar vigente para evitar cambios accidentales. Ningún dato fue modificado.'
    :rawMsg
   setStatus(friendly,true,false)
   running=false;inp.disabled=false;cancelBtn.disabled=false;syncBtn()
  }
 }
 document.body.append(dlg)
 dlg.showModal()
 inp.focus()
}

function openCloseCycleDialog52(){
 if(!cur||!cur.cycle||confirmedNoActive||cur.phase3Isolation===true)return
 const cycle=cur.cycle
 openTypedCycleDialog52({
  mode:'close',
  title:'Cerrar ciclo escolar '+cycle,
  lead:'Esta acción prepara el cierre anual del ciclo '+cycle+' y lo archiva en modo de solo lectura.',
  bullets:[
   'Genera y verifica un respaldo ZIP completo en Google Drive (académico, asistencia, evaluaciones, directorio, pagos y fotos).',
   'Archiva el ciclo '+cycle+' en modo solo lectura; podrás consultarlo después en Archivo histórico.',
   'El cierre es independiente: no necesitas tener aún el calendario oficial ni los alumnos del próximo ciclo.',
   'Cuando inicies el siguiente ciclo después, se creará un par limpio de libros de Google Sheets.'
  ],
  phrase:'CERRAR '+cycle,
  submitLabel:'Confirmar cierre anual',
  pendingLabel:'Verificando respaldo ZIP y archivando ciclo en el servidor…',
  onConfirm:async(confirmation)=>{
   const raw=await window.server('closeSchoolCycle',{cycle,confirmation})
   const res=raw?.data&&raw.ok===undefined?raw.data:(raw?.data?.ok===true?raw.data:raw)
   if(!res||res.ok!==true||res.status!=='Archivado'||res.verifiedInSheets!==true){
    throw Error(res?.error||'El servidor no confirmó el cierre y archivado del ciclo.')
   }
   return {res,message:'Ciclo '+cycle+' archivado y verificado en Google Sheets.'}
  },
  onDone:()=>{
   msg='Ciclo '+cycle+' cerrado y archivado en modo solo lectura.'
   sync()
  }
 })
}

function openActivateNewCycleDialog52(){
 if(!d||!startNewCycleMode)return
 let normalized
 try{
  const prevCycle=(archives[archives.length-1]?.cycle)||cur?.cycle||'2026-2027'
  normalized=M.normalize({...d,status:'Preparado'},prevCycle)
 }catch(err){
  return ask('Revisa los datos obligatorios antes de iniciar el nuevo ciclo.')
 }
 const cycle=normalized.cycle
 openTypedCycleDialog52({
  mode:'activate',
  title:'Iniciar nuevo ciclo escolar '+cycle,
  lead:'Se creará un par nuevo y limpio de Google Sheets en tu Drive para el ciclo '+cycle+'.',
  bullets:[
   'Se crean dos libros nuevos limpios: Académico/Asistencia (43 pestañas) y Pagos (7 pestañas).',
   'Los libros del ciclo anterior permanecen intactos en Google Drive en modo solo lectura.',
   'Se conservan únicamente tus credenciales docentes, la configuración institucional, el logotipo opcional y los catálogos que marcaste.',
   normalized.calendarPending?'El calendario quedará pendiente y podrás cargarlo después sin copiar fechas anteriores.':'El calendario ingresado se guardará y verificará en el nuevo libro.',
   normalized.studentMode==='later'?'La lista de alumnos quedará pendiente para inscribirlos después.':'Se cargarán únicamente los alumnos que seleccionaste o agregaste.'
  ],
  phrase:'INICIAR '+cycle,
  submitLabel:'Crear libros e iniciar ciclo',
  pendingLabel:'Creando y verificando los libros limpios del nuevo ciclo en Google Drive…',
  onConfirm:async(confirmation)=>{
   const raw=await window.server('activateSchoolCycle',{
    cycle,
    confirmation,
    bookPerCycle:true,
    draft:normalized,
    logoPayload:draftLogoPayload?{dataUrl:draftLogoPayload.dataUrl,mimeType:draftLogoPayload.mimeType,fileName:draftLogoPayload.fileName}:null
   })
   const res=raw?.data&&raw.ok===undefined?raw.data:(raw?.data?.ok===true?raw.data:raw)
   if(!res||res.ok!==true||res.verifiedInSheets!==true){
    throw Error(res?.error||'El servidor no confirmó la creación del nuevo ciclo.')
   }
   return {res,message:'Ciclo '+cycle+' iniciado en un par limpio de libros de Google Sheets.'}
  },
  onDone:()=>{
   startNewCycleMode=false;wizardVisible=false;d=null;dirty=false;draftLogoPayload=null
   msg='Nuevo ciclo '+cycle+' iniciado y verificado en el servidor.'
   sync()
  }
 })
}

async function action(k){
 if(k==='closeCycle'){
  if(cur?.phase3Isolation===true)return ask('El cierre desde la web permanece bloqueado durante la revisión aislada.')
  return openCloseCycleDialog52()
 }
 if(k==='startNewCycle'){
  if(!confirmedNoActive||cur?.phase3Isolation===true)return ask('Primero cierra y archiva el ciclo vigente para iniciar un nuevo ciclo escolar.')
  const prevCycle=(archives[archives.length-1]?.cycle)||cur?.cycle||'2026-2027'
  startNewCycleMode=true;wizardVisible=true;tabCal=0;eventPage=0;releaseSource()
  d=M.fresh(prevCycle);clearEvent();month='';dirty=false;msg='';draw();return
 }
 if(k==='confirmStartNewCycle'){
  if(!startNewCycleMode||cur?.phase3Isolation===true)return ask('El cierre y la apertura desde la web permanecen bloqueados durante la revisión aislada.')
  return openActivateNewCycleDialog52()
 }
 if(k==='clearDraftLogo'){
  draftLogoPayload=null;draftLogoMsg='Logotipo retirado del borrador. Se mostrará en blanco, sin marcos.';draftLogoErr=false;draw();return
 }
 if(k==='editActiveCalendar'){
  if(!cur||cur.phase3Isolation!==true)return
  const baseCal=cur.calendar||{}
  d=Object.assign(M.fresh('2026-2027'),{
   cycle:cur.cycle,school:cur.school||'',teacher:cur.teacher||'',cct:cur.cct||'',shift:cur.shift||'',
   grade:cur.grade||'',group:cur.group||'',timeZone:cur.timeZone||'America/Cancun',assignment:'Otra escuela',
   start:baseCal.start||cur.start||'',end:baseCal.end||cur.end||'',target:baseCal.target||'',
   terms:Array.isArray(baseCal.terms)&&baseCal.terms.length===3?JSON.parse(JSON.stringify(baseCal.terms)):[{},{},{}],
   events:Array.isArray(baseCal.events)?JSON.parse(JSON.stringify(baseCal.events)):[],
   calendarPending:Boolean(cur.calendarPending),studentMode:'later',step:2,status:'Borrador'
  })
  clearEvent();month=(d.start||'').slice(0,7);tabCal=0;activeEditMode='calendar';activeEditOpId='';wizardVisible=true
  draw();return
 }
 if(k==='editActiveRoster'){
  if(!cur||cur.phase3Isolation!==true)return
  d=Object.assign(M.fresh('2026-2027'),{
   cycle:cur.cycle,school:cur.school||'',teacher:cur.teacher||'',shift:cur.shift||'',
   grade:cur.grade||'',group:cur.group||'',timeZone:cur.timeZone||'America/Cancun',assignment:'Otra escuela',
   studentMode:'new',newNames:[],selectedStudentIds:[],step:3,status:'Borrador'
  })
  activeEditMode='roster';activeEditOpId='';wizardVisible=true
  draw();return
 }
 if(k==='saveActiveCalendar'){
  if(!d||activeEditMode!=='calendar')return
  const issues=M.analyze(d).issues
  if(issues.length)return ask('Revisa el calendario antes de guardar:\n'+issues.join('\n'))
  return submitActiveCycleUpdate52({calendar:{calendarPending:false,start:d.start,end:d.end,target:d.target||'',terms:d.terms,events:d.events}})
 }
 if(k==='saveActiveRoster'||k==='saveActiveRosterComplete'){
  if(!d||activeEditMode!=='roster')return
  const addNames=(d.newNames||[]).map(x=>String(x||'').trim()).filter(Boolean)
  if(!addNames.length&&k!=='saveActiveRosterComplete')return ask('Agrega al menos un alumno antes de guardar.')
  const patch={}
  if(addNames.length)patch.addNames=addNames
  if(k==='saveActiveRosterComplete')patch.rosterComplete=true
  return submitActiveCycleUpdate52(patch)
 }
 if(k==='deferCalendar'){
  if(activeEditMode==='calendar'){activeEditMode='';activeEditOpId='';d=null;wizardVisible=false;msg='Calendario mantenido pendiente.';draw();return}
  if(d){d.calendarPending=true;if(wizardVisible)d.step=Math.min(5,d.step+1);queueDraft()}
  draw()
  return
 }
 if(/^viewArchive[0-9]+$/.test(k)){
  const a=archives[Number(k.slice(11))]
  if(a)openArchived52(a)
  return
 }
 if(k==='backToCurrent'){
  if(activeEditMode){activeEditMode='';activeEditOpId='';d=null;wizardVisible=false;draw();return}
  if(startNewCycleMode){startNewCycleMode=false;d=null;wizardVisible=false;draw();return}
  flushDraft()
  wizardVisible=false
  draw()
  return
 }
 if(k==='openCurrentSettings'||k==='openCurrentStudents'){
  const view=k==='openCurrentSettings'?'settings':'students'
  document.querySelector('.nav-item[data-view="'+view+'"]')?.click()
  return
 }
 if(k.startsWith('month:')){
  const next=k.slice(6)
  if(!M.analyze(d).days.some(day=>day.startsWith(next+'-')))return
  month=next
  draw()
  root().querySelector('[data-k="'+k+'"]:enabled')?.focus()
  return
 }
 if(k==='helpCal')return ask('Fechas · Revisa el inicio y el fin del ciclo.\n\nTrimestres · Comprueba las fechas de evaluación.\n\nEventos · Agrega días especiales o avisos.\n\nListado · Consulta, corrige o quita eventos.','','','Pestañas del calendario')
 if(k==='guideYear')return rules324()
 if(k==='go2'&&d?.step===5)tabCal=0
 if(k.startsWith('pageEv')){eventPage=Math.max(0,Math.min(Number(k.slice(6)),Math.ceil(d.events.length/eventPageSize())-1));draw();return}
 if(k.startsWith('tabCal')&&d?.step===2){tabCal=Number(k.slice(6));draw();return}
 if(/^edit[0-9]+$/.test(k))tabCal=2

 if(k==='chooseDoc'){const el=root().querySelector('[data-school-source]');el.value='';el.click();return}
 if(k==='undoDoc'&&previous){
 if(!await askWith('Recuperar','¿Recuperar el calendario anterior? Se perderán los cambios de calendario posteriores a la última importación.'))return
 Object.assign(d,previous);clearEvent();month=d.start.slice(0,7);dirty=true;releaseSource();sourceText='Calendario anterior recuperado.';draw();return
 }


 if(k==='start')return start()

 if(k==='reload')return sync(true)

 if(k==='downloadBackup')return downloadBackup92L()
 if(k==='backupReadiness')return checkBackup92L(root().querySelector('[data-k=backupReadiness]'))
 if(k==='verify')return verificaZip()

 if(k.startsWith('file'))return export52(k.slice(4))

 if(k==='delete'){

  if(!saved||!await askWith('Eliminar','¿Eliminar solo el borrador '+saved.cycle+'? El ciclo actual se conserva.'))return

  if(rev)return request('deleteNextCycleDraft',{revision:rev,cycle:saved.cycle})

  saved=null;msg='Se quitó el borrador temporal.';draw();return

 }

 if(!d)return

 const old=d.step

 if(k==='recalc'){refreshCount(true);return}

 if(k==='suggest'){

   if(!rangeOK())return refreshCount(true)

   if(pendingEvent())return ask('Acepta o limpia el evento pendiente antes de proponer los periodos.')

   const terms=proposed().map((t,i)=>({start:d.terms[i].start||t.start,end:d.terms[i].end||t.end}))
   if(terms.some((t,i)=>!t.end||t.start>t.end||t.start<d.start||t.end>d.end||(i&&t.start<=terms[i-1].end)))return ask('No hay una propuesta compatible. Revisa los límites de los trimestres.')
   if(!await askWith('Completar','Fechas aproximadas según días de clase. '+terms.map((t,i)=>'T'+(i+1)+' '+fmt(t.start)+' al '+fmt(t.end)).join(' · ')+' ¿Completar solo los campos vacíos?'))return
   terms.forEach((t,i)=>Object.assign(d.terms[i],t));dirty=true;draw();refreshCount(true);return

 }

 if(k==='cancel'){

   if(dirty&&!await askWith('Salir sin guardar','¿Salir y descartar solo los cambios sin guardar?'))return

   d=null;dirty=false;msg=''

 }else if(k==='save'||k==='prepare'){

   if(pendingEvent())return ask('Acepta o limpia el evento pendiente.')

   let draft

   try{

    draft=M.normalize({...d,status:k==='prepare'?'Preparado':'Borrador'},cur.cycle)

    if(k==='prepare'&&['all','mixed'].includes(d.studentMode))mcRoster52(cur.cycle,roster(),draft)

   }catch(e){return ask('Revisa escuela, turno, docente, grado, grupo, zona horaria, fechas, trimestres y alumnos antes de preparar. Puedes guardar un borrador incompleto.')}

   if(duplicate()&&!await askWith('Son personas distintas','Hay nombres iguales. ¿Confirmas que son personas distintas?'))return

   if(!await askWith('Guardar','¿Guardar '+draft.cycle+(rev?' en el servidor':' solo en esta pestaña hasta recargar')+'? El ciclo actual se conserva.'))return

   if(rev)return request('saveNextCycleDraft',{revision:rev,cycle:draft.cycle,draft})

   saved=draft;msg='Guardado temporal. Se pierde al recargar.';d=null;dirty=false

 }else{

   dirty=true

   if(k==='next'||k==='prev'||k.startsWith('go')){

    if(pendingEvent())return ask('Acepta o limpia el evento pendiente.')

    d.step=k==='next'?old+1:k==='prev'?old-1:+k.slice(2)

   }

   if(k==='copy'&&d.assignment==='Misma escuela'&&await askWith('Sustituir','¿Sustituir los campos seleccionados?'))root().querySelectorAll('[data-flag]:checked').forEach(el=>{const key=el.dataset.flag;d[key]=cur[key]})

   if(k.startsWith('mode')||k==='all'||k==='none'){

    if(k.startsWith('mode')){

     const mode=k.slice(4);if(['mixed','all'].includes(mode)&&d.assignment!=='Misma escuela')return;if(mode===d.studentMode)return

     if(!['mixed','new','later'].includes(mode)&&d.newNames.length){

      if(!await askWith('Quitar','¿Quitar las altas propuestas?'))return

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

     if(!event.effect||!event.label.trim()||!M.dates(event.start,event.end).length||event.start<d.start||event.end>d.end)return ask('Indica el motivo y un intervalo dentro del ciclo.')

     if(editing<0)d.events.push(event);else d.events[editing]=event

     clearEvent()

   }

   if(k==='clearEvent')clearEvent()

   if(k.startsWith('edit')){editing=+k.slice(4);event={...d.events[editing]}}

   if(k.startsWith('remove')&&await askWith('Quitar','¿Quitar este evento?')){d.events.splice(+k.slice(6),1);clearEvent()}

 }

 draw()

 if(!d)releaseSource()

 if(old!==d?.step)root().scrollIntoView?.({block:'start'})

}

function mount(){

 const sec=document.getElementById('school-cycles')

 if(!sec)return

 function update(){

  if(!cyclesViewRoot()){
   closeArchive52();flushDraft()
   wizardVisible=false
   return
  }

  if(!auth()||gen!==session())reset()

  if(!auth())return

  if(!ready&&!d)sync();else draw()

 }

 new MutationObserver(update).observe(sec,{attributes:true,attributeFilter:['class']})

 window.addEventListener('pagehide',()=>{closeArchive52();closeConfirmDialog52();flushDraft()})
 window.addEventListener('carpeta-school-logo-changed',()=>{if(cyclesViewRoot()&&!wizardVisible&&!busy)draw()})

 update()

}

window.CarpetaSchoolCycles={reset,render:draw,startWizard:start,syncFromServer:sync,refreshCurrentRoster:refreshCurrentRoster52,

 suggestNextCycle:x=>M.fresh(x).cycle,buildBackupPackage:()=>auth()?partial52():null,

 getState:()=>auth()&&gen===session()?JSON.parse(JSON.stringify({activeCycle:confirmedNoActive?null:cur,nextCycleDraft:saved,wizardData:d,wizardStep:d?.step,archivedCycles:archives})):null}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount()

})()