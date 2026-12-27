/* Seguimiento.
   1. Para la paciente (Comidas de hoy), solo si Constanza se lo activó en «Ajustes de su app»: «¿Cómo llegaste a esta comida?», siempre opcional. Hambre antes de comer, cómo quedó
      al terminar (1 a 5) y qué sentía (hasta 3 emociones), más una nota corta. Se guarda en el teléfono (clave nut-sens)
      y en la nube en sensaciones_comidas (supabase/migrations/012_sensaciones.sql). Sin esa tabla queda en preferencias_app.
   2. Para Constanza (su panel): «Quién registra», un semáforo con los días registrados de cada paciente en los
      últimos 7 y 30 días, y en la ficha de cada paciente su mes y sus anotaciones de hambre, saciedad y emociones.
   Un día cuenta como registrado si el cumplimiento del día fue mayor que 0 (marcó porciones, agua o suplementos). */
(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const fLocal=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const aFecha=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const hoyF=()=>fLocal(new Date());
const sumar=(s,n)=>{const d=aFecha(s);d.setDate(d.getDate()+n);return fLocal(d)};
const difDias=(a,b)=>Math.round((aFecha(a)-aFecha(b))/864e5);
const mayus=s=>s?s[0].toUpperCase()+s.slice(1):s;
const fmtCorto=s=>aFecha(s).toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'}).replace('.','');
const iniciales=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'·';

const HAMBRE=['Nada','Poca','Media','Bastante','Mucha'];
const SACIEDAD=['Quedó hambre','Faltó un poco','Justo bien','Más de lo necesario','Incomodidad'];
const EMOC=['Calma','Alegría','Cansancio','Apuro','Estrés','Ansiedad','Tristeza','Aburrimiento'];
const MAX_EMOC=3,GUARDA_DIAS=35;

/* ---------- estilos (los dos lados) ---------- */
const css=document.createElement('style');
css.textContent=`
.snD{margin-top:6px}
.snD>summary{cursor:pointer;color:var(--gt);font-weight:700;font-size:14px;min-height:40px;display:flex;align-items:center;gap:8px;list-style:none}
.snD>summary::-webkit-details-marker{display:none}
.snD>summary::before{content:'';width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);margin:0 4px 0 2px;transition:transform .2s}
.snD[open]>summary::before{transform:rotate(45deg)}
.snD>summary small{font-weight:400;color:var(--mut);font-size:13px;margin-left:auto;text-align:right}
.snBox{background:var(--card);border-radius:16px;padding:12px;margin-top:4px;display:grid;gap:12px}
.snQ>span{display:block;font-size:14px;font-weight:700;margin-bottom:6px}
.snEsc{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
.snEsc button{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:58px;padding:6px 2px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);font-size:11.5px;line-height:1.15;text-align:center}
.snEsc button b{font-size:17px}
.snEsc button.on{background:var(--g);border-color:var(--g);color:#fff}
.snEm{display:flex;flex-wrap:wrap;gap:6px}
.snEm button{min-height:38px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);font-size:14px}
.snEm button.on{background:var(--acc);border-color:var(--acc);color:#fff}
.snN{width:100%;min-height:44px;border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--bg);color:var(--ink);font:inherit;font-size:15px}
.snPie{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;color:var(--mut)}
.snPie button{border:0;background:none;color:var(--mut);text-decoration:underline;font-size:13px;min-height:36px;padding:0}
/* panel de Constanza */
.sgCard h2{font-size:24px}
.sgLeyenda{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:13px;color:var(--mut)}
.sgLeyenda span{display:inline-flex;align-items:center;gap:6px}
.sgDot{width:12px;height:12px;border-radius:50%;flex:none;display:inline-block}
.sgDot.v{background:#12924f}.sgDot.a{background:#e0a100}.sgDot.r{background:#d32f2f}.sgDot.g{background:transparent;border:2px solid var(--mut)}
.sgCab,.sgFila{display:grid;grid-template-columns:minmax(0,1fr) 50px 56px;align-items:center;column-gap:10px}
.sgCab{font-size:12px;color:var(--mut);font-weight:700;margin-top:14px;padding:0 12px 4px}
.sgCab span:nth-child(n+2),.sgFila .n{justify-self:end;text-align:right;white-space:nowrap}
.sgFila{width:100%;text-align:left;border:1px solid var(--line);border-radius:16px;padding:10px 12px;margin-top:8px;background:var(--bg);color:var(--ink);font:inherit}
.sgQuien{display:flex;align-items:center;gap:10px;min-width:0}
.sgQuien .tx{min-width:0}
.sgQuien b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sgQuien small{display:block;font-size:13px;color:var(--mut)}
.sgFila .n{font-size:16px;font-weight:800;font-variant-numeric:tabular-nums}
.sgFila .n small{font-weight:400;color:var(--mut);font-size:12px}
.sgFila.r{border-color:color-mix(in srgb,#d32f2f 55%,var(--line))}
.sgMes{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:10px}
.sgMes i{aspect-ratio:1;border-radius:7px;background:var(--line);display:grid;place-items:center;font-style:normal;font-size:11px;color:var(--mut)}
.sgMes i.si{background:#12924f;color:#fff;font-weight:700}
.sgMes i.fu{background:transparent}
.sgRes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.sgRes div{background:var(--bg);border-radius:14px;padding:10px;text-align:center}
.sgRes b{display:block;font-size:20px}
.sgRes span{font-size:12px;color:var(--mut)}
.sgAn{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.sgAn h4{font-size:14px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}
.sgAn h4 span{justify-self:end;font-weight:400;color:var(--mut);white-space:nowrap}
.sgAn p{font-size:14px;margin-top:4px}
.sgAn q{display:block;font-size:14px;color:var(--mut);margin-top:4px;font-style:italic}
`;
document.head.appendChild(css);

/* =============== 1. La paciente =============== */
let ABIERTAS=new Set(),CTX=null;
function normSens(v){
 const o={};if(!v||typeof v!=='object')return o;
 const corte=sumar(hoyF(),-GUARDA_DIAS);
 for(const[f,c]of Object.entries(v)){if(!/^\d{4}-\d\d-\d\d$/.test(f)||f<corte||!c||typeof c!=='object')continue;
  o[f]={};for(const[id,x]of Object.entries(c)){if(!x||typeof x!=='object')continue;
   const h=x.h>=1&&x.h<=5?x.h|0:null,s=x.s>=1&&x.s<=5?x.s|0:null,e=Array.isArray(x.e)?x.e.filter(y=>EMOC.includes(y)).slice(0,MAX_EMOC):[],n=typeof x.n==='string'?x.n.slice(0,200):'';
   o[f][id]={h,s,e,n,cn:typeof x.cn==='string'?x.cn.slice(0,60):'',t:x.t||null}}}
 return o;
}
const vacia=x=>!x||(!x.h&&!x.s&&!(x.e&&x.e.length)&&!x.n);
function resumenTxt(x){
 if(vacia(x))return 'Opcional';
 const p=[];if(x.h)p.push('Hambre: '+HAMBRE[x.h-1].toLowerCase());if(x.s)p.push(SACIEDAD[x.s-1].toLowerCase());if(x.e&&x.e.length)p.push(x.e.join(', ').toLowerCase());
 return p.join(' · ')||'Con nota';
}
function caja(c,x){
 x=x||{};
 return `<div class="snBox">
  <div class="snQ"><span>Hambre antes de comer</span><div class="snEsc">${HAMBRE.map((t,i)=>`<button type="button" class="${x.h===i+1?'on':''}" data-snh="${esc(c.id)}|${i+1}" aria-pressed="${x.h===i+1}"><b>${i+1}</b>${t}</button>`).join('')}</div></div>
  <div class="snQ"><span>Al terminar</span><div class="snEsc">${SACIEDAD.map((t,i)=>`<button type="button" class="${x.s===i+1?'on':''}" data-sns="${esc(c.id)}|${i+1}" aria-pressed="${x.s===i+1}"><b>${i+1}</b>${t}</button>`).join('')}</div></div>
  <div class="snQ"><span>¿Qué sentías? <small class="mut" style="font-weight:400">(hasta ${MAX_EMOC})</small></span><div class="snEm">${EMOC.map(t=>{const on=(x.e||[]).includes(t);return `<button type="button" class="${on?'on':''}" data-sne="${esc(c.id)}|${t}" aria-pressed="${on}">${t}</button>`}).join('')}</div></div>
  <input class="snN" type="text" maxlength="200" data-snn="${esc(c.id)}" value="${esc(x.n||'')}" placeholder="Algo que quieras contarle a Constanza (opcional)" aria-label="Nota sobre ${esc(c.n)}">
  <div class="snPie"><span>No hay respuestas buenas ni malas: sirve para conocerte mejor.</span>${vacia(x)?'':`<button type="button" data-snx="${esc(c.id)}">Borrar</button>`}</div>
 </div>`;
}
function pintar(raiz,COM,fecha,load,save){
 if(!raiz)return;
 if(!CTX||CTX.fecha!==fecha)ABIERTAS=new Set();
 CTX={raiz,COM,fecha,load,save};
 const todo=normSens(load('nut-sens',{})),dia=todo[fecha]||{};
 raiz.querySelectorAll(':scope>.meal').forEach((m,i)=>{
  const c=COM[i];if(!c)return;const bx=m.querySelector('.bx');if(!bx||bx.querySelector('.snD'))return;
  const d=document.createElement('details');d.className='snD';d.dataset.snc=c.id;if(ABIERTAS.has(c.id))d.open=true;
  d.innerHTML=`<summary>¿Cómo llegaste a esta comida? <small>${esc(resumenTxt(dia[c.id]))}</small></summary>${caja(c,dia[c.id])}`;
  d.addEventListener('toggle',()=>{d.open?ABIERTAS.add(c.id):ABIERTAS.delete(c.id)});
  const ex=bx.querySelector('.exd');ex?ex.after(d):bx.appendChild(d);
 });
}
function cambiar(id,fn){
 if(!CTX)return;
 const todo=normSens(CTX.load('nut-sens',{}));const dia=todo[CTX.fecha]=todo[CTX.fecha]||{};
 const c=CTX.COM.find(x=>x.id===id);if(!c)return;
 const x=dia[id]||{h:null,s:null,e:[],n:''};fn(x);x.cn=c.n;x.t=new Date().toISOString();
 if(vacia(x))delete dia[id];else dia[id]=x;
 if(!Object.keys(dia).length)delete todo[CTX.fecha];
 CTX.save('nut-sens',todo);
 const d=CTX.raiz.querySelector(`.snD[data-snc="${CSS.escape(id)}"]`);
 if(d){d.querySelector('summary small').textContent=resumenTxt(dia[id]);
  /* mientras escribe la nota no se redibuja (no pierde el cursor); al salir del campo sí */
  if(document.activeElement!==d.querySelector('.snN'))d.querySelector('.snBox').outerHTML=caja(c,dia[id])}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-snh],button[data-sns],button[data-sne],button[data-snx]');if(!b)return;
 const ds=b.dataset;
 if(ds.snh){const[id,v]=ds.snh.split('|');cambiar(id,x=>{x.h=x.h===+v?null:+v})}
 else if(ds.sns){const[id,v]=ds.sns.split('|');cambiar(id,x=>{x.s=x.s===+v?null:+v})}
 else if(ds.sne){const[id,t]=ds.sne.split('|');cambiar(id,x=>{const e=x.e||[];if(e.includes(t))x.e=e.filter(y=>y!==t);else if(e.length<MAX_EMOC)x.e=[...e,t];else{x.e=[...e.slice(1),t]}})}
 else if(ds.snx){cambiar(ds.snx,x=>{x.h=null;x.s=null;x.e=[];x.n=''})}
});
let tNota=null;
document.addEventListener('input',e=>{const n=e.target.closest('input[data-snn]');if(!n)return;clearTimeout(tNota);tNota=setTimeout(()=>cambiar(n.dataset.snn,x=>{x.n=n.value.trim().slice(0,200)}),600)});
document.addEventListener('change',e=>{const n=e.target.closest('input[data-snn]');if(!n)return;clearTimeout(tNota);cambiar(n.dataset.snn,x=>{x.n=n.value.trim().slice(0,200)})});

