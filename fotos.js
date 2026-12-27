/* Fotos de comidas.
   Constanza activa las fotos solo para las pacientes que ella elija y define qué comidas y con qué ritmo
   (días fijos o N veces por semana). La paciente ve la opción solo mientras esté activa.
   · Modo de prueba (sin Supabase): todo queda en este teléfono (IndexedDB), con los perfiles demo.
   · Con Supabase: tablas fotos_plan y fotos_comidas y el depósito privado fotos-comidas
     (supabase/migrations/005_fotos_comidas.sql). Solo la paciente y Constanza ven las fotos. */
(()=>{
const DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const DC=['L','M','M','J','V','S','D'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const fLocal=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const aFecha=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const hoyF=()=>fLocal(new Date());
const sumar=(s,n)=>{const d=aFecha(s);d.setDate(d.getDate()+n);return fLocal(d)};
const dow=s=>(aFecha(s).getDay()+6)%7+1;            /* 1 = lunes … 7 = domingo */
const lunesDe=s=>sumar(s,1-dow(s));
const mayus=s=>s?s[0].toUpperCase()+s.slice(1):s;
const fmtDia=s=>{const h=hoyF();if(s===h)return 'Hoy';if(s===sumar(h,-1))return 'Ayer';return mayus(aFecha(s).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'}))};
const lista=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
const iniciales=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'·';
const CAM='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

/* ===================== El plan de cada paciente ===================== */
const PLAN0={activo:false,comidas:[],modo:'dias',dias:[1,2,3,4,5,6,7],veces_semana:3,nota:''};
function normPlan(p){
 p=Object.assign({},PLAN0,p||{});
 p.activo=!!p.activo;
 p.comidas=Array.isArray(p.comidas)?p.comidas.filter(x=>typeof x==='string'):[];
 p.modo=p.modo==='veces'?'veces':'dias';
 p.dias=(Array.isArray(p.dias)?p.dias:[]).map(Number).filter(d=>d>=1&&d<=7).sort();
 p.veces_semana=Math.min(7,Math.max(1,Number(p.veces_semana)||3));
 p.nota=String(p.nota||'').slice(0,300);
 return p;
}
const pedidas=(plan,com)=>{const c=com.filter(x=>plan.comidas.includes(x.id));return c.length?c:com};
const todas=(plan,com)=>!com.some(x=>!plan.comidas.includes(x.id))||!plan.comidas.length;
function cuando(plan){
 if(plan.modo==='veces')return plan.veces_semana===7?'todos los días':plan.veces_semana===1?'1 vez por semana':plan.veces_semana+' días por semana, los que elijas';
 if(plan.dias.length===7)return 'todos los días';
 if(plan.dias.join()==='1,2,3,4,5')return 'de lunes a viernes';
 return 'los '+lista(plan.dias.map(d=>DIAS[d-1]));
}
/* «tus» para la paciente, «sus» para Constanza */
function resumen(plan,com,quien){
 const c=todas(plan,com)?(quien==='pro'?'Todas las comidas':'Todas tus comidas'):lista(pedidas(plan,com).map(x=>x.n.toLowerCase())).replace(/^./,m=>m.toUpperCase());
 return c+', '+cuando(plan);
}
const tocaDia=(plan,f)=>plan.modo==='veces'||plan.dias.includes(dow(f));
/* Un día cuenta como cumplido cuando están todas las comidas pedidas */
function cumplido(plan,com,fotos,f){const del=fotos.filter(x=>x.fecha===f);return pedidas(plan,com).every(c=>del.some(x=>x.tiempo_id===c.id))}

/* ===================== Dónde se guardan ===================== */
const SUPA=window.NUT_SUPA&&window.NUT_SUPA.url&&window.NUT_SUPA.anon?window.NUT_SUPA:null;

/* --- Modo de prueba: este teléfono --- */
let dbp=null;
const db=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open('nut-fotos',1);
 r.onupgradeneeded=()=>{const s=r.result.createObjectStore('fotos',{keyPath:'id',autoIncrement:true});s.createIndex('pac','paciente_id')};
 r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
async function idb(modo,f){const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('fotos',modo);const r=f(t.objectStore('fotos'));let v;r.onsuccess=()=>{v=r.result};t.oncomplete=()=>ok(v);t.onerror=t.onabort=()=>ko(t.error||new Error('error'))})}
const urls=new Map();
/* Borrado automático: plazo por defecto y rango permitido (días) */
const DIAS_DEF=60,DMIN=7,DMAX=365;
const DEMO={
 nombre:'prueba',
 async plan(pid){let v=null;try{v=JSON.parse(localStorage.getItem('nut-fotos-plan:'+pid))}catch(_){}return normPlan(v)},
 async guardarPlan(pid,p){localStorage.setItem('nut-fotos-plan:'+pid,JSON.stringify(normPlan(p)))},
 async fotos(pid,desde){const a=await idb('readonly',s=>s.index('pac').getAll(pid))||[];return a.filter(x=>x.fecha>=desde).sort((x,y)=>x.fecha<y.fecha?1:x.fecha>y.fecha?-1:y.id-x.id)},
 async subir(pid,d){await idb('readwrite',s=>s.add({paciente_id:pid,fecha:d.fecha,tiempo_id:d.tiempo_id,tiempo_nombre:d.tiempo_nombre,blob:d.blob,comentario:null,comentado_at:null,vista_at:null,creado_at:new Date().toISOString()}))},
 async quitar(f){await idb('readwrite',s=>s.delete(f.id))},
 async cambiar(f,c){const x=await idb('readonly',s=>s.get(f.id));if(x)await idb('readwrite',s=>s.put(Object.assign(x,c)))},
 async imagen(f){if(!urls.has(f.id))urls.set(f.id,URL.createObjectURL(f.blob));return urls.get(f.id)},
 async nuevas(){const a=await idb('readonly',s=>s.getAll())||[];const n={};a.forEach(x=>{if(!x.vista_at)n[x.paciente_id]=(n[x.paciente_id]||0)+1});return n},
 async pacientes(){return window.NUT_DEMO_PACIENTES||[]},
 /* Plazo de borrado automático. En la prueba se aplica al abrir la app (en Supabase lo hace el reloj diario). */
 async dias(){const n=parseInt(localStorage.getItem('nut-fotos-dias'),10);return n>=DMIN&&n<=DMAX?n:DIAS_DEF},
 async fijarDias(n){localStorage.setItem('nut-fotos-dias',String(n));return n},
 async limpiar(){const corte=Date.now()-(await this.dias())*864e5;const a=await idb('readonly',s=>s.getAll())||[];
  const viejas=a.filter(x=>Date.parse(x.creado_at)<corte);for(const x of viejas)await idb('readwrite',s=>s.delete(x.id));return viejas.length}
};

/* --- Con Supabase --- */
const NUBE=SUPA&&(()=>{
 const U=String(SUPA.url).replace(/\/$/,''),K=String(SUPA.anon),B='fotos-comidas';
 const enc=encodeURIComponent;
 async function h(x){const t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!t)throw new Error('sin sesión');return Object.assign({apikey:K,Authorization:'Bearer '+t},x||{})}
 async function rest(path,{method='GET',body,prefer}={}){
  const r=await fetch(U+'/rest/v1/'+path,{method,headers:await h(Object.assign({'content-type':'application/json'},prefer?{Prefer:prefer}:{})),body:body===undefined?undefined:JSON.stringify(body)});
  const t=await r.text();if(!r.ok){const e=new Error('error '+r.status);e.status=r.status;throw e}return t?JSON.parse(t):null}
 const borrarArchivo=async ruta=>{const r=await fetch(U+'/storage/v1/object/'+B,{method:'DELETE',headers:await h({'content-type':'application/json'}),body:JSON.stringify({prefixes:[ruta]})});if(!r.ok)throw new Error('error '+r.status)};
 const nombre=()=>{const a=new Uint8Array(12);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')};
 return {
  nombre:'nube',
  async plan(pid){const r=await rest('fotos_plan?select=*&paciente_id=eq.'+enc(pid));return normPlan(r&&r[0])},
  async guardarPlan(pid,p){p=normPlan(p);await rest('fotos_plan?on_conflict=paciente_id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',
   body:{paciente_id:pid,activo:p.activo,comidas:p.comidas,modo:p.modo,dias:p.dias,veces_semana:p.veces_semana,nota:p.nota||null}})},
  async fotos(pid,desde){return await rest('fotos_comidas?select=*&paciente_id=eq.'+enc(pid)+'&fecha=gte.'+desde+'&order=fecha.desc,creado_at.desc')||[]},
  async subir(pid,d){
   const ruta=pid+'/'+d.fecha+'/'+nombre()+'.jpg';
   const r=await fetch(U+'/storage/v1/object/'+B+'/'+ruta,{method:'POST',headers:await h({'content-type':'image/jpeg','x-upsert':'false'}),body:d.blob});
   if(!r.ok){const e=new Error('error '+r.status);e.status=r.status;throw e}
   try{await rest('fotos_comidas',{method:'POST',prefer:'return=minimal',body:{paciente_id:pid,fecha:d.fecha,tiempo_id:d.tiempo_id,tiempo_nombre:d.tiempo_nombre,ruta}})}
   catch(e){await borrarArchivo(ruta).catch(()=>{});throw e}
  },
  async quitar(f){await borrarArchivo(f.ruta);await rest('fotos_comidas?id=eq.'+enc(f.id),{method:'DELETE',prefer:'return=minimal'})},
  async cambiar(f,c){await rest('fotos_comidas?id=eq.'+enc(f.id),{method:'PATCH',prefer:'return=minimal',body:c})},
  async imagen(f){if(urls.has(f.ruta))return urls.get(f.ruta);
   const r=await fetch(U+'/storage/v1/object/authenticated/'+B+'/'+f.ruta,{headers:await h()});if(!r.ok)throw new Error('error '+r.status);
   const u=URL.createObjectURL(await r.blob());urls.set(f.ruta,u);return u},
  async nuevas(){const a=await rest('fotos_comidas?select=paciente_id&vista_at=is.null')||[];const n={};a.forEach(x=>{n[x.paciente_id]=(n[x.paciente_id]||0)+1});return n},
  async pacientes(){
   const a=await rest('pacientes?select=id,nombre,activo,pautas(vigente,objetivos,pauta_porciones(tiempo_id,tiempo_nombre,hora,orden,turno),pauta_suplementos(clave,nombre,dosis,opcional,orden))&profesional_id=eq.'+enc(window.NUT_UID&&window.NUT_UID())+'&order=nombre')||[];
   return a.map(p=>{const pa=(p.pautas||[]).find(x=>x.vigente)||{},com=[],dist=[];
    (pa.pauta_porciones||[]).slice().sort((x,y)=>x.orden-y.orden).forEach(r=>{if(!com.some(c=>c.id===r.tiempo_id))com.push({id:r.tiempo_id,n:r.tiempo_nombre,h:String(r.hora||'').slice(0,5)});
     if(!dist.some(d=>d.n===(r.turno||'')))dist.push({n:r.turno||''})});
    const sup=(pa.pauta_suplementos||[]).slice().sort((x,y)=>x.orden-y.orden).map(r=>({id:r.clave,n:r.nombre,d:r.dosis||'',o:!!r.opcional}));
    return {id:p.id,nombre:p.nombre,activo:p.activo,com,dist,sup,obj:pa.objetivos||[]}})},
  async dias(){try{const n=await rest('rpc/dias_fotos',{method:'POST',body:{}});return Number(n)||DIAS_DEF}catch(_){return DIAS_DEF}},
  async fijarDias(n){return await rest('rpc/fijar_dias_fotos',{method:'POST',body:{p_dias:n}})},
  async limpiar(){return 0},
  /* Para «Borrar mis registros»: quita los archivos antes de borrar las filas */
  async borrarTodas(pid){const a=await rest('fotos_comidas?select=ruta&paciente_id=eq.'+enc(pid))||[];for(const f of a)await borrarArchivo(f.ruta)}
 };
})();
const BK=()=>NUBE||DEMO;

/* Achica la foto (lado mayor 1280 px) y la guarda como JPG: pesa poco y pierde los datos ocultos (GPS). */
async function preparar(file){
 if(!file||!/^image\//.test(file.type||'image/'))throw new Error('no es imagen');
 let img;
 try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch(_){img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('no se pudo leer'));i.src=URL.createObjectURL(file)})}
 const w=img.width,h=img.height,k=Math.min(1,1280/Math.max(w,h));
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 return await new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(new Error('no se pudo preparar')),'image/jpeg',.8));
}

