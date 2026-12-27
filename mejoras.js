/* Mejoras de la auditoría (vista previa, 27 dic 2026):
   3. Aviso de control: en Hoy, desde el día 25 después del último control, una tarjeta para agendar el siguiente.
      En Recordatorios, siempre, la fecha aproximada del próximo control.
   7. Recetas por porciones: en Biblioteca, recetas con lo que cuenta cada una según la tabla de intercambios.
      Por ahora solo en el modo de prueba: Constanza las revisa antes de publicarlas.
   8. Lista de compras: en Pauta, las porciones de la semana por grupo y los alimentos que la paciente elige comprar.
   9. Tu año: en InBody, un resumen del año sin peso (días registrados, pauta completa, músculo y grasa).
   10. Mensajes con Constanza: en Recordatorios para la paciente y en la ficha del panel para Constanza.
       Por ahora solo en el modo de prueba (este teléfono); en la app real necesita una tabla nueva en Supabase.
   Usa window.NUT_APP, que index.html deja listo con la pauta, la tabla de intercambios y el registro. */
(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const fLocal=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const aFecha=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const hoyF=()=>fLocal(new Date());
const sumar=(s,n)=>{const d=aFecha(s);d.setDate(d.getDate()+n);return fLocal(d)};
const difDias=(a,b)=>Math.round((aFecha(a)-aFecha(b))/864e5);
const fLarga=s=>aFecha(s).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});
const fCorta=s=>aFecha(s).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');
const num=(n,d=1)=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:d});
const porT=n=>{const e=Math.floor(n),r=n-e;const f=r>=.74?'¾':r>=.49?'½':r>=.24?'¼':'';return e&&f?e+f:(e?String(e):f||'0')};
const SUPA=window.NUT_SUPA&&window.NUT_SUPA.url&&window.NUT_SUPA.anon?window.NUT_SUPA:null;
const WA='https://wa.me/56959297003';
const CTRL_DIAS=30,CTRL_AVISO=25;

