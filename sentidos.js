/* Sentidos: efectos que se ven, se sienten y se escuchan al usar la app.
   - Animaciones suaves al cambiar de sección, abrir hojas y marcar porciones.
   - Vibración breve al tocar (Android; en iPhone con iOS 18 o más nuevo se siente un toque leve).
   - Sonidos delicados estilo «aire y destello», apagados hasta que la paciente los active.
   - Pequeñas celebraciones al completar una comida, la meta de agua o las metas de la semana.
   La paciente lo controla en Avisos › Sonidos y vibración. Si el teléfono pide «reducir movimiento»,
   la app no anima nada. Todo se guarda solo en este teléfono. */
(function(){
'use strict';
const KEY='nut-sentidos';
const DEF={son:true,vib:true,mov:true,vol:.8,v:2};
let cfg=Object.assign({},DEF);
try{const g=JSON.parse(localStorage.getItem(KEY)||'{}');Object.assign(cfg,g);if(g.v!==2){cfg.son=true;cfg.v=2}}catch(_){}
const guardar=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(_){}};
const mqMov=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false,addEventListener(){}};
const movOk=()=>cfg.mov&&!mqMov.matches;
const aplicarMov=()=>document.documentElement.toggleAttribute('data-sx-quieto',!movOk());
const esIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const vibraNativo=typeof navigator.vibrate==='function'&&!esIOS;
const puedeVibrar=vibraNativo||esIOS;

