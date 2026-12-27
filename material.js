/* Material de apoyo: avisos cuando Constanza sube o actualiza un PDF o una imagen.
   · Constanza, desde su panel: agrega material nuevo (enlace de Google Drive) o marca uno como actualizado,
     elige quién lo ve (todas o algunas pacientes) y si avisa o no (encendido por defecto, para que un
     arreglo pequeño no moleste a nadie). El aviso sale 2 minutos después: alcanza a cancelarlo.
   · La paciente: recibe un aviso en el teléfono (si tiene los avisos activos y no lo apagó), ve una tarjeta
     «Material nuevo para ti» en Hoy, un número en Biblioteca y la marca Nuevo o Actualizado en la tarjeta
     del material. La marca se va cuando lo abre, o sola a los 30 días.
   · Modo de prueba (sin Supabase): todo queda en este teléfono y el aviso llega a este mismo teléfono.
   · Con Supabase: tablas materiales, material_pacientes y avisos_material (supabase/migrations/010_material.sql);
     la función «avisos» los envía en su revisión de cada minuto.
   · Los archivos se guardan en la app (depósito privado «material», 013_material_archivos.sql), no en Drive:
     Constanza los sube desde su panel y la paciente con sesión iniciada recibe un enlace que dura 1 hora.
     Así nadie tiene que pedir acceso en Drive. Lo antiguo que solo tiene enlace de Drive sigue abriéndose allá
     hasta que Constanza suba su archivo aquí. En la prueba, el archivo queda guardado en este teléfono. */