/* ===================== Estilos ===================== */
const st=document.createElement('style');
st.textContent=`
.fSub{margin:4px 0 0}
.fNota{display:flex;gap:10px;margin-top:12px;padding:12px 14px;border-radius:16px;background:color-mix(in srgb,var(--acc) 9%,var(--card));font-size:15px}
.fNota b{display:block;font-size:13px;color:var(--acc)}
.fSem{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:12px}
.fSem div{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;color:var(--mut)}
.fSem i{width:30px;height:30px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;font-style:normal;font-weight:800;color:#fff;font-size:14px}
.fSem .pide i{border-color:color-mix(in srgb,var(--acc) 55%,transparent)}
.fSem .ok i{background:var(--g);border-color:var(--g)}
.fSem .ok i::after{content:"✓"}
.fSem .hoy{color:var(--ink);font-weight:700}
.fLleva{margin:8px 0 0;font-weight:700;color:var(--acc)}
.fRow{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--line)}
.fRow:first-child{border-top:0}
.fRow .nm{flex:1}
.fRow .nm small{display:block;color:var(--mut);font-size:13px}
.fRow.ok .nm b::after{content:" ✓";color:var(--gt)}
.fBtn{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:14px;background:var(--acc);color:#fff;font-weight:700;cursor:pointer;flex:none;font-size:15px}
.fBtn.sec{background:color-mix(in srgb,var(--acc) 12%,var(--card));color:var(--acc)}
.fBtn input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.fBtn:focus-within{outline:3px solid var(--acc);outline-offset:2px}
.fTh{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.fTh button{width:64px;height:64px;min-height:64px;border-radius:14px;overflow:hidden;padding:0;background:var(--g2);position:relative;flex:none}
.fTh img{width:100%;height:100%;object-fit:cover;display:block}
.fTh .nv{position:absolute;top:4px;right:4px;width:12px;height:12px;border-radius:50%;background:var(--acc);border:2px solid #fff}
.fTh .cm{position:absolute;left:4px;bottom:4px;width:20px;height:20px;border-radius:7px;background:var(--g);color:#fff;font-size:12px;display:grid;place-items:center}
.fCom{margin-top:8px;font-size:14px;padding:8px 12px;border-radius:12px;background:var(--g2)}
.fCom b{color:var(--gt)}
.fDia{margin-top:14px}
.fDia h4{font-size:16px;display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin:0}
.fDia h4 span{font:400 13px Figtree,sans-serif;color:var(--mut)}
.fGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:8px}
.fGrid button{border-radius:16px;overflow:hidden;padding:0;background:var(--g2);text-align:left;position:relative;min-height:0;display:block}
.fGrid img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
.fGrid small{display:block;padding:4px 8px 6px;font-size:12px;font-weight:700;color:var(--ink);background:var(--card)}
.fGrid .nv{position:absolute;top:6px;right:6px;font-size:11px;font-weight:800;color:#fff;background:var(--acc);border-radius:999px;padding:1px 7px}
.fGrid .falta{aspect-ratio:1;display:grid;place-items:center;text-align:center;font-size:12px;color:var(--mut);border:2px dashed var(--line);background:transparent;border-radius:16px;padding:6px}
#fView{position:fixed;inset:0;z-index:45;background:rgba(5,15,10,.82);display:flex;align-items:center;justify-content:center;padding:16px}
#fView[hidden]{display:none}
#fView>div{background:var(--card);border-radius:24px;width:min(560px,100%);max-height:92vh;overflow:auto}
#fView img{width:100%;max-height:60vh;object-fit:contain;display:block;background:#000;border-radius:24px 24px 0 0}
#fView .in{padding:14px 16px 18px}
#fView textarea,#fPro textarea{width:100%;font:inherit;font-size:16px;padding:10px 12px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);min-height:84px;margin-top:6px;resize:vertical}
.fAcc{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.fAcc button{flex:1 1 140px;min-height:46px;border-radius:14px;font-weight:700;border:1px solid var(--line)}
.fAcc .pri{background:var(--g);color:#fff;border-color:var(--g)}
.fAcc .pel{color:var(--bad)}
#fPro{position:fixed;inset:0;z-index:40;background:var(--bg);overflow:auto;scroll-padding-top:calc(70px + env(safe-area-inset-top,0px))}
#fPro[hidden]{display:none}
#fPro .bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;color:#fff;background:linear-gradient(160deg,#5b2385,#8e3fc4 60%,#0f6b3e)}
#fPro .bar b{flex:1;font-family:Outfit,sans-serif;font-size:18px}
#fPro .bar button{color:#fff;font-weight:700;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.16)}
#fPro .wrap{padding-bottom:60px}
.fPac{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--line);border-radius:20px;padding:12px 14px;margin-top:10px;background:var(--card)}
.fPac .pAv{width:42px;height:42px;border-radius:50%;background:var(--g);color:#fff;display:grid;place-items:center;font-weight:800;flex:none}
.fPac.off .pAv{background:var(--mut)}
.fPac .tx{flex:1;line-height:1.3}
.fPac small{display:block;color:var(--mut);font-size:13px}
.fChip{font-size:12px;font-weight:800;border-radius:999px;padding:2px 9px;flex:none}
.fChip.on{background:var(--g2);color:var(--gt)}
.fChip.nv{background:var(--acc);color:#fff}
.fLbl{display:block;font-weight:700;margin-top:16px}
.fOps{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.fOtro{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px;font-size:15px;color:var(--mut)}
.fOtro input{width:5.5em;min-height:42px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);padding:0 10px;font:inherit;font-weight:700}
.fOtro button{min-height:42px;border-radius:999px;padding:0 16px;border:2px solid var(--acc);background:var(--card);color:var(--acc);font-weight:700}
.fOps button{min-height:42px;border-radius:999px;padding:0 14px;border:2px solid var(--line);background:var(--card);font-weight:600;font-size:15px}
.fOps button.on{background:var(--acc);border-color:var(--acc);color:#fff}
.fSeg{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--g2);border-radius:14px;padding:4px;margin-top:8px}
.fSeg button{border-radius:11px;font-weight:700;min-height:40px}
.fSeg button.on{background:var(--card);color:var(--acc);box-shadow:0 1px 4px rgba(0,0,0,.12)}
.fDs{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:8px}
.fDs button{min-height:44px;border-radius:12px;border:2px solid var(--line);font-weight:800;background:var(--card)}
.fDs button.on{background:var(--acc);border-color:var(--acc);color:#fff}
.fStep{display:flex;align-items:center;gap:14px;margin-top:8px}
.fStep button{width:44px;border-radius:12px;border:2px solid var(--line);font-size:22px;font-weight:800;background:var(--card)}
.fStep b{font:800 26px Outfit,sans-serif;min-width:1.5em;text-align:center}
.fAtj{display:flex;gap:8px;overflow-x:auto;padding:6px 0 2px}
.fAtj button{flex:none;min-height:38px;border-radius:999px;border:1px dashed color-mix(in srgb,var(--acc) 60%,transparent);color:var(--acc);padding:0 12px;font-size:14px;font-weight:700}
.fVe{margin-top:14px;padding:12px 14px;border-radius:16px;background:var(--g2);font-size:15px}
.fGuardar{width:100%;min-height:50px;border-radius:16px;background:var(--g);color:#fff;font-weight:800;margin-top:14px}
.fGuardar:disabled{opacity:.5}
.fMas{width:100%;margin-top:12px;border-radius:14px;border:1px solid var(--line);font-weight:700;color:var(--gt)}
`;
document.head.appendChild(st);

