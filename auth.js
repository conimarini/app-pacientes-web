/* Inicio de sesión, consentimiento y "Mi cuenta".
   Si config.js no tiene los datos de Supabase, la app abre en modo de prueba (perfiles ficticios). */
(()=>{
const C=window.NUT_SUPA||{};
const URL_=String(C.url||'').replace(/\/$/,''),ANON=String(C.anon||'');
const VERSION='v3';   /* v2: agrega las fotos de comidas · v3: nombre PautApp, contacto, domicilio y plazo de 2 años */
const WA='https://wa.me/56959297003';
if(!URL_||!ANON){window.NUT_INICIAR();return}

const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},
 set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}},
 del:k=>{try{localStorage.removeItem(k)}catch(_){}}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=LS.get('nut-sesion');

/* ---------- conexión con Supabase ---------- */
class ErrRed extends Error{}
async function pedir(path,{method='GET',body,auth=true,headers={}}={}){
 const h={apikey:ANON,'content-type':'application/json',...headers};
 h.Authorization=headers.Authorization||('Bearer '+(auth?await token():ANON));
 let r;
 try{r=await fetch(URL_+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)})}
 catch(e){throw new ErrRed('sin conexión')}
 const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(_){d=t}
 if(!r.ok){const e=new Error((d&&(d.msg||d.message||d.error_description||d.error))||('error '+r.status));e.status=r.status;e.data=d;throw e}
 return d;
}
function guardarSesion(d){
 S={access_token:d.access_token,refresh_token:d.refresh_token,expires_at:d.expires_at||Math.floor(Date.now()/1000)+(d.expires_in||3600),user:{id:d.user.id,email:d.user.email}};
 LS.set('nut-sesion',S);
}
let renovando=null;
async function token(){
 if(!S)throw new Error('sin sesión');
 if(S.expires_at-60>Date.now()/1000)return S.access_token;
 if(!renovando)renovando=(async()=>{
  try{const d=await pedir('/auth/v1/token?grant_type=refresh_token',{method:'POST',auth:false,body:{refresh_token:S.refresh_token}});guardarSesion(d)}
  catch(e){if(!(e instanceof ErrRed)){LS.del('nut-sesion');S=null}throw e}
  finally{renovando=null}
 })();
 await renovando;return S.access_token;
}
window.NUT_TOKEN=async()=>{try{return await token()}catch(_){return null}};
window.NUT_UID=()=>S&&S.user&&S.user.id;

/* ---------- pantallas ---------- */
const st=document.createElement('style');
st.textContent=`#auth{position:fixed;inset:0;z-index:50;background:var(--bg);overflow:auto;padding:calc(24px + env(safe-area-inset-top,0px)) 18px 40px}
#auth .box{max-width:460px;margin:0 auto}
#auth .marca{display:flex;align-items:center;gap:10px;font-weight:800;color:var(--gt);margin-bottom:6px}
#auth h2{font-size:24px;margin:14px 0 6px}
#auth label{display:block;font-weight:600;font-size:14px;margin-top:14px}
#auth input[type=email],#auth input[type=password]{width:100%;box-sizing:border-box;font:inherit;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);margin-top:6px}
#auth .btn,#auth .btn2{min-height:48px;font:inherit;cursor:pointer}
#auth .btn{border:0;font-weight:800}
#auth .btn2{width:100%;margin-top:10px;background:transparent;color:var(--ink)}
#auth .err{color:var(--bad);font-size:14px;margin-top:10px;min-height:1em}
#auth .legal{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:4px 16px;margin-top:12px;font-size:14px;max-height:46vh;overflow:auto}
#auth .legal h4{margin:14px 0 4px;font-size:15px}
#auth .legal p,#auth .legal li{margin:4px 0}
#auth .chk{display:flex;gap:10px;align-items:flex-start;font-weight:600;margin-top:14px}
#auth .chk input{width:22px;height:22px;margin-top:2px;flex:none}
#auth a{color:var(--gt)}
.cta{display:block;width:100%;text-align:left;border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-top:10px;background:var(--bg);color:var(--ink);font:inherit;cursor:pointer}
.cta small{display:block;color:var(--mut);font-size:13px}
.cta.peligro{color:var(--bad)}`;
document.head.appendChild(st);
const A=document.createElement('div');A.id='auth';A.setAttribute('role','dialog');A.setAttribute('aria-modal','true');document.body.appendChild(A);
const marca=`<div class="marca"><picture><source srcset="icons/logo-pautapp-oscuro.png" media="(prefers-color-scheme: dark)"><img src="icons/logo-pautapp-claro.png" width="36" height="36" alt="" style="display:block"></picture><span>PautApp · Constanza Marini</span></div>`;
const pantalla=h=>{A.hidden=false;A.innerHTML=`<div class="box">${marca}${h}</div>`;A.scrollTop=0};
const q=s=>A.querySelector(s);
const ocupado=(b,t)=>{b.disabled=!!t;if(t){b.dataset.t=b.textContent;b.textContent=t}else if(b.dataset.t)b.textContent=b.dataset.t};

