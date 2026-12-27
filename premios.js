/* ===== Resumen del mes y premios (premios.js) =====
   Calendario del mes: qué días registró la paciente, cuáles no y en cuáles llegó a su meta.
   Premios: con los días que registra (se suman, nunca se pierden) su bacteria (Bifi, Lacto o Akki)
   gana accesorios, y además hay insignias. Sin puntos ni ranking (decisión de Constanza, 25 dic 2026).
   Nunca usa el peso. Usa los datos que la app ya guarda y su propio registro «nut-premios». */
(()=>{
'use strict';

/* ---------- reglas (Constanza puede cambiarlas aquí) ---------- */
const META=80; /* meta mayor del día: al menos 80% de la pauta (el calendario la marca aparte del registro) */
/* premios por días con registro (acumulados, no se pierden) */
const PREMIOS=[
 {d:0},
 {d:3,acc:'brote'},
 {d:7,acc:'bufanda'},
 {d:14,acc:'lentes'},
 {d:21,acc:'flores'},
 {d:30,acc:'medalla'},
 {d:45,acc:'chef'},
 {d:60,acc:'corona'}
];
const ACC={
 brote:{n:'Brote en la cabeza',s:'cab'},
 bufanda:{n:'Bufanda morada',s:'cue'},
 lentes:{n:'Lentes de sol',s:'ojo'},
 flores:{n:'Corona de flores',s:'cab'},
 medalla:{n:'Medalla de oro',s:'cue'},
 chef:{n:'Gorro de chef',s:'cab'},
 corona:{n:'Corona dorada',s:'cab'}
};
/* dónde va cada accesorio en cada bacteria (coordenadas del dibujo de mascota.js) */
const ANC={bifi:{cab:[60,54,26],ojo:[60,82],cue:[60,97,34]},lacto:{cab:[60,19,30],ojo:[60,60],cue:[60,80,42]},akki:{cab:[58,52,30],ojo:[60,78],cue:[60,96,54]}};

const DEMO=()=>!window.NUT_PERFIL;
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const clave=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const deClave=k=>{const [a,m,d]=k.split('-').map(Number);return new Date(a,m-1,d)};
const lunesDe=k=>{const d=deClave(k);d.setDate(d.getDate()-((d.getDay()+6)%7));return clave(d)};
const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('es-CL');
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const perfilId=()=>{if(!DEMO())return 'me';try{return localStorage.getItem('nut-perfil')||'a'}catch(_){return 'a'}};
const KEY=()=>typeof PK==='function'?PK('nut-premios'):perfilId()+':nut-premios';

/* ---------- registro propio ---------- */
let reg=null,regK='';
function leer(){
 if(reg&&regK===KEY())return reg;regK=KEY();
 try{reg=JSON.parse(localStorage.getItem(KEY())||'null')}catch(_){reg=null}
 if(!reg||typeof reg!=='object')reg={};
 reg.d=reg.d||{};reg.w=reg.w||{};reg.eq=reg.eq||{};reg.ins=reg.ins||{};
 return reg;
}
function guardar(){
 try{localStorage.setItem(KEY(),JSON.stringify(reg))}catch(_){}
 if(window.NUT_GUARDAR)window.NUT_GUARDAR('nut-premios',reg);
}

/* ---------- datos de la app ---------- */
/* la app entrega sus datos con una función (enganche en renderHoy de index.html) */
let fuente=null;
const leerDatos=()=>{try{return fuente?fuente():window.NUT_COMP_DATOS?window.NUT_COMP_DATOS():null}catch(_){return null}};
function app(){
 const D=leerDatos(),dia=window.NUT_DIA||{};
 const hoyK=(D&&D.hoy)||dia.hoy||clave(new Date());
 const hist=Object.assign({},(D&&D.hist)||dia.hist||{});
 if(dia.p!=null)hist[hoyK]=dia.p;
 const metas=(D&&D.metas)||[],verd=D&&D.verd,verds=(D&&D.verds)||[];
 const sc=metas.filter(m=>m.dias.length>=m.m).length+(verd&&verds.length>=verd?1:0),st=metas.length+(verd?1:0);
 return {hoyK,hist,agua:!!(D&&D.agua&&D.agua.ok),lunes:(D&&D.lunes)||lunesDe(hoyK),sc,st,toast:D&&D.toast};
}

/* En la vista de prueba los días anteriores del mes que no tienen registro se rellenan con ejemplos (no se guardan) */
const azar=(s,n)=>{let h=2166136261^n;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return ((h>>>0)%10000)/10000};
function ejemplo(k){
 const r=azar(perfilId()+k,1);
 return {p:r<.1?0:r<.26?Math.round(35+azar(k,2)*40):r<.5?100:Math.round(80+azar(k,3)*19),a:azar(k,4)<.62,demo:true};
}

/* todos los días conocidos: {clave:{p,a,demo}} */
function dias(A){
 const R=reg,out={};
 Object.keys(A.hist).forEach(k=>{if(/^\d{4}-\d\d-\d\d$/.test(k)&&k<=A.hoyK)out[k]={p:Math.round(+A.hist[k]||0),a:!!(R.d[k]&&R.d[k].a)}});
 if(DEMO()){
  /* desde el día 1 del mes hasta ayer */
  const h=deClave(A.hoyK),d=new Date(h.getFullYear(),h.getMonth(),1);
  while(clave(d)<A.hoyK){const k=clave(d);if(!out[k])out[k]=ejemplo(k);else if(!R.d[k])out[k].a=ejemplo(k).a;d.setDate(d.getDate()+1)}
 }
 out[A.hoyK]={p:Math.round(+A.hist[A.hoyK]||0),a:A.agua};
 return out;
}
function semanas(A){
 const out=Object.assign({},reg.w);
 if(DEMO()){
  const h=deClave(A.hoyK),d=new Date(h.getFullYear(),h.getMonth(),1);d.setDate(d.getDate()-((d.getDay()+6)%7));
  while(clave(d)<A.lunes){const k=clave(d);if(!out[k]){const t=3;out[k]={c:Math.min(t,Math.floor(azar(k,5)*4.2)),t}}d.setDate(d.getDate()+7)}
 }
 out[A.lunes]={c:A.sc,t:A.st};
 return out;
}

/* ---------- cálculo ---------- */
function calcular(){
 leer();
 const A=app(),D=dias(A),W=semanas(A),ks=Object.keys(D).sort();
 let racha=0,mejor=0,ant=null,reg2=0;
 ks.forEach(k=>{
  if(D[k].p>0)reg2++;
  const seguido=ant&&Math.round((deClave(k)-deClave(ant))/864e5)===1;
  if(D[k].p>0){racha=(seguido?racha:0)+1}else if(k!==A.hoyK)racha=0;
  mejor=Math.max(mejor,racha);ant=k;
 });
 /* días seguidos con registro (si hoy aún no registra, cuenta hasta ayer) */
 let rAct=0;{const d=deClave(A.hoyK);if(!(D[A.hoyK].p>0))d.setDate(d.getDate()-1);while(D[clave(d)]&&D[clave(d)].p>0){rAct++;d.setDate(d.getDate()-1)}}
 let ni=0;PREMIOS.forEach((n,i)=>{if(reg2>=n.d)ni=i});
 return {A,D,W,ks,reg:reg2,rAct,mejor,ni};
}

/* ---------- insignias ---------- */
const INS=[
 {id:'primer',n:'Primer registro',d:'Registra tu primer día',c:'#17a673',ic:'<path d="M12 21V11"/><path d="M12 13c-4 0-6-3-6-6 4 0 6 2 6 6zM12 11c3 0 5-2 5-5-3 0-5 2-5 5z"/>'},
 {id:'meta1',n:'Primera meta',d:`Llega al ${META}% de tu pauta en un día`,c:'#0f6b3e',ic:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'},
 {id:'completo',n:'Día completo',d:'Completa el 100% de tu pauta',c:'#8e3fc4',ic:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'},
 {id:'racha3',n:'3 días seguidos',d:'Tres días seguidos con al menos la mitad de tu pauta',c:'#e0883a',ic:'<path d="M12 3c3 4 5 6 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/>'},
 {id:'racha7',n:'Semana seguida',d:'Siete días seguidos',c:'#d9534f',ic:'<path d="M12 3c3 4 5 6 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/><path d="M10 15h4"/>'},
 {id:'racha14',n:'Dos semanas',d:'Catorce días seguidos',c:'#b5651d',ic:'<path d="M7 4h10v4a5 5 0 01-10 0z"/><path d="M12 13v4M8 21h8M9 17h6"/>'},
 {id:'agua5',n:'Buena hidratación',d:'Cumple tu meta de agua 5 días',c:'#1e88e5',ic:'<path d="M12 3c3 4 6 7.2 6 11a6 6 0 01-12 0c0-3.8 3-7 6-11z"/>'},
 {id:'semana',n:'Semana redonda',d:'Cumple todas tus metas de una semana',c:'#7cc04f',ic:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>'},
 {id:'mes20',n:'Mes constante',d:'20 días con tu meta en un mismo mes',c:'#c9941a',ic:'<circle cx="12" cy="9" r="5"/><path d="M8.5 13l-1.5 8 5-3 5 3-1.5-8"/>'}
];
function ganadas(C){
 const out={},ks=C.ks,D=C.D;
 const primera=f=>{const k=ks.find(f);return k||null};
 const k1=primera(k=>D[k].p>0);if(k1)out.primer=k1;
 const k2=primera(k=>D[k].p>=META);if(k2)out.meta1=k2;
 const k3=primera(k=>D[k].p>=100);if(k3)out.completo=k3;
 let r=0,ant=null;ks.forEach(k=>{const seg=ant&&Math.round((deClave(k)-deClave(ant))/864e5)===1;if(D[k].p>=50){r=seg?r+1:1;if(r>=3&&!out.racha3)out.racha3=k;if(r>=7&&!out.racha7)out.racha7=k;if(r>=14&&!out.racha14)out.racha14=k}else r=0;ant=k});
 let ag=0;ks.forEach(k=>{if(D[k].a){ag++;if(ag===5)out.agua5=k}});
 const ws=Object.keys(C.W).sort().find(l=>C.W[l].t&&C.W[l].c>=C.W[l].t);if(ws)out.semana=ws;
 const pm={};ks.forEach(k=>{if(D[k].p>=META){const m=k.slice(0,7);pm[m]=(pm[m]||0)+1;if(pm[m]===20&&!out.mes20)out.mes20=k}});
 return out;
}

/* ---------- accesorios sobre la bacteria ---------- */
function dibAcc(id,t){
 const a=ANC[t]||ANC.lacto;
 if(id==='brote'){const [x,y]=a.cab;return `<g transform="translate(${x} ${y+1})"><path d="M0 0v-10" stroke="#3f7a12" stroke-width="2.6" stroke-linecap="round"/><path d="M0-8c-3-9-11-11-15-6 3 7 10 9 15 6z" fill="#6EB80D" stroke="#3f7a12" stroke-width="1"/><path d="M0-10c3-9 11-10 15-5-3 7-11 8-15 5z" fill="#17a673" stroke="#0f6b3e" stroke-width="1"/></g>`}
 if(id==='flores'){const [x,y,w]=a.cab,cs=['#ff8fb3','#b57be0','#ffffff','#f2a33a','#ff8fb3'];
  const fl=cs.map((c,i)=>{const fx=(i-2)*w/4.6,fy=-Math.cos((i-2)/2.4)*3-1;return `<g transform="translate(${fx.toFixed(1)} ${fy.toFixed(1)})">${[0,72,144,216,288].map(g=>`<circle cx="${(Math.cos(g*Math.PI/180)*2.8).toFixed(2)}" cy="${(Math.sin(g*Math.PI/180)*2.8).toFixed(2)}" r="2.5" fill="${c}" stroke="#8e3fc4" stroke-width=".5"/>`).join('')}<circle r="1.6" fill="#f2c230"/></g>`}).join('');
  return `<g transform="translate(${x} ${y+2})"><path d="M${-w/2} 0q${w/2} -7 ${w} 0" fill="none" stroke="#3f7a12" stroke-width="2.2" stroke-linecap="round"/>${fl}</g>`}
 if(id==='chef'){const [x,y]=a.cab;return `<g transform="translate(${x} ${y+2})"><path d="M-11 0v-8c-5 0-8-4-7-8 1-5 6-6 9-3 1-5 5-7 9-7s8 2 9 7c3-3 8-2 9 3 1 4-2 8-7 8V0z" fill="#fff" stroke="#9aa8a0" stroke-width="1.4" stroke-linejoin="round"/><rect x="-12" y="-4" width="24" height="6" rx="2" fill="#eef3ef" stroke="#9aa8a0" stroke-width="1.3"/><path d="M-4-10v5M4-10v5" stroke="#c9d3cc" stroke-width="1.2" stroke-linecap="round"/></g>`}
 if(id==='corona'){const [x,y]=a.cab;return `<g transform="translate(${x} ${y+2})"><path d="M-13 0l-2-14 8 7 7-11 7 11 8-7-2 14z" fill="#f2c230" stroke="#b9861a" stroke-width="1.5" stroke-linejoin="round"/><rect x="-13" y="-3" width="26" height="4" rx="1.5" fill="#e3ad22"/><circle cx="0" cy="-8" r="2" fill="#8e3fc4"/><circle cx="-8" cy="-5" r="1.4" fill="#6EB80D"/><circle cx="8" cy="-5" r="1.4" fill="#6EB80D"/></g>`}
 if(id==='lentes'){const [x,y]=a.ojo,l=c=>`<rect x="${c-7.5}" y="${y-5.5}" width="15" height="11" rx="5" fill="#241032" fill-opacity=".9" stroke="#8e3fc4" stroke-width="2"/><path d="M${c-4.5} ${y-2.5}l3-1.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`;
  return `<g>${l(x-10)}${l(x+10)}<path d="M${x-2.5} ${y-1.5}q2.5-2 5 0" fill="none" stroke="#8e3fc4" stroke-width="2"/><path d="M${x-17.5} ${y-2}l-4-1.5M${x+17.5} ${y-2}l4-1.5" stroke="#8e3fc4" stroke-width="2" stroke-linecap="round"/></g>`}
 if(id==='bufanda'){const [x,y,w]=a.cue,h=w/2;return `<g transform="translate(${x} ${y})"><path d="M${-h-1} -4q${h+1} 6 ${w+2} 0v6q${-h-1} 6 ${-w-2} 0z" fill="#8e3fc4" stroke="#5e1f8c" stroke-width="1.2" stroke-linejoin="round"/><path d="M${-h/2} -1.5v6M0 -.5v6M${h/2} -1.5v6" stroke="#6EB80D" stroke-width="2"/><path d="M${h/2-2} 2l1 14 7-1-2-13z" fill="#7a2fae" stroke="#5e1f8c" stroke-width="1.1" stroke-linejoin="round"/><path d="M${h/2} 12.5l6-.8" stroke="#6EB80D" stroke-width="1.8"/></g>`}
 if(id==='medalla'){const [x,y]=a.cue;return `<g transform="translate(${x} ${y-3})"><path d="M-6 -2l6 8 6-8" fill="none" stroke="#8e3fc4" stroke-width="3.2" stroke-linejoin="round"/><path d="M-2.6 -2l2.6 3.6 2.6-3.6" fill="none" stroke="#6EB80D" stroke-width="1.8"/><circle cy="11" r="6.4" fill="#f2c230" stroke="#b9861a" stroke-width="1.5"/><path d="M0 7.3l1.2 2.5 2.7.3-2 1.8.6 2.7L0 13.2l-2.5 1.4.6-2.7-2-1.8 2.7-.3z" fill="#fff6d0"/></g>`}
 return '';
}
const equipados=()=>{const eq=leer().eq,C=ultimo;return ['cue','ojo','cab'].map(s=>eq[s]).filter(id=>id&&ACC[id]&&(!C||desbloqueado(id,C)))};
const desbloqueado=(id,C)=>PREMIOS.some((n,i)=>n.acc===id&&i<=C.ni);
function vestir(svgEl,t,lista){
 if(!svgEl||!t)return;
 const g=svgEl.querySelector(':scope>g[transform^="translate(60 113)"]');if(!g)return;
 const firma=lista.join(',');
 const viejo=g.querySelector(':scope>.pzAcc');
 if(viejo){if(viejo.dataset.pz===firma)return;viejo.remove()}
 if(!lista.length)return;
 g.insertAdjacentHTML('beforeend',`<g class="pzAcc" data-pz="${firma}">${lista.map(id=>dibAcc(id,t)).join('')}</g>`);
}
const tipoMasc=()=>window.NUT_MASCOTA&&window.NUT_MASCOTA.tipo?window.NUT_MASCOTA.tipo():null;
const estadoMasc=()=>{try{return window.NUT_MASCOTA.estado()||'feliz'}catch(_){return 'feliz'}};
function figura(t,e,lista){
 if(!t||!window.NUT_MASCOTA||!window.NUT_MASCOTA.dibujo)return '';
 const tmp=document.createElement('div');tmp.innerHTML=window.NUT_MASCOTA.dibujo(t,e||'feliz');
 vestir(tmp.querySelector('svg'),t,lista);return tmp.innerHTML;
}
/* viste a la bacteria flotante y a su vista en grande (las dibuja mascota.js) */
function vestirFlotante(){
 const t=tipoMasc();if(!t)return;const lista=equipados();
 document.querySelectorAll('#mascFig>svg.masc,.mascVista .mvSvg>svg.masc').forEach(s=>vestir(s,t,lista));
}

/* ---------- estilos ---------- */
const CSS=`
.pzCard{padding:18px}
.pzC1{display:flex;align-items:center;gap:14px}
.pzMini{flex:none;width:72px;height:80px;display:grid;place-items:center;border-radius:20px;background:linear-gradient(160deg,#f3e9fb,#e3f5ea)}
:root[data-theme=dark] .pzMini{background:linear-gradient(160deg,#2a1838,#16301f)}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .pzMini{background:linear-gradient(160deg,#2a1838,#16301f)}}
.pzMini svg{width:68px;height:76px;display:block}
.pzC1>div{flex:1;min-width:0}
.pzNiv{display:block;font-size:13px;font-weight:700;color:var(--acc);text-transform:uppercase;letter-spacing:.04em}
.pzPts{display:flex;align-items:baseline;gap:6px;position:relative}
.pzPts b{font:800 28px Outfit,sans-serif;color:var(--ink);line-height:1.1;font-variant-numeric:tabular-nums}
.pzPts span{font-size:14px;color:var(--mut);font-weight:600}
.pzBar{height:10px;border-radius:5px;background:var(--line);overflow:hidden;margin:6px 0 5px}
.pzBar i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#8e3fc4,#17a673);transition:width .6s}
.pzSig{display:block;font-size:13px;color:var(--mut);line-height:1.3}
.pzStats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
.pzStats>div{border-radius:16px;padding:10px 6px;text-align:center;background:var(--g2);display:flex;flex-direction:column;justify-content:center;gap:2px}
.pzStats b{font:800 20px Outfit,sans-serif;color:var(--gt);line-height:1.1;font-variant-numeric:tabular-nums}
.pzStats span{font-size:12px;color:var(--mut);line-height:1.2}
.pzVer{display:block;width:100%;margin-top:12px;border-radius:14px;background:var(--acc);color:#fff;font-weight:700;font-size:15px;padding:0 14px}
@media(max-width:360px){.pzMini{width:60px;height:68px}.pzMini svg{width:56px;height:64px}.pzPts b{font-size:24px}.pzStats b{font-size:18px}}

.pzV{position:fixed;inset:0;z-index:56;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,20,14,.55);opacity:0;transition:opacity .25s}
.pzV[hidden]{display:none}.pzV.on{opacity:1}
.pzP{position:relative;width:100%;max-width:560px;max-height:94vh;overflow:auto;-webkit-overflow-scrolling:touch;background:var(--bg);color:var(--ink);border-radius:28px 28px 0 0;padding:0 16px calc(24px + env(safe-area-inset-bottom));transform:translateY(30px);transition:transform .35s cubic-bezier(.2,.8,.3,1);box-sizing:border-box}
.pzV.on .pzP{transform:none}
.pzH{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 0 10px;background:var(--bg)}
.pzH h2{margin:0;font:800 22px Outfit,sans-serif}
.pzX{flex:none;width:44px;height:44px;border-radius:50%;background:var(--card);border:1px solid var(--line);font-size:24px;line-height:1;color:var(--ink)}
.pzS{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:16px;margin-top:12px}
.pzS h3{margin:0 0 4px;font:800 18px Outfit,sans-serif}
.pzS>p{margin:0 0 10px;color:var(--mut);font-size:14px;line-height:1.4}
.pzHero{display:flex;align-items:center;gap:14px;background:linear-gradient(160deg,#f3e9fb,#e3f5ea)}
:root[data-theme=dark] .pzHero{background:linear-gradient(160deg,#2a1838,#16301f)}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .pzHero{background:linear-gradient(160deg,#2a1838,#16301f)}}
.pzHero .pzFig{flex:none;width:118px;height:132px}.pzHero .pzFig svg{width:100%;height:100%;display:block}
.pzHero>div:last-child{flex:1;min-width:0}
@media(max-width:360px){.pzHero .pzFig{width:92px;height:104px}}

/* calendario */
.pzMes{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.pzMes h3{margin:0;text-transform:capitalize}
.pzMes button{flex:none;width:40px;height:40px;min-height:40px;border-radius:50%;background:var(--g2);color:var(--gt);font-size:20px;font-weight:800}
.pzMes button:disabled{opacity:.3}
.pzRes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.pzRes>div{border-radius:14px;padding:8px 4px;text-align:center;background:var(--bg);border:1px solid var(--line)}
.pzRes b{display:block;font:800 22px Outfit,sans-serif;line-height:1.1;font-variant-numeric:tabular-nums}
.pzRes span{font-size:12px;color:var(--mut);line-height:1.2;display:block}
.pzRes .ok b{color:var(--gt)}
.pzRes .no b{color:var(--mut)}
.pzLin{margin:12px 0 4px;font-size:14px;line-height:1.4}
.pzCal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:10px}
.pzCal>span{font-size:12px;font-weight:700;color:var(--mut);text-align:center;padding-bottom:2px}
.pzCal>div{aspect-ratio:1/1.08;min-width:0;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:700 15px Outfit,sans-serif;line-height:1;border:2px solid transparent;box-sizing:border-box}
.pzCal>div small{font:700 10px Figtree,sans-serif;line-height:1}
.pzCal .c-comp{background:#0b5a33;color:#fff}
.pzCal .c-meta{background:#17a673;color:#fff}
.pzCal .c-av{background:color-mix(in srgb,#d9b22b 30%,var(--card));color:var(--ink)}
.pzCal .c-sin{background:var(--line);color:var(--mut)}
.pzCal .c-fu{border:2px dashed var(--line);color:var(--mut)}
.pzCal .c-hoy{border-color:var(--acc);box-shadow:0 0 0 2px color-mix(in srgb,var(--acc) 30%,transparent)}
.pzCal .c-vac{visibility:hidden}
.pzLeg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:12px;font-size:13px;color:var(--mut)}
.pzLeg span{display:inline-flex;align-items:center;gap:6px}
.pzLeg i{width:14px;height:14px;border-radius:4px;flex:none}
.pzNota{font-size:13px;color:var(--mut);margin:10px 0 0;line-height:1.4}

/* cómo ganar puntos: valores siempre alineados a la derecha */
.pzTab{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:0;font-size:15px}
.pzTab>div{display:contents}
.pzTab>div>*{padding:8px 0;border-top:1px solid var(--line);align-self:stretch;display:flex;align-items:center}
.pzTab>div:first-child>*{border-top:0}
.pzTab .v{padding-left:12px!important;justify-content:flex-end;text-align:right;white-space:nowrap;font:800 16px Outfit,sans-serif;font-variant-numeric:tabular-nums;color:var(--gt)}
.pzTab .l{gap:8px;min-width:0}
.pzTab .l i{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;font-style:normal;font-size:12px;color:transparent}
.pzTab .l i.on{background:#17a673;border-color:#17a673;color:#fff}
.pzTot{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-top:6px;padding-top:10px;border-top:2px solid var(--line);font-weight:700}
.pzTot b{font:800 20px Outfit,sans-serif;color:var(--gt);white-space:nowrap;font-variant-numeric:tabular-nums}

/* recompensas */
.pzAccs{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.pzA{border:2px solid var(--line);border-radius:18px;padding:8px 8px 10px;text-align:center;background:var(--bg);display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.pzA .f{width:78px;height:86px}.pzA .f svg{width:100%;height:100%;display:block}
.pzA b{font-size:14px;line-height:1.2}
.pzA small{font-size:12px;color:var(--mut);line-height:1.2}
.pzA button{min-height:36px;border-radius:999px;padding:0 12px;font-size:13px;font-weight:700;background:var(--g2);color:var(--gt);margin-top:2px}
.pzA.puesto{border-color:var(--acc)}
.pzA.puesto button{background:var(--acc);color:#fff}
.pzA.bloq .f{opacity:.45;filter:grayscale(1)}
.pzA.bloq b{color:var(--mut)}

/* insignias */
.pzIns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.pzI{border-radius:16px;padding:10px 4px;text-align:center;background:var(--bg);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.pzI span{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--c);color:#fff}
.pzI b{font-size:12.5px;line-height:1.2}
.pzI small{font-size:11px;color:var(--mut);line-height:1.2}
.pzI.no span{background:var(--line);color:var(--mut)}
.pzI.no b{color:var(--mut)}

@media(prefers-reduced-motion:reduce){.pzV,.pzP,.pzBar i{transition:none}}
`;

/* ---------- tarjeta en Hoy ---------- */
let ultimo=null,montado=false,mesOff=0;
function montar(){
 if(montado)return true;
 const dias=$('dias'),ref=dias&&dias.closest('.card');if(!ref)return false;
 const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 const c=document.createElement('div');c.className='card pzCard';c.id='pzCard';
 ref.insertAdjacentElement('afterend',c);
 c.addEventListener('click',e=>{if(e.target.closest('[data-pz-ver]'))abrir()});
 montado=true;return true;
}
function sigPremio(C){
 const s=PREMIOS[C.ni+1],n=PREMIOS[C.ni];
 if(!s)return {f:1,txt:'¡Ganaste todos los premios! Sigue registrando tus días.'};
 const f=(C.reg-n.d)/(s.d-n.d),falta=s.d-C.reg;
 return {f:Math.max(0,Math.min(1,f)),txt:`${falta===1?'Te falta 1 día':'Te faltan '+falta+' días'} con registro para ganar ${ACC[s.acc].n.toLowerCase()}.`};
}
const premiosGanados=C=>PREMIOS.filter((n,i)=>n.acc&&i<=C.ni).length;
function delMes(C,y,m){
 const hoyD=deClave(C.A.hoyK),ult=new Date(y,m+1,0).getDate();
 let pas=0,cum=0,reg2=0;
 for(let d=1;d<=ult;d++){const k=y+'-'+pad(m+1)+'-'+pad(d);if(deClave(k)>hoyD)break;pas++;const x=C.D[k];if(x&&x.p>0)reg2++;if(x&&x.p>=META)cum++}
 return {ult,pas,cum,reg:reg2};
}
function pintarCard(C){
 if(!montar())return;
 const c=$('pzCard'),t=tipoMasc(),sg=sigPremio(C),h=deClave(C.A.hoyK),M=delMes(C,h.getFullYear(),h.getMonth());
 c.innerHTML=`<div class="pzC1"><span class="pzMini">${t?figura(t,estadoMasc(),equipados()):''}</span><div>
  <span class="pzNiv">Tu mes · ${MESES[h.getMonth()]}</span>
  <div class="pzPts"><b>${M.reg}</b><span>de ${M.pas} ${M.pas===1?'día':'días'} con registro</span></div>
  <div class="pzBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(sg.f*100)}" aria-label="Avance al siguiente premio"><i style="width:${(sg.f*100).toFixed(1)}%"></i></div>
  <small class="pzSig">${escH(sg.txt)}</small></div></div>
 <div class="pzStats">
  <div><b>${M.pas-M.reg}</b><span>sin registro</span></div>
  <div><b>${M.cum}</b><span>con tu meta</span></div>
  <div><b>${C.rAct}</b><span>${C.rAct===1?'día seguido':'días seguidos'}</span></div>
 </div>
 <button type="button" class="pzVer" data-pz-ver>Ver mi mes y mis premios</button>`;
}

/* ---------- vista completa ---------- */
let V=null;
function abrir(){
 if(!V){
  V=document.createElement('div');V.className='pzV';V.hidden=true;
  V.innerHTML=`<div class="pzP" role="dialog" aria-modal="true" aria-labelledby="pzT"><div class="pzH"><h2 id="pzT">Tu mes y tus premios</h2><button type="button" class="pzX" data-pz-x aria-label="Cerrar">×</button></div><div class="pzB"></div></div>`;
  document.body.appendChild(V);
  V.addEventListener('click',clicVista);
  V.addEventListener('submit',e=>e.preventDefault());
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V&&!V.hidden&&!document.querySelector('.ddV:not([hidden])'))cerrar()});
  V.addEventListener('keydown',e=>{const c=e.target.closest&&e.target.closest('[data-pz-dia]');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();c.click()}});
 }
 mesOff=0;pintarVista();V.hidden=false;requestAnimationFrame(()=>V.classList.add('on'));
 V.querySelector('.pzP').scrollTop=0;
 document.body.style.overflow='hidden';
}
function cerrar(){if(!V)return;V.classList.remove('on');document.body.style.overflow='';setTimeout(()=>{if(!V.classList.contains('on'))V.hidden=true},260)}

function secCalendario(C){
 const h=deClave(C.A.hoyK),base=new Date(h.getFullYear(),h.getMonth()+mesOff,1),y=base.getFullYear(),m=base.getMonth();
 const prim=C.ks[0]?deClave(C.ks[0]):h,puedeAtras=new Date(y,m,1)>new Date(prim.getFullYear(),prim.getMonth(),1);
 const M=delMes(C,y,m),ini=(new Date(y,m,1).getDay()+6)%7,celdas=[];
 for(let i=0;i<ini;i++)celdas.push('<div class="c-vac" aria-hidden="true"></div>');
 for(let d=1;d<=M.ult;d++){
  const k=y+'-'+pad(m+1)+'-'+pad(d),fu=k>C.A.hoyK,x=C.D[k],v=x?x.p:0,esHoy=k===C.A.hoyK;
  let cl,sub,lab;
  if(fu){cl='c-fu';sub='';lab='próximo'}
  else if(v>=100){cl='c-comp';sub='★';lab='día completo'}
  else if(v>=META){cl='c-meta';sub='✓';lab=`meta cumplida, ${v}%`}
  else if(v>0){cl='c-av';sub=v+'%';lab=`${v}% de tu pauta`}
  else{cl='c-sin';sub=esHoy?'':'–';lab='sin registro'}
  /* cada día que ya pasó se toca para ver todo lo que registró ese día (dia.js) */
  const toca=!fu&&window.NUT_DIADET?` data-pz-dia="${k}" role="button" tabindex="0"`:'';
  celdas.push(`<div class="${cl}${esHoy?' c-hoy':''}"${toca} aria-label="${d} de ${MESES[m]}${esHoy?', hoy':''}: ${lab}${toca?'. Toca para ver tu día':''}">${d}<small>${esHoy&&!v?'hoy':sub}</small></div>`);
 }
 const actual=mesOff===0,quedan=M.ult-M.pas;
 const pct=M.pas?Math.round(M.reg/M.pas*100):0;
 return `<section class="pzS">
 <div class="pzMes"><button type="button" data-pz-mes="-1" ${puedeAtras?'':'disabled'} aria-label="Mes anterior">‹</button><h3>${MESES[m]} ${y}</h3><button type="button" data-pz-mes="1" ${actual?'disabled':''} aria-label="Mes siguiente">›</button></div>
 <div class="pzRes"><div><b>${M.pas}</b><span>${actual?'de '+M.ult+' días han pasado':'días'}</span></div><div class="ok"><b>${M.reg}</b><span>con registro</span></div><div class="no"><b>${M.pas-M.reg}</b><span>sin registro</span></div></div>
 <p class="pzLin">${M.pas?`Registraste <b>${M.reg} de ${M.pas} días</b> (${pct}%). En ${M.cum} de ellos llegaste a tu meta del día.`:'Este mes recién empieza.'}${actual&&quedan>0?` Quedan ${quedan} ${quedan===1?'día':'días'} del mes.`:''}</p>
 <div class="pzBar" aria-hidden="true"><i style="width:${pct}%"></i></div>
 <div class="pzCal" role="group" aria-label="Calendario de ${MESES[m]}">${['L','M','M','J','V','S','D'].map(x=>`<span aria-hidden="true">${x}</span>`).join('')}${celdas.join('')}</div>
 <div class="pzLeg"><span><i style="background:#0b5a33"></i>Día completo</span><span><i style="background:#17a673"></i>Meta cumplida</span><span><i style="background:color-mix(in srgb,#d9b22b 30%,var(--card))"></i>Avance</span><span><i style="background:var(--line)"></i>Sin registro</span></div>
 <p class="pzNota">Toca un día para ver todo lo que registraste. Tu meta del día es completar al menos el ${META}% de tu pauta.${DEMO()?' Perfil de prueba: los días anteriores sin registro aparecen con datos de ejemplo.':''}</p>
</section>`;
}
function secRecompensas(C){
 const t=tipoMasc(),eq=leer().eq,nombre=t&&window.NUT_MASCOTA?({bifi:'Bifi',lacto:'Lacto',akki:'Akki'})[t]:'tu bacteria';
 const items=PREMIOS.map((n,i)=>({n,i})).filter(x=>x.n.acc).map(({n,i})=>{
  const id=n.acc,ok=i<=C.ni,puesto=ok&&eq[ACC[id].s]===id,falta=n.d-C.reg;
  return `<div class="pzA${ok?'':' bloq'}${puesto?' puesto':''}"><span class="f">${t?figura(t,'feliz',[id]):''}</span><b>${ACC[id].n}</b>
  ${ok?`<button type="button" data-pz-acc="${id}" aria-pressed="${puesto}">${puesto?'Puesto · quitar':'Ponérselo'}</button>`:`<small>Con ${n.d} días registrados${falta>0?' · te faltan '+falta:''}</small>`}</div>`}).join('');
 return `<section class="pzS"><h3>Recompensas para ${escH(nombre)}</h3><p>Cada día que registras cuenta y nunca se pierde. Llevas ${C.reg} ${C.reg===1?'día':'días'} con registro y ${premiosGanados(C)} de 7 premios. Puedes ponerle uno en la cabeza, uno en los ojos y uno en el cuello.</p><div class="pzAccs">${items}</div></section>`;
}
function secInsignias(C){
 const g=ganadas(C);
 const fF=k=>{const d=deClave(k);return d.getDate()+' de '+MESES[d.getMonth()]};
 return `<section class="pzS"><h3>Insignias</h3><p>${Object.keys(g).length} de ${INS.length} ganadas.</p><div class="pzIns">${INS.map(x=>{const k=g[x.id];return `<div class="pzI${k?'':' no'}" style="--c:${x.c}"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x.ic}</svg></span><b>${x.n}</b><small>${k?fF(k):escH(x.d)}</small></div>`}).join('')}</div></section>`;
}
function pintarVista(){
 if(!V)return;
 const C=ultimo||calcular(),t=tipoMasc(),sg=sigPremio(C);
 V.querySelector('.pzB').innerHTML=`<section class="pzS pzHero"><span class="pzFig">${t?figura(t,estadoMasc(),equipados()):''}</span><div>
  <span class="pzNiv">${premiosGanados(C)} de 7 premios</span>
  <div class="pzPts"><b>${C.reg}</b><span>${C.reg===1?'día':'días'} con registro</span></div>
  <div class="pzBar"><i style="width:${(sg.f*100).toFixed(1)}%"></i></div><small class="pzSig">${escH(sg.txt)}</small></div></section>
 ${secCalendario(C)}${secRecompensas(C)}${secInsignias(C)}`;
}
function clicVista(e){
 {const c=e.target.closest('[data-pz-dia]');if(c&&window.NUT_DIADET){window.NUT_DIADET.abrir(c.dataset.pzDia);return}}
 if(e.target===V||e.target.closest('[data-pz-x]')){cerrar();return}
 const b=e.target.closest('button');if(!b)return;
 const R=leer();
 if(b.dataset.pzMes){mesOff=Math.min(0,mesOff+(+b.dataset.pzMes));pintarVista();return}
 if(b.dataset.pzAcc){const id=b.dataset.pzAcc,s=ACC[id].s;R.eq[s]=R.eq[s]===id?'':id;guardar();if(R.eq[s]&&window.NUT_SENT)window.NUT_SENT.logro();actualizar();return}
}
function aviso(t){if(typeof toast==='function')toast(t);}

