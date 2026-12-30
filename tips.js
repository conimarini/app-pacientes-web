/* NutriTips: la mascota cuenta un tip corto y didáctico cada vez que la paciente abre la app.
   · Gran parte son de microbiota intestinal y eje intestino-cerebro.
   · Los grupos se eligen solos: «Saciedad» si algún objetivo habla de bajar grasa o peso, «Deporte» si habla de músculo
     o entrenamiento, y cada suplemento solo si está en la pauta de la paciente.
   · Cada tip se revisó contra evidencia (campo f: DOI o PMID de la fuente principal; vacío = dato de consenso).
   · Ronda: microbiota alternada con los otros grupos que le tocan. Cada apertura avanza uno (nunca el mismo dos veces
     seguidas); al terminar la ronda vuelve a empezar (pedido de Constanza: repetir también enseña).
   · Abrir = cargar la app o volver a ella tras 30 minutos o más en segundo plano. El tip aparece en el globo de la
     mascota; si ese día hay saludo, aparece cuando la paciente lo cierra.
     En la vista grande, «NutriTip» muestra el último y «Otro dato» recorre los siguientes junto a los datos de la mascota.
   API: window.NUT_TIPS = {hoy, siguiente, lista, todos, grupos, verTodos}. */
(function(){
'use strict';
const G={micro:'Microbiota y eje intestino-cerebro',gen:'Generales',sac:'Saciedad',dep:'Deporte y masa muscular',
 cre:'Creatina',ome:'Omega 3',pro:'Proteína en polvo',vitd:'Vitamina D',mag:'Magnesio',prob:'Probióticos'};
const T=[
 /* ===== Microbiota y eje intestino-cerebro ===== */
 ['micro','¿Sabías que cerca del 90% de la serotonina, la llamada «hormona de la felicidad», se fabrica en tu intestino? Ahí ayuda a mover la digestión. Tu cerebro fabrica la suya por separado.','10.1016/j.cell.2015.02.047'],
 ['micro','Tu intestino y tu cerebro conversan todo el día por el nervio vago. Y cerca del 80% de sus fibras lleva mensajes del intestino al cerebro, no al revés.','10.3389/fnins.2018.00049'],
 ['micro','Tu intestino tiene más de 500 millones de neuronas propias. Por eso le dicen «el segundo cerebro».','10.1146/annurev-physiol-021317-121515'],
 ['micro','En tu intestino viven unos 38 billones de bacterias: más o menos tantas como las células de todo tu cuerpo.','10.1371/journal.pbio.1002533'],
 ['micro','Todas tus bacterias juntas pesan unos 200 gramos, lo mismo que una manzana grande.','10.1371/journal.pbio.1002533'],
 ['micro','¿Sabías que comer más de 30 vegetales distintos a la semana se asocia a una microbiota más diversa? Frutas, verduras, legumbres, semillas, granos y hierbas: todo suma.','10.1128/mSystems.00031-18'],
 ['micro','En un estudio de Stanford, sumar fermentados por 10 semanas (yogur, kéfir, chucrut, kimchi) aumentó la variedad de bacterias del intestino y bajó marcadores de inflamación.','10.1016/j.cell.2021.06.019'],
 ['micro','Tus bacterias transforman la fibra en butirato, el alimento favorito de las células de tu colon.',''],
 ['micro','El arroz o la papa cocidos y enfriados en el refrigerador forman más almidón resistente, que alimenta a tus bacterias. ¡Y lo conservan aunque los recalientes!','10.6133/apjcn.2015.24.4.13'],
 ['micro','Probiótico: bacterias vivas que te hacen bien. Prebiótico: el alimento de esas bacterias, como la fibra de la cebolla, el ajo o los espárragos.','10.1038/nrgastro.2014.66'],
 ['micro','La mayoría de los polifenoles de los berries, el cacao amargo o el té no se absorben al tiro: llegan al colon, y ahí tus bacterias los aprovechan.',''],
 ['micro','Tu microbiota también tiene horario: su actividad cambia entre el día y la noche, igual que la tuya.','10.1016/j.cell.2014.09.048'],
 ['micro','¿Mariposas en la guata antes de algo importante? Es tu eje intestino-cerebro: el estrés cambia cómo se mueve tu intestino.','10.3389/fnins.2018.00049'],
 ['micro','Respirar lento y profundo activa el nervio vago, el mismo que ayuda a la calma y a la digestión.','10.3389/fnhum.2018.00397'],
 ['micro','Moverte también cambia tu microbiota: en un estudio, entrenar 6 semanas la cambió, y al dejar de entrenar volvió a ser como antes. La clave es la constancia.','10.1249/MSS.0000000000001495'],
 ['micro','Los antibióticos también afectan a tus bacterias buenas. En un estudio, la microbiota volvió casi a la normalidad en unas 6 semanas. Si te los indican, tómalos tal como te dijeron.','10.1038/s41564-018-0257-9'],
 ['micro','Tu microbiota es única, como tu huella digital: no hay dos personas con la misma.',''],
 ['micro','Algunas cepas de Lactobacillus y Bifidobacterium, parientes de Lacto y Bifi, fabrican GABA, un mensajero que en el cerebro ayuda a la calma. Se sigue estudiando cuánto influye en las personas.','10.1111/j.1365-2672.2012.05344.x'],
 ['micro','Cerca del 70% de tu sistema de defensas vive en el intestino. Cuidar tu microbiota también es cuidar tus defensas.','10.1111/j.1365-2249.2008.03713.x'],
 ['micro','Se llama «psicobióticos» a los probióticos que se estudian por su efecto en el ánimo. Los resultados son prometedores, pero no reemplazan ningún tratamiento.','10.1093/nutrit/nuae177'],
 ['micro','En el estudio SMILES, personas con depresión que mejoraron su alimentación, junto a su tratamiento, mejoraron más su ánimo que quienes solo recibieron apoyo social.','10.1186/s12916-017-0791-y'],
 ['micro','Si las legumbres te inflan, súmalas de a poco y bien remojadas: con las semanas, tu intestino se va acostumbrando.','10.1186/1475-2891-10-128'],
 ['micro','El kéfir tiene más variedad de microorganismos que el yogur: bacterias y levaduras que trabajan en equipo.',''],
 ['micro','El plátano más verde tiene más almidón resistente que el maduro: un buen alimento para tus bacterias.',''],
 ['micro','Tus bacterias fabrican vitaminas para ti, como la vitamina K y algunas del grupo B.',''],
 ['micro','La chía y la linaza remojadas aportan fibra soluble, que también alimenta a tu microbiota.',''],
 ['micro','La fibra funciona mejor con agua: tomar suficiente líquido ayuda a que tu intestino se mueva bien.',''],
 /* ===== Generales ===== */
 ['gen','Las legumbres con un cereal, como porotos o lentejas con arroz, se complementan y forman una proteína más completa.',''],
 ['gen','La vitamina C ayuda a absorber el hierro de las legumbres y verduras. Súmales limón, pimentón o tomate.','10.1093/ajcn/49.1.140'],
 ['gen','El té y el café junto a la comida reducen bastante la absorción del hierro. Si buscas aprovecharlo, déjalos para un rato después.','PMID 10999016'],
 ['gen','La pimienta negra ayuda a tu cuerpo a aprovechar mejor la cúrcuma. Súmala al ajo en tus preparaciones.','10.1055/s-2006-957450'],
 ['gen','El tomate cocido, como en salsa, entrega más licopeno que el crudo, y con un chorrito de aceite se aprovecha mejor.','10.1093/ajcn/66.1.116'],
 ['gen','Las verduras congeladas conservan sus nutrientes casi igual que las frescas. ¡Una gran ayuda los días con poco tiempo!',''],
 ['gen','La sandía tiene más de 90% de agua: las frutas y verduras también te hidratan.',''],
 ['gen','Dormir poco aumenta el hambre al día siguiente. Tu descanso también es parte de tu pauta.','10.1016/j.smrv.2019.02.002'],
 ['gen','Se recomiendan entre 25 y 29 g de fibra al día: en los estudios, ahí aparecen los mayores beneficios para la salud.','10.1016/S0140-6736(18)31809-9'],
 ['gen','Un puñado de frutos secos al día se asocia a mejor salud del corazón.','10.1186/s12916-016-0730-3'],
 ['gen','El hambre física llega de a poco y se calma con distintas comidas; la emocional llega de golpe y pide algo puntual. Ninguna es «mala»: notarla te ayuda a elegir.',''],
 /* ===== Saciedad ===== */
 ['sac','La proteína es el nutriente que más sacia. Por eso vale la pena incluirla en cada comida.','10.1146/annurev-nutr-080508-141056'],
 ['sac','Partir con una sopa de verduras o una ensalada ayuda a sentir saciedad antes.','10.1016/j.appet.2007.04.002'],
 ['sac','Una manzana entera sacia más que la misma manzana en compota o en jugo. La fruta entera es la que más llena.','10.1016/j.appet.2008.12.001'],
 ['sac','Comer más lento le da tiempo a tu intestino de avisarle a tu cerebro que ya tienes saciedad.','10.3945/ajcn.113.081745'],
 ['sac','Comer sin pantallas te ayuda a notar cuándo ya tienes saciedad. Comer con distracciones se asocia a comer más en la comida siguiente.','10.3945/ajcn.112.045245'],
 ['sac','La fibra soluble de la avena y las legumbres forma una especie de gel que hace que la saciedad dure más.',''],
 ['sac','Las verduras aportan mucho volumen y agua: llenan el plato y ayudan a sentir saciedad.',''],
 /* ===== Deporte y masa muscular ===== */
 ['dep','Para tu músculo ayuda repartir la proteína en 3 o 4 comidas al día, en vez de juntarla toda en una.','10.1186/s12970-017-0177-8'],
 ['dep','La famosa «ventana anabólica» es más amplia de lo que se creía: lo que más importa es la proteína total de tu día.','10.1186/1550-2783-10-53'],
 ['dep','Un lácteo antes de dormir, como leche o yogur, entrega caseína, una proteína de absorción lenta que acompaña la recuperación de tu músculo en la noche.','10.1249/MSS.0b013e31824cc363'],
 ['dep','Después de entrenar, los carbohidratos recargan el glucógeno, la energía que guardan tus músculos.',''],
 ['dep','Si te cuesta comer tanto, un batido de leche con avena, plátano y mantequilla de maní suma mucha energía en poco volumen.',''],
 ['dep','Frutos secos, palta y aceite de oliva aportan mucha energía en poquito volumen: buenos aliados si necesitas comer más.',''],
 ['dep','Perder más del 2% de tu peso en sudor puede bajar tu rendimiento. Por eso importa el agua antes, durante y después de entrenar.','10.1249/mss.0b013e31802ca597'],
 ['dep','Mientras duermes profundo, tu cuerpo libera hormona del crecimiento, clave para reparar el músculo. Dormir bien también es entrenar.',''],
 /* ===== Suplementos (solo si están en su pauta) ===== */
 ['cre','¿Sabías que con la creatina lo que más importa es tomarla todos los días? Si quieres, tómala después de entrenar.','10.1186/s12970-017-0173-z'],
 ['cre','La creatina es uno de los suplementos más estudiados del mundo y, en las dosis indicadas, es segura en personas sanas.','10.1186/s12970-017-0173-z'],
 ['cre','Al empezar la creatina puedes notar un poco más de peso: es agua que entra a tu músculo, no grasa.','10.1186/s12970-017-0173-z'],
 ['ome','Los omega 3 EPA y DHA vienen sobre todo de pescados grasos, como el salmón, el jurel y la sardina.',''],
 ['ome','Tómalo junto a una comida: con algo de grasa en el plato, tu cuerpo lo absorbe mejor.',''],
 ['ome','El DHA es parte de la estructura de tu cerebro y de la retina de tus ojos.',''],
 ['pro','La proteína whey viene del suero de la leche, el líquido que queda al hacer queso.',''],
 ['pro','La whey es un complemento práctico: la proteína de tu pauta también la puedes lograr con comida.',''],
 ['vitd','Tu piel fabrica vitamina D con el sol. En invierno, o si pasas mucho bajo techo, cuesta más lograrla.',''],
 ['vitd','La vitamina D se absorbe mejor con una comida que tenga algo de grasa: en un estudio, un 32% más.','10.1016/j.jand.2014.09.014'],
 ['mag','Frutos secos, semillas, legumbres y cacao amargo son buenas fuentes de magnesio.',''],
 ['prob','Los beneficios de un probiótico dependen de la cepa: no todos hacen lo mismo. Por eso conviene el que te indicaron.','10.1038/nrgastro.2014.66'],
 ['prob','Muchas bacterias de un probiótico están de paso y no se quedan a vivir en tu intestino. Por eso importa tomarlo con constancia.','10.1016/j.cell.2018.08.041']
].map(([g,t,f],i)=>({id:g+(i+1),g,t,f}));

/* ===== Qué grupos le tocan a la paciente ===== */
const SAC=/masa adiposa|grasa corporal|% de grasa|porcentaje de grasa|(disminu|baj|reduc|perd)\w*\s+(de\s+)?(peso|grasa)|saciedad/i;
const DEP=/m[uú]scul|masa magra|deport|entren|rendimiento|hipertrofia|competenc|aument\w*\s+(de\s+)?masa/i;
const SUP={cre:/creat/i,ome:/omega/i,pro:/whey|prote[ií]na/i,vitd:/vitamina\s*d\b|vit\.?\s*d\b|colecalciferol/i,mag:/magnesio/i,prob:/probi[oó]tic/i};
function perfil(){const a=window.NUT_APP;return (a&&a.PERF)||{}}
function grupos(){
 const P=perfil(),obj=(P.obj||[]).join(' · '),sup=(P.sup||[]).map(s=>s&&s.n||'').join(' · ');
 const g=['micro','gen'];
 if(SAC.test(obj))g.push('sac');
 if(DEP.test(obj))g.push('dep');
 Object.entries(SUP).forEach(([k,re])=>{if(re.test(sup)||(k==='ome'&&/omega/i.test(obj))||(k==='cre'&&/creatina/i.test(obj)))g.push(k)});
 return g;
}
const perfilLocal=()=>{if(window.NUT_PERFIL)return 'me';try{return localStorage.getItem('nut-perfil')||'a'}catch(_){return 'a'}};
/* Orden de la ronda: microbiota y los otros grupos que le tocan, alternados. Cada vez que abre la app avanza uno,
   así nunca ve el mismo tip dos veces seguidas; cuando termina la ronda, vuelve a empezar (repetir también enseña). */
function ronda(){
 const g=grupos(),m=T.filter(x=>x.g==='micro'),o=T.filter(x=>x.g!=='micro'&&g.includes(x.g)),r=[];
 let i=0,j=0;while(i<m.length||j<o.length){if(i<m.length)r.push(m[i++]);if(j<o.length)r.push(o[j++])}
 return r;
}
/* cada paciente parte en un punto distinto de la ronda */
function semilla(){const s=String((window.NUT_PERFIL&&(window.NUT_PERFIL.id||window.NUT_PERFIL.email))||perfilLocal());let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h}
const NK=()=>perfilLocal()+':nut-tip-n';
const leerN=()=>{try{const n=parseInt(localStorage.getItem(NK()),10);return Number.isFinite(n)?n:null}catch(_){return null}};
function enRonda(n){const r=ronda();return r[((n%r.length)+r.length)%r.length]}
/* el tip que está viendo ahora (el último que le contó la mascota) */
function hoy(){const n=leerN();return enRonda(n==null?semilla():n)}
/* el siguiente: avanza uno en la ronda y lo guarda */
function siguiente(){const a=leerN(),n=a==null?semilla():a+1;try{localStorage.setItem(NK(),String(n))}catch(_){}return enRonda(n)}
/* Para la vista grande: el tip de ahora primero, después los que siguen en la ronda mezclados con los datos de la mascota */
function lista(extras){
 const r=ronda(),n=leerN(),k=n==null?semilla():n,resto=[],e=(extras||[]).slice();
 const sig=[];for(let i=1;i<r.length;i++)sig.push(r[(((k+i)%r.length)+r.length)%r.length].t);
 while(sig.length||e.length){if(e.length)resto.push(e.shift());if(sig.length)resto.push(sig.shift());if(sig.length)resto.push(sig.shift())}
 return [hoy().t].concat(resto);
}

/* ===== Un tip nuevo cada vez que abre la app =====
   Cuenta como abrir: cargar la app, o volver a ella después de 30 minutos o más en segundo plano. */
const libre=()=>{
 const M=window.NUT_MASCOTA;if(!M||!M.tipo||!M.tipo()||!M.decir)return false;
 if(document.visibilityState==='hidden')return false;
 const g=document.getElementById('mascGlobo'),v=document.getElementById('mascVista'),f=document.getElementById('mascFlota');
 if(!f||f.hidden||(g&&g.classList.contains('on'))||(v&&v.classList.contains('on')))return false;
 if(document.getElementById('mascBienv')||document.getElementById('mascGuia'))return false;
 const h=document.getElementById('mascHoja');if(h&&!h.hidden)return false;
 return true;
};
let pendiente=false,espera=0,listo=0,oculta=0;
function revisar(){
 if(!pendiente){clearInterval(revisar.t);return}
 if(!libre()){listo=0;return}
 if(++listo<2)return; /* deja un respiro después de cerrar el saludo */
 const t=siguiente();if(!t)return;
 window.NUT_MASCOTA.decir('',t.t);
 /* solo el texto del tip, sin título (pedido de Constanza) */
 const gb=document.querySelector('#mascGlobo b');if(gb&&!gb.textContent)gb.remove();
 pendiente=false;clearInterval(revisar.t);
}
function abrir(){pendiente=true;clearInterval(revisar.t);espera=0;listo=0;revisar.t=setInterval(()=>{if(++espera>400){clearInterval(revisar.t);return}revisar()},1500)}
abrir();
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){oculta=Date.now();return}
 if(oculta&&Date.now()-oculta>=30*60*1000)abrir();
 else if(pendiente)abrir();
});

