/* ===== Detalle de un día (dia.js) =====
   Al tocar un día del calendario del mes (premios.js) se abre todo lo que la paciente registró ese día,
   como el resumen diario de Fitness en iPhone: anillos arriba (pauta, agua, comidas) y la lista abajo
   (comidas con sus porciones y fotos, agua, entrenamiento, suplementos y metas de la semana).
   Nunca muestra peso ni puntos.
   Fuentes: hoy, lo que está en el teléfono; días anteriores, una copia que se guarda en el teléfono cada día
   y, con cuenta, lo que está en la nube (registros_dia, porciones_marcadas, suplementos_tomados, fotos_comidas).
   En la vista de prueba, los días anteriores sin copia se arman como ejemplo y se avisa. */
(()=>{
'use strict';
const DEMO=()=>!window.NUT_PERFIL;
const pad=n=>String(n).padStart(2,'0');
const clave=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const deClave=k=>{const [a,m,d]=k.split('-').map(Number);return new Date(a,m-1,d)};
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(n,d=1)=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:d});
const por=n=>({.25:'¼',.5:'½',.75:'¾'})[n]||String(n).replace('.5','½');
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const perfilId=()=>{if(!DEMO())return 'me';try{return localStorage.getItem('nut-perfil')||'a'}catch(_){return 'a'}};
const KEY=()=>perfilId()+':nut-dias';
const GUARDA=70; /* días que se guardan en el teléfono */

/* ---------- datos que entrega la app (los pasa premios.js) ---------- */
let datos=null;
const P=()=>(datos&&datos.det)||null;

/* copia diaria en el teléfono: {fecha:{k:{clave:1},agua,ent,s:{id:1},p,metas:[]}} */
function leerArch(){try{const a=JSON.parse(localStorage.getItem(KEY())||'null');return a&&typeof a==='object'?a:{}}catch(_){return {}}}
function archivar(D){
 if(!D||!D.det||!D.det.dia)return;datos=D;
 const d=D.det.dia;if(!d.f)return;
 const A=leerArch(),k={},s={};
 Object.keys(d.k||{}).forEach(x=>{if(d.k[x])k[x]=1});Object.keys(d.s||{}).forEach(x=>{if(d.s[x])s[x]=1});
 const metas=(D.metas||[]).filter(m=>(m.dias||[]).includes(d.f)).map(m=>m.id);
 const nuevo={k,agua:d.agua|0,ent:!!d.ent,s,p:Math.round(+(D.hist&&D.hist[d.f])||0),metas};
 if(JSON.stringify(A[d.f])===JSON.stringify(nuevo))return;
 A[d.f]=nuevo;
 const ks=Object.keys(A).sort();ks.slice(0,Math.max(0,ks.length-GUARDA)).forEach(x=>delete A[x]);
 try{localStorage.setItem(KEY(),JSON.stringify(A))}catch(_){}
 if(V&&!V.hidden&&fechaAct===d.f)pintar();
}