let toastF=t=>{const e=document.getElementById('toast');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(toastF.t);toastF.t=setTimeout(()=>e.classList.remove('on'),2200)};
const $q=(r,s)=>r.querySelector(s);
async function pintarMiniaturas(raiz){
 for(const im of raiz.querySelectorAll('img[data-fid]')){
  const f=raiz._fotos&&raiz._fotos.get(String(im.dataset.fid));if(!f)continue;
  BK().imagen(f).then(u=>{im.src=u}).catch(()=>{im.alt='No se pudo cargar la foto'});
 }
}

/* ===================== Visor de una foto ===================== */
const V=document.createElement('div');V.id='fView';V.hidden=true;V.setAttribute('role','dialog');V.setAttribute('aria-modal','true');V.setAttribute('aria-label','Foto de comida');
document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(V));if(document.body)document.body.appendChild(V);
V.addEventListener('click',e=>{if(e.target===V)V.hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!V.hidden)V.hidden=true});
function ver(f,quien,listo){
 const pro=quien==='pro';
 V.innerHTML=`<div><img alt="Foto de ${esc(f.tiempo_nombre||'comida')}"><div class="in">
  <h3 style="font-size:19px">${esc(f.tiempo_nombre||'Comida')} · ${esc(fmtDia(f.fecha))}</h3>
  <p class="mut" style="margin:2px 0 0">Enviada a las ${esc(new Date(f.creado_at).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}))}</p>
  ${pro?`<label class="fLbl" for="fvCom">Comentario para tu paciente</label><textarea id="fvCom" maxlength="500" placeholder="Ej.: ¡Muy buen plato! Suma una porción de verduras.">${esc(f.comentario||'')}</textarea>`
   :(f.comentario?`<div class="fCom"><b>Constanza:</b> ${esc(f.comentario)}</div>`:`<p class="note">Constanza la verá en su panel${f.vista_at?' (ya la revisó)':''}.</p>`)}
  <div class="fAcc">${pro?'<button class="pri" data-fa="com">Guardar comentario</button>':''}<button class="${pro?'':'pri'}" data-fa="cerrar">Cerrar</button>${pro?'':'<button class="pel" data-fa="quitar">Quitar foto</button>'}</div>
 </div></div>`;
 V.hidden=false;
 BK().imagen(f).then(u=>{$q(V,'img').src=u}).catch(()=>{$q(V,'img').alt='No se pudo cargar la foto'});
 if(pro&&!f.vista_at){f.vista_at=new Date().toISOString();BK().cambiar(f,{vista_at:f.vista_at}).then(()=>listo&&listo(false)).catch(()=>{})}
 V.querySelectorAll('[data-fa]').forEach(b=>b.onclick=async()=>{
  const a=b.dataset.fa;
  if(a==='cerrar'){V.hidden=true;return}
  b.disabled=true;
  try{
   if(a==='com'){const t=$q(V,'#fvCom').value.trim().slice(0,500);await BK().cambiar(f,{comentario:t||null,comentado_at:t?new Date().toISOString():null});f.comentario=t||null;toastF(t?'Comentario guardado':'Comentario quitado')}
   else if(a==='quitar'){if(!confirm('¿Quitar esta foto? Constanza ya no la verá.'))return;await BK().quitar(f);toastF('Foto quitada')}
   V.hidden=true;listo&&listo(true);
  }catch(e){toastF('No se pudo guardar. Revisa tu conexión.')}
  finally{b.disabled=false}
 });
}