function pantallaLogin(msg){
 pantalla(`<h2>Entra a tu app</h2><p class="mut">Usa el correo y la clave que te dio Constanza.</p>
 <form id="fLogin" novalidate><label for="aMail">Correo</label><input id="aMail" type="email" autocomplete="username" required>
 <label for="aPass">Clave</label><input id="aPass" type="password" autocomplete="current-password" required>
 <button class="btn" type="submit">Entrar</button><p class="err" id="aErr" role="alert">${esc(msg||'')}</p></form>
 <p class="note">¿Olvidaste tu clave? <a href="${WA}" target="_blank" rel="noopener">Escríbele a Constanza</a> y te da una nueva.</p>
 <p class="note"><a href="privacidad.html" target="_blank" rel="noopener">Cómo cuidamos tus datos</a></p>`);
 q('#fLogin').onsubmit=async e=>{e.preventDefault();const b=q('#fLogin .btn'),m=q('#aMail').value.trim(),p=q('#aPass').value;
  if(!m||!p){q('#aErr').textContent='Escribe tu correo y tu clave.';return}
  ocupado(b,'Entrando…');q('#aErr').textContent='';
  try{const d=await pedir('/auth/v1/token?grant_type=password',{method:'POST',auth:false,body:{email:m,password:p}});guardarSesion(d);flujo()}
  catch(err){ocupado(b);q('#aErr').textContent=err instanceof ErrRed?'No hay conexión. Revisa tu internet e intenta de nuevo.':(err.status===400?'El correo o la clave no coinciden.':'No pudimos entrar. Intenta de nuevo en un momento.')}};
}

function pantallaClave(primera,porEnlace){
 pantalla(`<h2>${primera?'Crea tu clave':'Cambia tu clave'}</h2><p class="mut">${porEnlace?'Elige una clave que solo sepas tú. Con ella y tu correo entrarás a la app desde ahora.':primera?'Reemplaza la clave temporal que te dio Constanza por una que solo sepas tú.':'Elige una clave nueva.'} Usa al menos 10 caracteres.</p>
 <form id="fClave" novalidate><label for="aN1">Clave nueva</label><input id="aN1" type="password" autocomplete="new-password" minlength="10" required>
 <label for="aN2">Repite la clave</label><input id="aN2" type="password" autocomplete="new-password" minlength="10" required>
 <button class="btn" type="submit">Guardar clave</button>${primera?'':'<button class="btn2" type="button" id="aVolver">Volver</button>'}<p class="err" id="aErr" role="alert"></p></form>`);
 if(!primera)q('#aVolver').onclick=()=>{A.hidden=true};
 q('#fClave').onsubmit=async e=>{e.preventDefault();const b=q('#fClave .btn'),p1=q('#aN1').value,p2=q('#aN2').value;
  if(p1.length<10){q('#aErr').textContent='La clave necesita al menos 10 caracteres.';return}
  if(p1!==p2){q('#aErr').textContent='Las dos claves no son iguales.';return}
  ocupado(b,'Guardando…');
  try{await pedir('/auth/v1/user',{method:'PUT',body:{password:p1}});await pedir('/rest/v1/rpc/clave_cambiada',{method:'POST',body:{}});
   if(primera)flujo();else{A.hidden=true;aviso('Clave cambiada')}}
  catch(err){ocupado(b);q('#aErr').textContent=err instanceof ErrRed?'No hay conexión. Intenta de nuevo.':(err.status===422?'Esa clave no sirve: prueba con una más larga o distinta a la anterior.':'No pudimos guardar la clave. Intenta de nuevo.')}};
}

const TEXTO_CONSENTIMIENTO=`
<h4>Quién cuida tus datos</h4><p>Constanza Marini, nutricionista (Nutrición Metabólica), RUT 19323635-9, es la responsable de tus datos personales en PautApp. Contacto: constanzamarinic@gmail.com o WhatsApp +56 9 5929 7003.</p>
<h4>Qué datos usamos</h4><p>Tu nombre y correo; tu pauta alimentaria, objetivos y suplementos indicados; tus mediciones de composición corporal; lo que registras en la app (comidas, agua, metas y horarios de tus avisos); y, solo si Constanza te las activa, las fotos de tus comidas que decidas enviarle. Además, Constanza guarda tu ficha de atención: tu anamnesis (antecedentes de salud, medicamentos, alergias, hábitos y alimentación habitual), los exámenes de laboratorio que le entregues y sus notas de cada consulta. La ficha la ve solo ella y no aparece en tu app. Las fotos de tus comidas las ven solo tú y Constanza; la app les quita los datos ocultos del archivo, como la ubicación. Varios de estos son datos de salud, que la ley considera datos sensibles.</p>
<h4>Para qué</h4><p>Solo para tu atención nutricional: mostrarte tu pauta, enviarte los recordatorios que tú actives y que Constanza revise tu avance. No los vendemos, no los usamos para publicidad y no los compartimos con nadie más, salvo los proveedores que hacen funcionar la app.</p>
<h4>Dónde se guardan</h4><p>En Supabase, un servicio de base de datos con servidores en Virginia, Estados Unidos, protegido con tu cuenta y conexión cifrada. Si activas los avisos, el texto del recordatorio pasa cifrado por el servicio de notificaciones de tu teléfono (Apple, Google o Mozilla). Ambos casos son transferencias de datos fuera de Chile.</p>
<h4>Por cuánto tiempo</h4><p>Mientras seas paciente y hasta 2 años después de tu último control. Luego se eliminan. Las fotos de tus comidas se borran solas antes: a los 60 días de enviadas.</p>
<h4>Tus derechos</h4><p>Puedes pedir acceso a tus datos, corregirlos, eliminarlos, oponerte a su uso, recibirlos en un archivo (portabilidad) o pedir que se bloqueen por un tiempo. Puedes retirar este consentimiento cuando quieras desde «Mi cuenta», sin que afecte lo hecho antes. Para ver o corregir tu ficha de atención, pídeselo a Constanza. Si no te respondemos bien, puedes reclamar ante la Agencia de Protección de Datos Personales.</p>
<h4>Seguridad</h4><p>Cada persona entra con su propia clave y solo ve su información. Solo Constanza puede ver la de sus pacientes. Si ocurre un incidente que afecte tus datos, te avisaremos.</p>
<h4>Es voluntario</h4><p>Usar la app es voluntario. Si no aceptas, tu atención con Constanza sigue igual, sin la app.</p>`;
window.NUT_CONSENTIMIENTO=TEXTO_CONSENTIMIENTO;