/* ===== Estilos: toque, transiciones, ergonomía ===== */
const css=`
button,a,summary,label,input,select{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
button{transition:scale .16s cubic-bezier(.3,.7,.4,1.5),background-color .2s,color .2s,border-color .2s;-webkit-user-select:none;user-select:none}
button:not(:disabled):active{scale:.95}
nav button:active svg{scale:.88}
html .ios{transition:background .25s,scale .16s}
html .ios::after{content:"";position:absolute;inset:-7px -4px}
/* Áreas de toque cómodas (mínimo 44 px) */
html .it{min-height:44px}html .ideas button{min-height:44px}html .exd summary{min-height:44px}
html .sel button{min-height:44px}html .vlist span button{min-height:40px;width:40px}html .toast button{min-height:40px}
.sheet>div,#pSheet>div{overscroll-behavior:contain}
/* Entrada suave de cada sección y sus tarjetas */
@keyframes sxSube{from{opacity:0;translate:0 14px}to{opacity:1;translate:0 0}}
@keyframes sxFunde{from{opacity:0}to{opacity:1}}
.vista:not([hidden])>.card,.vista:not([hidden])>.lib{animation:sxSube .42s cubic-bezier(.2,.8,.25,1) both}
.vista:not([hidden])>:nth-child(2){animation-delay:.04s}.vista:not([hidden])>:nth-child(3){animation-delay:.08s}
.vista:not([hidden])>:nth-child(4){animation-delay:.12s}.vista:not([hidden])>:nth-child(5){animation-delay:.16s}
.vista:not([hidden])>:nth-child(n+6){animation-delay:.2s}
/* Hojas que suben desde abajo */
.sheet:not([hidden]),#pSheet:not([hidden]){animation:sxFunde .22s ease both}
.sheet:not([hidden])>div,#pSheet:not([hidden])>div{animation:sxSube .34s cubic-bezier(.2,.8,.25,1) both}
/* Ícono del menú que rebota al elegirlo */
@keyframes sxRebote{0%{scale:1}40%{scale:1.18}70%{scale:.96}100%{scale:1}}
nav button.sx-on svg{animation:sxRebote .42s ease}
/* Porción, vaso o meta que se marca */
@keyframes sxPop{0%{scale:1}35%{scale:1.1}65%{scale:.97}100%{scale:1}}
.sx-pop{animation:sxPop .38s cubic-bezier(.3,.7,.4,1.4)}
.it.sx-pop i,.chk.sx-pop{animation:sxPop .38s ease}
/* Onda de agua al marcar un vaso */
html .dot{position:relative;overflow:visible}
@keyframes sxOla{from{opacity:.7;scale:.8}to{opacity:0;scale:1.9}}
.dot.sx-ola::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid var(--blue);animation:sxOla .6s ease-out forwards;pointer-events:none}
@keyframes sxPlato{0%{scale:1}40%{scale:1.025}100%{scale:1}}
#plato.sx-late{animation:sxPlato .45s ease}
/* La comida de ahora respira suave para guiar la vista */
@keyframes sxRespira{0%{opacity:.55;scale:.92}70%{opacity:0;scale:1.35}100%{opacity:0;scale:1.35}}
.meal.ahora .hr::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid var(--acc);animation:sxRespira 2.8s ease-out infinite;pointer-events:none}
/* Mensaje que sube con suavidad; los logros llevan la marca */
html #toast{translate:0 10px;transition:opacity .3s,translate .38s cubic-bezier(.2,.8,.25,1.2)}
html #toast.on{translate:0 0}
html #toast{width:max-content;max-width:calc(100vw - 32px)}
html #toast.sx-logro{background:linear-gradient(120deg,#5b2a86,#0f6b3e);color:#fff;box-shadow:0 12px 28px -10px rgba(91,42,134,.6)}
html #toast.sx-logro::before{content:"✦ ";color:#c8f0d6}
/* Chispas y pétalos de celebración */
.sx-onda{position:fixed;z-index:70;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid var(--acc,#8e3fc4);pointer-events:none;animation:sxOnda .5s ease-out forwards}
@keyframes sxOnda{from{transform:scale(.3);opacity:.8}to{transform:scale(1.5);opacity:0}}
.sx-chispas{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:30}
.sx-chispas i{position:absolute;left:-6px;top:-6px;width:12px;height:12px;font-style:normal;font-size:13px;line-height:12px;text-align:center;animation:sxChispa .75s cubic-bezier(.15,.7,.3,1) forwards}
@keyframes sxChispa{0%{opacity:0;transform:translate(0,0) scale(.3)}20%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1) rotate(var(--r))}}
.sx-fiesta{position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden}
.sx-fiesta i{position:absolute;top:-18px;width:12px;height:12px;animation:sxCae var(--t) cubic-bezier(.35,.1,.6,1) forwards}
.sx-fiesta i.p{border-radius:60% 0 60% 0}.sx-fiesta i.c{border-radius:50%;width:8px;height:8px}
.sx-fiesta i.e{background:none!important;color:var(--k);font-size:15px;font-style:normal;line-height:12px}
@keyframes sxCae{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(var(--s),52vh) rotate(200deg)}100%{transform:translate(calc(var(--s)*-.4),106vh) rotate(420deg);opacity:.5}}
@keyframes sxBrillo{0%{opacity:0}25%{opacity:1}100%{opacity:0}}
.sx-fiesta::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 30%,rgba(200,240,214,.35),rgba(214,180,242,.18) 55%,transparent 75%);animation:sxBrillo 1.4s ease forwards}
/* Secciones que se abren (ejemplos de comida, guías, tablas) */
details[open]>:not(summary){animation:sxSube .32s cubic-bezier(.2,.8,.25,1) both}
summary{transition:color .2s}
/* Hojas: barrita para arrastrar hacia abajo y cerrar */
.sheet>div,#pSheet>div{position:relative}
.sheet>div::before,#pSheet>div::before{content:"";position:absolute;top:8px;left:50%;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:color-mix(in srgb,var(--mut) 45%,transparent);z-index:2}
.sx-arrastra{transition:none!important;animation:none!important}
/* Encabezado: la hoja decorativa flota muy lento */
@keyframes sxFlota{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(-6px,6px) rotate(-4deg)}}
/* Pauta: el gráfico de energía se dibuja y las cifras cuentan */
@keyframes sxTrazo{from{stroke-dasharray:0 400}}
.sx-entra .dona circle{animation:sxTrazo .9s cubic-bezier(.3,.7,.3,1) both}
.sx-entra .dona circle:nth-of-type(2){animation-delay:.12s}.sx-entra .dona circle:nth-of-type(3){animation-delay:.24s}
.sx-entra .mt>div{animation:sxSube .45s cubic-bezier(.2,.8,.25,1) both}
.sx-entra .mt>div:nth-child(2){animation-delay:.08s}.sx-entra .mt>div:nth-child(3){animation-delay:.16s}
/* InBody: al abrirlo, los marcadores se deslizan a su lugar y la línea se dibuja */
@keyframes sxPin{from{left:0;opacity:0}}
.sx-entra .pin{animation:sxPin .9s cubic-bezier(.3,.8,.3,1.1) both}
@keyframes sxCrece{from{transform:scaleX(0)}}
.sx-entra .esc .z{transform-origin:left;animation:sxCrece .6s ease both}
.sx-entra #cuerpo,.sx-entra .comp svg{animation:sxFunde .6s ease both}
@keyframes sxPunto{from{opacity:0;transform:scale(.2)}}
#graf.sx-dib circle{transform-box:fill-box;transform-origin:center;animation:sxPunto .35s cubic-bezier(.3,.7,.4,1.5) both}
#graf.sx-dib text{animation:sxFunde .4s ease both}
/* Metas de la semana y biblioteca */
@keyframes sxPulso{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--c,#17a673) 35%,transparent)}100%{box-shadow:0 0 0 14px transparent}}
.meta.sx-pulso{border-radius:18px;animation:sxPulso .7s ease-out}
.mat{transition:translate .2s ease,box-shadow .2s ease}
.mat:active{translate:0 2px;box-shadow:0 6px 16px -14px rgba(8,58,30,.45)}
.fav.sx-pop svg{animation:sxPop .45s cubic-bezier(.3,.7,.4,1.6)}
/* Avisos: la opción elegida se ve encendida; la campana se mece al probar */
html .hrs label{transition:background .2s,color .2s;cursor:pointer}
html .hrs label:has(input:checked){background:var(--g);color:#fff}
.hrs input,#auth input[type=checkbox]{accent-color:var(--acc);width:20px;height:20px}
@keyframes sxCampana{0%,100%{rotate:0}15%{rotate:14deg}30%{rotate:-12deg}45%{rotate:8deg}60%{rotate:-5deg}75%{rotate:2deg}}
nav button[data-v="rec"].sx-campana svg{animation:sxCampana .9s ease;transform-origin:50% 10%}
/* Fotos de comidas: destello de cámara al enviar */
@keyframes sxFlash{0%{opacity:.85}100%{opacity:0}}
.sx-flash{position:fixed;inset:0;background:#fff;pointer-events:none;z-index:40;animation:sxFlash .45s ease-out forwards}
/* Ingreso: la tarjeta aparece suave, los campos se iluminan y un error se sacude */
#auth .box{animation:sxSube .45s cubic-bezier(.2,.8,.25,1) both}
#auth input:not([type=checkbox]){transition:border-color .2s,box-shadow .2s}
#auth input:not([type=checkbox]):focus{border-color:var(--acc);box-shadow:0 0 0 4px color-mix(in srgb,var(--acc) 18%,transparent);outline:none}
#auth .btn:not(:disabled){transition:filter .25s,scale .16s}
@keyframes sxSacude{0%,100%{translate:0}20%{translate:-8px}40%{translate:7px}60%{translate:-5px}80%{translate:3px}}
#auth .box.sx-error{animation:sxSacude .42s ease}
input:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
/* Rendimiento: lo que se mueve sin parar se detiene cuando no está en pantalla */
.sx-fuera,.sx-fuera *{animation-play-state:paused!important}
/* En iPhone el desenfoque detrás del menú se recalcula con cada animación: se cambia por un fondo casi sólido */
@supports (-webkit-touch-callout:none){nav{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:color-mix(in srgb,var(--card) 97%,transparent)!important}}
/* Ajustes de sonidos y vibración */
.sxFila{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line)}
.sxFila:first-of-type{border-top:0}
.sxVol input{flex:0 0 46%;accent-color:var(--acc);height:44px}.sxVol label{flex:1}.sxFila small{display:block;color:var(--mut);font-size:14px;line-height:1.35}
/* Sin movimiento: cuando el teléfono lo pide o la paciente apaga las animaciones */
:root[data-sx-quieto] *,:root[data-sx-quieto] *::before,:root[data-sx-quieto] *::after{animation:none!important;transition:none!important;scale:none!important}
:root[data-sx-quieto] .sx-fiesta,:root[data-sx-quieto] .sx-chispas{display:none}
`;
const st=document.createElement('style');st.id='sx-css';st.textContent=css;document.head.appendChild(st);
aplicarMov();
if(mqMov.addEventListener)mqMov.addEventListener('change',()=>{aplicarMov();pintarAjustes()});