/* Filas para la nube (auth.js): solo los últimos 3 días, que son los que pueden cambiar. Las vacías van con nulos. */
function filas(v,uid,previas){
 const o=normSens(v),desde=sumar(hoyF(),-2),out=[];
 const ids=new Set();
 for(const[f,c]of Object.entries(o)){if(f<desde)continue;for(const[id,x]of Object.entries(c)){ids.add(f+'|'+id);
  out.push({paciente_id:uid,fecha:f,comida_id:id,comida_nombre:x.cn||null,hambre:x.h,saciedad:x.s,emociones:x.e,nota:x.n||null,actualizado_at:x.t||new Date().toISOString()})}}
 /* lo que se borró en el teléfono también se borra en la nube */
 for(const k of previas||[]){if(ids.has(k))continue;const[f,id]=k.split('|');if(f>=desde)out.push({paciente_id:uid,fecha:f,comida_id:id,comida_nombre:null,hambre:null,saciedad:null,emociones:[],nota:null,actualizado_at:new Date().toISOString()})}
 return out;
}
function desdeFilas(rows){
 const o={};(rows||[]).forEach(r=>{if(!r||!r.fecha||!r.comida_id)return;const x={h:r.hambre,s:r.saciedad,e:r.emociones||[],n:r.nota||'',cn:r.comida_nombre||'',t:r.actualizado_at};
  if(vacia(x))return;(o[r.fecha]=o[r.fecha]||{})[r.comida_id]=x});
 return normSens(o);
}
window.NUT_SENS={pintar,filas,desdeFilas,normSens,HAMBRE,SACIEDAD,EMOC};