function pantallaConsentimiento(){
 return new Promise(ok=>{
 pantalla(`<h2>Antes de entrar</h2><p class="mut">Lee cómo usamos tus datos. Puedes ver este texto cuando quieras en «Mi cuenta».</p>
 <div class="legal" tabindex="0">${TEXTO_CONSENTIMIENTO}</div>
 <label class="chk"><input type="checkbox" id="aAcepto"><span>Leí y acepto que Constanza Marini use mis datos de salud para mi atención nutricional, como se explica arriba.</span></label>
 <button class="btn" type="button" id="aSi" disabled>Aceptar y entrar</button><button class="btn2" type="button" id="aNo">No acepto</button>
 <p class="err" id="aErr" role="alert"></p><p class="note">Versión ${VERSION} · <a href="privacidad.html" target="_blank" rel="noopener">Política de privacidad completa</a></p>`);
 q('#aAcepto').onchange=e=>{q('#aSi').disabled=!e.target.checked};
 q('#aNo').onclick=()=>salir('Sin tu aceptación no podemos abrir la app. Tu atención con Constanza sigue igual.');
 q('#aSi').onclick=async()=>{const b=q('#aSi');ocupado(b,'Guardando…');
  try{await pedir('/rest/v1/consentimientos',{method:'POST',body:{user_id:S.user.id,version:VERSION,navegador:navigator.userAgent.slice(0,300)},headers:{Prefer:'return=minimal'}});ok()}
  catch(err){ocupado(b);b.disabled=!q('#aAcepto').checked;q('#aErr').textContent=err instanceof ErrRed?'No hay conexión. Intenta de nuevo.':'No pudimos guardar tu aceptación. Intenta de nuevo.'}};
 });
}

/* Cuenta solo de profesional (sin pauta propia): va directo al panel */
function pantallaPro(){
 pantalla(`<h2>Hola, Constanza</h2><p class="mut">Tu cuenta es de profesional. Desde el panel activas las fotos de comidas de tus pacientes y revisas lo que te envían.</p>
 <button class="btn" type="button" id="aPanel">Abrir panel</button><button class="btn2" type="button" id="aInv">Invitar paciente</button><button class="btn2" type="button" id="aSalir">Cerrar sesión</button>`);
 q('#aPanel').onclick=()=>{A.hidden=true;window.NUT_PANEL_CERRADO=pantallaPro;window.NUT_FOTOS&&window.NUT_FOTOS.panel()};
 q('#aInv').onclick=()=>pantallaInvitar(pantallaPro);
 q('#aSalir').onclick=()=>salir();
}

/* Invitar paciente: crea su cuenta y entrega un enlace de un solo uso para mandarlo por WhatsApp.
   La paciente elige su clave al abrirlo; nadie más la ve. */
function pantallaInvitar(volver){
 const atras=volver||(()=>{A.hidden=true});
 pantalla(`<h2>Invitar paciente</h2><p class="mut">Se crea su cuenta y te doy un enlace para mandárselo por WhatsApp. Al abrirlo, tu paciente elige su propia clave. El enlace sirve una sola vez y vence en 1 hora.</p>
 <form id="fInv" novalidate><label for="iNom">Nombre</label><input id="iNom" type="text" autocomplete="off" maxlength="80" required style="width:100%;box-sizing:border-box;font:inherit;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);margin-top:6px">
 <label for="iMail">Correo</label><input id="iMail" type="email" autocomplete="off" required>
 <button class="btn" type="submit">Crear enlace</button><button class="btn2" type="button" id="aVolver">Volver</button><p class="err" id="aErr" role="alert"></p></form><div id="iRes"></div>`);
 q('#aVolver').onclick=atras;
 q('#fInv').onsubmit=async e=>{e.preventDefault();const b=q('#fInv .btn'),nombre=q('#iNom').value.trim(),email=q('#iMail').value.trim();
  if(!nombre||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){q('#aErr').textContent='Escribe su nombre y un correo válido.';return}
  ocupado(b,'Creando…');q('#aErr').textContent='';
  try{const d=await pedir('/functions/v1/invitar',{method:'POST',body:{nombre,email}});ocupado(b);
   const nom1=nombre.split(' ')[0];
   const msg=`Hola ${nom1}! Te dejo el acceso a la app de tu pauta. Ábrelo desde tu celular y elige tu clave (sirve una vez y dura 1 hora): ${d.link}`;
   q('#iRes').innerHTML=`<div class="legal" style="max-height:none;margin-top:14px"><p><b>${esc(d.nueva?'Cuenta creada.':'Esta cuenta ya existía: el enlace le sirve para elegir una clave nueva.')}</b></p><p style="word-break:break-all">${esc(d.link)}</p></div>
   <button class="btn" type="button" id="iWa">Mandar por WhatsApp</button><button class="btn2" type="button" id="iCop">Copiar enlace</button>`;
   q('#iWa').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener');
   q('#iCop').onclick=async()=>{try{await navigator.clipboard.writeText(d.link);aviso('Enlace copiado')}catch(_){aviso('Mantén presionado el enlace para copiarlo')}};
  }catch(err){ocupado(b);q('#aErr').textContent=err instanceof ErrRed?'No hay conexión. Intenta de nuevo.':(err.data&&err.data.error)||'No se pudo crear el enlace. Intenta de nuevo.'}};
}