/* ===== Vibración ===== */
let iosSw=null,vibBloq=false,enHaptico=false;
const enMarco=(()=>{try{return window.top!==window}catch(_){return true}})();
/* Android: muchos motores no alcanzan a moverse con pulsos de menos de ~20 ms (por eso «no vibraba nada»);
   cada golpe dura al menos 24 ms y las pausas se respetan */
const pulso=p=>Array.isArray(p)?p.map((v,k)=>k%2?v:Math.max(24,v)):Math.max(24,p);
/* iPhone: una página web no puede vibrar de verdad. Además del toque leve de iOS 18+, se ve una onda en el punto que tocó */
let toqueXY=null;
document.addEventListener('pointerdown',e=>{toqueXY={x:e.clientX,y:e.clientY,t:Date.now()}},true);
function onda(){
 if(!movOk()||!toqueXY||Date.now()-toqueXY.t>900)return;
 const o=document.createElement('i');o.className='sx-onda';o.style.left=toqueXY.x+'px';o.style.top=toqueXY.y+'px';
 document.body.appendChild(o);setTimeout(()=>o.remove(),520);
}
function vibrar(p){
 if(!cfg.vib||document.visibilityState!=='visible')return;
 try{
  if(vibraNativo){if(navigator.vibrate(pulso(p))===false&&!vibBloq){vibBloq=true;pintarAjustes()}return}
  if(esIOS){
   onda();
   /* iOS 18+: tocar un interruptor nativo produce un toque háptico; en versiones antiguas no pasa nada */
   /* dentro de la vista previa (un marco) iPhone no deja sentir este toque: no se intenta */
   if(enHaptico||enMarco)return;
   if(!iosSw){iosSw=document.createElement('label');iosSw.setAttribute('aria-hidden','true');iosSw.setAttribute('data-sx-haptico','');iosSw.style.cssText='position:fixed;left:-60px;top:0;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none';
    const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.tabIndex=-1;iosSw.appendChild(i);document.body.appendChild(iosSw)}
   const n=Array.isArray(p)?Math.ceil(p.length/2):1;
   /* el clic de este interruptor oculto no debe volver a pedir vibración (en iPhone eso creaba clics sin fin) */
   for(let k=0;k<Math.min(n,3);k++)setTimeout(()=>{enHaptico=true;try{iosSw.click()}finally{enHaptico=false}},k*70);
  }
 }catch(_){}
}