const css=document.createElement('style');
css.textContent=`
.mjCard{background:var(--card);border-radius:24px;padding:18px;margin-top:16px;box-shadow:0 14px 34px -26px rgba(8,58,30,.45)}
.mjCard h3{font-size:20px;display:flex;align-items:center;gap:10px}
.mjCard .mjSub{font-size:14px;color:var(--mut);margin-top:4px}
.mjBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.mjBtns a,.mjBtns button{min-height:44px;border-radius:14px;padding:0 16px;display:inline-flex;align-items:center;font-weight:700;font-size:15px;text-decoration:none}
.mjBtns .pri{background:var(--g);color:#fff}
.mjBtns .sec{background:var(--g2);color:var(--ink)}
.mjCtrl{border:2px solid color-mix(in srgb,var(--acc) 45%,var(--line))}
.mjEt{display:inline-block;font-size:12px;font-weight:700;color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,var(--card));border-radius:999px;padding:3px 10px;margin-bottom:6px}
/* lista de compras */
.mjGr{border-top:1px solid var(--line);padding:12px 0}
.mjGr:first-of-type{border-top:0}
.mjGrH{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:baseline}
.mjGrH b{font-size:16px}
.mjGrH span{justify-self:end;white-space:nowrap;font-size:14px;color:var(--mut);font-variant-numeric:tabular-nums}
.mjChips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.mjChips button{min-height:36px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);font-size:14px;text-align:left}
.mjChips button.on{background:var(--g);border-color:var(--g);color:#fff}
.mjMas{border:0;background:none;color:var(--gt);font-weight:700;font-size:14px;min-height:36px;padding:0;margin-top:4px}
.mjLista{margin-top:10px;display:grid;gap:6px}
.mjIt{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;border-radius:14px;background:var(--bg)}
.mjIt input{width:22px;height:22px;accent-color:var(--g)}
.mjIt .tx{font-size:14px;line-height:1.3}
.mjIt .tx small{display:block;color:var(--mut);font-size:12px}
.mjIt.hecho .tx{text-decoration:line-through;opacity:.6}
.mjStep{display:flex;align-items:center;gap:4px;justify-self:end;white-space:nowrap}
.mjStep button{width:32px;height:32px;border-radius:50%;background:var(--g2);font-size:18px;line-height:1;color:var(--ink)}
.mjStep b{min-width:26px;text-align:center;font-variant-numeric:tabular-nums}
/* recetas */
.mjRec{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.mjRec:first-of-type{border-top:0;margin-top:6px}
.mjRec summary{cursor:pointer;list-style:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;min-height:44px}
.mjRec summary::-webkit-details-marker{display:none}
.mjRec summary b{font-size:16px}
.mjRec summary span{justify-self:end;font-size:13px;color:var(--mut);white-space:nowrap}
.mjCuenta{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.mjCuenta span{font-size:13px;font-weight:700;border-radius:999px;padding:4px 10px;color:#fff}
.mjRec ul,.mjRec ol{margin:6px 0 0;padding-left:20px;font-size:14px;line-height:1.5}
.mjRec h4{font-size:14px;margin-top:8px}
.mjNota{font-size:13px;color:var(--mut);margin-top:10px;padding:8px 10px;border-radius:12px;background:var(--g2)}
/* tu año */
.mjAno{background:linear-gradient(140deg,#3b1d5e,#5b2d8a 55%,#0f6b3e);color:#fff}
.mjAno h3{color:#fff}
.mjAno .mjSub{color:#e8dcf5}
.mjAnoG{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px}
.mjAnoG div{background:rgba(255,255,255,.12);border-radius:16px;padding:12px}
.mjAnoG b{display:block;font-size:26px;font-variant-numeric:tabular-nums}
.mjAnoG span{font-size:13px;color:#efe6fa}
.mjAnoF{margin-top:12px;font-size:14px;color:#efe6fa}
/* mensajes */
.mjChat{display:flex;flex-direction:column;gap:8px;margin-top:12px;max-height:320px;overflow:auto;padding:4px}
.mjMsg{max-width:82%;padding:8px 12px;border-radius:16px;font-size:15px;line-height:1.35}
.mjMsg small{display:block;font-size:11px;opacity:.75;margin-top:2px}
.mjMsg.yo{align-self:flex-end;background:var(--g);color:#fff;border-bottom-right-radius:4px}
.mjMsg.ella{align-self:flex-start;background:var(--g2);color:var(--ink);border-bottom-left-radius:4px}
.mjEnv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-top:10px}
.mjEnv textarea{min-height:44px;max-height:120px;border:1px solid var(--line);border-radius:14px;padding:10px;background:var(--bg);color:var(--ink);font:inherit;font-size:15px;resize:vertical}
.mjEnv button{min-height:44px;border-radius:14px;padding:0 16px;background:var(--g);color:#fff;font-weight:700}
`;
document.head.appendChild(css);

const A=()=>window.NUT_APP;
function caja(id,donde,antes){
 let el=document.getElementById(id);if(el)return el;
 const sec=document.getElementById(donde);if(!sec)return null;
 el=document.createElement('div');el.id=id;
 const ref=antes?sec.querySelector(antes):null;
 if(ref)ref.before(el);else sec.appendChild(el);
 return el;
}
const grupo=g=>(A().GR.find(x=>x.id===g)||{n:g,c:'#888'});