/* ===== Solo vista de prueba: todos los NutriTips, con los grupos que le tocan a este perfil ===== */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function verTodos(){
 let h=document.getElementById('tipsHoja');
 if(!h){h=document.createElement('div');h.id='tipsHoja';h.className='mascHoja';document.body.appendChild(h);
  h.addEventListener('click',e=>{if(e.target===h||e.target.closest('[data-cerrar]'))h.hidden=true})}
 const g=grupos(),d=hoy();
 h.innerHTML=`<div role="dialog" aria-label="Todos los NutriTips"><h2 style="font-size:21px;margin:0">Todos los NutriTips</h2>
 <p class="mut" style="margin:4px 0 10px">${T.length} tips. Este perfil recibe los grupos marcados con ✓ (según sus objetivos y suplementos). Uno nuevo cada vez que abre la app, alternando microbiota con los demás; al terminar la ronda, vuelve a empezar.</p>
 ${Object.entries(G).map(([k,n])=>{const l=T.filter(x=>x.g===k);return `<h3 style="font-size:16px;margin:14px 0 4px">${g.includes(k)?'✓ ':''}${esc(n)} <span class="mut" style="font-weight:400">· ${l.length}</span></h3>
  <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.4">${l.map(x=>`<li style="margin:5px 0${x===d?';font-weight:700':''}">${esc(x.t)}${x===d?' <em style="color:var(--acc)">(el último que vio)</em>':''}${x.f?`<br><small class="mut">Fuente: ${esc(x.f)}</small>`:''}</li>`).join('')}</ol>`}).join('')}
 <button class="btn2" data-cerrar="1" style="width:100%;margin-top:14px;min-height:44px">Cerrar</button></div>`;
 h.hidden=false;
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mp="tips"]');if(b){e.preventDefault();verTodos()}});

window.NUT_TIPS={hoy,siguiente,lista,todos:()=>T.slice(),grupos,verTodos,GRUPOS:G};
})();