/* ===== Sonidos: síntesis suave, sin archivos que descargar ===== */
let ctx=null,salida=null,ruido=null;
/* volumen: 0 a 1 en el ajuste; la ganancia es alta porque los parlantes de teléfono suenan bajo */
const volGain=()=>Math.pow(Math.max(0,Math.min(1,cfg.vol==null?.8:cfg.vol)),1.6)*9;
function audio(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
 if(!ctx){
  try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(_){}/* respeta el modo silencio y no corta la música */
  ctx=new AC();const comp=ctx.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=3;comp.attack.value=.003;comp.release.value=.15;
  /* limitador final: sube el volumen sin que se distorsione en el parlante del teléfono */
  const lim=ctx.createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.1;
  salida=ctx.createGain();salida.gain.value=volGain();salida.connect(comp);comp.connect(lim);lim.connect(ctx.destination);
  const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;ruido=b;
 }
 reanudar(ctx);
 if(crudos[AGUA])decodificar(AGUA);
 return ctx;
}
/* iPhone deja el audio en pausa ("suspended") o cortado ("interrupted") tras una llamada, otra app con sonido,
   Siri o la pantalla bloqueada; a veces queda "running" pero mudo al volver desde segundo plano. Por eso:
   se reanuda en cualquier estado que no sea "running", y al volver a la app se crea un audio nuevo con el próximo toque. */
function reanudar(c){if(c&&c.state!=='running'&&c.state!=='closed'){try{const r=c.resume();if(r&&r.catch)r.catch(()=>{})}catch(_){}}}
let renovar=false;
function revivir(){
 if(!cfg.son)return;
 if(ctx&&(renovar||ctx.state==='closed')){const v=ctx;ctx=null;salida=null;try{const r=v.close();if(r&&r.catch)r.catch(()=>{})}catch(_){}for(const k in MUESTRAS)delete MUESTRAS[k];for(const k in listas)delete listas[k]}
 renovar=false;precargar();const c=audio();if(!c)return;
 /* un sonido mudo dentro del toque deja el audio habilitado en iPhone */
 if(c.state!=='running'){try{const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0)}catch(_){}}
}
const alSalir=()=>{if(ctx)renovar=true};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')alSalir()});
addEventListener('pagehide',alSalir);addEventListener('pageshow',e=>{if(e.persisted)alSalir()});
/* campana delicada: fundamental + parcial alto muy leve */
function campana(f,t,dur,vol,glide){
 (f>900?[[.5,.4],[1,1],[2.76,.16],[5.4,.04]]:[[1,1],[2,.25],[2.76,.12]]).forEach(([m,v])=>{
  const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f*m,t);
  if(glide)o.frequency.exponentialRampToValueAtTime(glide*m,t+dur*.45);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol*v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur*(m>1?.5:m<1?.8:1));
  o.connect(g);g.connect(salida);o.start(t);o.stop(t+dur+.05);
 });
}
/* aire: un soplo filtrado que sube y se va */
function aire(t,dur,vol,desde=3500,hasta=9000){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=ruido;s.loop=true;
 f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(desde,t);f.frequency.exponentialRampToValueAtTime(hasta,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 s.connect(f);f.connect(g);g.connect(salida);s.start(t);s.stop(t+dur+.05);
}
/* ruido filtrado con pulso: da textura de líquido (sorbo, chorro) */
function textura(t,dur,vol,f0,f1,q,pulso){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),am=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();
 s.buffer=ruido;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.04,dur*.2));g.gain.setValueAtTime(vol,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 lfo.frequency.value=pulso;lg.gain.value=.45;am.gain.value=.55;lfo.connect(lg);lg.connect(am.gain);
 s.connect(f);f.connect(g);g.connect(am);am.connect(salida);s.start(t);s.stop(t+dur+.05);lfo.start(t);lfo.stop(t+dur+.05);
}
const SON={
 toque:t=>campana(1568,t,.14,.22),
 suelta:t=>campana(1046.5,t,.1,.2),
 nav:t=>campana(2093,t,.08,.18),
 /* agua: un chorrito breve y dos burbujas que suben */
 /* agua: grabación real (fuente, jarro o vaso; ver sonidos/CREDITOS.md) */
 gota:t=>muestra(AGUA,t),
 corazon:t=>{campana(1174.7,t,.25,.12);campana(1568,t+.08,.35,.11)},
 abre:t=>aire(t,.28,.1,1200,4500),
 cierra:t=>aire(t,.22,.09,4500,1200),
 pliega:t=>campana(1318.5,t,.1,.1),
 foto:t=>{aire(t,.07,.05,3000,6000);aire(t+.09,.06,.04,4000,7000);campana(1975.5,t+.2,.6,.035)},
 campana:t=>{[0,.18,.36].forEach((d,i)=>campana(2349.3,t+d,.7,.05-i*.012))},
 error:t=>{campana(659.3,t,.16,.12);campana(523.3,t+.12,.22,.11)},
 entra:t=>{aire(t,.5,.015);campana(1318.5,t+.05,.6,.04);campana(1760,t+.15,.8,.035)},
 logro:t=>{aire(t,.4,.018);campana(1318.5,t,.7,.06);campana(1975.5,t+.09,.85,.05)},
 fiesta:t=>{aire(t,1.1,.035,2500,10000);[1046.5,1318.5,1568,1975.5,2637].forEach((f,i)=>campana(f,t+.05+i*.075,1.1,.05));campana(3951,t+.48,1.3,.02)}
};
/* Grabaciones: se bajan una vez (unos 10 KB cada una) y se guardan decodificadas */
const MUESTRAS={},crudos={},listas={};
/* sonido del agua elegido por Constanza (25 dic, 15:07): plop */
const AGUA='plop';
function precargar(){if(crudos[AGUA])return;crudos[AGUA]=fetch('sonidos/agua-'+AGUA+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)}
function decodificar(n){precargar();if(!ctx)return Promise.resolve(null);if(!listas[n])listas[n]=crudos[n].then(ab=>ab&&ctx?new Promise(ok=>ctx.decodeAudioData(ab.slice(0),b=>{MUESTRAS[n]=b;ok(b)},()=>ok(null))):null);return listas[n]}
function tocar(b,t){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=1/9;s.connect(g);g.connect(salida);s.start(Math.max(t,ctx.currentTime))}
/* la primera vez espera a que el archivo esté listo (es un instante) */
function muestra(n,t){const b=MUESTRAS[n];if(b){tocar(b,t);return true}const t0=performance.now();decodificar(n).then(x=>{if(x&&performance.now()-t0<1500)tocar(x,ctx.currentTime+.01)});return true}
function sonar(k){if(!cfg.son)return;try{const c=audio();if(c&&SON[k])SON[k](c.currentTime+.01)}catch(_){}}