/* ===== 3. Aviso de control ===== */
function ultimoControl(){
 const ev=(A().evals||[]).map(e=>e&&e.f).filter(f=>/^\d{4}-\d\d-\d\d$/.test(f||'')).sort();
 return ev[ev.length-1]||null;
}
function pintarControl(){
 const ult=ultimoControl(),h=hoyF();
 const el=caja('mjControl','v-hoy','.card');if(!el)return;
 const ok=A().load('nut-ctrl-ok',null);
 if(!ult){el.innerHTML='';return}
 const d=difDias(h,ult),prox=sumar(ult,CTRL_DIAS);
 const agendado=ok&&ok.ult===ult;
 if((d<CTRL_AVISO||agendado)&&!VER_CTRL){el.innerHTML='';}
 else el.innerHTML=`<div class="mjCard mjCtrl"><span class="mjEt">Tu control mensual</span>
  <h3>Te toca agendar tu próximo control</h3>
  <p class="mjSub">Tu último control fue el ${esc(fLarga(ult))}, hace ${d} días. Los controles son cada mes, así que lo ideal es tenerlo cerca del ${esc(fCorta(prox))}.</p>
  <div class="mjBtns"><a class="pri" href="${WA}?text=${encodeURIComponent('Hola Constanza, quiero agendar mi próximo control.')}" target="_blank" rel="noopener">Agendar por WhatsApp</a><button class="sec" type="button" data-mjctrl="1">Ya lo agendé</button></div></div>`;
 const r=caja('mjControlRec','v-rec');
 if(r)r.innerHTML=`<div class="mjCard"><h3>Tu próximo control</h3><p class="mjSub">${agendado?'Ya marcaste que lo agendaste. ':''}Tu último control fue el ${esc(fLarga(ult))}. El próximo te toca cerca del <b>${esc(fLarga(prox))}</b>${d>=CTRL_AVISO?'':`; desde el ${esc(fCorta(sumar(ult,CTRL_AVISO)))} te lo recordamos en Hoy`}.</p>${!SUPA&&d<CTRL_AVISO?'<div class="mjBtns"><button class="sec" type="button" data-mjver="1">Ver cómo se ve el aviso en Hoy</button></div>':''}</div>`;
}

/* ===== 8. Lista de compras ===== */
function equivDe(g){const e=(A().EQ||[]).find(x=>x.g===g);if(!e)return [];return e.l?e.l.slice():(e.s||[]).flatMap(x=>x[1])}
const nombreDe=s=>String(s).split(':')[0].trim();
const porcionDe=s=>{const i=String(s).indexOf(':');return i<0?'':String(s).slice(i+1).trim()};
let VER_TODO={},VER_CTRL=false;
function pintarCompras(){
 const P=A().PERF,gr=P.gr||{};
 const el=caja('mjCompras','v-plan');if(!el)return;
 const L=A().load('nut-compras',{items:{}});
 const grupos=A().GR.filter(g=>(gr[g.id]||0)>0&&g.id!=='vl');
 const lista=Object.entries(L.items||{});
 el.innerHTML=`<div class="mjCard"><h3>Lista de compras de la semana</h3>
  <p class="mjSub">Son tus porciones de 7 días. Toca los alimentos que quieres comprar y reparte las porciones entre ellos.</p>
  ${grupos.map(g=>{const sem=(gr[g.id]||0)*7,eq=equivDe(g.id),todo=VER_TODO[g.id],vis=todo?eq:eq.slice(0,6);
   const asign=lista.filter(([k,v])=>v.g===g.id).reduce((a,[k,v])=>a+v.n,0);
   return `<div class="mjGr"><div class="mjGrH"><b style="color:${g.c}">${esc(g.n)}</b><span>${asign?asign+' de ':''}${porT(sem)} porciones</span></div>
   <div class="mjChips">${vis.map(s=>{const k=g.id+'|'+nombreDe(s);return `<button type="button" class="${L.items[k]?'on':''}" data-mjc="${esc(k)}" data-mjp="${esc(porcionDe(s))}" aria-pressed="${!!L.items[k]}">${esc(nombreDe(s))}</button>`}).join('')}</div>
   ${eq.length>6?`<button type="button" class="mjMas" data-mjmas="${g.id}">${todo?'Ver menos':'Ver '+(eq.length-6)+' más'}</button>`:''}</div>`}).join('')}
  <p class="mjSub" style="margin-top:6px">Las verduras de libre consumo no tienen límite: compra las que te gusten.</p>
  ${lista.length?`<h3 style="font-size:18px;margin-top:16px">Tu lista</h3><div class="mjLista">${lista.map(([k,v])=>`<div class="mjIt${v.ok?' hecho':''}"><input type="checkbox" ${v.ok?'checked':''} data-mjok="${esc(k)}" aria-label="Comprado: ${esc(v.n+' porciones de '+k.split('|')[1])}">
   <span class="tx">${esc(k.split('|')[1])}<small>${esc(grupo(v.g).n)} · 1 porción = ${esc(v.p||'ver tabla')}</small></span>
   <span class="mjStep"><button type="button" data-mjn="${esc(k)}|-1" aria-label="Una porción menos">−</button><b>${v.n}</b><button type="button" data-mjn="${esc(k)}|1" aria-label="Una porción más">+</button></span></div>`).join('')}</div>
   <div class="mjBtns"><button class="pri" type="button" data-mjcomp="1">Compartir lista</button><button class="sec" type="button" data-mjborr="1">Empezar de nuevo</button></div>`:''}
 </div>`;
}
function repartir(L,g){
 const P=A().PERF,sem=Math.round(((P.gr||{})[g]||0)*7),ks=Object.keys(L.items).filter(k=>L.items[k].g===g);
 if(!ks.length)return;const base=Math.floor(sem/ks.length);let resto=sem-base*ks.length;
 ks.forEach(k=>{L.items[k].n=Math.max(1,base+(resto>0?1:0));if(resto>0)resto--});
}
function textoLista(L){
 const porG={};Object.entries(L.items).forEach(([k,v])=>{(porG[v.g]=porG[v.g]||[]).push(`- ${k.split('|')[1]}: ${v.n} ${v.n===1?'porción':'porciones'} (1 porción = ${v.p})`)});
 return 'Mi lista de compras de la semana\n\n'+Object.entries(porG).map(([g,a])=>grupo(g).n+'\n'+a.join('\n')).join('\n\n');
}