/* ===================== Tarjeta de la paciente (pestaña Hoy) ===================== */
async function paciente({pid,com,el,toast}){
 if(toast)toastF=toast;
 if(!el)return;
 const B=BK();
 let plan,fotos;
 try{plan=await B.plan(pid)}catch(_){el.hidden=true;return}
 try{await B.limpiar()}catch(_){}
 const plazo=await B.dias();
 if(!plan.activo||!com.length){el.hidden=true;return}
 const h=hoyF(),l=lunesDe(h);
 try{fotos=await B.fotos(pid,sumar(h,-13))}catch(_){fotos=[]}
 el._fotos=new Map(fotos.map(f=>[String(f.id),f]));
 const pid_=pedidas(plan,com),deHoy=fotos.filter(f=>f.fecha===h);
 const semana=Array.from({length:7},(_,i)=>sumar(l,i));
 const okDias=semana.filter(f=>f<=h&&cumplido(plan,com,fotos,f)).length;
 let cab='';
 if(plan.modo==='veces'){
  const n=plan.veces_semana;
  cab=`<p class="fLleva">${okDias>=n?`¡Listo! Completaste tus ${n} ${n===1?'día':'días'} de esta semana.`:`Llevas ${okDias} de ${n} ${n===1?'día':'días'} esta semana.`}</p>`;
 }
 const sem=`<div class="fSem" aria-label="Tu semana de fotos">${semana.map((f,i)=>{const pide=tocaDia(plan,f)&&plan.modo==='dias',ok=f<=h&&cumplido(plan,com,fotos,f);
  return `<div class="${ok?'ok':''} ${pide?'pide':''} ${f===h?'hoy':''}"><i></i>${DC[i]}</div>`}).join('')}</div>`;
 let cuerpo;
 if(tocaDia(plan,h)){
  cuerpo=pid_.map(c=>{const fs=deHoy.filter(f=>f.tiempo_id===c.id),coms=fs.filter(f=>f.comentario);
   return `<div class="fRow${fs.length?' ok':''}"><div class="nm"><b>${esc(c.n)}</b><small>${c.hs?esc(c.hs):c.h?esc(c.h):''}${fs.length?` · ${fs.length===1?'1 foto enviada':fs.length+' fotos enviadas'}`:''}</small>
    ${fs.length?`<div class="fTh">${fs.map(f=>`<button data-fv="${f.id}" aria-label="Ver foto de ${esc(c.n)}"><img data-fid="${f.id}" alt="">${f.comentario?'<span class="cm" aria-hidden="true">✎</span>':''}</button>`).join('')}</div>`:''}
    ${coms.map(f=>`<div class="fCom"><b>Constanza:</b> ${esc(f.comentario)}</div>`).join('')}</div>
    <label class="fBtn${fs.length?' sec':''}">${CAM}${fs.length?'Otra':'Subir foto'}<input type="file" accept="image/*" data-fsub="${esc(c.id)}"></label></div>`}).join('');
 }else{
  let prox=null;for(let i=1;i<=7&&!prox;i++){const f=sumar(h,i);if(tocaDia(plan,f))prox=f}
  cuerpo=`<p class="mut" style="margin-top:12px">Hoy no te toca enviar fotos.${prox?` Tu próximo día es el ${esc(DIAS[dow(prox)-1])}.`:''}</p>`;
 }
 /* Días anteriores con fotos (para ver los comentarios de Constanza) */
 const prev=[...new Set(fotos.filter(f=>f.fecha<h).map(f=>f.fecha))].slice(0,7);
 const antes=prev.length?`<details class="exd" style="margin-top:6px"><summary>Tus fotos anteriores</summary>${prev.map(d=>{const fs=fotos.filter(f=>f.fecha===d);
  return `<div class="fDia"><h4>${esc(fmtDia(d))}</h4><div class="fTh">${fs.map(f=>`<button data-fv="${f.id}" aria-label="Ver foto de ${esc(f.tiempo_nombre||'comida')}"><img data-fid="${f.id}" alt="">${f.comentario?'<span class="cm" aria-hidden="true">✎</span>':''}</button>`).join('')}</div>
  ${fs.filter(f=>f.comentario).map(f=>`<div class="fCom"><b>Constanza, ${esc((f.tiempo_nombre||'').toLowerCase())}:</b> ${esc(f.comentario)}</div>`).join('')}</div>`}).join('')}</details>`:'';
 el.innerHTML=`<h2 style="font-size:22px"><span class="ib" style="--c:var(--acc)">${CAM}</span>Fotos de tus comidas</h2>
  <p class="mut fSub">Constanza te pidió: ${esc(resumen(plan,com,'pac').replace(/^./,m=>m.toLowerCase()))}.</p>
  ${plan.nota?`<div class="fNota"><div><b>Nota de Constanza</b>${esc(plan.nota)}</div></div>`:''}
  ${sem}${cab}<div style="margin-top:6px">${cuerpo}</div>${antes}
  <p class="note">Solo tú y Constanza pueden ver estas fotos. Se borran solas a los ${plazo} días.${B===DEMO?' En esta prueba quedan guardadas solo en este teléfono.':''}</p>`;
 el.hidden=false;
 pintarMiniaturas(el);
 const re=()=>paciente({pid,com,el});
 el.querySelectorAll('[data-fv]').forEach(b=>b.onclick=()=>{const f=el._fotos.get(b.dataset.fv);if(f)ver(f,'pac',cambio=>{if(cambio)re()})});
 el.querySelectorAll('input[data-fsub]').forEach(inp=>inp.onchange=async()=>{
  const file=inp.files&&inp.files[0];if(!file)return;
  const c=com.find(x=>x.id===inp.dataset.fsub);const lb=inp.closest('label');lb.style.opacity=.6;
  try{const blob=await preparar(file);await B.subir(pid,{fecha:hoyF(),tiempo_id:c.id,tiempo_nombre:c.n,blob});toastF('Foto enviada a Constanza');if(window.NUT_SENT)window.NUT_SENT.foto();re()}
  catch(e){lb.style.opacity=1;toastF(e&&e.status===403?'Constanza desactivó las fotos o tu cuenta no puede subirlas.':e&&/imagen|leer/.test(e.message)?'Ese archivo no es una foto.':'No se pudo enviar. Revisa tu conexión e intenta de nuevo.')}
 });
}