(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $q=(r,s)=>r.querySelector(s);
const CATS=[['receta','Recetas'],['snack','Snacks'],['guia','Guías'],['deporte','Deporte'],['veg','Plant based'],['salud','Salud'],['mama','Embarazo y lactancia']];
const DIAS_NUEVO=30,ESPERA_MIN=2,BASE_NUBE=1000,MAX_MB=50,ENLACE_S=3600;
const TIPOS={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const ICO='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/></svg>';
const CAMP='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 1112 0v5l2 2H4z"/><path d="M10 21h4"/></svg>';

/* Textos del aviso (Constanza los puede cambiar antes de guardar) */
const aviso0=(tipo,t,nota)=>tipo==='act'
 ?{titulo:'Material actualizado',cuerpo:('Constanza actualizó «'+t+'»'+(nota?': '+nota.replace(/[.\s]+$/,'')+'.':'. Tócalo para ver la nueva versión.')).slice(0,200)}
 :{titulo:'Nuevo material de Constanza',cuerpo:('«'+t+'» ya está en tu biblioteca. Tócalo para verlo.').slice(0,200)};

/* Id de Google Drive desde un enlace de «Compartir» (o el id solo) */
function driveId(s){
 s=String(s||'').trim();
 const m=s.match(/\/d\/([A-Za-z0-9_-]{10,100})/)||s.match(/[?&]id=([A-Za-z0-9_-]{10,100})/);
 if(m)return m[1];
 return /^[A-Za-z0-9_-]{10,100}$/.test(s)?s:null;
}

/* ===================== Dónde se guarda ===================== */
const SUPA=window.NUT_SUPA&&window.NUT_SUPA.url&&window.NUT_SUPA.anon?window.NUT_SUPA:null;
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(_){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};

/* --- Archivos de la prueba: quedan en este teléfono (IndexedDB) --- */
const IDB=(()=>{let db=null;
 const abrir=()=>db||(db=new Promise((ok,mal)=>{const r=indexedDB.open('nut-material',1);r.onupgradeneeded=()=>r.result.createObjectStore('archivos');r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)}));
 const tx=(modo,fn)=>abrir().then(d=>new Promise((ok,mal)=>{const t=d.transaction('archivos',modo),q=fn(t.objectStore('archivos'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>mal(t.error)}));
 return {poner:(k,v)=>tx('readwrite',s=>s.put(v,k)),leer:k=>tx('readonly',s=>s.get(k)),quitar:k=>tx('readwrite',s=>s.delete(k))};
})();
/* Nombre del archivo en el depósito: sin datos de pacientes, solo letras, números y guiones */
const nombreArchivo=(file)=>{const ext=TIPOS[file.type]||'pdf';
 const base=String(file.name||'material').replace(/\.[^.]*$/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'material';
 return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)+'-'+base+'.'+ext};

/* --- Modo de prueba: este teléfono --- */
const KD='nut-material';
const leer=()=>{const d=LS.get(KD,null)||{};return {items:Array.isArray(d.items)?d.items:[],avisos:Array.isArray(d.avisos)?d.avisos:[],n:d.n||1}};
const DEMO={
 nombre:'prueba',
 async lista(){return leer().items},
 async listaPro(){const d=leer();return d.items.map(i=>Object.assign({},i,{aviso:d.avisos.filter(a=>a.mid===i.id).pop()||null}))},
 async publicar(x){
  const d=leer(),ahora=new Date().toISOString();let it;
  if(x.id){it=d.items.find(i=>i.id===x.id);
   if(!it){it={id:x.id,base:true,creado:ahora,v:1};d.items.push(it)}
   const antes=it.a;
   Object.assign(it,{t:x.t,c:x.c,f:x.a?null:x.f,a:x.a||(x.f?null:it.a),img:x.img,mb:x.mb,para:x.para,nota:x.nota||'',v:(it.v||1)+1,at:ahora,tipo:'act'});
   if(antes&&antes!==it.a)IDB.quitar(antes).catch(()=>{})}
  else{it={id:BASE_NUBE+d.n++,t:x.t,c:x.c,f:x.a?null:x.f,a:x.a||null,img:x.img,mb:x.mb,para:x.para,nota:'',v:1,creado:ahora,at:ahora,tipo:'nuevo'};d.items.push(it)}
  d.avisos.forEach(a=>{if(a.mid===it.id&&!a.enviado&&!a.cancelado)a.cancelado=ahora});
  let av=null;
  if(x.avisar){av={id:Date.now(),mid:it.id,tipo:it.tipo,titulo:x.titulo,cuerpo:x.cuerpo,desde:new Date(Date.now()+5000).toISOString(),enviado:null,cancelado:null,para:it.para};d.avisos.push(av)}
  d.avisos=d.avisos.slice(-40);
  LS.set(KD,d);
  if(av)programarDemo(av);
  return it;
 },
 async cancelar(avId){const d=leer(),a=d.avisos.find(x=>x.id===avId);if(a&&!a.enviado){a.cancelado=new Date().toISOString();LS.set(KD,d)}clearTimeout(timers[avId])},
 async subir(file,progreso){const ruta='prueba/'+nombreArchivo(file);if(progreso)progreso(1);await IDB.poner(ruta,file);return ruta},
 async enlace(ruta){const b=await IDB.leer(ruta);if(!b)throw new Error('sin archivo');return URL.createObjectURL(b)},
};
/* En la prueba el aviso llega a este mismo teléfono a los 5 segundos (en la app real, 2 minutos después,
   a todas las pacientes que lo ven y no lo apagaron). */
const timers={};
function programarDemo(av){
 const ms=Math.max(0,Date.parse(av.desde)-Date.now());
 timers[av.id]=setTimeout(async()=>{
  const d=leer(),a=d.avisos.find(x=>x.id===av.id);if(!a||a.cancelado||a.enviado)return;
  a.enviado=new Date().toISOString();
  /* ¿A cuántos perfiles demo les llega? (los que lo ven y no apagaron este aviso) */
  const pacs=window.NUT_DEMO_PACIENTES||[];
  const ven=pacs.filter(p=>(!a.para||a.para.includes(p.id))&&!(LS.get(p.id+':nut-av-off',[])||[]).includes('mat'));
  a.enviados=ven.length;LS.set(KD,d);
  if(ven.length&&'Notification' in window&&Notification.permission==='granted'&&'serviceWorker' in navigator){
   try{const reg=await navigator.serviceWorker.ready;
    await reg.showNotification(a.titulo,{body:a.cuerpo,icon:'icons/icon-192-v5.png',badge:'icons/badge-96-v2.png',tag:'mat-'+a.mid,data:{url:'./?mat='+a.mid}})}catch(_){}
  }
  if(PRO_EL&&PRO_EL.isConnected)pintarPro();
 },ms);
}
/* Avisos pendientes de la prueba que quedaron programados antes de cerrar la app */
leer().avisos.filter(a=>!a.enviado&&!a.cancelado).forEach(programarDemo);

/* --- Con Supabase --- */
const NUBE=SUPA&&(()=>{
 const U=String(SUPA.url).replace(/\/$/,''),K=String(SUPA.anon),enc=encodeURIComponent;
 async function rest(path,{method='GET',body,prefer}={}){
  const t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!t)throw new Error('sin sesión');
  const h={apikey:K,Authorization:'Bearer '+t,'content-type':'application/json'};if(prefer)h.Prefer=prefer;
  const r=await fetch(U+'/rest/v1/'+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)});
  const x=await r.text();if(!r.ok){const e=new Error('error '+r.status);e.status=r.status;throw e}return x?JSON.parse(x):null}
 const deFila=r=>({id:r.base_id||BASE_NUBE+r.id,fila:r.id,base:!!r.base_id,t:r.titulo,c:r.categoria,f:r.drive_id||null,a:r.archivo||null,img:r.tipo==='imagen'?1:0,mb:r.mb==null?null:Number(r.mb),
  para:r.para_todas?null:(r.material_pacientes||[]).map(x=>x.paciente_id),nota:r.nota_cambio||'',v:r.version,creado:r.creado_at,at:r.actualizado_at,tipo:r.version>1?'act':'nuevo'});
 return {
  nombre:'nube',
  async lista(){return (await rest('materiales?select=id,base_id,titulo,categoria,drive_id,archivo,tipo,mb,version,nota_cambio,creado_at,actualizado_at,para_todas&activo=is.true')||[]).map(deFila)},
  async listaPro(){
   const a=await rest('materiales?select=*,material_pacientes(paciente_id),avisos_material(id,enviar_desde,enviado_at,cancelado_at,enviados)&order=actualizado_at.desc&limit=30')||[];
   return a.map(r=>{const i=deFila(r),av=(r.avisos_material||[]).sort((x,y)=>x.id-y.id).pop();
    i.aviso=av?{id:av.id,desde:av.enviar_desde,enviado:av.enviado_at,cancelado:av.cancelado_at,enviados:av.enviados}:null;return i})},
  async publicar(x){
   /* x.id: el material que se actualiza (de la biblioteca de siempre, o uno subido desde el panel) */
   const fila=x.id>=BASE_NUBE&&x.fila?x.fila:null;
   const id=await rest('rpc/publicar_material',{method:'POST',body:{p_id:fila,p_base_id:x.id&&x.id<BASE_NUBE?x.id:null,p_titulo:x.t,p_categoria:x.c,p_drive_id:x.a?null:(x.f||null),p_archivo:x.a||null,
    p_tipo:x.img?'imagen':'pdf',p_mb:x.mb,p_para_todas:!x.para,p_pacientes:x.para||[],p_nota:x.nota||null,p_avisar:!!x.avisar,p_titulo_aviso:x.titulo||null,p_cuerpo_aviso:x.cuerpo||null}});
   /* el archivo anterior ya no se usa: se borra del depósito para no ocupar espacio */
   if(x.a&&x.aAntes&&x.aAntes!==x.a)this.borrar(x.aAntes).catch(()=>{});
   return {id:x.id&&x.id<BASE_NUBE?x.id:BASE_NUBE+Number(id)};
  },
  /* Sube el archivo a la carpeta de la nutricionista (con avance, para los archivos grandes) */
  async subir(file,progreso){
   const t=window.NUT_TOKEN?await window.NUT_TOKEN():null,uid=window.NUT_UID&&window.NUT_UID();if(!t||!uid)throw new Error('sin sesión');
   const ruta=uid+'/'+nombreArchivo(file);
   await new Promise((ok,mal)=>{const q=new XMLHttpRequest();q.open('POST',U+'/storage/v1/object/material/'+ruta);
    q.setRequestHeader('apikey',K);q.setRequestHeader('Authorization','Bearer '+t);q.setRequestHeader('content-type',file.type);q.setRequestHeader('cache-control','3600');
    if(progreso&&q.upload)q.upload.onprogress=e=>{if(e.lengthComputable)progreso(e.loaded/e.total)};
    q.onload=()=>{if(q.status>=200&&q.status<300)ok();else{const e=new Error('error '+q.status);e.status=q.status;mal(e)}};q.onerror=()=>mal(new Error('red'));q.send(file)});
   return ruta;
  },
  /* Enlace firmado que dura 1 hora: solo lo entrega si la paciente puede ver ese material */
  async enlace(ruta){
   const t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!t)throw new Error('sin sesión');
   const r=await fetch(U+'/storage/v1/object/sign/material/'+ruta.split('/').map(enc).join('/'),{method:'POST',headers:{apikey:K,Authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({expiresIn:ENLACE_S})});
   if(!r.ok){const e=new Error('error '+r.status);e.status=r.status;throw e}
   const j=await r.json(),s=j.signedURL||j.signedUrl;if(!s)throw new Error('sin enlace');
   return /^https?:/.test(s)?s:U+'/storage/v1'+(s.startsWith('/')?'':'/')+s;
  },
  async borrar(ruta){const t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!t)return;
   await fetch(U+'/storage/v1/object/material/'+ruta.split('/').map(enc).join('/'),{method:'DELETE',headers:{apikey:K,Authorization:'Bearer '+t}})},
  async cancelar(avId){await rest('avisos_material?id=eq.'+enc(avId)+'&enviado_at=is.null',{method:'PATCH',prefer:'return=minimal',body:{cancelado_at:new Date().toISOString()}})},
 };
})();
/* La paciente usa la nube solo con su sesión iniciada (window.NUT_PERFIL); el panel, si Constanza entró con su cuenta */
const BK=()=>NUBE&&window.NUT_TOKEN?NUBE:DEMO;