/* ---------- nube (solo con cuenta) ---------- */
const SUPA=()=>{const s=window.NUT_SUPA;return s&&s.url&&s.anon?s:null};
async function cabeceras(){const s=SUPA(),t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!s||!t)return null;return {apikey:s.anon,Authorization:'Bearer '+t}}
async function rest(path){
 const h=await cabeceras();if(!h)return null;
 const r=await fetch(String(SUPA().url).replace(/\/$/,'')+'/rest/v1/'+path,{headers:h});
 if(!r.ok)throw new Error('error '+r.status);return r.json();
}
const cacheNube={};
async function deLaNube(f){
 if(DEMO()||!SUPA()||!window.NUT_UID||!window.NUT_UID())return null;
 if(cacheNube[f])return cacheNube[f];
 const uid=encodeURIComponent(window.NUT_UID()),q='&paciente_id=eq.'+uid+'&fecha=eq.'+f;
 const [rd,pm,st,fo]=await Promise.all([
  rest('registros_dia?select=entreno,vasos_agua,metas,adherencia'+q),
  rest('porciones_marcadas?select=porcion_id'+q),
  rest('suplementos_tomados?select=suplemento_id'+q),
  rest('fotos_comidas?select=id,tiempo_id,tiempo_nombre,ruta,comentario&order=creado_at'+q).catch(()=>[])]);
 let ficha=null;try{ficha=JSON.parse(localStorage.getItem('nut-ficha'))}catch(_){}
 const porK={},supK={};
 if(ficha&&ficha.por)Object.entries(ficha.por).forEach(([k,id])=>{porK[id]=k});
 if(ficha&&ficha.sup)Object.entries(ficha.sup).forEach(([k,id])=>{supK[id]=k});
 const r=(rd&&rd[0])||null,k={},s={};let otras=0;
 (pm||[]).forEach(x=>{if(porK[x.porcion_id])k[porK[x.porcion_id]]=1;else otras++});
 (st||[]).forEach(x=>{if(supK[x.suplemento_id])s[supK[x.suplemento_id]]=1});
 const out={k,s,otras,agua:r?r.vasos_agua|0:0,ent:!!(r&&r.entreno),metas:(r&&r.metas)||[],p:r&&r.adherencia!=null?r.adherencia:null,fotos:fo||[],nube:true,
  vacio:!r&&!(pm||[]).length&&!(st||[]).length&&!(fo||[]).length};
 cacheNube[f]=out;return out;
}
const urlsFoto=new Map();
async function imagenNube(f){
 if(urlsFoto.has(f.ruta))return urlsFoto.get(f.ruta);
 const h=await cabeceras();if(!h)throw new Error('sin sesión');
 const r=await fetch(String(SUPA().url).replace(/\/$/,'')+'/storage/v1/object/authenticated/fotos-comidas/'+f.ruta,{headers:h});
 if(!r.ok)throw new Error('error '+r.status);
 const u=URL.createObjectURL(await r.blob());urlsFoto.set(f.ruta,u);return u;
}
/* vista de prueba: las fotos quedan en este teléfono (fotos.js, base «nut-fotos») */
function fotosPrueba(f){
 return new Promise(ok=>{
  if(!window.indexedDB){ok([]);return}
  const rq=indexedDB.open('nut-fotos',1);
  rq.onupgradeneeded=()=>{try{const st=rq.result.createObjectStore('fotos',{keyPath:'id',autoIncrement:true});st.createIndex('pac','paciente_id')}catch(_){}};
  rq.onerror=()=>ok([]);
  rq.onsuccess=()=>{try{const t=rq.result.transaction('fotos','readonly'),g=t.objectStore('fotos').index('pac').getAll(perfilId());
   g.onsuccess=()=>ok((g.result||[]).filter(x=>x.fecha===f));g.onerror=()=>ok([])}catch(_){ok([])}};
 });
}

/* ejemplo para la vista de prueba: marca porciones hasta acercarse al % del día */
const azar=(s,n)=>{let h=2166136261^n;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return ((h>>>0)%10000)/10000};
function ejemplo(f,p){
 const X=P();if(!X)return null;
 const items=[];X.com.forEach(c=>c.it.forEach((_,i)=>items.push(c.id+i)));
 const n=Math.round(items.length*Math.min(100,p)/100),k={};
 items.map((x,i)=>[x,i<n?0:1,azar(f+x,1)]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).slice(0,n).forEach(([x])=>{k[x]=1});
 /* orden: las comidas de la mañana primero, para que se vea natural */
 const k2={};let m=n;X.com.forEach(c=>c.it.forEach((_,i)=>{if(m>0){k2[c.id+i]=1;m--}}));
 const ent=azar(f,2)<.45,meta=Math.ceil((ent?X.aguaSi:X.aguaNo)/X.vaso);
 const s={};X.sup.forEach(x=>{if(p>0&&azar(f+x.id,3)<.8)s[x.id]=1});
 return {k:p>=100?k:k2,agua:p?Math.min(meta,Math.round(meta*(.45+azar(f,4)*.65))):0,ent:p?ent:false,s,metas:[],p,ejemplo:true};
}