/* =============== 2. Constanza =============== */
const SUPA=window.NUT_SUPA&&window.NUT_SUPA.url&&window.NUT_SUPA.anon?window.NUT_SUPA:null;
const enc=encodeURIComponent;
async function rest(path){
 const t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!t)throw new Error('sin sesión');
 const U=String(SUPA.url).replace(/\/$/,'');
 const r=await fetch(U+'/rest/v1/'+path,{headers:{apikey:String(SUPA.anon),Authorization:'Bearer '+t}});
 const x=await r.text();if(!r.ok){const e=new Error('error '+r.status);e.status=r.status;throw e}return x?JSON.parse(x):[];
}
/* lee de a 1000 filas (el máximo que entrega Supabase por consulta) */
async function todas(path){let out=[],o=0;for(;;){const a=await rest(path+'&limit=1000&offset='+o)||[];out=out.concat(a);if(a.length<1000||o>20000)return out;o+=1000}}
const lsJ=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}};
const FUENTE={
 /* días con registro (fecha -> cumplimiento) de cada paciente desde «desde» */
 async dias(pacs,desde){
  if(!SUPA){const o={};pacs.forEach(p=>{const h=lsJ(p.id+':nut-hist')||{};o[p.id]={};Object.entries(h).forEach(([f,v])=>{if(f>=desde&&v>0)o[p.id][f]=v})});return o}
  const a=await todas('registros_dia?select=paciente_id,fecha,adherencia&adherencia=gt.0&fecha=gte.'+desde+'&order=fecha.desc');
  const o={};pacs.forEach(p=>o[p.id]={});a.forEach(r=>{if(o[r.paciente_id])o[r.paciente_id][r.fecha]=r.adherencia});return o;
 },
 async sens(pid,desde){
  if(!SUPA){const o=normSens(lsJ(pid+':nut-sens'));return Object.fromEntries(Object.entries(o).filter(([f])=>f>=desde))}
  try{return desdeFilas(await rest('sensaciones_comidas?select=*&paciente_id=eq.'+enc(pid)+'&fecha=gte.'+desde+'&order=fecha.desc'))}
  catch(e){if(e.status===404||e.status===400){const x={};x._sinTabla=true;return x}throw e}
 }
};
function estado(d,hoy){
 const fs=Object.keys(d).sort();const ult=fs[fs.length-1]||null;
 let n7=0;for(let i=0;i<7;i++)if(d[sumar(hoy,-i)]!=null)n7++;
 const n30=fs.length,sin=ult?difDias(hoy,ult):null;
 const vals=Object.values(d),prom=vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):null;
 let c;if(!ult)c='g';else if(sin>=5||n7<=2)c='r';else if(n7<=4)c='a';else c='v';
 return {ult,n7,n30,sin,prom,c};
}
const ETQ={r:'Necesita apoyo',g:'Aún no registra',a:'Irregular',v:'Al día'};
const ORDEN={r:0,g:1,a:2,v:3};
function ultTxt(e){if(!e.ult)return 'Sin registros en 30 días';if(e.sin===0)return 'Registró hoy';if(e.sin===1)return 'Registró ayer';return 'Hace '+e.sin+' días sin registrar'}