/* ===================== La biblioteca de la paciente ===================== */
let LIB=null,PID=null,LOAD=null,SAVE=null,VISTO={},ITEMS=[];
const ahoraMs=()=>Date.now();
function visible(i){return !i.para||i.para.includes(PID)}
/* 'nuevo', 'act' o null: lo que la paciente aún no abre (hasta 30 días) */
function estado(i){
 if(!i||!i.at||!i.v)return null;
 if(ahoraMs()-Date.parse(i.at)>DIAS_NUEVO*864e5)return null;
 const vis=VISTO[i.id]||0;if(vis>=i.v)return null;
 return vis===0&&!i.base?'nuevo':'act';
}
const pendientes=()=>LIB?LIB.filter(i=>estado(i)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)):[];

function mezclar(items){
 ITEMS=items||[];
 /* quita lo que se agregó antes (para volver a mezclar con lo más nuevo) */
 for(let k=LIB.length-1;k>=0;k--)if(LIB[k]._mat)LIB.splice(k,1);
 ITEMS.filter(visible).forEach(x=>{
  let i=LIB.find(l=>l.id===x.id);
  if(!i){i={id:x.id,_mat:1};LIB.unshift(i)}
  Object.assign(i,{t:x.t,c:x.c,f:x.f,a:x.a||null,mb:x.mb==null?(i.mb||0):x.mb,v:x.v,at:x.at,nota:x.nota||'',tipo:x.tipo,base:!!x.base});
  if(x.img)i.img=1;else delete i.img;
 });
}
/* La llama index.html con la lista de siempre, antes de pintar la biblioteca */
function unir(lib,opt){
 LIB=lib;PID=opt.pid;LOAD=opt.load;SAVE=opt.save;
 VISTO=LOAD('nut-mat-visto',{})||{};
 const B=window.NUT_PERFIL?BK():DEMO;
 if(B===DEMO){mezclar(leer().items)}
 else B.lista().then(a=>{mezclar(a);if(window.NUT_BIB)window.NUT_BIB.refrescar();pintar()}).catch(()=>{});
}
function visto(i){if(!i||!i.v||(VISTO[i.id]||0)>=i.v)return;VISTO[i.id]=i.v;
 /* se guardan solo los últimos 200 para no crecer sin fin */
 const ks=Object.keys(VISTO);if(ks.length>200)ks.slice(0,ks.length-200).forEach(k=>delete VISTO[k]);
 SAVE('nut-mat-visto',VISTO);pintar();if(window.NUT_BIB)window.NUT_BIB.refrescar()}