/* reúne lo del día f */
async function registro(f){
 const D=datos,X=P(),hoyK=D&&D.hoy;
 if(X&&f===hoyK){const d=X.dia;return {k:Object.assign({},d.k),agua:d.agua|0,ent:!!d.ent,s:Object.assign({},d.s),p:Math.round(+(D.hist[f])||0),metas:(D.metas||[]).filter(m=>(m.dias||[]).includes(f)).map(m=>m.id),hoy:true}}
 const A=leerArch()[f];
 if(A)return Object.assign({},A,{copia:true});
 const p=D&&D.hist&&D.hist[f]!=null?Math.round(+D.hist[f]):null;
 if(DEMO()){
  if(p==null){const z=window.NUT_PREMIOS&&window.NUT_PREMIOS.datos&&window.NUT_PREMIOS.datos();const x=z&&z.D&&z.D[f];if(x)return ejemplo(f,x.p)}
  else return ejemplo(f,p);
 }
 return {k:{},agua:0,ent:false,s:{},metas:[],p,sinCopia:true};
}

/* ---------- estilos ---------- */
const CSS=`
.ddV{position:fixed;inset:0;z-index:57;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,20,14,.55);opacity:0;transition:opacity .25s}
.ddV[hidden]{display:none}.ddV.on{opacity:1}
.ddP{position:relative;width:100%;max-width:560px;height:94vh;max-height:94vh;overflow:auto;-webkit-overflow-scrolling:touch;background:var(--bg);color:var(--ink);border-radius:28px 28px 0 0;padding:0 16px calc(24px + env(safe-area-inset-bottom));transform:translateY(30px);transition:transform .35s cubic-bezier(.2,.8,.3,1);box-sizing:border-box}
.ddV.on .ddP{transform:none}
.ddH{position:sticky;top:0;z-index:2;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding:12px 0 10px;background:var(--bg)}
.ddH h2{margin:0;font:800 19px Outfit,sans-serif;text-align:center;line-height:1.15}
.ddH h2 small{display:block;font:600 13px Figtree,sans-serif;color:var(--mut)}
.ddH button{min-height:44px;border-radius:999px;background:var(--card);border:1px solid var(--line);color:var(--ink);font-weight:700;font-size:15px;padding:0 12px}
.ddNav{display:flex;gap:6px}.ddNav button{width:44px;padding:0;font-size:20px}
.ddNav button:disabled{opacity:.3}
.ddHero{border-radius:24px;padding:18px 16px;margin-top:4px;background:linear-gradient(155deg,#1a0b2e 0%,#0c2a1c 100%);color:#fff;display:flex;align-items:center;gap:16px}
.ddAn{flex:none;width:132px;height:132px}.ddAn svg{width:100%;height:100%;display:block}
.ddLeg{flex:1;min-width:0;display:grid;gap:10px}
.ddLeg>div:nth-child(4){margin-top:-2px}
.ddLeg>div{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;column-gap:8px}
.ddLeg span{font-size:14px;font-weight:700;color:var(--c)}
.ddLeg b{font:800 22px Outfit,sans-serif;color:#fff;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.ddLeg b small{font:600 13px Figtree,sans-serif;color:#d9d2e6;margin-left:2px}
.ddLeg i{grid-column:1/3;font-style:normal;font-size:12px;color:#cfc6dc;line-height:1.2}
@media(max-width:360px){.ddAn{width:108px;height:108px}.ddLeg b{font-size:19px}}
.ddAviso{margin:10px 2px 0;font-size:13px;color:var(--mut);line-height:1.4}
.ddS{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:14px 16px;margin-top:12px}
.ddS h3{margin:0 0 6px;font:800 17px Outfit,sans-serif;display:flex;align-items:center;gap:8px}
.ddS h3 i{width:26px;height:26px;border-radius:9px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 16%,transparent);color:var(--c);flex:none}
.ddFila{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}
.ddFila:first-of-type{border-top:0}
.ddFila>span{min-width:0;line-height:1.3}
.ddFila>span small{display:block;color:var(--mut);font-size:13px}
.ddFila>b{justify-self:end;text-align:right;white-space:nowrap;font:800 15px Outfit,sans-serif;font-variant-numeric:tabular-nums}
.ddOk{color:var(--gt)}.ddNo{color:var(--mut)}
.ddCom{padding:10px 0;border-top:1px solid var(--line)}
.ddCom:first-of-type{border-top:0}
.ddCom .t{display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:10px;align-items:center}
.ddCom .t em{font:700 13px Outfit,sans-serif;font-style:normal;color:var(--mut);min-width:42px;font-variant-numeric:tabular-nums}
.ddCom .t span{font-weight:700;min-width:0}
.ddCom .t b{justify-self:end;white-space:nowrap;font:800 14px Outfit,sans-serif;font-variant-numeric:tabular-nums}
.ddChips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0 52px}
.ddChips span{font-size:13px;line-height:1.2;padding:5px 9px;border-radius:999px;border:1.5px solid var(--c);color:var(--ink);background:color-mix(in srgb,var(--c) 14%,var(--card))}
.ddChips span.no{background:transparent;border-style:dashed;color:var(--mut);border-color:var(--line)}
.ddFotos{display:flex;gap:8px;margin:8px 0 0 52px;overflow-x:auto}
.ddFotos img{width:84px;height:84px;object-fit:cover;border-radius:14px;flex:none;background:var(--line)}
.ddFotos p{margin:4px 0 0;font-size:12px;color:var(--mut)}
.ddVasos{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.ddVasos i{width:16px;height:21px;display:block}
.ddVac{text-align:center;padding:26px 10px;color:var(--mut)}
.ddVac b{display:block;color:var(--ink);font:800 18px Outfit,sans-serif;margin-bottom:4px}
.pzCal>div[data-pz-dia]{cursor:pointer}
.pzCal>div[data-pz-dia]:active{transform:scale(.94)}
.pzCal>div[data-pz-dia]:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
@media(prefers-reduced-motion:reduce){.ddV,.ddP{transition:none}}
`;
let estilo=false;
const IC={
 com:'<path d="M5 3v8a3 3 0 006 0V3M8 3v18M16 3c-2 2-3 5-3 8h3v10"/>',
 agua:'<path d="M12 3c3 4 6 7.2 6 11a6 6 0 01-12 0c0-3.8 3-7 6-11z"/>',
 ent:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
 sup:'<rect x="3" y="9" width="18" height="6" rx="3"/><path d="M12 9v6"/>',
 metas:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'
};
const ico=k=>`<i><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg></i>`;