/* ===== 7. Recetas por porciones ===== */
const RECETAS=[
 {n:'Huevos revueltos con tomate y marraqueta',t:'Desayuno · 10 min',c:{cer:1,car:2,vg:1,ace:.5},
  i:['2 huevos','½ marraqueta','1 tomate','2 cdtas. de aceite de oliva'],
  p:['Corta el tomate en cubos y saltéalo 2 minutos con el aceite.','Agrega los huevos batidos y revuelve a fuego bajo hasta que cuajen.','Sirve con la marraqueta tostada.']},
 {n:'Bowl de quínoa con pollo y brócoli',t:'Almuerzo · 25 min',c:{cer:1,car:2,vg:1,vl:1,rg:.5},
  i:['¾ taza de quínoa cocida','100 g de pechuga de pollo','1 taza de brócoli cocido','1 taza de lechuga','3 cdas. de palta','Limón, sal y pimienta'],
  p:['Cocina la pechuga a la plancha y córtala en tiras.','Arma el bowl con la quínoa, el brócoli y la lechuga.','Agrega el pollo y la palta, y aliña con limón.']},
 {n:'Yogurt con avena, frutillas y almendras',t:'Colación · 5 min',c:{lac:1,cer:1,fru:1,rg:.5},
  i:['1 yogurt descremado','½ taza de avena','1 taza de frutillas','13 almendras'],
  p:['Pon el yogurt en un pote y agrega la avena.','Corona con las frutillas picadas y las almendras.']},
 {n:'Lentejas con arroz y ensalada',t:'Almuerzo · 40 min',c:{car:1,cer:1,vl:1,ace:.5},
  i:['¾ taza de lentejas cocidas','¾ taza de arroz cocido','1 taza de lechuga y pepino','2 cdtas. de aceite de oliva'],
  p:['Calienta las lentejas con un sofrito de cebolla y comino.','Sirve con el arroz.','Acompaña con la ensalada aliñada con el aceite.']},
 {n:'Wrap de atún',t:'Cena · 10 min',c:{cer:1,car:2,vg:1,vl:1},
  i:['1 tortilla L-XL','1 tarro pequeño de atún en agua','1 tomate','1 taza de lechuga','Limón y orégano'],
  p:['Mezcla el atún con limón y orégano.','Rellena la tortilla con la lechuga, el tomate y el atún.','Enrolla y, si quieres, dórala 1 minuto en sartén.']}
];
function pintarRecetas(){
 const el=caja('mjRecetas','v-bib');if(!el)return;
 if(SUPA){el.innerHTML='';return} /* en la app real, solo cuando Constanza las revise */
 el.innerHTML=`<div class="mjCard"><h3>Recetas por porciones</h3>
  <p class="mjSub">Cada receta dice cuántas porciones de tu pauta usa, para que la calces en la comida que corresponde.</p>
  ${RECETAS.map(r=>`<details class="mjRec"><summary><b>${esc(r.n)}</b><span>${esc(r.t)}</span></summary>
   <div class="mjCuenta">${Object.entries(r.c).map(([g,n])=>`<span style="background:${grupo(g).c}">${esc(grupo(g).n)}: ${porT(n)}</span>`).join('')}</div>
   <h4>Ingredientes</h4><ul>${r.i.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <h4>Preparación</h4><ol>${r.p.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details>`).join('')}
  <p class="mjNota">Recetas de ejemplo de la vista previa, armadas con tu tabla de intercambios. Constanza las revisa antes de publicarlas.</p></div>`;
}

/* ===== 9. Tu año ===== */
function pintarAno(){
 const el=caja('mjAno','v-prog');if(!el)return;
 const y=String(new Date().getFullYear()),h=A().hist||{};
 const dias=Object.entries(h).filter(([f,v])=>f.startsWith(y)&&v>0),comp=dias.filter(([f,v])=>v>=100).length;
 const ev=(A().evals||[]).filter(e=>e&&String(e.f).startsWith(y)).sort((a,b)=>a.f<b.f?-1:1);
 const pri=ev[0],ult=ev[ev.length-1];
 const dm=pri&&ult&&pri!==ult&&pri.mme!=null&&ult.mme!=null?ult.mme-pri.mme:null;
 const dg=pri&&ult&&pri!==ult&&pri.mg!=null&&ult.mg!=null?ult.mg-pri.mg:null;
 const sg=n=>(n>0?'+':n<0?'−':'')+num(Math.abs(n));
 el.innerHTML=`<div class="mjCard mjAno"><h3>Tu ${y}</h3><p class="mjSub">Hábitos, no solo kilos. Esto es lo que construiste este año.</p>
  <div class="mjAnoG">
   <div><b>${dias.length}</b><span>días registrados</span></div>
   <div><b>${comp}</b><span>días con tu pauta completa</span></div>
   <div><b>${ev.length}</b><span>${ev.length===1?'control con InBody':'controles con InBody'}</span></div>
   <div><b>${dm!=null?sg(dm)+' kg':'–'}</b><span>masa muscular${dm!=null?' desde '+esc(fCorta(pri.f)):''}</span></div>
  </div>
  ${dg!=null?`<p class="mjAnoF">Masa grasa: ${sg(dg)} kg entre tu primer y tu último control del año.</p>`:''}</div>`;
}

/* ===== 10. Mensajes (solo prueba) ===== */
const MK=pid=>'nut-msgs:'+pid;
const leerMsgs=pid=>{try{return JSON.parse(localStorage.getItem(MK(pid)))||[]}catch(_){return []}};
const guardarMsgs=(pid,a)=>{try{localStorage.setItem(MK(pid),JSON.stringify(a.slice(-200)))}catch(_){}};
const hora=t=>{const d=new Date(t);return fCorta(fLocal(d))+' · '+p2(d.getHours())+':'+p2(d.getMinutes())};
function chatHtml(a,yo){return a.length?a.map(m=>`<div class="mjMsg ${m.de===yo?'yo':'ella'}">${esc(m.t)}<small>${m.de==='pro'?'Constanza':'Paciente'} · ${esc(hora(m.at))}</small></div>`).join(''):'<p class="mjSub">Todavía no hay mensajes.</p>'}
function pintarMensajes(){
 const el=caja('mjMsgs','v-rec');if(!el)return;
 if(SUPA){el.innerHTML='';return}
 const pid=A().PID,a=leerMsgs(pid);
 el.innerHTML=`<div class="mjCard"><h3>Mensajes con Constanza</h3>
  <p class="mjSub">Para dudas de tu pauta. Constanza responde en su horario de consulta; si es urgente, escríbele por WhatsApp.</p>
  <div class="mjChat" id="mjChatP">${chatHtml(a,'pac')}</div>
  <div class="mjEnv"><textarea id="mjTxtP" maxlength="500" placeholder="Escribe tu mensaje" aria-label="Mensaje para Constanza"></textarea><button type="button" data-mjenv="pac">Enviar</button></div></div>`;
 const c=el.querySelector('#mjChatP');c.scrollTop=c.scrollHeight;
}
function pro(el,pac){
 if(!el||!pac)return;
 if(SUPA){el.innerHTML='';return}
 const a=leerMsgs(pac.id);
 el.innerHTML=`<div class="card" style="margin-top:14px"><h3 style="font-size:20px">Mensajes</h3>
  <p class="mut">Lo que te escribe desde «Recordatorios» de su app. En la vista previa queda solo en este teléfono.</p>
  <div class="mjChat" id="mjChatC">${chatHtml(a,'pro')}</div>
  <div class="mjEnv"><textarea id="mjTxtC" maxlength="500" placeholder="Responder a ${esc(pac.nombre)}" aria-label="Respuesta"></textarea><button type="button" data-mjenv="pro" data-mjpid="${esc(pac.id)}">Enviar</button></div></div>`;
 const c=el.querySelector('#mjChatC');c.scrollTop=c.scrollHeight;
}

/* ===== eventos ===== */
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-mjver],[data-mjctrl],[data-mjc],[data-mjmas],[data-mjn],[data-mjcomp],[data-mjborr],[data-mjenv]');if(!b||!A())return;
 const d=b.dataset;
 if(d.mjver){VER_CTRL=true;pintarControl();const n=document.querySelector('nav button[data-v="hoy"]');if(n)n.click();return}
 if(d.mjctrl){VER_CTRL=false;A().save('nut-ctrl-ok',{ult:ultimoControl(),at:new Date().toISOString()});pintarControl();return}
 if(d.mjenv){
  const esPro=d.mjenv==='pro',pid=esPro?d.mjpid:A().PID,ta=document.getElementById(esPro?'mjTxtC':'mjTxtP'),t=(ta&&ta.value||'').trim();if(!t)return;
  const a=leerMsgs(pid);a.push({de:esPro?'pro':'pac',t:t.slice(0,500),at:new Date().toISOString()});guardarMsgs(pid,a);ta.value='';
  if(esPro){const c=document.getElementById('mjChatC');c.innerHTML=chatHtml(a,'pro');c.scrollTop=c.scrollHeight}else pintarMensajes();
  return;
 }
 const L=A().load('nut-compras',{items:{}});L.items=L.items||{};
 if(d.mjmas){VER_TODO[d.mjmas]=!VER_TODO[d.mjmas];pintarCompras();return}
 if(d.mjc){const k=d.mjc,g=k.split('|')[0];if(L.items[k])delete L.items[k];else L.items[k]={g,n:1,p:d.mjp||'',ok:false};repartir(L,g)}
 else if(d.mjn){const i=d.mjn.lastIndexOf('|'),k=d.mjn.slice(0,i),s=+d.mjn.slice(i+1);if(L.items[k])L.items[k].n=Math.max(1,Math.min(99,L.items[k].n+s))}
 else if(d.mjborr){L.items={}}
 else if(d.mjcomp){const t=textoLista(L);try{if(navigator.share){await navigator.share({title:'Mi lista de compras',text:t});return}await navigator.clipboard.writeText(t);b.textContent='Lista copiada'}catch(_){}return}
 A().save('nut-compras',L);pintarCompras();
});
document.addEventListener('change',e=>{const c=e.target.closest('input[data-mjok]');if(!c||!A())return;const L=A().load('nut-compras',{items:{}});if(L.items&&L.items[c.dataset.mjok]){L.items[c.dataset.mjok].ok=c.checked;A().save('nut-compras',L);pintarCompras()}});

let unaVez=false;
function pintar(){
 if(!A())return;
 try{pintarControl()}catch(_){}
 try{pintarAno()}catch(_){}
 if(!unaVez){unaVez=true;try{pintarCompras()}catch(_){}try{pintarRecetas()}catch(_){}try{pintarMensajes()}catch(_){}}
}
window.NUT_MEJORAS={pintar,pro};
})();