/* Marca en la tarjeta de la biblioteca */
function pill(i){const e=estado(i);return e?`<span class="matPill${e==='act'?' act':''}">${e==='act'?'Actualizado':'Nuevo'}</span>`:''}
/* Al abrir un material: queda visto y, si Constanza dejó una nota del cambio, se muestra */
function alAbrir(i,sh){
 const e=estado(i);
 if(e&&i.nota){const p=document.createElement('div');p.className='matNota';p.innerHTML=`<b>Lo nuevo:</b> ${esc(i.nota)}`;const h=$q(sh,'h2');if(h)h.after(p)}
 if(e){const h=$q(sh,'h2');if(h)h.insertAdjacentHTML('beforebegin',pill(i))}
 visto(i);
}

/* Tarjeta «Material nuevo para ti» en Hoy y número en Biblioteca */
function pintar(){
 const p=pendientes();
 const nb=document.querySelector('nav button[data-v="bib"]');
 if(nb){let d=$q(nb,'.matDot');if(p.length){if(!d){d=document.createElement('span');d.className='matDot';nb.appendChild(d)}d.textContent=p.length>9?'9+':p.length;nb.setAttribute('aria-label','Biblioteca, '+p.length+(p.length===1?' material nuevo':' materiales nuevos'))}else{if(d)d.remove();nb.removeAttribute('aria-label')}}
 const hoy=document.getElementById('v-hoy');if(!hoy)return;
 let c=document.getElementById('cMat');
 if(!p.length){if(c)c.hidden=true;return}
 if(!c){c=document.createElement('div');c.className='card';c.id='cMat';const hero=$q(hoy,'.card.hero');if(hero)hero.after(c);else hoy.prepend(c)}
 const vis=p.slice(0,3);
 c.innerHTML=`<h2 style="font-size:22px"><span class="ib" style="--c:var(--acc)">${ICO}</span>${p.length===1?'Material nuevo para ti':'Material nuevo para ti <span class="racha">'+p.length+'</span>'}</h2>
  <p class="mut" style="margin:4px 0 2px">Constanza ${p.every(x=>estado(x)==='act')?'actualizó':'subió'} material a tu biblioteca.</p>
  ${vis.map(i=>`<button class="matRow" data-mopen="${i.id}"><span class="matIc">${ICO}</span><span class="tx"><b>${esc(i.t)}</b><small>${estado(i)==='act'?'Actualizado'+(i.nota?': '+esc(i.nota):''):'Nuevo'}</small></span><span aria-hidden="true" class="matGo">›</span></button>`).join('')}
  ${p.length>3?`<button class="matMas" data-mopen="nuevos">Ver los ${p.length} materiales nuevos</button>`:''}`;
 c.hidden=false;
 c.querySelectorAll('[data-mopen]').forEach(b=>b.onclick=()=>abrirDesdeAviso(b.dataset.mopen));
}

/* Al tocar el aviso (o una fila de la tarjeta): abre la biblioteca y el material */
function abrirDesdeAviso(m){
 if(!window.NUT_BIB)return;
 const nb=document.querySelector('nav button[data-v="bib"]');if(nb)nb.click();
 if(m==='nuevos'){window.NUT_BIB.filtro('nuevo');return}
 const id=+m;if(!LIB||!LIB.some(i=>i.id===id)){window.NUT_BIB.filtro(pendientes().length?'nuevo':'');return}
 window.NUT_BIB.abrir(id);
}
function deUrl(u){try{const x=new URL(u,location.href);return x.searchParams.get('mat')}catch(_){return null}}
function revisarUrl(){
 const m=deUrl(location.href);if(!m)return;
 try{const x=new URL(location.href);x.searchParams.delete('mat');history.replaceState(null,'',x.pathname+x.search+x.hash)}catch(_){}
 setTimeout(()=>abrirDesdeAviso(m),60);
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.tipo==='abrir'){const m=deUrl(d.url);if(m)abrirDesdeAviso(m)}});

/* ===================== Panel de Constanza ===================== */
let PRO_EL=null,PRO_PACS=[],PRO_TOAST=()=>{},FORM=null;
const mins=ms=>Math.max(1,Math.ceil(ms/60000));
function estadoAviso(a){
 if(!a)return {t:'Sin aviso',k:''};
 if(a.cancelado)return {t:'Aviso cancelado',k:''};
 if(a.enviado)return {t:a.enviados==null?'Aviso enviado':a.enviados===0?'Aviso enviado: nadie tenía los avisos activos':'Aviso enviado a '+a.enviados+(a.enviados===1?' paciente':' pacientes'),k:'ok'};
 const ms=Date.parse(a.desde)-Date.now();
 const noche=(()=>{const h=new Date(Date.parse(a.desde)).toLocaleTimeString('en-GB',{timeZone:'America/Santiago',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});return h<'08:00'||h>='22:00'})();
 return {t:noche?'Aviso programado: sale a las 8:00, para no despertar a nadie':ms>0?'Aviso programado: sale en '+(BK()===DEMO?Math.ceil(ms/1000)+' s':mins(ms)+' min'):'Aviso saliendo…',k:'pend',cancel:a.id};
}
const quien=i=>!i.para?'Todas tus pacientes':i.para.length===1?(PRO_PACS.find(p=>String(p.id)===String(i.para[0]))||{nombre:'1 paciente'}).nombre:i.para.length+' pacientes';
const catN=c=>(CATS.find(x=>x[0]===c)||[c,c])[1];