/* anillos tipo Fitness: afuera pauta (verde), al medio agua (celeste), adentro comidas (morado) */
function anillos(a){
 /* con suplementos en la pauta se suma un cuarto anillo (dorado) */
 const C=['#22d07a','#3fb7ff','#c070ff','#ffc531'],W=a.length>3?10:12,paso=a.length>3?12.5:14;
 const R=a.map((f,i)=>[55-i*paso,C[i],f]);
 return `<svg viewBox="0 0 132 132" role="img" aria-label="Anillos del día">${R.map(([r,c,f])=>{const L=2*Math.PI*r,v=Math.max(0,Math.min(1,f||0));
  return `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${c}" stroke-opacity=".22" stroke-width="${W}"/>`+(v>0?`<circle cx="66" cy="66" r="${r}" fill="none" stroke="${c}" stroke-width="${W}" stroke-linecap="round" stroke-dasharray="${(L*v).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 66 66)"/>`:'')}).join('')}</svg>`;
}
const vaso=(c,lleno)=>`<i><svg viewBox="0 0 20 26" width="16" height="21" aria-hidden="true">${lleno?`<path d="M2 2h16l-2 21H4z" fill="${c}"/>`:''}<path d="M2 2h16l-2 21H4z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" ${lleno?'':'stroke-dasharray="3 2"'}/></svg></i>`;