/* ===== Efectos visuales ===== */
const MARCA=['#8e3fc4','#b57edc','#d6b4f2','#0f6b3e','#17a673','#7ee0a8','#e9c46a'];
let ultimo={x:innerWidth/2,y:innerHeight/2};
function chispas(x,y,n=10){
 if(!movOk())return;
 const c=document.createElement('div');c.className='sx-chispas';c.style.transform=`translate(${x}px,${y}px)`;
 c.innerHTML=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2+Math.random()*.5,d=30+Math.random()*26;
  return `<i style="--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d}px;--r:${Math.random()*180-90}deg;color:${MARCA[i%MARCA.length]};animation-delay:${Math.random()*.06}s">${i%3?'●':'✦'}</i>`}).join('');
 c.querySelectorAll('i').forEach((e,i)=>{if(i%3)e.style.fontSize='7px'});
 document.body.appendChild(c);setTimeout(()=>c.remove(),900);
}
function centro(el){const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}
function fiestaVisual(){
 if(!movOk())return;
 const c=document.createElement('div');c.className='sx-fiesta';
 c.innerHTML=Array.from({length:46},(_,i)=>{const k=MARCA[i%MARCA.length],tipo=i%4===0?'e':i%2?'p':'c';
  return `<i class="${tipo}" style="left:${Math.random()*100}%;background:${k};--k:${k};--s:${Math.random()*60-30}px;--t:${(1.9+Math.random()*1.1).toFixed(2)}s;animation-delay:${(Math.random()*.45).toFixed(2)}s">${tipo==='e'?'✦':''}</i>`}).join('');
 document.body.appendChild(c);setTimeout(()=>c.remove(),3800);
}
function brilloToast(){const t=document.getElementById('toast');if(!t)return;t.classList.add('sx-logro');clearTimeout(brilloToast.t);brilloToast.t=setTimeout(()=>t.classList.remove('sx-logro'),2600)}
const tras=f=>requestAnimationFrame(()=>requestAnimationFrame(f));