async function tarjeta(el,pacs,toast){
 PRO_EL=el;PRO_PACS=pacs||[];PRO_TOAST=toast||(()=>{});FORM=null;
 await pintarPro();
}
async function pintarPro(){
 const el=PRO_EL;if(!el)return;const B=BK();
 let lista=[];try{lista=await B.listaPro()}catch(_){lista=null}
 const rec=(lista||[]).slice().sort((a,b)=>Date.parse(b.at||0)-Date.parse(a.at||0)).slice(0,5);
 el.innerHTML=`<div class="card mPro"><h2 style="font-size:24px"><span class="ib" style="--c:var(--acc)">${ICO}</span>Material de apoyo</h2>
  <p class="mut">Cuando subes un PDF nuevo o actualizas uno, tus pacientes reciben un aviso en el teléfono y lo ven marcado como <b>Nuevo</b> en su biblioteca. Si es un arreglo pequeño, apaga el aviso.</p>
  <div class="mBtns"><button class="fGuardar" data-mp="nuevo">Agregar material nuevo</button><button class="btn2" data-mp="act">Actualizar un material</button></div>
  <div id="mForm"></div>
  ${lista===null?'<p class="mut" style="margin-top:12px">No se pudo cargar tu material. Revisa tu conexión.</p>':rec.length?`<span class="fLbl">Lo último que subiste o actualizaste</span>${rec.map(i=>{const a=estadoAviso(i.aviso);
   return `<div class="mItem"><span class="matIc">${ICO}</span><div class="tx"><b>${esc(i.t)}</b><small>${i.tipo==='act'?'Actualizado':'Nuevo'} · ${esc(quien(i))}</small><small class="mAv ${a.k}">${CAMP}${esc(a.t)}</small></div>${a.cancel!=null?`<button class="btn2 mCan" data-mcan="${a.cancel}">Cancelar aviso</button>`:''}</div>`}).join('')}`:''}
  ${B===DEMO?'<p class="note">En esta prueba el aviso llega a este mismo teléfono a los 5 segundos (activa los avisos en la pestaña Avisos para verlo). En la app real sale 2 minutos después, solo a las pacientes que ven el material.</p>':''}
 </div>`;
 el.querySelectorAll('[data-mp]').forEach(b=>b.onclick=()=>{FORM=b.dataset.mp==='nuevo'?nuevoForm():actForm(null);pintarForm()});
 el.querySelectorAll('[data-mcan]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await B.cancelar(+b.dataset.mcan||b.dataset.mcan);PRO_TOAST('Aviso cancelado: no le llega a nadie')}catch(_){PRO_TOAST('No se pudo cancelar. Revisa tu conexión.')}pintarPro()});
 clearTimeout(pintarPro._t);
 if((lista||[]).some(i=>i.aviso&&!i.aviso.enviado&&!i.aviso.cancelado))pintarPro._t=setTimeout(()=>{if(el.isConnected&&!FORM)pintarPro()},B===DEMO?1000:30000);
 if(FORM)pintarForm();
}
const nuevoForm=()=>({modo:'nuevo',t:'',c:'guia',file:null,todas:true,para:[],avisar:true,titulo:'',cuerpo:'',tocado:false,err:''});
function actForm(i){return {modo:'act',sel:i?i.id:null,q:'',file:null,nota:'',avisar:true,titulo:'',cuerpo:'',tocado:false,err:''}}
const mbDe=file=>Math.round(file.size/1048576*10)/10;
/* Elegir el archivo: PDF o imagen, hasta 50 MB */
function campoArchivo(F,act,mat){
 const f=F.file;
 return `<span class="fLbl">${act?'Archivo nuevo (solo si cambió el archivo)':'Archivo'}</span>
  <label class="mFile${f?' on':''}"><input type="file" id="mFi" accept="application/pdf,image/jpeg,image/png,image/webp">
   <span class="matIc">${ICO}</span><span class="tx">${f?`<b>${esc(f.name)}</b><small>${f.type==='application/pdf'?'PDF':'Imagen'} · ${mbDe(f)<0.1?'menos de 0,1':String(mbDe(f)).replace('.',',')} MB</small>`:`<b>Elegir PDF o imagen</b><small>Hasta ${MAX_MB} MB</small>`}</span>
   <span class="mFileBtn">${f?'Cambiar':'Elegir'}</span></label>
  ${act&&mat&&!mat.a&&mat.f?'<p class="mut mAy">Este material todavía se abre desde tu Drive, así que a tus pacientes les pide acceso. Sube aquí su archivo para que lo abran directo en la app.</p>':''}
  ${!act?'<p class="mut mAy">Se guarda en la app: solo tus pacientes con sesión iniciada pueden abrirlo, sin pedir acceso.</p>':''}`;
}
function baseLista(){
 /* Todo lo que hay en la biblioteca: la de siempre y lo que subiste desde aquí */
 const base=(window.NUT_BIB&&window.NUT_BIB.base)||[];
 const m=new Map();base.forEach(i=>m.set(i.id,{id:i.id,t:i.t,c:i.c,f:i.f,mb:i.mb,img:i.img?1:0,para:null,base:i.id<BASE_NUBE}));
 ITEMS_PRO.forEach(i=>m.set(i.id,Object.assign({},m.get(i.id)||{},i)));
 return [...m.values()];
}
let ITEMS_PRO=[];
async function pintarForm(){
 const el=PRO_EL&&$q(PRO_EL,'#mForm');if(!el||!FORM)return;
 const F=FORM;
 if(!F._cargado){F._cargado=true;try{ITEMS_PRO=await BK().listaPro()}catch(_){}}
 let mat=null;
 if(F.modo==='act'&&F.sel!=null)mat=baseLista().find(i=>i.id===F.sel)||null;
 const t=F.modo==='nuevo'?F.t.trim():mat?mat.t:'';
 if(!F.tocado){const d=aviso0(F.modo==='nuevo'?'nuevo':'act',t||'…',F.modo==='act'?F.nota.trim():'');F.titulo=d.titulo;F.cuerpo=d.cuerpo}
 const avisoHtml=`<div class="sup" style="border-top:0;margin-top:10px"><div><b>Avisar a mis pacientes</b><div class="mut">${F.avisar?'Les llega un aviso al teléfono.':'Sin aviso: solo aparece en la biblioteca.'}</div></div>
   <button class="ios${F.avisar?' on':''}" role="switch" aria-checked="${F.avisar}" aria-label="Avisar a mis pacientes" data-mf="avisar"><span></span></button></div>
  ${F.avisar?`<label class="fLbl" for="mTit">Título del aviso</label><input id="mTit" class="mIn" maxlength="80" value="${esc(F.titulo)}">
  <label class="fLbl" for="mCue">Texto del aviso</label><textarea id="mCue" class="mIn" maxlength="200" rows="2">${esc(F.cuerpo)}</textarea>
  <span class="fLbl">Así les llegará</span>
  <div class="mNoti" aria-label="Vista previa del aviso"><img src="icons/icon-192-v5.png" alt=""><div><b>${esc(F.titulo)}</b><span>${esc(F.cuerpo)}</span></div><small>ahora</small></div>`:''}`;
 if(F.modo==='nuevo'){
  el.innerHTML=`<div class="mF"><h3 style="font-size:19px">Material nuevo</h3>
   <label class="fLbl" for="mT">Nombre del material</label><input id="mT" class="mIn" maxlength="120" placeholder="Ej.: Guía de colaciones para el verano" value="${esc(F.t)}">
   <span class="fLbl">Categoría</span><div class="fOps">${CATS.map(([k,n])=>`<button class="${F.c===k?'on':''}" data-mc="${k}" aria-pressed="${F.c===k}">${n}</button>`).join('')}</div>
   ${campoArchivo(F,false,null)}
   <span class="fLbl">¿Quién lo ve?</span>
   <div class="fSeg"><button class="${F.todas?'on':''}" data-mf="todas">Todas mis pacientes</button><button class="${F.todas?'':'on'}" data-mf="algunas">Elegir pacientes</button></div>
   ${F.todas?'':`<div class="fOps">${PRO_PACS.map(p=>`<button class="${F.para.includes(String(p.id))?'on':''}" data-mpac="${esc(p.id)}" aria-pressed="${F.para.includes(String(p.id))}">${esc(p.nombre)}</button>`).join('')||'<span class="mut">Aún no tienes pacientes en la app.</span>'}</div>`}
   ${avisoHtml}
   <p class="err" role="alert" style="color:var(--bad);font-size:14px;margin:8px 0 0">${esc(F.err)}</p>
   <div class="mBtns"><button class="fGuardar" data-mf="guardar">${F.avisar?'Guardar y avisar':'Guardar sin avisar'}</button><button class="btn2" data-mf="cerrar">Cancelar</button></div></div>`;
 }else{
  const q=F.q.trim().toLowerCase(),todos=baseLista();
  const res=q?todos.filter(i=>i.t.toLowerCase().includes(q)).slice(0,8):todos.slice().sort((a,b)=>(b.at?Date.parse(b.at):0)-(a.at?Date.parse(a.at):0)).slice(0,6);
  el.innerHTML=`<div class="mF"><h3 style="font-size:19px">Actualizar un material</h3>
   ${mat?`<div class="mItem sel"><span class="matIc">${ICO}</span><div class="tx"><b>${esc(mat.t)}</b><small>${esc(catN(mat.c))} · ${esc(quien(mat))}</small></div><button class="btn2" data-mf="otro">Cambiar</button></div>
   ${campoArchivo(F,true,mat)}
   <label class="fLbl" for="mN">¿Qué cambió? (opcional, lo ven tus pacientes)</label><input id="mN" class="mIn" maxlength="200" placeholder="Ej.: agregué 5 recetas de verano" value="${esc(F.nota)}">
   ${avisoHtml}
   <p class="err" role="alert" style="color:var(--bad);font-size:14px;margin:8px 0 0">${esc(F.err)}</p>
   <div class="mBtns"><button class="fGuardar" data-mf="guardar">${F.avisar?'Guardar y avisar':'Guardar sin avisar'}</button><button class="btn2" data-mf="cerrar">Cancelar</button></div>`
   :`<label class="fLbl" for="mQ">¿Cuál actualizaste?</label><input id="mQ" class="mIn" type="search" placeholder="Buscar: recetario, snacks, supermercado…" value="${esc(F.q)}">
   <div class="mRes">${res.map(i=>`<button class="mItem" data-msel="${i.id}"><span class="matIc">${ICO}</span><span class="tx"><b>${esc(i.t)}</b><small>${esc(catN(i.c))}</small></span></button>`).join('')||'<p class="mut">No encontré material con ese nombre.</p>'}</div>
   <div class="mBtns"><button class="btn2" data-mf="cerrar">Cancelar</button></div>`}</div>`;
 }
 /* lo que se escribe queda en el formulario sin volver a pintarlo (para no perder el cursor) */
 const val=id=>{const x=$q(el,'#'+id);return x?x.value:null};
 const leerCampos=()=>{if(val('mT')!=null)F.t=val('mT');if(val('mN')!=null)F.nota=val('mN');
  if(val('mTit')!=null&&val('mTit')!==F.titulo){F.titulo=val('mTit');F.tocado=true}if(val('mCue')!=null&&val('mCue')!==F.cuerpo){F.cuerpo=val('mCue');F.tocado=true}};
 const vista=()=>{const n=$q(el,'.mNoti');if(n){$q(n,'b').textContent=F.titulo;$q(n,'span').textContent=F.cuerpo}};
 ['mT','mN'].forEach(id=>{const x=$q(el,'#'+id);if(x)x.oninput=()=>{leerCampos();if(!F.tocado){const d=aviso0(F.modo==='nuevo'?'nuevo':'act',(F.modo==='nuevo'?F.t.trim():mat&&mat.t)||'…',F.modo==='act'?F.nota.trim():'');F.titulo=d.titulo;F.cuerpo=d.cuerpo;
  const a=$q(el,'#mTit'),b=$q(el,'#mCue');if(a)a.value=F.titulo;if(b)b.value=F.cuerpo}vista()}});
 ['mTit','mCue'].forEach(id=>{const x=$q(el,'#'+id);if(x)x.oninput=()=>{leerCampos();vista()}});
 const fi=$q(el,'#mFi');if(fi)fi.onchange=()=>{leerCampos();const f=fi.files&&fi.files[0];if(!f)return;F.err='';
  if(!TIPOS[f.type])F.err='Ese archivo no es PDF ni imagen (JPG, PNG o WebP).';
  else if(f.size>MAX_MB*1048576)F.err='Pesa '+String(mbDe(f)).replace('.',',')+' MB y el máximo es '+MAX_MB+' MB. Comprímelo y vuelve a elegirlo.';
  else F.file=f;
  if(F.modo==='nuevo'&&!F.t.trim()&&F.file)F.t=F.file.name.replace(/\.[^.]*$/,'').replace(/[_-]+/g,' ').trim().slice(0,120);
  pintarForm()};
 const qq=$q(el,'#mQ');if(qq){qq.oninput=()=>{F.q=qq.value;const p=qq.selectionStart;pintarForm().then(()=>{const n=$q(el,'#mQ');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(_){}}})}}
 el.querySelectorAll('[data-mc]').forEach(b=>b.onclick=()=>{leerCampos();F.c=b.dataset.mc;pintarForm()});
 el.querySelectorAll('[data-mpac]').forEach(b=>b.onclick=()=>{leerCampos();const k=b.dataset.mpac;F.para=F.para.includes(k)?F.para.filter(x=>x!==k):[...F.para,k];pintarForm()});
 el.querySelectorAll('[data-msel]').forEach(b=>b.onclick=()=>{F.sel=+b.dataset.msel;F.tocado=false;pintarForm()});
 el.querySelectorAll('[data-mf]').forEach(b=>b.onclick=async()=>{
  leerCampos();const a=b.dataset.mf;
  if(a==='cerrar'){FORM=null;el.innerHTML='';return}
  if(a==='avisar')F.avisar=!F.avisar;
  else if(a==='todas')F.todas=true;else if(a==='algunas')F.todas=false;
  else if(a==='otro'){F.sel=null;F.tocado=false}
  else if(a==='guardar'){await guardar(F,mat,b);return}
  pintarForm();
 });
}
async function guardar(F,mat,b){
 F.err='';
 let x;
 if(F.modo==='nuevo'){
  if(F.t.trim().length<2)F.err='Escribe el nombre del material.';
  else if(!F.file)F.err='Elige el PDF o la imagen del material.';
  else if(!F.todas&&!F.para.length)F.err='Elige al menos una paciente, o cambia a «Todas mis pacientes».';
  if(F.err){pintarForm();return}
  x={t:F.t.trim(),c:F.c,f:null,img:F.file.type==='application/pdf'?0:1,mb:mbDe(F.file),para:F.todas?null:F.para.slice()};
 }else{
  if(!mat){F.err='Elige el material que actualizaste.';pintarForm();return}
  x={id:mat.id,fila:mat.fila,t:mat.t,c:mat.c,f:mat.f||null,a:mat.a||null,aAntes:mat.a||null,img:mat.img,mb:mat.mb==null?null:mat.mb,para:mat.para||null,nota:F.nota.trim().slice(0,200)};
  if(F.file){x.img=F.file.type==='application/pdf'?0:1;x.mb=mbDe(F.file)}
 }
 if(F.avisar){if(!F.titulo.trim()||!F.cuerpo.trim()){F.err='Escribe el título y el texto del aviso, o apaga el aviso.';pintarForm();return}
  x.titulo=F.titulo.trim().slice(0,80);x.cuerpo=F.cuerpo.trim().slice(0,200)}
 x.avisar=F.avisar;
 b.disabled=true;b.textContent=F.file?'Subiendo…':'Guardando…';
 try{
  if(F.file){x.a=await BK().subir(F.file,p=>{b.textContent=p>=1?'Guardando…':'Subiendo '+Math.round(p*100)+' %'});x.f=null}
  await BK().publicar(x);
  PRO_TOAST(F.avisar?(F.modo==='nuevo'?'Listo: material agregado. El aviso sale en '+(BK()===DEMO?'5 segundos':ESPERA_MIN+' minutos'):'Listo: material actualizado. El aviso sale en '+(BK()===DEMO?'5 segundos':ESPERA_MIN+' minutos')):'Guardado sin aviso');
  if(window.NUT_SENT&&window.NUT_SENT.logro)try{window.NUT_SENT.logro()}catch(_){}
  FORM=null;CAMBIO=true;await pintarPro();
 }catch(e){b.disabled=false;b.textContent=F.avisar?'Guardar y avisar':'Guardar sin avisar';F.err=e&&e.status===413?'El archivo es muy pesado para guardarlo. Comprímelo a menos de '+MAX_MB+' MB.':e&&(e.status===403||e.status===401)?'Tu cuenta no puede publicar material.':'No se pudo guardar. Revisa tu conexión e intenta de nuevo.';const er=PRO_EL&&$q(PRO_EL,'#mForm .err');if(er)er.textContent=F.err}
}
let CAMBIO=false;