/* Enlace de invitación o de clave nueva (?invitacion=...): abre la sesión y pide elegir la clave */
async function entrada(){
 let u;try{u=new URL(location.href)}catch(_){flujo();return}
 /* Enlace del correo de Supabase (invitación o clave nueva): la sesión viene después del # */
 const hp=new URLSearchParams((u.hash||'').replace(/^#/,''));
 if(hp.get('access_token')&&['invite','recovery','magiclink','signup'].includes(hp.get('type'))){
  try{history.replaceState(null,'',u.pathname+(u.search||''))}catch(_){}
  pantalla('<h2>Abriendo tu acceso…</h2>');
  try{const at=hp.get('access_token');
   const usr=await pedir('/auth/v1/user',{auth:false,headers:{Authorization:'Bearer '+at}});
   guardarSesion({access_token:at,refresh_token:hp.get('refresh_token'),expires_in:+hp.get('expires_in')||3600,expires_at:+hp.get('expires_at')||undefined,user:usr});
   pantallaClave(true,true)}
  catch(e){pantallaLogin('Este enlace ya se usó o venció. Si ya elegiste tu clave, entra con ella. Si no, pídele un enlace nuevo a Constanza.')}
  return}
 if(hp.get('error_description')){try{history.replaceState(null,'',u.pathname+(u.search||''))}catch(_){}pantallaLogin('Este enlace ya se usó o venció. Si ya elegiste tu clave, entra con ella. Si no, pídele un enlace nuevo a Constanza.');return}
 const th=u.searchParams.get('invitacion');
 if(!th){flujo();return}
 const tipo=u.searchParams.get('tipo')==='recovery'?'recovery':'invite';
 u.searchParams.delete('invitacion');u.searchParams.delete('tipo');
 try{history.replaceState(null,'',u.pathname+(u.search||'')+u.hash)}catch(_){}
 pantalla('<h2>Abriendo tu acceso…</h2>');
 try{const d=await pedir('/auth/v1/verify',{method:'POST',auth:false,body:{type:tipo,token_hash:th}});guardarSesion(d);pantallaClave(true,true)}
 catch(e){pantallaLogin(e instanceof ErrRed?'No hay conexión. Revisa tu internet y abre el enlace de nuevo.':'Este enlace ya se usó o venció. Si ya elegiste tu clave, entra con ella. Si no, pídele un enlace nuevo a Constanza.')}
}
function pantallaMensaje(t,h,salirBtn=true){
 pantalla(`<h2>${esc(t)}</h2><p class="mut">${h}</p>${salirBtn?'<button class="btn2" type="button" id="aSalir">Cerrar sesión</button>':'<button class="btn" type="button" id="aReint">Intentar de nuevo</button>'}`);
 if(salirBtn)q('#aSalir').onclick=()=>salir();else q('#aReint').onclick=()=>flujo();
}

/* ---------- guardar en la nube lo que la app guarda en el teléfono ---------- */
const fechaLocal=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoyL=()=>fechaLocal(new Date());
const lunesL=()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return fechaLocal(d)};
let MAPA={por:{},sup:{},profInbody:new Set()};   /* claves de la app -> filas de la base */
const pend=LS.get('nut-pend')||{};
const timers={};
const upsert=(tabla,conflicto,fila)=>pedir('/rest/v1/'+tabla+'?on_conflict='+conflicto,{method:'POST',body:fila,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
const rpc=(fn,args)=>pedir('/rest/v1/rpc/'+fn,{method:'POST',body:args||{}});
async function enviar(k,v){
 const uid=S.user.id;
 if(k==='nut-dia3'){
  if(!v||!/^\d{4}-\d\d-\d\d$/.test(v.f))return;
  await rpc('guardar_dia',{p_fecha:v.f,p_entreno:!!v.ent,p_agua:Math.max(0,Math.min(30,v.agua|0)),
   p_porciones:Object.keys(v.k||{}).filter(x=>v.k[x]&&MAPA.por[x]).map(x=>MAPA.por[x]),
   p_suplementos:Object.keys(v.s||{}).filter(x=>v.s[x]&&MAPA.sup[x]).map(x=>MAPA.sup[x])});
 }else if(k==='nut-hist'){
  const h=hoyL();if(!v||v[h]==null)return;
  await upsert('registros_dia','paciente_id,fecha',{paciente_id:uid,fecha:h,adherencia:Math.max(0,Math.min(100,Math.round(v[h])))});
 }else if(k==='nut-mascota'){
  if(!['bifi','lacto','akki'].includes(v))return;
  await rpc('elegir_mascota',{p_mascota:v});
 }else if(k==='nut-sem'){
  if(!v||!/^\d{4}-\d\d-\d\d$/.test(v.l))return;
  await rpc('guardar_semana',{p_lunes:v.l,p_metas:v.d||{},p_verduras:(v.v||[]).map(String)});
 }else if(k==='nut-sens'){
  /* hambre, saciedad y emociones (seguimiento.js; tabla del archivo 012). Sin esa tabla queda en preferencias_app. */
  if(!window.NUT_SENS)return;
  const filas=window.NUT_SENS.filas(v,uid,LS.get('nut-sens-sub')||[]);
  if(filas.length){
   try{await upsert('sensaciones_comidas','paciente_id,fecha,comida_id',filas)}
   catch(e){if(e.status===404||e.status===400){await upsert('preferencias_app','paciente_id,clave',{paciente_id:uid,clave:k,valor:v,updated_at:new Date().toISOString()});return}throw e}
  }
  LS.set('nut-sens-sub',filas.filter(f=>f.hambre||f.saciedad||f.emociones.length||f.nota).map(f=>f.fecha+'|'+f.comida_id));
 }else if(k==='nut-inbody2'){
  const propias=(v||[]).filter(e=>e&&e.f&&!MAPA.profInbody.has(e.f));
  if(propias.length)await rpc('cargar_inbody',{p_paciente:uid,evals:propias,p_por:'paciente'});
 }else{
  await upsert('preferencias_app','paciente_id,clave',{paciente_id:uid,clave:k,valor:v,updated_at:new Date().toISOString()});
 }
}
async function subir(){
 if(!S||!iniciada)return;
 for(const k of Object.keys(pend)){
  const v=pend[k];
  try{await enviar(k,v);if(pend[k]===v){delete pend[k];LS.set('nut-pend',pend)}}
  catch(e){if(e instanceof ErrRed||e.status>=500)return;delete pend[k];LS.set('nut-pend',pend)}
 }
}
window.NUT_GUARDAR=(k,v)=>{
 if(!S||!/^[a-z0-9-]{1,40}$/.test(k))return;
 pend[k]=v;LS.set('nut-pend',pend);
 clearTimeout(timers.s);timers.s=setTimeout(subir,800);
};
addEventListener('online',subir);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')subir()});

/* ---------- de las tablas al formato de la app ---------- */
const num=x=>x==null?x:Number(x);
function pautaDesdeFilas(p){
 const por=(p.pauta_porciones||[]).slice().sort((a,b)=>a.orden-b.orden);
 const sup=(p.pauta_suplementos||[]).slice().sort((a,b)=>a.orden-b.orden);
 const turnos=[],gr={},mp={},ms={};
 por.forEach(r=>{
  /* una pauta puede traer dos horarios (turno AM y PM); las porciones del día se cuentan con el primero */
  let t=turnos.find(x=>x.n===(r.turno||''));
  if(!t){t={n:r.turno||'',com:[]};turnos.push(t)}
  let c=t.com.find(x=>x.id===r.tiempo_id);
  if(!c){c={id:r.tiempo_id,n:r.tiempo_nombre,h:String(r.hora).slice(0,5),hs:r.horario||'',it:[],ej:[]};t.com.push(c)}
  const it=[r.grupo_id,num(r.cantidad)];if(r.etiqueta)it.push(r.etiqueta);c.it.push(it);
  if(r.ejemplo)c.ej.push(...String(r.ejemplo).split('\n'));
  if(t===turnos[0])gr[r.grupo_id]=(gr[r.grupo_id]||0)+num(r.cantidad);
  mp[r.clave]=r.id;
 });
 const com=turnos.length?turnos[0].com:[];
 sup.forEach(r=>{ms[r.clave]=r.id});
 const m=(n,v,u)=>[n,v==null?'—':String(num(v)),u];
 const ORD=['cer','vg','vl','fru','car','lac','ace','rg'],gro={};
 ORD.concat(Object.keys(gr)).forEach(k=>{if(k in gr&&!(k in gro))gro[k]=gr[k]});
 const ag=p.agua_con_entreno||{};
 return {pauta:{obj:p.objetivos||[],gr:gro,mac:[m('Calorías',p.calorias,''),m('Carbohidratos',p.carbohidratos,'g'),m('Proteínas',p.proteinas,'g'),m('Grasas',p.grasas,'g')],
  com,turnos:turnos.length>1?turnos:undefined,notas:p.notas||[],hidNo:p.agua_sin_entreno_ml||0,hidSi:ag.hidSi||[],hidSiCC:Number(ag.hidSiCC)||0,hidMax:ag.hidMax,
  sup:sup.map(r=>({id:r.clave,n:r.nombre,d:r.dosis||'',h:r.horario||'',o:!!r.opcional}))},por:mp,sup:ms};
}
const INB={peso:'peso',musculo:'mme',masa_grasa:'mg',pct_grasa:'pgc',agua:'agua',proteinas:'prot',minerales:'min',imc:'imc',puntuacion:'punt',
 grasa_visceral:'vis',cintura_cadera:'cc',masa_libre_grasa:'mlg',metabolismo_basal:'tmb',imme:'imme',peso_objetivo:'obj',control_peso:'cp',control_grasa:'cg',control_musculo:'cm'};
function inbodyDesdeFila(r){
 const e={f:r.fecha};
 for(const[c,k]of Object.entries(INB))if(r[c]!=null)e[k]=num(r[c]);
 if(r.rangos)e.r=r.rangos;
 Object.assign(e,r.segmental||{},r.otros||{});
 return e;
}

/* ---------- entrada ---------- */
let iniciada=false;
function iniciales(n){return String(n||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'·'}
function pautaValida(p){return p&&typeof p==='object'&&Array.isArray(p.com)&&Array.isArray(p.obj)&&p.gr&&Array.isArray(p.mac)}
/* Tabla de intercambio desde el catálogo «Grupos de alimentos» (si está cargada) */
function equivDesdeFilas(rows){
 const lista=x=>Array.isArray(x)&&x.every(i=>typeof i==='string');
 return (rows||[]).filter(r=>{const e=r&&r.equivalencias;return e&&typeof e==='object'&&(lista(e.l)||(Array.isArray(e.s)&&e.s.every(x=>Array.isArray(x)&&typeof x[0]==='string'&&lista(x[1]))))})
  .map(r=>{const e=r.equivalencias,x=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
   return {g:r.id,t:typeof e.t==='string'?x(e.t):undefined,l:e.l&&e.l.map(x),s:e.s&&e.s.map(([h,l])=>[x(h),l.map(x)])}});
}
function abrir(ficha){
 if(iniciada)return;iniciada=true;
 if(Array.isArray(ficha.eq)&&ficha.eq.length)window.NUT_EQ=ficha.eq;
 MAPA={por:ficha.por||{},sup:ficha.sup||{},profInbody:new Set(ficha.prof||[])};
 window.NUT_PERFIL=Object.assign({},ficha.pauta,{n:ficha.nombre,ini:iniciales(ficha.nombre),mascota:ficha.mascota||null,mascotaLeida:!!ficha.mascotaLeida});
 ['sup','notas','hidSi','inbody'].forEach(k=>{if(!Array.isArray(window.NUT_PERFIL[k]))window.NUT_PERFIL[k]=[]});
 A.hidden=true;A.innerHTML='';
 window.NUT_INICIAR();
 subir();
}
async function flujo(){
 if(!S){pantallaLogin();return}
 const cache=LS.get('nut-ficha');
 try{
  const uid=encodeURIComponent(S.user.id);
  const [f,pr]=await Promise.all([pedir('/rest/v1/pacientes?select=nombre,debe_cambiar_clave&id=eq.'+uid),pedir('/rest/v1/profesionales?select=nombre&user_id=eq.'+uid)]);
  window.NUT_PRO=!!(pr&&pr.length);
  if((!f||!f.length)&&window.NUT_PRO){pantallaPro();return}
  if(!f||!f.length){pantallaMensaje('Tu cuenta aún no tiene pauta',`Constanza todavía no carga tu pauta en la app. <a href="${WA}" target="_blank" rel="noopener">Escríbele</a> y te avisa cuando esté lista.`);return}
  if(f[0].debe_cambiar_clave){pantallaClave(true);return}
  const c=await pedir('/rest/v1/consentimientos?select=version&user_id=eq.'+uid+'&revocado_at=is.null&version=eq.'+VERSION+'&limit=1');
  if(!c||!c.length)await pantallaConsentimiento();
  const h=hoyL(),l=lunesL(),d60=new Date();d60.setDate(d60.getDate()-60);
  const [pa,inb,regs,marc,tom,verd,prefs,grp,aju,mas,sens]=await Promise.all([
   pedir('/rest/v1/pautas?select=*,pauta_porciones(*),pauta_suplementos(*)&vigente=is.true&paciente_id=eq.'+uid),
   pedir('/rest/v1/evaluaciones_inbody?select=*&paciente_id=eq.'+uid+'&order=fecha'),
   pedir('/rest/v1/registros_dia?select=fecha,entreno,vasos_agua,metas,adherencia&paciente_id=eq.'+uid+'&fecha=gte.'+fechaLocal(d60)),
   pedir('/rest/v1/porciones_marcadas?select=porcion_id&paciente_id=eq.'+uid+'&fecha=eq.'+h),
   pedir('/rest/v1/suplementos_tomados?select=suplemento_id&paciente_id=eq.'+uid+'&fecha=eq.'+h),
   pedir('/rest/v1/verduras_nuevas?select=nombre&paciente_id=eq.'+uid+'&semana=eq.'+l),
   pedir('/rest/v1/preferencias_app?select=clave,valor&paciente_id=eq.'+uid),
   pedir('/rest/v1/grupos_alimentos?select=id,equivalencias&order=orden'),
   /* ajustes que Constanza dejó para esta paciente (tabla del archivo 006; si aún no existe, la app usa los de siempre) */
   pedir('/rest/v1/ajustes_paciente?select=*&paciente_id=eq.'+uid).catch(e=>{if(e instanceof ErrRed)throw e;return []}),
   /* personaje que la acompaña (columna del archivo 009; si aún no existe, la app le pide elegirlo y lo guarda en el teléfono) */
   pedir('/rest/v1/pacientes?select=mascota&id=eq.'+uid).catch(e=>{if(e instanceof ErrRed)throw e;return null}),
   /* hambre, saciedad y emociones (archivo 012; si aún no existe, quedan en preferencias_app) */
   pedir('/rest/v1/sensaciones_comidas?select=*&paciente_id=eq.'+uid+'&fecha=gte.'+fechaLocal(new Date(Date.now()-35*864e5))).catch(e=>{if(e instanceof ErrRed)throw e;return null})]);
  if((!pa||!pa.length)&&window.NUT_PRO){pantallaPro();return}
  if(!pa||!pa.length){pantallaMensaje('Tu cuenta aún no tiene pauta',`Constanza todavía no carga tu pauta en la app. <a href="${WA}" target="_blank" rel="noopener">Escríbele</a> y te avisa cuando esté lista.`);return}
  const P=pautaDesdeFilas(pa[0]);
  P.pauta.ajustes=window.NUT_AJUSTES?window.NUT_AJUSTES.desdeFila(aju&&aju[0]):null;
  if(!pautaValida(P.pauta)){pantallaMensaje('Tu pauta no se pudo abrir',`Hay un problema con tu pauta en la app. <a href="${WA}" target="_blank" rel="noopener">Avísale a Constanza</a> para que la revise.`);return}
  const evals=(inb||[]).map(inbodyDesdeFila);
  P.pauta.inbody=evals.filter((e,i)=>inb[i].registrado_por==='profesional');
  const ficha={nombre:f[0].nombre,mascota:(mas&&mas[0]&&mas[0].mascota)||null,mascotaLeida:Array.isArray(mas)&&mas.length>0,pauta:P.pauta,por:P.por,sup:P.sup,prof:P.pauta.inbody.map(e=>e.f),eq:equivDesdeFilas(grp)};
  /* lo guardado en la nube pasa al teléfono (salvo lo que aún no se alcanza a subir) */
  const porId=Object.fromEntries(Object.entries(P.por).map(([k,v])=>[v,k])),supId=Object.fromEntries(Object.entries(P.sup).map(([k,v])=>[v,k]));
  const rh=(regs||[]).find(r=>r.fecha===h)||{};
  let dLoc=null;try{dLoc=JSON.parse(localStorage.getItem('me:nut-dia3'))}catch(_){}
  const dia={f:h,k:{},agua:rh.vasos_agua||0,ent:!!rh.entreno,s:{},at:dLoc&&dLoc.f===h?dLoc.at:undefined};
  (marc||[]).forEach(r=>{if(porId[r.porcion_id])dia.k[porId[r.porcion_id]]=true});
  (tom||[]).forEach(r=>{if(supId[r.suplemento_id])dia.s[supId[r.suplemento_id]]=true});
  const sem={l,d:{},v:(verd||[]).map(r=>r.nombre)};
  (regs||[]).filter(r=>r.fecha>=l).forEach(r=>(r.metas||[]).forEach(m=>{(sem.d[m]=sem.d[m]||[]).push(r.fecha)}));
  const hist={};(regs||[]).forEach(r=>{if(r.adherencia!=null)hist[r.fecha]=r.adherencia});
  const local={'nut-dia3':dia,'nut-sem':sem,'nut-hist':hist,'nut-inbody2':evals};
  (prefs||[]).forEach(r=>{local[r.clave]=r.valor});
  if(sens&&sens.length&&window.NUT_SENS){local['nut-sens']=window.NUT_SENS.desdeFilas(sens);LS.set('nut-sens-sub',sens.filter(r=>r.hambre||r.saciedad||(r.emociones||[]).length||r.nota).map(r=>r.fecha+'|'+r.comida_id))}
  for(const[k,v]of Object.entries(local))if(!(k in pend)){try{localStorage.setItem('me:'+k,JSON.stringify(v))}catch(_){}}
  LS.set('nut-ficha',Object.assign({uid:S.user.id},ficha));
  /* Historial para los logros (compartir.js): días registrados de los últimos 60 días y, aparte, las porciones marcadas por grupo */
  window.NUT_REGISTROS={regs:regs||[],porc:null};
  abrir(ficha);
  pedir('/rest/v1/porciones_marcadas?select=fecha,pauta_porciones(grupo_id,cantidad)&paciente_id=eq.'+uid+'&fecha=gte.'+fechaLocal(d60))
   .then(r=>{window.NUT_REGISTROS.porc=r||[];if(window.NUT_COMP)window.NUT_COMP.pintar()}).catch(()=>{});
 }catch(e){
  if(e instanceof ErrRed&&cache&&S&&cache.uid===S.user.id){abrir(cache);return}
  if(e instanceof ErrRed){pantallaMensaje('Sin conexión','Necesitas internet la primera vez que entras. Revisa tu conexión.',false);return}
  if(!S||e.status===401){pantallaLogin('Tu sesión terminó. Vuelve a entrar.');return}
  pantallaMensaje('Algo falló','No pudimos abrir tu app. Intenta de nuevo en un momento.',false);
 }
}

function borrarLocal(){
 const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&(k.startsWith('me:')||k.startsWith('nut-local-')))ks.push(k)}
 ks.forEach(k=>LS.del(k));['nut-ficha','nut-pend','nut-push-srv','nut-sens-sub'].forEach(LS.del);
}
async function salir(msg){
 try{window.NUT_PUSH_BAJA&&await window.NUT_PUSH_BAJA()}catch(_){}
 try{if(S)await pedir('/auth/v1/logout',{method:'POST',body:{}})}catch(_){}
 LS.del('nut-sesion');S=null;borrarLocal();
 if(iniciada){location.reload();return}
 pantallaLogin(msg);
}
function aviso(t){const e=document.getElementById('toast');if(!e)return;e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2600)}

/* ---------- Mi cuenta ---------- */
async function descargar(){
 const u='&paciente_id=eq.'+encodeURIComponent(S.user.id);
 const T=['pautas?select=*,pauta_porciones(*),pauta_suplementos(*)','evaluaciones_inbody?select=*','registros_dia?select=*','porciones_marcadas?select=*',
  'suplementos_tomados?select=*','verduras_nuevas?select=*','preferencias_app?select=*','fotos_plan?select=*','fotos_comidas?select=*','sensaciones_comidas?select=*'];
 const [ficha,cons,...rs]=await Promise.all([pedir('/rest/v1/pacientes?select=nombre,tipo_plan,creado_at&id=eq.'+encodeURIComponent(S.user.id)),
  pedir('/rest/v1/consentimientos?select=version,aceptado_at,revocado_at&user_id=eq.'+encodeURIComponent(S.user.id)),...T.map(t=>pedir('/rest/v1/'+t+u).catch(e=>{if(t.startsWith('sensaciones_')&&!(e instanceof ErrRed))return [];throw e}))]);
 const d={descargado:new Date().toISOString(),correo:S.user.email,ficha:ficha&&ficha[0],consentimientos:cons};
 T.forEach((t,i)=>{d[t.split('?')[0]]=rs[i]});
 const b=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download='mis-datos-nutricion.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
window.NUT_CUENTA=()=>{
 const o=document.getElementById('pSheet');
 o.innerHTML=`<div role="dialog" aria-label="Mi cuenta"><div style="padding:20px;max-height:85vh;overflow:auto"><h2 style="font-size:22px">Mi cuenta</h2><p class="mut" style="grid-column:auto">${esc(S&&S.user.email)}</p>
 ${window.NUT_PRO?'<button class="cta" data-c="panel">Panel de Constanza<small>Quién registra, fotos de comidas y ajustes de tus pacientes</small></button><button class="cta" data-c="invitar">Invitar paciente<small>Crea su cuenta y un enlace para mandárselo por WhatsApp</small></button>':''}
 <button class="cta" data-c="clave">Cambiar mi clave</button>
 <button class="cta" data-c="ver">Ver cómo usamos tus datos<small>El consentimiento que aceptaste (${VERSION})</small></button>
 <button class="cta" data-c="bajar">Descargar mis datos<small>Un archivo con tu pauta y tus registros (las fotos se pueden ver en la app)</small></button>
 <button class="cta" data-c="borrar">Borrar mis registros de la app<small>Lo que marcaste día a día, tus mediciones propias y tus fotos de comidas. Tu pauta queda.</small></button>
 <button class="cta peligro" data-c="revocar">Retirar mi consentimiento<small>Se cierra tu sesión y la app queda sin uso hasta que vuelvas a aceptar</small></button>
 <button class="cta" data-c="salir">Cerrar sesión</button>
 <p class="note">Para corregir tu pauta o pedir que se borre tu cuenta completa, <a href="${WA}" target="_blank" rel="noopener">escríbele a Constanza</a>.</p>
 <button class="btn2" id="cCerrar" style="width:100%;margin-top:10px;min-height:44px">Cerrar</button></div></div>`;
 o.hidden=false;
 o.querySelector('#cCerrar').onclick=()=>{o.hidden=true};
 o.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{
  const c=b.dataset.c;
  try{
   if(c==='panel'){o.hidden=true;window.NUT_FOTOS&&window.NUT_FOTOS.panel()}
   else if(c==='invitar'){o.hidden=true;pantallaInvitar()}
   else if(c==='clave'){o.hidden=true;pantallaClave(false)}
   else if(c==='ver'){o.hidden=true;pantalla(`<h2>Cómo usamos tus datos</h2><div class="legal" tabindex="0" style="max-height:none">${TEXTO_CONSENTIMIENTO}</div><button class="btn" type="button" id="aVolver">Volver</button>`);q('#aVolver').onclick=()=>{A.hidden=true}}
   else if(c==='bajar'){ocupado(b,'Preparando…');await descargar();ocupado(b)}
   else if(c==='borrar'){if(!confirm('¿Borrar todo lo que registraste en la app, incluidas tus fotos de comidas? Tu pauta, las evaluaciones y tu ficha de atención con Constanza quedan. Esto no se puede deshacer.'))return;
    if(window.NUT_FOTOS)await window.NUT_FOTOS.borrarTodas(S.user.id);
    await rpc('borrar_mis_registros');
    Object.keys(pend).forEach(k=>delete pend[k]);LS.del('nut-pend');
    const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('me:'))ks.push(k)}ks.forEach(LS.del);location.reload()}
   else if(c==='revocar'){if(!confirm('¿Retirar tu consentimiento? Se cerrará tu sesión y no podrás usar la app hasta que vuelvas a aceptar. Si además quieres que se borren tus datos, escríbele a Constanza.'))return;
    await pedir('/rest/v1/rpc/revocar_consentimiento',{method:'POST',body:{}});await salir()}
   else if(c==='salir'){await salir()}
  }catch(e){ocupado(b);alert(e instanceof ErrRed?'No hay conexión. Intenta de nuevo.':'No se pudo completar. Intenta de nuevo.')}
 });
};

entrada();
})();