/* ===================== Panel de Constanza ===================== */
const P=document.createElement('div');P.id='fPro';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-label','Panel de Constanza');
document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(P));if(document.body)document.body.appendChild(P);
let PACS=[],NUEV={};
function barra(t,atras){return `<div class="bar">${atras?'<button data-pv="lista" aria-label="Volver a pacientes">← Pacientes</button>':''}<b>${esc(t)}</b><button data-pv="cerrar">Cerrar</button></div>`}
P.addEventListener('click',e=>{const b=e.target.closest('[data-pv]');if(!b)return;if(b.dataset.pv==='cerrar'){P.hidden=true;document.body.style.overflow='';if(window.NUT_PANEL_CERRADO)window.NUT_PANEL_CERRADO()}else if(b.dataset.pv==='lista')lista_()});

async function panel(){
 P.hidden=false;document.body.style.overflow='hidden';
 P.innerHTML=barra('Panel de Constanza')+'<main class="wrap"><p class="mut" style="margin-top:20px">Cargando pacientes…</p></main>';
 try{PACS=await BK().pacientes()}catch(_){PACS=[]}
 lista_();
}
async function lista_(){
 const B=BK();
 try{await B.limpiar()}catch(_){}
 const plazo=await B.dias();
 try{NUEV=await B.nuevas()}catch(_){NUEV={}}
 const planes=await Promise.all(PACS.map(p=>B.plan(p.id).catch(()=>normPlan())));
 const act=planes.filter(p=>p.activo).length;
 P.innerHTML=barra('Panel de Constanza')+`<main class="wrap"><div id="fpSeg"></div><div class="card hero" style="margin-top:16px">
  <h2 style="font-size:24px"><span class="ib" style="--c:var(--acc)">${CAM}</span>Fotos de comidas</h2>
  <p class="mut">Actívalas solo a quien lo necesite y elige qué comidas y cuándo. Cada paciente ve lo que le pides al abrir su app, y puedes cambiarlo o apagarlo cuando quieras.</p>
  <p class="mut" style="margin-top:6px">Toca un nombre para ajustar también sus distribuciones de porciones, sus recordatorios de agua y suplementos, y su meta de entrenamientos.</p>
  <p style="margin:8px 0 0;font-weight:700">${act===0?'Ninguna paciente con fotos activadas.':act===1?'1 paciente con fotos activadas.':act+' pacientes con fotos activadas.'}</p></div>
  <div id="fpMat"></div>
  <div class="card fBorra"><h3 style="font-size:20px">Borrado automático</h3>
  <p class="mut">Cada foto se borra sola a los <b data-fb-dias>${plazo} días</b> de enviada, para cada paciente. Cámbialo cuando quieras.</p>
  <div class="fOps">${[30,45,60,90].map(n=>`<button class="${n===plazo?'on':''}" data-fb="${n}" aria-pressed="${n===plazo}">${n} días</button>`).join('')}</div>
  <label class="fOtro">Otro plazo: <input type="number" inputmode="numeric" min="${DMIN}" max="${DMAX}" value="${plazo}" id="fbOtro" aria-label="Días antes de borrar las fotos"> días <button data-fb="otro">Usar</button></label>
  <p class="err" id="fbErr" role="alert" style="color:var(--bad);font-size:14px;margin:6px 0 0"></p></div>
  ${PACS.length?PACS.map((p,i)=>{const pl=planes[i],n=NUEV[p.id]||0;
   return `<button class="fPac${pl.activo?'':' off'}" data-pac="${esc(p.id)}"><span class="pAv">${esc(iniciales(p.nombre))}</span><span class="tx"><b>${esc(p.nombre)}</b><small>${pl.activo?esc(resumen(pl,p.com,'pro')):'Fotos apagadas'}</small></span>${n?`<span class="fChip nv">${n} ${n===1?'nueva':'nuevas'}</span>`:pl.activo?'<span class="fChip on">Activas</span>':''}</button>`}).join('')
   :'<p class="mut" style="margin-top:16px">Aún no tienes pacientes en la app.</p>'}
  ${BK()===DEMO?'<p class="note" style="text-align:center">Modo de prueba: los perfiles demo A y B son ficticios y todo queda en este teléfono.</p>':''}</main>`;
 if(window.NUT_MATERIAL)window.NUT_MATERIAL.tarjeta($q(P,'#fpMat'),PACS,toastF);
 if(window.NUT_SEGUIMIENTO)window.NUT_SEGUIMIENTO.tarjeta($q(P,'#fpSeg'),PACS,id=>detalle(PACS.find(p=>String(p.id)===String(id))));
 P.querySelectorAll('[data-pac]').forEach(b=>b.onclick=()=>detalle(PACS.find(p=>String(p.id)===b.dataset.pac)));
 P.querySelectorAll('[data-fb]').forEach(b=>b.onclick=async()=>{
  const n=b.dataset.fb==='otro'?parseInt($q(P,'#fbOtro').value,10):+b.dataset.fb,err=$q(P,'#fbErr');
  if(!(n>=DMIN&&n<=DMAX)){err.textContent='El plazo va de '+DMIN+' a '+DMAX+' días.';return}
  try{await B.fijarDias(n);toastF('Listo: las fotos se borran solas a los '+n+' días');const y=P.scrollTop;await lista_();P.scrollTop=y}
  catch(_){err.textContent='No se pudo guardar el plazo. Revisa tu conexión e intenta de nuevo.'}
 });
 P.scrollTop=0;
}