/* ===================== Abrir un material ===================== */
/* Devuelve dónde abrirlo: el archivo guardado en la app (enlace de 1 hora) o, si aún no se sube, Drive */
async function enlace(i){
 if(i&&i.a){const B=i.a.startsWith('prueba/')?DEMO:NUBE;if(!B)throw new Error('sin archivo');
  return {url:await B.enlace(i.a),local:B===DEMO,img:!!i.img}}
 if(i&&i.f)return {url:'https://drive.google.com/file/d/'+i.f+'/view',drive:true,img:!!i.img};
 return null;
}
/* Visor dentro de la app (lo usa la prueba, donde el archivo está en este teléfono) */
function visor(r,t){
 const v=document.createElement('div');v.className='mVisor';v.setAttribute('role','dialog');v.setAttribute('aria-label',t);
 v.innerHTML=`<div class="mVisorTop"><b>${esc(t)}</b><a class="btn2" href="${esc(r.url)}" download="${esc(t)}">Descargar</a><button class="btn2" data-x>Cerrar</button></div>
  ${r.img?`<div class="mVisorImg"><img src="${esc(r.url)}" alt="${esc(t)}"></div>`:`<iframe src="${esc(r.url)}" title="${esc(t)}"></iframe>`}`;
 v.querySelector('[data-x]').onclick=()=>v.remove();document.body.appendChild(v);
}