async function tarjeta(el,pacs,abrir){
 if(!el)return;
 el.innerHTML='<div class="card sgCard" style="margin-top:16px"><h2>Quién registra</h2><p class="mut">Revisando los últimos 30 días…</p></div>';
 const hoy=hoyF();let D;
 try{D=await FUENTE.dias(pacs,sumar(hoy,-29))}catch(_){el.innerHTML='<div class="card sgCard" style="margin-top:16px"><h2>Quién registra</h2><p class="mut">No se pudo revisar. Revisa tu conexión.</p></div>';return}
 const L=pacs.filter(p=>p.activo!==false).map(p=>({p,e:estado(D[p.id]||{},hoy)})).sort((x,y)=>ORDEN[x.e.c]-ORDEN[y.e.c]||(y.e.sin||0)-(x.e.sin||0)||String(x.p.nombre).localeCompare(y.p.nombre));
 const cuenta=k=>L.filter(x=>x.e.c===k).length,nr=cuenta('r'),ng=cuenta('g');
 const frase=!L.length?'Aún no tienes pacientes en la app.':!nr&&!ng?'Todas tus pacientes registraron esta semana.'
  :[nr?(nr===1?'1 paciente necesita':nr+' pacientes necesitan')+' un mensaje de apoyo esta semana.':'',ng?(ng===1?'1 paciente aún no registra':ng+' pacientes aún no registran')+' en la app.':''].filter(Boolean).join(' ');
 el.innerHTML=`<div class="card sgCard" style="margin-top:16px"><h2>Quién registra</h2>
  <p class="mut">${frase}</p>
  <div class="sgLeyenda"><span><i class="sgDot v"></i>5 a 7 días</span><span><i class="sgDot a"></i>3 o 4 días</span><span><i class="sgDot r"></i>2 o menos, o 5 días sin registrar</span><span><i class="sgDot g"></i>Sin registros</span></div>
  ${L.length?`<div class="sgCab" aria-hidden="true"><span>Paciente</span><span>7 días</span><span>30 días</span></div>
  ${L.map(({p,e})=>`<button class="sgFila ${e.c}" data-sgp="${esc(p.id)}" aria-label="${esc(p.nombre)}: ${ETQ[e.c]}, ${e.n7} de 7 días y ${e.n30} de 30 días. ${ultTxt(e)}">
   <span class="sgQuien"><i class="sgDot ${e.c}" aria-hidden="true"></i><span class="tx"><b>${esc(p.nombre)}</b><small>${ETQ[e.c]} · ${ultTxt(e)}</small></span></span>
   <span class="n">${e.n7}<small>/7</small></span><span class="n">${e.n30}<small>/30</small></span></button>`).join('')}`:''}
  <p class="note">Un día cuenta si marcó porciones, agua o suplementos. Toca una paciente para ver su mes y cómo llega a sus comidas.</p></div>`;
 el.querySelectorAll('[data-sgp]').forEach(b=>b.onclick=()=>abrir(b.dataset.sgp));
}