/* ---------- actualizar y celebrar ---------- */
function actualizar(){
 if(!leerDatos())return;
 const R=leer(),A=app();
 if(window.NUT_DIADET)window.NUT_DIADET.archivar(leerDatos()); /* copia del día en el teléfono, para verlo después en el calendario */
 /* guarda el agua de hoy y el resultado de esta semana */
 let cambio=false;
 const a=A.agua?1:0;if(!R.d[A.hoyK]||R.d[A.hoyK].a!==a){R.d[A.hoyK]={a};cambio=true}
 const w=R.w[A.lunes];if(!w||w.c!==A.sc||w.t!==A.st){R.w[A.lunes]={c:A.sc,t:A.st};cambio=true}
 const C=calcular();ultimo=C;
 const g=ganadas(C),nuevas=Object.keys(g).filter(k=>!R.ins[k]);
 const primera=R.niv==null;
 if(!primera){
  if(C.ni>R.niv){const n=PREMIOS[C.ni],nom=({bifi:'Bifi',lacto:'Lacto',akki:'Akki'})[tipoMasc()]||'tu bacteria';setTimeout(()=>{if(window.NUT_SENT)window.NUT_SENT.fiesta();aviso(`¡${C.reg} días con registro! ${nom} ganó ${ACC[n.acc].n.toLowerCase()}`)},1900)}
  else if(nuevas.length){const x=INS.find(z=>z.id===nuevas[nuevas.length-1]);setTimeout(()=>aviso('Nueva insignia: '+x.n),1900)}
 }
 /* el accesorio recién ganado se lo pone solo (después ella elige); la primera vez, se pone el último ganado */
 if(primera||C.ni>R.niv){const n=PREMIOS[C.ni];if(n.acc&&(!primera||!R.eq[ACC[n.acc].s]))R.eq[ACC[n.acc].s]=n.acc}
 if(R.niv!==C.ni||nuevas.length){R.niv=C.ni;nuevas.forEach(k=>R.ins[k]=g[k]);cambio=true}
 if(cambio)guardar();
 pintarCard(C);vestirFlotante();
 if(V&&!V.hidden)pintarVista();
}
let tic=0;const pronto=()=>{clearTimeout(tic);tic=setTimeout(actualizar,80)};
/* metas de la semana, agua y comidas cambian con toques: se recalcula después de cada toque */
document.addEventListener('click',e=>{if(V&&V.contains(e.target))return;pronto()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pronto()});
/* cuando mascota.js redibuja la bacteria, se le vuelven a poner sus accesorios */
let obs=null;
function vigilar(){if(obs||!window.MutationObserver)return;let f=0;obs=new MutationObserver(()=>{if(f)return;f=requestAnimationFrame(()=>{f=0;vestirFlotante()})});obs.observe(document.body,{childList:true,subtree:true})}
function iniciar(){actualizar();vigilar()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else setTimeout(iniciar,0);

window.NUT_PREMIOS={actualizar:f=>{if(typeof f==='function')fuente=f;pronto()},abrir,datos:()=>ultimo,META,PREMIOS,_fig:figura};
})();
