/* Ajustes de la app de cada paciente, que define Constanza desde su panel:
   · Distribuciones de porciones: nombre, días en que se usa cada una y cuáles ve la paciente.
     Si queda una sola visible, la paciente no ve selector.
   · Recordatorio de agua: avisa si pasan X horas sin registrar agua, dentro de un horario.
   · Recordatorio de suplementos: horas y días de aviso de cada suplemento.
   · Entrenamientos por semana (meta semanal).
   · «¿Cómo llegó a la comida?» (hambre, saciedad y emociones): apagado salvo que Constanza lo active (columna sensaciones, archivo 012).
   · Modo de prueba (sin Supabase): se guardan en este teléfono, con los perfiles demo.
   · Con Supabase: tabla ajustes_paciente (supabase/migrations/006_ajustes_y_avisos.sql). */
(()=>{
const DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const DC=['L','M','M','J','V','S','D'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HM=/^([01]\d|2[0-3]):[0-5]\d$/;
const lista=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
const hTxt=h=>h.replace(/^0(\d)/,'$1');
const dias7=a=>[...new Set((Array.isArray(a)?a:[]).map(Number).filter(d=>d>=1&&d<=7))].sort();

const AGUA0={activo:true,horas:3,desde:'09:00',hasta:'21:00'};
function norm(a){
 a=a&&typeof a==='object'?a:{};
 const dist={};
 Object.entries(a.dist&&typeof a.dist==='object'?a.dist:{}).slice(0,10).forEach(([k,v])=>{
  if(!v||typeof v!=='object')return;
  dist[String(k).slice(0,60)]={n:String(v.n||'').slice(0,40).trim(),dias:dias7(v.dias),oculta:!!v.oculta};
 });
 const g=Object.assign({},AGUA0,a.agua&&typeof a.agua==='object'?a.agua:{});
 const agua={activo:g.activo!==false,horas:Math.min(6,Math.max(1,Math.round(Number(g.horas)||3))),desde:HM.test(g.desde)?g.desde:'09:00',hasta:HM.test(g.hasta)?g.hasta:'21:00'};
 if(agua.hasta<=agua.desde){agua.desde='09:00';agua.hasta='21:00'}
 const sup={};
 Object.entries(a.sup&&typeof a.sup==='object'?a.sup:{}).slice(0,20).forEach(([k,v])=>{
  if(!v||typeof v!=='object')return;
  sup[String(k).slice(0,20)]={horas:[...new Set((Array.isArray(v.horas)?v.horas:[]).filter(h=>HM.test(h)))].sort().slice(0,4),dias:dias7(v.dias)};
 });
 const e=a.ent===null||a.ent===undefined||a.ent===''?null:Math.min(7,Math.max(0,Math.round(Number(a.ent))));
 return {dist,agua,sup,ent:Number.isFinite(e)?e:null,sens:a.sens===true};
}
/* Aviso de cada suplemento si Constanza no lo ha cambiado:
   diario a las 21:30; si se toma 1 vez por semana, el domingo a las 10:00; si es opcional, sin aviso. */
function supDef(s){
 if(s&&s.o&&/semana/i.test(s.d||''))return {horas:['10:00'],dias:[7]};
 if(s&&s.o)return {horas:[],dias:[1,2,3,4,5,6,7]};
 return {horas:['21:30'],dias:[1,2,3,4,5,6,7]};
}
const supDe=(aj,s)=>{const c=aj&&aj.sup&&aj.sup[s.id];return c?{horas:c.horas,dias:c.dias.length?c.dias:[1,2,3,4,5,6,7]}:supDef(s)};
function cuandoDias(d){
 if(!d.length||d.length===7)return 'todos los días';
 if(d.join()==='1,2,3,4,5')return 'de lunes a viernes';
 if(d.join()==='6,7')return 'sábado y domingo';
 return (d.length===1?'el ':'los ')+lista(d.map(x=>DIAS[x-1]));
}
function cuandoSup(c){
 if(!c.horas.length)return 'Sin aviso';
 return mayus(cuandoDias(c.dias))+' a las '+lista(c.horas.map(hTxt));
}
const mayus=s=>s?s[0].toUpperCase()+s.slice(1):s;
const aguaTxt=g=>g.activo?`Si pasan ${g.horas} ${g.horas===1?'hora':'horas'} sin registrar agua, entre las ${hTxt(g.desde)} y las ${hTxt(g.hasta)}`:'Sin aviso de agua';

/* Meta de entrenamientos desde los objetivos: «Lograr 3 entrenamientos semanales», «Entrenar 4 veces por semana» */
const ENT_RE=/(\d+)\s*(entrenamientos?|sesiones\s+de\s+entrenamiento|veces[^.]*entren)|entren(ar|amientos?)[^.\d]*(\d+)\s*(veces|d[ií]as|sesiones)/i;
function entDeObjetivos(obj){
 for(const o of obj||[]){const m=String(o).match(ENT_RE);if(m)return {m:Math.min(7,Math.max(1,+(m[1]||m[4]))),o}}
 return null;
}

/* Distribuciones que trae la pauta + lo que Constanza ajustó. Clave = nombre con que viene en la pauta. */
function distribuciones(turnos,com,aj){
 const base=Array.isArray(turnos)&&turnos.length>1?turnos:[{n:'',com}];
 const todas=base.map((t,i)=>{const k=String(t.n||''),a=(aj&&aj.dist&&aj.dist[k])||{};
  return {k,i,n:a.n||k||'Tu pauta',dias:a.dias&&a.dias.length?a.dias:dias7(t.dias),oculta:!!a.oculta,com:t.com||[]}});
 const vis=todas.filter(d=>!d.oculta);
 return vis.length?vis:[todas[0]];
}

/* ===================== Dónde se guardan ===================== */
const SUPA=window.NUT_SUPA&&window.NUT_SUPA.url&&window.NUT_SUPA.anon?window.NUT_SUPA:null;
const DEMO={
 leerSync(pid){let v=null;try{v=JSON.parse(localStorage.getItem('nut-ajustes:'+pid))}catch(_){}if(!v&&window.NUT_DEMO_AJUSTES)v=window.NUT_DEMO_AJUSTES[pid];return norm(v)},
 async leer(pid){return this.leerSync(pid)},
 async guardar(pid,a){localStorage.setItem('nut-ajustes:'+pid,JSON.stringify(norm(a)))}
};
const desdeFila=r=>norm(r?{dist:r.distribuciones,agua:r.agua,sup:r.suplementos,ent:r.entrenamientos,sens:r.sensaciones===true}:null);
const NUBE=SUPA&&(()=>{
 const U=String(SUPA.url).replace(/\/$/,''),K=String(SUPA.anon);
 async function rest(path,{method='GET',body,prefer}={}){
  const t=window.NUT_TOKEN?await window.NUT_TOKEN():null;if(!t)throw new Error('sin sesión');
  const h={apikey:K,Authorization:'Bearer '+t,'content-type':'application/json'};if(prefer)h.Prefer=prefer;
  const r=await fetch(U+'/rest/v1/'+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)});
  const x=await r.text();if(!r.ok){const e=new Error('error '+r.status);e.status=r.status;throw e}return x?JSON.parse(x):null}
 return {
  async leer(pid){const r=await rest('ajustes_paciente?select=*&paciente_id=eq.'+encodeURIComponent(pid));return desdeFila(r&&r[0])},
  async guardar(pid,a){a=norm(a);const fila={paciente_id:pid,distribuciones:a.dist,agua:a.agua,suplementos:a.sup,entrenamientos:a.ent,sensaciones:a.sens,actualizado_at:new Date().toISOString()};
   const ir=b=>rest('ajustes_paciente?on_conflict=paciente_id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:b});
   /* sin el archivo 012 la columna «sensaciones» no existe: se guarda lo demás y se avisa */
   try{await ir(fila)}catch(e){if(e.status!==400)throw e;const{sensaciones,...resto}=fila;await ir(resto);if(a.sens){const x=new Error('falta 012');x.falta012=true;throw x}}}
 };
})();
const BK=()=>NUBE||DEMO;

/* ===================== Estilos ===================== */
const st=document.createElement('style');
st.textContent=`
.aSec{padding:16px 0 4px;border-top:1px solid var(--line);margin-top:14px}
.aSec h3{font-size:19px;display:flex;align-items:center;gap:10px}
.aSec>p{margin:4px 0 0}
.aDist{border:1px solid var(--line);border-radius:16px;padding:12px;margin-top:10px;background:var(--bg)}
.aDist.off{opacity:.6}
.aDist .tp{display:flex;align-items:center;gap:10px}
.aDist input[type=text],.aT{flex:1;min-height:44px;border:2px solid var(--line);border-radius:12px;padding:0 12px;background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.aT{flex:none;width:auto;min-width:112px}
.aDist small{display:block;color:var(--mut);font-size:13px;margin-top:8px}
.aSup{border:1px solid var(--line);border-radius:16px;padding:12px;margin-top:10px;background:var(--bg)}
.aSup .mut{font-size:14px}
.aHs{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}
.aHs span{display:inline-flex;align-items:center;gap:2px;background:var(--acc);color:#fff;border-radius:999px;padding:2px 4px 2px 14px;font-weight:800}
.aHs span button{min-height:36px;width:36px;border-radius:50%;color:#fff;font-size:20px;line-height:1}
.aHs .add{display:flex;gap:6px;align-items:center}
.aHs .add button{min-height:44px;border-radius:12px;padding:0 12px;font-weight:700;background:color-mix(in srgb,var(--acc) 12%,var(--card));color:var(--acc)}
.aRng{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
.aVe{margin-top:10px;padding:10px 12px;border-radius:14px;background:var(--g2);font-size:15px}
`;
document.head.appendChild(st);

/* ===================== Tarjeta en el panel de Constanza =====================
   pac: {id, nombre, dist:[{n,dias}], sup:[{id,n,d,o}], obj:[…]}  */
async function pro(el,pac,toast){
 if(!el||!pac)return;
 let a;try{a=await BK().leer(pac.id)}catch(_){a=norm()}
 let guardado=JSON.stringify(a);
 const base=(pac.dist&&pac.dist.length?pac.dist:[{n:''}]).map(d=>({k:String(d.n||''),dias:dias7(d.dias)}));
 const sups=pac.sup||[];
 const auto=entDeObjetivos(pac.obj);
 const dget=k=>a.dist[k]||{n:'',dias:[],oculta:false};
 const dset=(k,c)=>{a.dist[k]=Object.assign({},dget(k),c)};
 const sget=s=>a.sup[s.id]?{horas:a.sup[s.id].horas.slice(),dias:a.sup[s.id].dias.length?a.sup[s.id].dias.slice():[1,2,3,4,5,6,7]}:supDef(s);
 function form(){
  const vis=base.filter(d=>!dget(d.k).oculta).length;
  const entV=a.ent==null?(auto?auto.m:0):a.ent;
  return `<div class="card" style="margin-top:14px"><h2 style="font-size:22px">Ajustes de su app</h2>
  <p class="mut">Lo que cambies aquí lo ve tu paciente la próxima vez que abra su app.</p>

  <div class="aSec"><h3>Distribución de porciones</h3>
  ${base.length<2?`<p class="mut">Su pauta trae una sola distribución, así que la ve directo, sin elegir.</p>
   <div class="aDist"><label class="fLbl" style="margin-top:0" for="aN0">Nombre que ve tu paciente</label><div class="tp"><input type="text" id="aN0" data-an="${esc(base[0].k)}" maxlength="40" value="${esc(dget(base[0].k).n)}" placeholder="${esc(base[0].k||'Tu pauta')}"></div></div>`
  :`<p class="mut">Su pauta trae ${base.length} distribuciones. ${vis>1?'Tu paciente elige cuál usa cada día.':'Solo deja una visible, así que la ve directo, sin elegir.'} Si marcas días, la app elige sola la del día y tu paciente igual puede cambiarla.</p>
   ${base.map((d,i)=>{const c=dget(d.k),dd=c.dias.length?c.dias:d.dias;return `<div class="aDist${c.oculta?' off':''}">
    <div class="tp"><input type="text" data-an="${esc(d.k)}" maxlength="40" value="${esc(c.n)}" placeholder="${esc(d.k||'Distribución '+(i+1))}" aria-label="Nombre de la distribución ${i+1}">
     <button class="ios${c.oculta?'':' on'}" role="switch" aria-checked="${!c.oculta}" aria-label="Mostrar ${esc(c.n||d.k)}" data-ao="${esc(d.k)}"><span></span></button></div>
    ${c.oculta?'<small>Oculta: tu paciente no la ve.</small>':`<span class="fLbl">Días en que se usa (opcional)</span>
    <div class="fDs">${DC.map((x,j)=>`<button class="${dd.includes(j+1)?'on':''}" data-ad="${esc(d.k)}|${j+1}" aria-label="${DIAS[j]}" aria-pressed="${dd.includes(j+1)}">${x}</button>`).join('')}</div>
    <small>${dd.length?'Se elige sola '+cuandoDias(dd)+'.':'Sin días: tu paciente la elige cuando quiera.'}</small>`}</div>`}).join('')}`}
  </div>

  <div class="aSec"><h3>Recordatorio de agua</h3>
   <div class="sup" style="border-top:0"><div><b>Avisar si no registra agua</b><div class="mut">No avisa si ya cumplió su meta del día.</div></div>
    <button class="ios${a.agua.activo?' on':''}" role="switch" aria-checked="${a.agua.activo}" aria-label="Recordatorio de agua" data-aa="activo"><span></span></button></div>
   ${a.agua.activo?`<span class="fLbl">Después de cuántas horas sin registrar</span>
   <div class="fOps">${[2,3,4,5].map(h=>`<button class="${a.agua.horas===h?'on':''}" data-ah="${h}" aria-pressed="${a.agua.horas===h}">${h} horas</button>`).join('')}</div>
   <span class="fLbl">Solo entre</span>
   <div class="aRng"><input class="aT" type="time" data-at="desde" value="${a.agua.desde}" aria-label="Desde"> y <input class="aT" type="time" data-at="hasta" value="${a.agua.hasta}" aria-label="Hasta"></div>`:''}
   <div class="aVe"><b>Verá:</b> ${esc(aguaTxt(a.agua))}.</div>
  </div>

  <div class="aSec"><h3>Recordatorio de suplementos</h3>
  ${sups.length?sups.map(s=>{const c=sget(s);return `<div class="aSup"><b>${esc(s.n)}</b>${s.o?' <span class="mut">(opcional)</span>':''}<div class="mut">${esc(s.d||'')}</div>
   <div class="aHs">${c.horas.map(h=>`<span>${esc(hTxt(h))}<button data-shx="${esc(s.id)}|${h}" aria-label="Quitar aviso de las ${esc(h)}">×</button></span>`).join('')}
    <div class="add"><input class="aT" type="time" id="aNh-${esc(s.id)}" value="${c.horas.length?'':'21:30'}" aria-label="Nueva hora de aviso para ${esc(s.n)}"><button data-sha="${esc(s.id)}">+ Aviso</button></div></div>
   ${c.horas.length?`<div class="fDs">${DC.map((x,j)=>`<button class="${c.dias.includes(j+1)?'on':''}" data-sd="${esc(s.id)}|${j+1}" aria-label="${DIAS[j]}" aria-pressed="${c.dias.includes(j+1)}">${x}</button>`).join('')}</div>`:''}
   <div class="aVe"><b>Verá:</b> ${esc(cuandoSup(c))}.</div></div>`}).join('')
  :'<p class="mut">Su pauta no trae suplementos.</p>'}
  </div>

  <div class="aSec"><h3>Entrenamientos por semana</h3>
   <p class="mut">Aparece en sus metas de la semana y marca cada día que entrena.${a.ent==null&&auto?' Tomado de su objetivo: «'+esc(auto.o)+'».':''}</p>
   <div class="fStep"><button data-ae="-1" aria-label="Uno menos">−</button><b>${entV}</b><span>${entV===0?'Sin meta de entrenamientos':entV===1?'entrenamiento por semana':'entrenamientos por semana'}</span><button data-ae="1" aria-label="Uno más">+</button></div>
  </div>

  <div class="aSec"><h3>¿Cómo llegó a la comida?</h3>
   <div class="sup" style="border-top:0"><div><b>Anotar hambre, saciedad y emociones</b><div class="mut">Apagado: la paciente no ve nada. Encendido: en cada comida ve la pregunta, y responderla siempre es opcional.</div></div>
    <button class="ios${a.sens?' on':''}" role="switch" aria-checked="${a.sens}" aria-label="Anotar hambre, saciedad y emociones" data-asn="1"><span></span></button></div>
   <div class="aVe"><b>Verá:</b> ${a.sens?'«¿Cómo llegaste a esta comida?» en cada comida de hoy, opcional.':'Nada.'}</div>
  </div>

  <p class="err" id="aErr" role="alert" style="color:var(--bad);font-size:14px;margin:8px 0 0"></p>
  <button class="fGuardar" data-ag="1">Guardar ajustes</button></div>`;
 }
 function leerTextos(){el.querySelectorAll('[data-an]').forEach(i=>dset(i.dataset.an,{n:i.value.trim().slice(0,40)}));
  el.querySelectorAll('[data-at]').forEach(i=>{if(HM.test(i.value))a.agua[i.dataset.at]=i.value})}
 function pintar(){el.innerHTML=form();enlazar()}
 function enlazar(){
  el.querySelectorAll('button').forEach(b=>b.onclick=async()=>{
   leerTextos();
   const d=b.dataset;
   if(d.ao!=null){const c=dget(d.ao);if(!c.oculta&&base.filter(x=>!dget(x.k).oculta).length<2){el.querySelector('#aErr').textContent='Deja al menos una distribución visible.';return}dset(d.ao,{oculta:!c.oculta})}
   else if(d.ad){const [k,n]=[d.ad.slice(0,d.ad.lastIndexOf('|')),+d.ad.slice(d.ad.lastIndexOf('|')+1)];const bd=base.find(x=>x.k===k);let ds=dget(k).dias.length?dget(k).dias.slice():(bd?bd.dias.slice():[]);ds=ds.includes(n)?ds.filter(x=>x!==n):[...ds,n].sort();dset(k,{dias:ds})}
   else if(d.asn){a.sens=!a.sens}
   else if(d.aa){a.agua.activo=!a.agua.activo}
   else if(d.ah){a.agua.horas=+d.ah}
   else if(d.shx){const [id,h]=d.shx.split('|'),s=sups.find(x=>x.id===id),c=sget(s);c.horas=c.horas.filter(x=>x!==h);a.sup[id]=c}
   else if(d.sha){const s=sups.find(x=>x.id===d.sha),c=sget(s),v=el.querySelector('#aNh-'+CSS.escape(d.sha)).value;if(!HM.test(v)){el.querySelector('#aErr').textContent='Escribe una hora válida.';return}if(!c.horas.includes(v))c.horas=[...c.horas,v].sort().slice(0,4);a.sup[s.id]=c}
   else if(d.sd){const [id,n]=d.sd.split('|'),s=sups.find(x=>x.id===id),c=sget(s);c.dias=c.dias.includes(+n)?c.dias.filter(x=>x!==+n):[...c.dias,+n].sort();if(!c.dias.length){el.querySelector('#aErr').textContent='Deja al menos un día, o quita sus horas de aviso.';return}a.sup[id]=c}
   else if(d.ae){const v=a.ent==null?(auto?auto.m:0):a.ent;a.ent=Math.min(7,Math.max(0,v+Number(d.ae)))}
   else if(d.ag){
    const err=el.querySelector('#aErr');
    if(a.agua.hasta<=a.agua.desde){err.textContent='La hora de término del aviso de agua debe ser después de la de inicio.';return}
    b.disabled=true;b.textContent='Guardando…';
    try{await BK().guardar(pac.id,a);guardado=JSON.stringify(norm(a));API.cambio=true;(toast||(()=>{}))('Ajustes guardados para '+pac.nombre);pintar()}
    catch(e){b.disabled=false;b.textContent='Guardar ajustes';err.textContent=e&&e.falta012?'Se guardó todo menos «¿Cómo llegó a la comida?»: falta activarlo en Supabase (archivo 012).':e&&e.status===404?'Falta crear la tabla de ajustes en Supabase (archivo 006).':'No se pudo guardar. Revisa tu conexión e intenta de nuevo.'}
    return;
   }
   pintar();
  });
 }
 pintar();
}

const API={norm,supDef,supDe,cuandoSup,cuandoDias,aguaTxt,entDeObjetivos,distribuciones,desdeFila,pro,
 leerDemo:pid=>DEMO.leerSync(pid),leer:pid=>BK().leer(pid),cambio:false};
window.NUT_AJUSTES=API;
})();