async function detalle(el,pac){
 if(!el||!pac)return;
 el.innerHTML='<div class="card"><p class="mut">Cargando su registro…</p></div>';
 const hoy=hoyF();let D,S;
 let act=false;try{act=!!(window.NUT_AJUSTES&&(await window.NUT_AJUSTES.leer(pac.id)).sens)}catch(_){}
 try{[D,S]=await Promise.all([FUENTE.dias([pac],sumar(hoy,-29)),FUENTE.sens(pac.id,sumar(hoy,-13))])}
 catch(_){el.innerHTML='<div class="card"><p class="mut">No se pudo cargar su registro. Revisa tu conexión.</p></div>';return}
 const d=D[pac.id]||{},e=estado(d,hoy);
 /* calendario de 30 días, semanas de lunes a domingo */
 const ini=sumar(hoy,-29),dow=s=>(aFecha(s).getDay()+6)%7,celdas=[];
 for(let i=0;i<dow(ini);i++)celdas.push('<i class="fu"></i>');
 for(let i=0;i<30;i++){const f=sumar(ini,i),si=d[f]!=null;celdas.push(`<i class="${si?'si':''}" title="${esc(fmtCorto(f))}${si?': '+d[f]+'%':''}">${aFecha(f).getDate()}</i>`)}
 const sinTabla=S&&S._sinTabla;if(S)delete S._sinTabla;
 const an=[];Object.keys(S||{}).sort().reverse().forEach(f=>Object.entries(S[f]).forEach(([id,x])=>an.push({f,id,x})));
 const hs=an.map(a=>a.x.h).filter(Boolean),ss=an.map(a=>a.x.s).filter(Boolean),em={};
 an.forEach(a=>(a.x.e||[]).forEach(t=>{em[t]=(em[t]||0)+1}));
 const prom=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toLocaleString('es-CL',{maximumFractionDigits:1}):'–';
 const top=Object.entries(em).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,n])=>t+' ('+n+')').join(', ');
 el.innerHTML=`<div class="card"><h3 style="font-size:20px">Su registro</h3>
  <p class="mut" style="margin-top:4px"><i class="sgDot ${e.c}" style="vertical-align:-1px;margin-right:6px"></i>${ETQ[e.c]} · ${ultTxt(e)}. ${e.n7} de 7 días y ${e.n30} de 30 días con registro${e.prom!=null?`; cumplimiento promedio de ${e.prom}% en esos días`:''}.</p>
  <div class="sgMes" aria-label="Días con registro en los últimos 30 días">${celdas.join('')}</div>
  <h3 style="font-size:20px;margin-top:18px">Cómo llega a sus comidas</h3>
  ${!act&&!an.length?'<p class="mut" style="margin-top:4px">Apagado para esta paciente: no ve la pregunta. Puedes activarlo más abajo, en «Ajustes de su app».</p>'
  :sinTabla?'<p class="mut" style="margin-top:4px">Falta activar esta parte en la base de datos (archivo 012). Mientras, sus anotaciones quedan guardadas en su teléfono.</p>'
  :an.length?`<div class="sgRes"><div><b>${prom(hs)}</b><span>Hambre antes<br>(1 a 5)</span></div><div><b>${prom(ss)}</b><span>Al terminar<br>(1 a 5)</span></div><div><b>${an.length}</b><span>Anotaciones<br>en 14 días</span></div></div>
   ${top?`<p style="margin-top:10px;font-size:14px"><b>Emociones más anotadas:</b> ${esc(top)}</p>`:''}
   ${an.slice(0,12).map(a=>`<div class="sgAn"><h4>${esc(a.x.cn||a.id)}<span>${esc(mayus(fmtCorto(a.f)))}</span></h4>
    <p>${[a.x.h?'Hambre '+a.x.h+' ('+HAMBRE[a.x.h-1].toLowerCase()+')':'',a.x.s?'Al terminar '+a.x.s+' ('+SACIEDAD[a.x.s-1].toLowerCase()+')':'',(a.x.e||[]).join(', ')].filter(Boolean).map(esc).join(' · ')}</p>
    ${a.x.n?`<q>${esc(a.x.n)}</q>`:''}</div>`).join('')}
   ${an.length>12?`<p class="note">Se muestran las 12 más recientes de ${an.length}.</p>`:''}`
  :'<p class="mut" style="margin-top:4px">Activado. Todavía no anota hambre, saciedad ni emociones en los últimos 14 días; para ella siempre es opcional.</p>'}
 </div>`;
}

window.NUT_SEGUIMIENTO={tarjeta,detalle,estado};
})();