/* ===== Lo que pasa al tocar ===== */
const MARCAS=['k','s','a','wd','todo','turno','fav'];
document.addEventListener('click',e=>{
 if(enHaptico||(e.target.closest&&e.target.closest('[data-sx-haptico]')))return;
 const b=e.target.closest&&e.target.closest('button');
 if(!b){const m=e.target.closest&&e.target.closest('.mat,.cta,label');
  /* una etiqueta de un campo de texto no vibra: el toque leve de iPhone movía el foco y cerraba el teclado */
  const ctl=m&&m.tagName==='LABEL'&&(m.control||null);if(ctl&&/^(INPUT|TEXTAREA|SELECT)$/.test(ctl.tagName)&&!/^(checkbox|radio)$/.test(ctl.type))return;
  if(m&&!m.closest('[data-sx-ajustes]'))vibrar(4);return}
 if(b.disabled)return;
 if(b.closest('[data-sx-ajustes]'))return;
 ultimo=e.clientX||e.clientY?{x:e.clientX,y:e.clientY}:centro(b);
 const ds=b.dataset,attr=MARCAS.find(k=>ds[k]!=null);
 if(ds.v){vibrar(5);sonar('nav');const v=ds.v;tras(()=>{const n=document.querySelector(`nav button[data-v="${v}"]`);if(n){n.classList.remove('sx-on');void n.offsetWidth;n.classList.add('sx-on')}
  if(v==='plan'||v==='prog')entrada('v-'+v);if(v==='prog'){animarInBody();dibujarGraf()}});return}
 if(ds.var!=null){vibrar(5);sonar('toque');tras(dibujarGraf);return}
 if(b.id==='pushTest'){vibrar([10,60,10]);sonar('campana');const n=document.querySelector('nav button[data-v="rec"]');if(n){n.classList.remove('sx-campana');void n.offsetWidth;n.classList.add('sx-campana')}return}
 if(!attr){vibrar(4);sonar('pliega');return}
 const nombre=attr==='wd'?'data-wd':'data-'+attr,val=b.getAttribute(nombre),sel=`[${nombre}="${CSS.escape(val)}"]`;
 const antesOn=b.classList.contains('on');
 /* Vibración y sonido van en el mismo instante del toque: los teléfonos solo los permiten ahí */
 let on;
 if(attr==='todo'||attr==='turno')on=true;
 else if(attr==='a')on=document.querySelectorAll('#agua .dot.on').length!==(+val)+1;
 else on=!antesOn;
 if(attr==='a'){vibrar(on?10:4);sonar(on?'gota':'suelta')}else{vibrar(on?8:4);sonar(on?(attr==='fav'?'corazon':'toque'):'suelta')}
 tras(()=>{
  const n=document.querySelector(sel);
  if(attr==='a'&&n){n.classList.add('sx-ola');setTimeout(()=>n.classList.remove('sx-ola'),650)}
  if(on&&n&&attr!=='todo')n.classList.add('sx-pop');
  if(on&&attr==='fav'&&n){const c=centro(n);chispas(c.x,c.y,8)}
  if(attr==='wd'&&on&&n)n.closest('.meta')&&n.closest('.meta').classList.add('sx-pulso');
  if(on&&(attr==='k'||attr==='todo'||attr==='a'||attr==='s')){const p=document.getElementById('plato');if(p&&movOk()){p.classList.remove('sx-late');void p.getBoundingClientRect();p.classList.add('sx-late')}}
 });
},true);
/* Interruptores de avisos (casillas) */
document.addEventListener('change',e=>{const c=e.target;if(enHaptico)return;if(c&&c.type==='checkbox'&&!c.hasAttribute('switch'))vibrar(c.checked?8:4)});

/* Al entrar a Pauta o InBody, sus gráficos se dibujan una vez */
function entrada(id){const v=document.getElementById(id);if(!v||!movOk())return;v.classList.remove('sx-entra');void v.offsetWidth;v.classList.add('sx-entra');clearTimeout(entrada[id]);entrada[id]=setTimeout(()=>v.classList.remove('sx-entra'),1500);
 if(id==='v-plan')v.querySelectorAll('.mt b,.dona text:first-of-type').forEach(contar)}
/* Una cifra que sube desde cero hasta su valor (por ejemplo 236 g) */
function contar(el){const m=/^(\d+)(\D.*)?$/.exec(el.textContent.trim());if(!m||el.dataset.sxc)return;const v=+m[1],r=m[2]||'',t0=performance.now();el.dataset.sxc=1;
 const paso=now=>{const k=Math.min(1,(now-t0)/800),e=1-Math.pow(1-k,3);el.textContent=Math.round(v*e)+r;if(k<1)requestAnimationFrame(paso);else{el.textContent=v+r;delete el.dataset.sxc}};requestAnimationFrame(paso)}
/* La línea de tu evolución se dibuja de izquierda a derecha */
function dibujarGraf(){const g=document.getElementById('graf'),pl=g&&g.querySelector('polyline');if(!pl||!movOk())return;
 pl.setAttribute('pathLength','1');pl.style.transition='none';pl.style.strokeDasharray='1';pl.style.strokeDashoffset='1';void pl.getBoundingClientRect();
 pl.style.transition='stroke-dashoffset 1s cubic-bezier(.3,.7,.3,1)';pl.style.strokeDashoffset='0';
 const cs=g.querySelectorAll('circle'),n=cs.length;cs.forEach((c,i)=>c.style.animationDelay=(n>1?i/(n-1)*.8:0)+'s');
 g.querySelectorAll('text').forEach((t,i)=>t.style.animationDelay=.5+'s');
 g.classList.remove('sx-dib');void g.getBoundingClientRect();g.classList.add('sx-dib');clearTimeout(dibujarGraf.t);dibujarGraf.t=setTimeout(()=>g.classList.remove('sx-dib'),1600)}