/* ===================== Estilos ===================== */
const st=document.createElement('style');st.textContent=`
.matPill{position:absolute;left:8px;top:8px;background:#fff;color:var(--acc);font-size:12px;font-weight:800;border-radius:999px;padding:3px 9px;box-shadow:0 2px 8px rgba(0,0,0,.18);letter-spacing:.2px}
.matPill.act{color:var(--gt)}
#sheet .matPill{position:static;display:inline-block;margin:0 0 6px;background:color-mix(in srgb,var(--acc) 14%,var(--card));box-shadow:none}
#sheet .matPill.act{background:var(--g2)}
.mat .th{position:relative}
.matNota{background:color-mix(in srgb,var(--acc) 9%,var(--card));border-radius:14px;padding:10px 12px;margin:8px 0}
nav button[data-v="bib"]{position:relative}
.matDot{position:absolute;top:2px;left:calc(50% + 6px);min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--acc);color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center;border:2px solid var(--card);box-sizing:border-box}
.matRow,.mItem{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--line);border-radius:16px;padding:10px 12px;margin-top:10px;background:var(--bg);min-height:56px;color:inherit}
.matRow .tx,.mItem .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.matRow small,.mItem small{color:var(--mut);font-size:13px}
.matIc{width:38px;height:38px;border-radius:12px;flex:none;display:grid;place-items:center;background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--acc)}
.matGo{font-size:24px;color:var(--mut)}
.matMas{margin-top:10px;font-weight:700;color:var(--gt);min-height:44px}
.mBtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.mBtns>button{width:auto;flex:1 1 auto;margin:0;min-height:48px}
.mF{border-top:1px solid var(--line);margin-top:14px;padding-top:12px}
.mIn{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font:inherit;background:var(--bg);color:inherit;min-height:44px}
textarea.mIn{resize:vertical}
.mAy{font-size:13px;margin:6px 0 10px}
.mAv{display:flex;align-items:center;gap:5px}.mAv svg{width:14px;height:14px}
.mAv.ok{color:var(--gt)!important}.mAv.pend{color:var(--acc)!important;font-weight:700}
.mItem.sel{border-color:var(--acc)}
.mItem{flex-wrap:wrap}.mItem .tx{flex:1 1 60%}.mCan{flex:none;min-height:40px;margin-left:50px}
.mRes{max-height:340px;overflow:auto}
.mNoti{display:grid;grid-template-columns:38px 1fr auto;gap:10px;align-items:start;background:light-dark(#eef1ee,#1f2a23);border-radius:18px;padding:12px;margin-top:4px}
.mNoti img{width:38px;height:38px;border-radius:10px}
.mNoti b{display:block;font-size:15px}.mNoti span{display:block;font-size:14px;color:var(--mut);line-height:1.35}
.mNoti small{color:var(--mut);font-size:12px}
.mFile{display:flex;align-items:center;gap:12px;border:1.5px dashed var(--line);border-radius:16px;padding:10px 12px;min-height:56px;cursor:pointer;position:relative}
.mFile.on{border-style:solid;border-color:var(--acc)}
.mFile input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
.mFile .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.mFile .tx b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mFile small{color:var(--mut);font-size:13px}
.mFileBtn{flex:none;font-weight:700;color:var(--acc);white-space:nowrap}
.mVisor{position:fixed;inset:0;z-index:9999;background:var(--bg);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}
.mVisorTop{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line)}
.mVisorTop b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mVisorTop .btn2{width:auto;margin:0;min-height:40px;text-decoration:none;display:inline-flex;align-items:center}
.mVisor iframe{flex:1;border:0;width:100%}
.mVisorImg{flex:1;overflow:auto;display:grid;place-items:start center;padding:12px}.mVisorImg img{max-width:100%;height:auto;border-radius:12px}
`;document.head.appendChild(st);

window.NUT_MATERIAL={unir,estado,pendientes,pill,alAbrir,visto,pintar,revisarUrl,tarjeta,driveId,aviso0,enlace,visor,_demo:DEMO,get cambio(){return CAMBIO}};
})();