/* ---------- vista ---------- */
let V=null,fechaAct=null,turno=0;
function montar(){
 if(V)return;
 if(!estilo){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);estilo=true}
 V=document.createElement('div');V.className='ddV';V.hidden=true;
 V.innerHTML=`<div class="ddP" role="dialog" aria-modal="true" aria-labelledby="ddT"><div class="ddH"><button type="button" data-dd-x aria-label="Volver al calendario">‹ Mes</button><h2 id="ddT"></h2><div class="ddNav"><button type="button" data-dd-ir="-1" aria-label="Día anterior">‹</button><button type="button" data-dd-ir="1" aria-label="Día siguiente">›</button></div></div><div class="ddB"></div></div>`;
 document.body.appendChild(V);
 V.addEventListener('click',e=>{
  if(e.target===V||e.target.closest('[data-dd-x]')){cerrar();return}
  const b=e.target.closest('[data-dd-ir]');if(b&&!b.disabled){const d=deClave(fechaAct);d.setDate(d.getDate()+(+b.dataset.ddIr));fechaAct=clave(d);pintar()}
 });
 document.addEventListener('keydown',e=>{if(!V||V.hidden)return;if(e.key==='Escape')cerrar();else if(e.key==='ArrowLeft')V.querySelector('[data-dd-ir="-1"]').click();else if(e.key==='ArrowRight'){const b=V.querySelector('[data-dd-ir="1"]');if(!b.disabled)b.click()}});
 /* deslizar a los lados para cambiar de día */
 let x0=null,y0=0;V.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY},{passive:true});
 V.addEventListener('touchend',e=>{if(x0==null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){const b=V.querySelector(`[data-dd-ir="${dx<0?1:-1}"]`);if(b&&!b.disabled)b.click()}},{passive:true});
}
function abrir(f){
 if(!f)return;const hoyK=(datos&&datos.hoy)||clave(new Date());if(f>hoyK)return;
 montar();fechaAct=f;V.hidden=false;V.querySelector('.ddP').scrollTop=0;pintar();requestAnimationFrame(()=>V.classList.add('on'));
}
function cerrar(){if(!V)return;V.classList.remove('on');setTimeout(()=>{if(!V.classList.contains('on'))V.hidden=true},260)}

async function pintar(){
 const f=fechaAct,yo=++turno,X=P(),hoyK=(datos&&datos.hoy)||clave(new Date()),d=deClave(f);
 V.querySelector('#ddT').innerHTML=`${f===hoyK?'Hoy':DIAS[d.getDay()][0].toUpperCase()+DIAS[d.getDay()].slice(1)}<small>${d.getDate()} de ${MESES[d.getMonth()]}${d.getFullYear()!==deClave(hoyK).getFullYear()?' '+d.getFullYear():''}</small>`;
 V.querySelector('[data-dd-ir="1"]').disabled=f>=hoyK;
 const lim=new Date(deClave(hoyK));lim.setDate(lim.getDate()-89);V.querySelector('[data-dd-ir="-1"]').disabled=deClave(f)<=lim;
 const B=V.querySelector('.ddB');V.querySelector('.ddP').scrollTop=0;
 if(!X){B.innerHTML='<p class="ddVac">Abre la pestaña Hoy una vez para ver tus días.</p>';return}
 let r=await registro(f);if(yo!==turno)return;
 B.innerHTML=html(f,r,X,[]);
 /* con cuenta: completa con la nube (otro teléfono, días antes de esta función) y trae las fotos */
 if(!DEMO()&&f!==hoyK){
  try{const n=await deLaNube(f);if(yo!==turno||!n)return;
   if(r.copia&&!n.vacio){n.k=Object.assign({},r.k,n.k);n.s=Object.assign({},r.s,n.s);n.agua=Math.max(n.agua,r.agua);n.ent=n.ent||r.ent;n.p=n.p!=null?n.p:r.p}
   if(!n.vacio||!r.copia){r=n;B.innerHTML=html(f,r,X,n.fotos||[]);cargarFotos(B,n.fotos||[],true)}}
  catch(_){}
 }else{
  const fo=DEMO()?await fotosPrueba(f):[];if(yo!==turno)return;
  if(fo.length){B.innerHTML=html(f,r,X,fo);cargarFotos(B,fo,false)}
  else if(!DEMO()&&f===hoyK){try{const n=await deLaNube(f);if(yo===turno&&n&&n.fotos&&n.fotos.length){B.innerHTML=html(f,r,X,n.fotos);cargarFotos(B,n.fotos,true)}}catch(_){}}
 }
}
function cargarFotos(B,fotos,nube){
 B.querySelectorAll('img[data-dd-f]').forEach(async im=>{const f=fotos[+im.dataset.ddF];if(!f)return;
  try{im.src=nube?await imagenNube(f):URL.createObjectURL(f.blob)}catch(_){im.alt='No se pudo cargar la foto'}});
}