/* InBody: el número y el arco se llenan al abrir tus resultados */
function animarInBody(){
 const b=document.getElementById('punt'),g=document.querySelector('#gauge path:last-child');
 const v=b&&parseInt(b.textContent,10);if(!b||isNaN(v)||!movOk())return;
 const t0=performance.now(),dur=900,ease=x=>1-Math.pow(1-x,3);
 let L=null;if(g){const da=(g.getAttribute('stroke-dasharray')||'').split(/\s+/).map(Number);if(da.length===2){L=da;g.setAttribute('stroke-dasharray',`0 ${da[1]}`)}}
 const paso=now=>{const k=Math.min(1,(now-t0)/dur),e=ease(k);b.textContent=Math.round(v*e);if(g&&L)g.setAttribute('stroke-dasharray',`${L[0]*e} ${L[1]}`);if(k<1)requestAnimationFrame(paso);else{b.textContent=v;if(g&&L)g.setAttribute('stroke-dasharray',L.join(' '))}};
 requestAnimationFrame(paso);
}

/* Abrir y cerrar secciones plegables */
document.addEventListener('toggle',e=>{const d=e.target;if(d.tagName!=='DETAILS'||!d.dataset.sxToque)return;delete d.dataset.sxToque;vibrar(4);sonar(d.open?'pliega':'suelta')},true);
document.addEventListener('click',e=>{const sm=e.target.closest&&e.target.closest('summary');if(sm&&sm.parentElement)sm.parentElement.dataset.sxToque=1},true);

/* Hojas (material de la biblioteca, perfil): suenan al abrir y cerrar, y se cierran arrastrando hacia abajo */
function vigilarHoja(id,arrastre){const h=document.getElementById(id);if(!h)return;let antes=h.hidden;
 new MutationObserver(()=>{if(h.hidden===antes)return;antes=h.hidden;sonar(h.hidden?'cierra':'abre');if(!h.hidden){const p=h.firstElementChild;if(p){p.style.transform='';p.style.transition=''}}}).observe(h,{attributes:true,attributeFilter:['hidden']});
 if(!arrastre)return;
 let y0=null,dy=0,panel=null;
 h.addEventListener('touchstart',e=>{panel=h.firstElementChild;if(!panel||e.touches.length!==1)return;const t=e.touches[0],r=panel.getBoundingClientRect();
  /* solo desde la parte de arriba, o cuando el contenido ya está arriba del todo */
  const sc=panel.scrollTop>0||[...panel.querySelectorAll('*')].some(x=>x.scrollTop>0);if(sc&&t.clientY-r.top>60)return;y0=t.clientY;dy=0},{passive:true});
 h.addEventListener('touchmove',e=>{if(y0==null||!panel)return;dy=Math.max(0,e.touches[0].clientY-y0);if(dy>4){panel.classList.add('sx-arrastra');panel.style.transform=`translateY(${dy}px)`;h.style.background=`rgba(10,30,20,${Math.max(.1,.45-dy/600)})`}},{passive:true});
 h.addEventListener('touchend',()=>{if(y0==null||!panel)return;y0=null;panel.classList.remove('sx-arrastra');h.style.background='';
  if(dy>110){vibrar(6);panel.style.transition='transform .2s ease-in';panel.style.transform='translateY(100%)';setTimeout(()=>{h.hidden=true;panel.style.transform='';panel.style.transition=''},190)}
  else{panel.style.transition='transform .3s cubic-bezier(.2,.8,.25,1.2)';panel.style.transform=''}});
}
/* Ingreso: si hay un error el recuadro se sacude; al entrar suena un destello */
function vigilarIngreso(){const a=document.getElementById('auth');if(!a)return;let antes=a.hidden,err='';
 new MutationObserver(()=>{const e=a.querySelector('#aErr'),t=e?e.textContent.trim():'';
  if(t&&t!==err){const bx=a.querySelector('.box');if(bx){bx.classList.remove('sx-error');void bx.offsetWidth;bx.classList.add('sx-error')}vibrar([30,40,30]);sonar('error')}err=t;
  if(a.hidden!==antes){antes=a.hidden;if(a.hidden){sonar('entra');vibrar([10,40,14])}}}).observe(a,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true,characterData:true});
}
/* Pausa las animaciones continuas (olas, comida de ahora, mascota) fuera de la pantalla o con la app en segundo plano */
function vigilarRendimiento(){if(!('IntersectionObserver' in window))return;
 const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('sx-fuera',!e.isIntersecting)),{rootMargin:'80px'});
 const vistos=new WeakSet(),obs=el=>{if(el&&!vistos.has(el)){vistos.add(el);io.observe(el)}};
 const buscar=()=>{['bot','comidas'].forEach(id=>obs(document.getElementById(id)));document.querySelectorAll('header,.masc').forEach(obs)};
 buscar();new MutationObserver(()=>{clearTimeout(buscar.t);buscar.t=setTimeout(buscar,300)}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('sx-fuera',document.visibilityState!=='visible'));
}
function montarExtras(){vigilarRendimiento();['sheet','pSheet'].forEach(id=>vigilarHoja(id,true));['fPro','fView'].forEach(id=>vigilarHoja(id,false));vigilarIngreso()}