async function detalle(pac){
 if(!pac)return;
 const B=BK();
 let plan=await B.plan(pac.id).catch(()=>normPlan()),guardado=JSON.stringify(plan),dias=14;
 const com=pac.com||[];
 function form(){
  const sel=c=>plan.comidas.length===0?false:plan.comidas.includes(c);
  return `<div class="card hero" style="margin-top:16px">
   <h2 style="font-size:24px">${esc(pac.nombre)}</h2>
   <div class="sup" style="border-top:0;margin-top:6px"><div><b>Fotos de comidas</b><div class="mut">${plan.activo?'Activadas: tu paciente ve la opción en su app.':'Apagadas: tu paciente no ve nada.'}</div></div>
    <button class="ios${plan.activo?' on':''}" role="switch" aria-checked="${plan.activo}" aria-label="Fotos de comidas" data-fp="activo"><span></span></button></div>
   ${plan.activo?`
   <span class="fLbl">Atajos</span>
   <div class="fAtj"><button data-fp="atajo1">Todas las comidas, 3 veces por semana</button>${com.length?`<button data-fp="atajo2">Solo ${esc(com[com.length-1].n.toLowerCase())}, todos los días</button>`:''}</div>
   <span class="fLbl">¿Qué comidas?</span>
   <div class="fOps"><button class="${plan.comidas.length===0?'on':''}" data-fp="todas" aria-pressed="${plan.comidas.length===0}">Todas</button>${com.map(c=>`<button class="${sel(c.id)?'on':''}" data-fc="${esc(c.id)}" aria-pressed="${sel(c.id)}">${esc(c.n)}${c.h?` <span style="opacity:.7;font-weight:400">${esc(c.h)}</span>`:''}</button>`).join('')}</div>
   <span class="fLbl">¿Cuándo?</span>
   <div class="fSeg"><button class="${plan.modo==='dias'?'on':''}" data-fp="dias">Días fijos</button><button class="${plan.modo==='veces'?'on':''}" data-fp="veces">Veces por semana</button></div>
   ${plan.modo==='dias'?`<div class="fDs">${DC.map((d,i)=>`<button class="${plan.dias.includes(i+1)?'on':''}" data-fd="${i+1}" aria-label="${DIAS[i]}" aria-pressed="${plan.dias.includes(i+1)}">${d}</button>`).join('')}</div>`
    :`<div class="fStep"><button data-fp="menos" aria-label="Una vez menos">−</button><b>${plan.veces_semana}</b><span>${plan.veces_semana===1?'vez':'veces'} por semana, los días que elija</span><button data-fp="mas" aria-label="Una vez más">+</button></div>`}
   <label class="fLbl" for="fpNota">Nota para tu paciente (opcional)</label>
   <textarea id="fpNota" maxlength="300" placeholder="Ej.: Saca la foto antes de empezar a comer, con todo el plato a la vista.">${esc(plan.nota)}</textarea>
   <div class="fVe"><b>Verá:</b> ${esc(resumen(plan,com,'pac'))}.</div>`:''}
   <p class="err" id="fpErr" role="alert" style="color:var(--bad);font-size:14px;margin:8px 0 0"></p>
   <button class="fGuardar" data-fp="guardar">Guardar cambios</button>
  </div>`;
 }
 async function fotosHtml(){
  let fs=[];try{fs=await B.fotos(pac.id,sumar(hoyF(),-(dias-1)))}catch(_){return '<div class="card"><p class="mut">No se pudieron cargar las fotos. Revisa tu conexión.</p></div>'}
  P._fotos=new Map(fs.map(f=>[String(f.id),f]));
  const pl=JSON.parse(guardado);
  const fechas=[...new Set(fs.map(f=>f.fecha))];
  /* también muestra los días que tocaban y no llegaron fotos (últimos 7 días) */
  if(pl.activo&&pl.modo==='dias')for(let i=0;i<7;i++){const f=sumar(hoyF(),-i);if(tocaDia(pl,f)&&!fechas.includes(f))fechas.push(f)}
  fechas.sort().reverse();
  const nuevas=fs.filter(f=>!f.vista_at).length;
  return `<div class="card"><h3 style="font-size:20px">Fotos recibidas <span class="mut" style="font-weight:400;font-size:14px;margin-left:auto">últimos ${dias} días${nuevas?` · ${nuevas} sin revisar`:''}</span></h3>
   ${fechas.length?fechas.map(d=>{const del=fs.filter(f=>f.fecha===d),pide=pl.activo&&tocaDia(pl,d)&&pl.modo==='dias'?pedidas(pl,com):null;
    const falt=pide?pide.filter(c=>!del.some(f=>f.tiempo_id===c.id)):[];
    return `<div class="fDia"><h4>${esc(fmtDia(d))}<span>${pide?`${pide.length-falt.length} de ${pide.length} ${pide.length===1?'comida':'comidas'}`:del.length===1?'1 foto':del.length+' fotos'}</span></h4>
    <div class="fGrid">${del.map(f=>`<button data-fv="${f.id}" aria-label="Ver ${esc(f.tiempo_nombre||'comida')}"><img data-fid="${f.id}" alt="">${f.vista_at?'':'<span class="nv">Nueva</span>'}<small>${esc(f.tiempo_nombre||'Comida')}${f.comentario?' · ✎':''}</small></button>`).join('')}
    ${falt.map(c=>`<div class="falta">${esc(c.n)}<br>sin foto</div>`).join('')}</div></div>`}).join('')
   :`<p class="mut" style="margin-top:8px">${pl.activo?'Todavía no llegan fotos.':'Sin fotos en estos días.'}</p>`}
   <button class="fMas" data-fp="mas14">Ver 14 días más</button></div>`;
 }
 async function pintar(soloFotos){
  if(!soloFotos){P.innerHTML=barra(pac.nombre,true)+`<main class="wrap"><div id="fpForm">${form()}</div><div id="fpSeg1"></div><div id="fpMsg"></div><div id="fpAj"></div><div id="fpFotos"><div class="card"><p class="mut">Cargando fotos…</p></div></div></main>`;
   if(window.NUT_AJUSTES)window.NUT_AJUSTES.pro($q(P,'#fpAj'),pac,toastF);
   if(window.NUT_SEGUIMIENTO)window.NUT_SEGUIMIENTO.detalle($q(P,'#fpSeg1'),pac);
   if(window.NUT_MEJORAS)window.NUT_MEJORAS.pro($q(P,'#fpMsg'),pac)}
  const fx=$q(P,'#fpFotos');fx.innerHTML=await fotosHtml();P._fotos&&(fx._fotos=P._fotos);pintarMiniaturas(fx);
  fx.querySelectorAll('[data-fv]').forEach(b=>b.onclick=()=>{const f=P._fotos.get(b.dataset.fv);if(f)ver(f,'pro',()=>pintar(true))});
  const m=$q(fx,'[data-fp="mas14"]');if(m)m.onclick=()=>{dias+=14;pintar(true)};
 }
 function repintarForm(){const n=$q(P,'#fpNota');if(n)plan.nota=n.value;$q(P,'#fpForm').innerHTML=form();enlazar()}
 function enlazar(){
  const f=$q(P,'#fpForm');
  f.querySelectorAll('[data-fp],[data-fc],[data-fd]').forEach(b=>b.onclick=async()=>{
   const n=$q(P,'#fpNota');if(n)plan.nota=n.value;
   const a=b.dataset.fp;
   if(b.dataset.fc){const c=b.dataset.fc;let s=plan.comidas.length?plan.comidas.slice():[];s=s.includes(c)?s.filter(x=>x!==c):[...s,c];if(com.every(x=>s.includes(x.id)))s=[];plan.comidas=com.map(x=>x.id).filter(x=>s.includes(x))}
   else if(b.dataset.fd){const d=+b.dataset.fd;plan.dias=plan.dias.includes(d)?plan.dias.filter(x=>x!==d):[...plan.dias,d].sort()}
   else if(a==='activo'){plan.activo=!plan.activo}
   else if(a==='todas'){plan.comidas=[]}
   else if(a==='dias'||a==='veces'){plan.modo=a;if(a==='dias'&&!plan.dias.length)plan.dias=[1,2,3,4,5,6,7]}
   else if(a==='menos'){plan.veces_semana=Math.max(1,plan.veces_semana-1)}
   else if(a==='mas'){plan.veces_semana=Math.min(7,plan.veces_semana+1)}
   else if(a==='atajo1'){plan.comidas=[];plan.modo='veces';plan.veces_semana=3}
   else if(a==='atajo2'){plan.comidas=com.length?[com[com.length-1].id]:[];plan.modo='dias';plan.dias=[1,2,3,4,5,6,7]}
   else if(a==='guardar'){
    const err=$q(P,'#fpErr');
    if(plan.activo&&plan.modo==='dias'&&!plan.dias.length){err.textContent='Elige al menos un día, o cambia a «Veces por semana».';return}
    b.disabled=true;b.textContent='Guardando…';
    try{await B.guardarPlan(pac.id,plan);guardado=JSON.stringify(normPlan(plan));toastF(plan.activo?'Listo: '+pac.nombre+' ya ve sus fotos de comidas':'Fotos apagadas para '+pac.nombre);repintarForm();pintar(true)}
    catch(e){b.disabled=false;b.textContent='Guardar cambios';err.textContent='No se pudo guardar. Revisa tu conexión e intenta de nuevo.'}
    return;
   }
   repintarForm();
  });
 }
 await pintar(false);enlazar();P.scrollTop=0;
}

window.NUT_FOTOS={paciente,panel,DIAS_DEF,normPlan,resumen,cumplido,_demo:DEMO,borrarTodas:pid=>NUBE?NUBE.borrarTodas(pid):Promise.resolve()};
})();