function html(f,r,X,fotos){
 const marcadas=Object.keys(r.k||{}).filter(x=>r.k[x]).length+(r.otras||0);
 const nada=!marcadas&&!r.agua&&!r.ent&&!Object.keys(r.s||{}).length&&!(r.metas||[]).length&&!fotos.length&&!(r.p>0);
 if(nada)return `<div class="ddS ddVac"><b>${f===datos.hoy?'Aún no registras nada hoy':'Este día no tiene registros'}</b>${f===datos.hoy?'Cuando marques tu primera comida, aparece aquí.':r.sinCopia?'Si lo registraste en otro teléfono, revisa tu conexión a internet.':'No pasa nada: cada día es una nueva oportunidad.'}</div>`;
 /* comidas y porciones */
 const totItems=X.com.reduce((a,c)=>a+c.it.length,0);
 const comp=X.com.filter(c=>c.it.length&&c.it.every((_,i)=>r.k[c.id+i])).length;
 const pPauta=r.p!=null?r.p:Math.round(marcadas/Math.max(1,totItems)*100);
 const meta=Math.ceil((r.ent?X.aguaSi:X.aguaNo)/X.vaso);
 const G=Object.fromEntries(X.gr.map(g=>[g.id,g]));
 const fotosDe=id=>fotos.map((x,i)=>[x,i]).filter(([x])=>x.tiempo_id===id);
 const usadas=new Set();
 const comidas=X.com.map(c=>{
  const hechas=c.it.filter((_,i)=>r.k[c.id+i]).length,fo=fotosDe(c.id);fo.forEach(([,i])=>usadas.add(i));
  const est=hechas===c.it.length&&c.it.length?'<b class="ddOk">Completa ✓</b>':hechas?`<b>${hechas} de ${c.it.length}</b>`:'<b class="ddNo">Sin registro</b>';
  return `<div class="ddCom"><div class="t"><em>${escH(c.h||'')}</em><span>${escH(c.n)}</span>${est}</div>
   ${hechas?`<div class="ddChips">${c.it.map(([g,n,a],i)=>{const gg=G[g]||{c:'#17a673',n:''};return `<span class="${r.k[c.id+i]?'':'no'}" style="--c:${gg.c}">${por(n)} p. ${escH(a||gg.n)}</span>`}).join('')}</div>`:''}
   ${fo.length?`<div class="ddFotos">${fo.map(([x,i])=>`<div><img data-dd-f="${i}" alt="Foto de ${escH(c.n)}">${x.comentario?`<p>Constanza: ${escH(x.comentario)}</p>`:''}</div>`).join('')}</div>`:''}</div>`}).join('');
 const sueltas=fotos.map((x,i)=>[x,i]).filter(([,i])=>!usadas.has(i));
 /* porciones del día por grupo */
 const porGr={};X.com.forEach(c=>c.it.forEach(([g,n],i)=>{if(r.k[c.id+i])porGr[g]=(porGr[g]||0)+n}));
 const grupos=X.gr.filter(g=>g.p>0||porGr[g.id]).map(g=>`<div class="ddFila"><span>${escH(g.n)}</span><b class="${(porGr[g.id]||0)>=g.p?'ddOk':''}">${por(porGr[g.id]||0)} de ${por(g.p)}</b></div>`).join('');
 const sups=X.sup.map(s=>`<div class="ddFila"><span>${escH(s.n)}${s.o?' <small>Opcional</small>':''}</span><b class="${r.s&&r.s[s.id]?'ddOk':'ddNo'}">${r.s&&r.s[s.id]?'Tomado ✓':'No registrado'}</b></div>`).join('');
 const nombreMeta=id=>{const m=(datos.metas||[]).find(x=>x.id===id);return m?m.n:String(id).replace(/[-_]/g,' ').replace(/^./,c=>c.toUpperCase())};
 const metas=(r.metas||[]).map(id=>`<div class="ddFila"><span>${escH(nombreMeta(id))}</span><b class="ddOk">Cumplida ✓</b></div>`).join('');
 const lts=num(r.agua*X.vaso/1000,1);
 /* anillo de suplementos: cuentan los indicados (si todos son opcionales, cuentan todos) */
 const supBase=X.sup.some(x=>!x.o)?X.sup.filter(x=>!x.o):X.sup,supTot=supBase.length,supHechos=supBase.filter(x=>r.s&&r.s[x.id]).length;
 return `<div class="ddHero"><div class="ddAn">${anillos([pPauta/100,r.agua/Math.max(1,meta),comp/Math.max(1,X.com.length)].concat(supTot?[supHechos/supTot]:[]))}</div>
  <div class="ddLeg">
   <div style="--c:#22d07a"><span>Pauta</span><b>${pPauta}<small>%</small></b><i>de las porciones del día</i></div>
   <div style="--c:#3fb7ff"><span>Agua</span><b>${r.agua}<small>/${meta}</small></b><i>vasos de ${X.vaso} cc · ${lts} L</i></div>
   <div style="--c:#c070ff"><span>Comidas</span><b>${comp}<small>/${X.com.length}</small></b><i>completas</i></div>
   ${supTot?`<div style="--c:#ffc531"><span>Suplementos</span><b>${supHechos}<small>/${supTot}</small></b><i>tomados</i></div>`:''}
  </div></div>
 ${r.ejemplo?'<p class="ddAviso">Perfil de prueba: este día se muestra con un ejemplo.</p>':''}
 ${r.otras?`<p class="ddAviso">Este día también marcaste ${r.otras} ${r.otras===1?'porción':'porciones'} de una pauta anterior.</p>`:''}
 <section class="ddS" style="--c:#e0883a"><h3>${ico('com')}Comidas</h3>${comidas}
  ${sueltas.length?`<div class="ddFotos" style="margin-left:0">${sueltas.map(([x,i])=>`<img data-dd-f="${i}" alt="Foto de ${escH(x.tiempo_nombre||'comida')}">`).join('')}</div>`:''}</section>
 <section class="ddS" style="--c:#17a673"><h3>${ico('com')}Porciones por grupo</h3>${grupos}</section>
 <section class="ddS" style="--c:#1e88e5"><h3>${ico('agua')}Agua</h3><div class="ddFila"><span>${r.agua} ${r.agua===1?'vaso':'vasos'} de ${X.vaso} cc<small>Meta del día: ${meta} vasos${r.ent?' (día de entrenamiento)':''}</small></span><b class="${r.agua>=meta?'ddOk':''}">${lts} L</b></div>
  <div class="ddVasos" aria-hidden="true">${Array.from({length:Math.max(meta,r.agua)},(_,i)=>vaso('#1e88e5',i<r.agua)).join('')}</div></section>
 <section class="ddS" style="--c:#8e3fc4"><h3>${ico('ent')}Entrenamiento</h3><div class="ddFila"><span>¿Entrenaste este día?</span><b class="${r.ent?'ddOk':'ddNo'}">${r.ent?'Sí ✓':'No'}</b></div></section>
 ${sups?`<section class="ddS" style="--c:#d9b22b"><h3>${ico('sup')}Suplementos</h3>${sups}</section>`:''}
 ${metas?`<section class="ddS" style="--c:#0f6b3e"><h3>${ico('metas')}Metas de la semana</h3>${metas}</section>`:''}`;
}

window.NUT_DIADET={abrir,archivar,cerrar};
})();