/* ===== Ajustes: tarjeta en Avisos ===== */
function sw(id,on,txt,sub){return `<div class="sxFila"><div><b>${txt}</b><small>${sub}</small></div><button type="button" class="ios${on?' on':''}" role="switch" aria-checked="${on}" aria-label="${txt}" data-sx="${id}"><span></span></button></div>`}
function pintarAjustes(){
 const el=document.getElementById('sxAjustes');if(!el)return;
 const reduce=mqMov.matches;
 el.innerHTML=`<h3>Sonidos y vibración</h3><p class="mut">Pequeños detalles al marcar tus comidas, tu agua y tus metas. Puedes apagarlos cuando quieras; se guardan solo en este teléfono.</p>`+
  sw('son',cfg.son,'Sonidos suaves','Toques, gotas de agua y un destello delicado al cumplir tus metas. Si tu teléfono está en silencio, no suenan.')+
  `<div class="sxFila sxVol"${cfg.son?'':' hidden'}><label for="sxVol"><b>Volumen</b><small>También depende del volumen de tu teléfono.</small></label><input type="range" id="sxVol" min="10" max="100" step="5" value="${Math.round((cfg.vol==null?.8:cfg.vol)*100)}" aria-label="Volumen de los sonidos"></div>`+
  (puedeVibrar?sw('vib',cfg.vib,'Vibración',(esIOS?'Un toque leve al marcar (iPhone con iOS 18 o más nuevo).':'Una vibración breve al marcar y al cumplir una meta.')+(enMarco||vibBloq?' En esta vista previa el teléfono bloquea la vibración; vibra cuando la app está instalada en tu pantalla de inicio.':'')):'')+
  sw('mov',cfg.mov&&!reduce,'Animaciones',reduce?'Tu teléfono pide reducir el movimiento, así que la app no anima nada.':'Transiciones suaves y pequeñas celebraciones.')+
  `<button type="button" class="btn2" data-sx="probar" style="width:100%;margin-top:10px">Probar efectos</button>`;
 const m=el.querySelector('[data-sx="mov"]');if(m&&reduce){m.disabled=true;m.style.opacity=.5}
}
function montarAjustes(){
 const v=document.getElementById('v-rec');if(!v||document.getElementById('sxAjustes'))return;
 const c=document.createElement('div');c.className='card';c.id='sxAjustes';c.setAttribute('data-sx-ajustes','');
 v.appendChild(c);pintarAjustes();
 c.addEventListener('input',e=>{if(e.target.id!=='sxVol')return;cfg.vol=+e.target.value/100;guardar();if(salida)salida.gain.value=volGain()});
 c.addEventListener('change',e=>{if(e.target.id==='sxVol')sonar('logro')});
 c.addEventListener('click',e=>{const b=e.target.closest('[data-sx]');if(!b||b.disabled)return;const k=b.dataset.sx;
  if(k==='probar'){const r=b.getBoundingClientRect();ultimo={x:r.left+r.width/2,y:r.top};api.logro();return}
  cfg[k]=!cfg[k];guardar();aplicarMov();pintarAjustes();
  if(k==='son'&&cfg.son)sonar('logro');if(k==='vib'&&cfg.vib)vibrar([12,50,18]);if(!(k==='vib'&&cfg.vib))vibrar(6);
 });
}
const montar=()=>{montarAjustes();montarExtras()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',montar);else montar();
/* El sonido se habilita con un toque (requisito de iPhone y Android). Se revisa en cada toque, no solo el primero,
   para que vuelva solo si iPhone lo cortó mientras la app estaba abierta o en segundo plano */
/* Al tocar un campo de texto no se toca el audio: en iPhone, activar el sonido en ese mismo toque
   le quitaba el permiso al campo y el teclado no se abría (pasaba en la pantalla para entrar) */
const enCampo=e=>{const t=e&&e.target;return !!(t&&t.closest&&t.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=""],[contenteditable=true]'))};
window.NUT_EN_CAMPO=enCampo;
['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>addEventListener(ev,e=>{if(!enCampo(e))revivir()},true));

/* ===== API para la app ===== */
const api={
 /* logro pequeño: comida completa, meta cumplida, meta de agua. sel: dónde nacen las chispas (si no, donde tocó) */
 logro(sel){vibrar([12,50,18]);sonar('logro');tras(()=>{const el=sel&&document.querySelector(sel),p=el?centro(el):ultimo;chispas(p.x,p.y,12);brilloToast()})},
 /* logro grande: pauta del día completa o todas las metas de la semana */
 fiesta(){fiestaVisual();vibrar([16,60,16,60,30]);sonar('fiesta');tras(brilloToast)},
 /* foto de comida enviada: destello de cámara */
 foto(){vibrar([8,40,12]);sonar('foto');if(movOk()){const f=document.createElement('div');f.className='sx-flash';document.body.appendChild(f);setTimeout(()=>f.remove(),500)}},
 sonar:k=>sonar(k),vibrar:p=>vibrar(p),
 ajustes:()=>Object.assign({},cfg)
};
window.NUT_SENT=api;
})();
