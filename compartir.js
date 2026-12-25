/* ===== Compartir logros en historias de Instagram =====
 Arma en el mismo teléfono una imagen 1080x1920 con la marca de Constanza y abre el menú de compartir
 del teléfono (la persona elige Instagram, WhatsApp u otra app). Si el teléfono no puede, la guarda.
 Nada sale de la app sin que la persona toque «Compartir» o «Guardar».
 Por defecto celebra hábitos y constancia, no kilos. Los números del InBody aparecen solo si la persona los elige,
 y nunca datos clínicos.
 Lee los datos con window.NUT_COMP_DATOS(), que define index.html dentro de la app. */
(function(){
'use strict';
const W=1080,H=1920;
const SITIO='nutricionmetabolica.cl';
const INSTA='@conimarini.nutri'; /* su Instagram (Constanza, 25 dic) */
const MARCA='Constanza Marini C · Nutricionista';
const LEMA='Hábitos, no solo kilos';
const TEMAS={
 morado:{n:'Morado',bg:['#25093f','#3b1361','#55207f'],tx:'#ffffff',mu:'rgba(255,255,255,.78)',ac:'#9be05a',ac2:'#6EB80D',lila:'#cfa8f5',card:'rgba(255,255,255,.08)',line:'rgba(255,255,255,.22)',hoja:'rgba(155,224,90,.55)',hoja2:'rgba(207,168,245,.13)',glow:'rgba(110,184,13,.12)',grasa:['#ffd36b','#f29a1f'],musc:['#e3c2ff','#a35be0'],tit:['#ffffff','#d9b8ff'],ghost:'rgba(255,255,255,'},
 claro:{n:'Claro',bg:['#fbf8fe','#f3ebfa','#e9dcf6'],tx:'#2e0f52',mu:'rgba(46,15,82,.72)',ac:'#4f8f0a',ac2:'#6EB80D',lila:'#7b3fc0',card:'rgba(85,32,127,.07)',line:'rgba(85,32,127,.2)',hoja:'rgba(79,143,10,.45)',hoja2:'rgba(123,63,192,.09)',glow:'rgba(110,184,13,.12)',grasa:['#f6b443','#d9780f'],musc:['#b57ae0','#6b2aa8'],tit:['#2e0f52','#9446d6'],ghost:'rgba(85,32,127,'}
};
/* Letra moderna (Constanza, 25 dic): Outfit en todo, con degradés y transparencias */
const SANS='OutfitHistoria,Outfit,system-ui,sans-serif';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(n,d=1)=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:d});
const datos=()=>{try{return window.NUT_COMP_DATOS?window.NUT_COMP_DATOS():null}catch(_){return null}};
const kd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dParse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};

/* ---------- Fuentes: Cormorant Garamond y Great Vibes, solo al abrir ---------- */
let fuentes=null;
/* Letras guardadas en la misma app (docs/fonts), así la imagen sale igual sin conexión */
const FUENTES=[['OutfitHistoria','fonts/outfit-latin-300-normal.woff2',{weight:'300'}],
 ['OutfitHistoria','fonts/outfit-latin-500-normal.woff2',{weight:'500'}],
 ['OutfitHistoria','fonts/outfit-latin-800-normal.woff2',{weight:'800'}],
 ['GreatVibesHistoria','fonts/great-vibes-latin-400-normal.woff2',{weight:'400'}]];
const CURSIVA='GreatVibesHistoria,"Snell Roundhand","Apple Chancery",cursive'; /* para el lema, más poético (Constanza, 25 dic) */
function cargarFuentes(){
 if(fuentes)return fuentes;
 const t=new Promise(r=>setTimeout(r,4000));
 const cargas=FUENTES.map(([f,u,d])=>{try{const ff=new FontFace(f,`url(${u}) format("woff2")`,d);return ff.load().then(x=>{document.fonts.add(x)}).catch(()=>null)}catch(_){return null}});
  fuentes=Promise.race([Promise.all(cargas),t]).then(()=>{});
 return fuentes;
}
let logo=null;
function cargarLogo(){
 if(logo)return logo;
 logo=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='icons/logo-marca.png'});
 return logo;
}

/* ---------- Logros disponibles ahora ---------- */
function racha(D){
 const h=D.hist||{};let st=0;const d=new Date();if((h[D.hoy]||0)<50)d.setDate(d.getDate()-1);
 while((h[kd(d)]||0)>=50){st++;d.setDate(d.getDate()-1)}
 return st;
}
const plural=(n,a,b)=>n===1?a:b;
/* Grupos de metas con su propio logro (Constanza, 25 dic): entrenamiento sin decir cuántos; fibra = verduras, frutas, legumbres y grasas saludables */
const ENTRENO=['ent','act','prg'],FIBRA=['leg','fru','gra','fse'];
const FIB_META={leg:'legumbres',fru:'frutas',gra:'grasas saludables',fse:'grasas saludables'};
/* Lo que la persona registra se anota por día en este teléfono, para comparar con la semana anterior */
const perfilLocal=()=>{if(window.NUT_PERFIL)return 'me';try{return localStorage.getItem('nut-perfil')||'a'}catch(_){return 'a'}};
const CAGUA=()=>perfilLocal()+':nut-comp-agua',CPORC=()=>perfilLocal()+':nut-comp-porc';
const leer=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(_){return d}};
const guardarL=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const haceDias=(D,n)=>{const d=dParse(D.hoy);d.setDate(d.getDate()-n);return kd(d)};
/* Solo en la vista de prueba (perfiles ficticios): días anteriores de ejemplo para ver estos logros */
function semillaDemo(D){
 if(window.NUT_PERFIL)return;const f=perfilLocal()+':nut-comp-demo';if(leer(f,null))return;
 const ag=[1,2,3,5,6].map(n=>haceDias(D,n));guardarL(CAGUA(),ag);
 const P={};for(let n=1;n<=14;n++){const sube=n<=7;P[haceDias(D,n)]={vg:sube?2:1,vl:sube?2:1,fru:sube?3:1,rg:sube?1:0}}
 guardarL(CPORC(),P);guardarL(f,1);
}
/* Días con la meta de agua cumplida en los últimos 7 días (hoy incluido) */
function diasAgua(D){
 let a=leer(CAGUA(),[]);if(!Array.isArray(a))a=[];
 const tiene=a.includes(D.hoy);
 if(D.agua.ok&&!tiene)a.push(D.hoy);else if(!D.agua.ok&&tiene)a=a.filter(x=>x!==D.hoy);
 a=a.filter(x=>x>=haceDias(D,60)).sort();guardarL(CAGUA(),a);
 return a.filter(x=>x>=haceDias(D,6)&&x<=D.hoy);
}
/* Porciones de verduras, frutas y grasas saludables: últimos 7 días contra los 7 anteriores (sin contar hoy, que va a medias) */
const GFIB={verduras:['vg','vl'],frutas:['fru'],'grasas saludables':['rg']};
function fibra(D){
 const P=leer(CPORC(),{}),t=D.porc||{};
 P[D.hoy]={vg:t.vg||0,vl:t.vl||0,fru:t.fru||0,rg:t.rg||0};
 Object.keys(P).forEach(k=>{if(k<haceDias(D,30))delete P[k]});guardarL(CPORC(),P);
 const prom=(a,b,ids)=>{const ks=Object.keys(P).filter(k=>k>=haceDias(D,b)&&k<=haceDias(D,a));if(ks.length<3)return null;
  return ks.reduce((s,k)=>s+ids.reduce((x,g)=>x+(P[k][g]||0),0),0)/ks.length};
 const suben=[];let total=false;
 Object.entries(GFIB).forEach(([n,ids])=>{const ahora=prom(1,7,ids),antes=prom(8,14,ids);if(ahora!=null&&antes!=null&&ahora-antes>=.5&&ahora>antes*1.1)suben.push(n)});
 const ids=Object.values(GFIB).flat(),ah=prom(1,7,ids),an=prom(8,14,ids);
 if(ah!=null&&an!=null&&ah-an>=1&&ah>an*1.15)total=true;
 const met=D.metas.filter(x=>x.dias.length>=x.m&&FIBRA.includes(x.id)).map(x=>FIB_META[x.id]);
 const items=[...new Set(['verduras','frutas'].filter(n=>suben.includes(n)).concat(met.filter(n=>n==='frutas'||n==='legumbres'),suben.includes('grasas saludables')||met.includes('grasas saludables')?['grasas saludables']:[]))];
 const orden=['verduras','frutas','legumbres','grasas saludables'];items.sort((a,b)=>orden.indexOf(a)-orden.indexOf(b));
 if(!items.length&&!total)return null;
 if(!items.length)items.push('verduras','frutas');
 return {items,leg:items.includes('legumbres')};
}
const listaY=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a[a.length-1]:a[0];
/* Composición corporal: primera evaluación contra la última. Solo cambios favorables, en palabras */
function composicion(D){
 const e=D.evals;if(e.length<2)return null;const a=e[0],u=e[e.length-1];
 const grasa=u.mg!=null&&a.mg!=null&&a.mg-u.mg>=.1,musc=u.mme!=null&&a.mme!=null&&u.mme-a.mme>=.1;
 if(!grasa&&!musc)return null;
 return {grasa,musc,txt:grasa&&musc?'bajé grasa y subí músculo':grasa?'bajé grasa corporal':'subí masa muscular'};
}
function logros(D){
 const L=[];semillaDemo(D);
 const cp=composicion(D);
 if(cp)L.push({k:'inbody',ic:'cuerpo',t:'Mejoraste tu composición corporal',s:cp.grasa&&cp.musc?'bajaste grasa y subiste músculo':cp.grasa?'bajaste grasa corporal':'subiste masa muscular'});
 const met=D.metas.filter(x=>x.dias.length>=x.m);
 const ent=met.filter(x=>ENTRENO.includes(x.id));
 if(ent.length)L.push({k:'entreno',ic:'pesa',t:'Semana perfecta de entrenamiento',s:'cumpliste todos tus entrenamientos'});
 const fb=fibra(D);
 if(fb){
  L.push({k:'fibra',ic:'hoja',items:fb.items,t:'Aumentaste tu consumo de fibra',s:`más ${listaY(fb.items)}`})}
 const da=diasAgua(D);
 if(da.length>=3)L.push({k:'agua',ic:'gota',dias:da,t:'Mejoraste tu hidratación',s:`cumpliste tu meta de agua ${da.length} de los últimos 7 días`});
 else if(D.agua.ok)L.push({k:'agua',ic:'gota',dias:da,t:'Estás tomando más agua',s:'cumpliste tu meta de agua de hoy'});
 const st=racha(D);
 if(st>=2)L.push({k:'racha',ic:'fuego',t:`${st} días seguidos`,s:'cumpliendo tu pauta',st});
 if((D.hist[D.hoy]||0)>=100)L.push({k:'pauta',ic:'plato',t:'Pauta completa',s:'cumpliste tu plan de hoy al 100 %'});
 const verdOk=D.verd>0&&D.verds.length>=D.verd;
 const tot=D.metas.length+(D.verd?1:0),cum=met.length+(verdOk?1:0);
 if(tot>1&&cum===tot)L.push({k:'semana',ic:'estrella',t:'Todas tus metas',s:'de la semana, cumplidas',met,verdOk});
 met.filter(x=>!ENTRENO.includes(x.id)&&!FIBRA.includes(x.id)).forEach(x=>L.push({k:'meta',ic:'check',t:`Meta cumplida: ${x.n.toLowerCase()}`,s:`${x.dias.length} de ${x.m} esta semana`,x}));
 if(D.verds.length)L.push({k:'verduras',ic:'hoja',t:`${D.verds.length} ${plural(D.verds.length,'verdura nueva','verduras nuevas')}`,s:'probaste esta semana'});
 return L;
}

/* ---------- Dibujo ---------- */
function tracked(c,t,x,y,sp){ /* texto centrado con espacio entre letras */
 const ch=[...t];const w=ch.reduce((a,l)=>a+c.measureText(l).width,0)+sp*(ch.length-1);let cx=x-w/2;
 c.textAlign='left';ch.forEach(l=>{c.fillText(l,cx,y);cx+=c.measureText(l).width+sp});c.textAlign='center';
}
function envolver(c,t,maxW){
 const ps=String(t).split(/\s+/),out=[];let ln='';
 ps.forEach(p=>{const pr=ln?ln+' '+p:p;if(c.measureText(pr).width>maxW&&ln){out.push(ln);ln=p}else ln=pr});
 if(ln)out.push(ln);return out;
}
/* Ajusta el tamaño para que el texto quepa en maxLin líneas */
function ajustar(c,t,font,size,min,maxW,maxLin){
 let s=size,ls;
 for(;s>=min;s-=4){c.font=font(s);ls=envolver(c,t,maxW);if(ls.length<=maxLin&&ls.every(l=>c.measureText(l).width<=maxW))break}
 return {s:Math.max(s,min),ls};
}
function hoja(c,x,y,s,rot,col,linea){
 c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
 c.beginPath();c.moveTo(0,100);c.bezierCurveTo(0,40,40,-10,110,-20);c.bezierCurveTo(105,50,65,95,0,100);
 if(linea){c.strokeStyle=col;c.lineWidth=2.4/s*1.6;c.stroke();c.beginPath();c.moveTo(0,100);c.quadraticCurveTo(45,45,110,-20);c.stroke()}
 else{c.fillStyle=col;c.fill()}
 c.restore();
}
function destello(c,x,y,r,col){
 c.save();c.fillStyle=col;c.beginPath();
 c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);
 c.fill();c.restore();
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function check(c,x,y,s,col){c.save();c.strokeStyle=col;c.lineWidth=s*.16;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x-s*.32,y);c.lineTo(x-s*.08,y+s*.24);c.lineTo(x+s*.34,y-s*.24);c.stroke();c.restore()}

function fondo(c,T){
 const g=c.createLinearGradient(0,0,W*.3,H);g.addColorStop(0,T.bg[0]);g.addColorStop(.55,T.bg[1]);g.addColorStop(1,T.bg[2]);
 c.fillStyle=g;c.fillRect(0,0,W,H);
 const r1=c.createRadialGradient(W*.92,H*.08,0,W*.92,H*.08,W*.75);r1.addColorStop(0,T.hoja2);r1.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=r1;c.fillRect(0,0,W,H);
 const r2=c.createRadialGradient(W*.05,H*.95,0,W*.05,H*.95,W*.8);r2.addColorStop(0,T.glow);r2.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=r2;c.fillRect(0,0,W,H);
 hoja(c,W-30,110,2.6,.5,T.hoja2);hoja(c,W-170,60,1.15,.95,T.hoja,true);
 hoja(c,-70,H-110,2.8,-1.2,T.hoja2);hoja(c,70,H-70,1.3,-.75,T.hoja,true);
 const pts=[[.14,.2,10],[.86,.31,8],[.1,.47,7],[.9,.56,11],[.18,.71,8],[.82,.76,7],[.5,.255,6]];
 pts.forEach(([x,y,r],i)=>destello(c,x*W,y*H,r*1.6,i%2?T.lila:T.ac));
}
function cabecera(c,T,img){
 const s=150;
 if(img){const w=s*img.width/img.height;c.drawImage(img,W/2-w/2,190,w,s)}
 c.fillStyle=T.mu;c.font=`600 25px ${SANS}`;c.textAlign='center';c.textBaseline='alphabetic';
 tracked(c,MARCA.toUpperCase(),W/2,392,4.2);
}
function igIcono(c,x,y,s,col){ /* ícono simple de cámara de Instagram, dibujado */
 c.save();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=s*.11;
 rr(c,x-s/2,y-s/2,s,s,s*.3);c.stroke();c.beginPath();c.arc(x,y,s*.22,0,Math.PI*2);c.stroke();
 c.beginPath();c.arc(x+s*.27,y-s*.27,s*.06,0,Math.PI*2);c.fill();c.restore();
}
function pie(c,T){
 {c.save();c.font=`72px ${CURSIVA}`;c.textAlign='center';const w=c.measureText(LEMA).width;
  const g=c.createLinearGradient(W/2-w/2,0,W/2+w/2,0);g.addColorStop(0,T.ac);g.addColorStop(.5,T.tit[0]);g.addColorStop(1,T.lila);
  c.fillStyle=g;c.shadowColor=T===TEMAS.morado?'rgba(155,224,90,.35)':'rgba(79,143,10,.15)';c.shadowBlur=22;c.fillText(LEMA,W/2,1566);c.restore()}
 c.strokeStyle=T.line;c.lineWidth=2;c.beginPath();c.moveTo(W/2-150,1598);c.lineTo(W/2+150,1598);c.stroke();
 c.fillStyle=T.tx;c.font=`600 31px ${SANS}`;c.textAlign='left';
 const ic=34,gap=14,sep=46,w1=c.measureText(SITIO).width,w2=c.measureText(INSTA).width;
 const tot=ic+gap+w1+sep+ic+gap+w2;let x=W/2-tot/2;const y=1652;
 hoja(c,x+4,y-2,.27,-.4,T.ac2);x+=ic+gap;c.fillText(SITIO,x,y);x+=w1+sep;
 igIcono(c,x+ic/2,y-11,ic-4,T.ac2);x+=ic+gap;c.fillStyle=T.tx;c.fillText(INSTA,x,y);
 c.textAlign='center';
}
/* ---- Letra moderna: Outfit con degradés y transparencias ---- */
function espaciado(c,px){if('letterSpacing' in c)c.letterSpacing=px+'px'}
/* Palabra gigante de fondo que se desvanece hacia abajo */
function fantasma(c,T,word,y){
 c.save();c.textAlign='center';espaciado(c,-8);let s=340;c.font=`800 ${s}px ${SANS}`;
 while(c.measureText(word).width>W-20&&s>150){s-=10;c.font=`800 ${s}px ${SANS}`}
 const g=c.createLinearGradient(0,y-s*.75,0,y+s*.05);g.addColorStop(0,T.ghost+'.10)');g.addColorStop(1,T.ghost+'0)');
 c.fillStyle=g;c.fillText(word,W/2,y);
 const g2=c.createLinearGradient(0,y-s*.75,0,y+s*.05);g2.addColorStop(0,T.ghost+'.22)');g2.addColorStop(.8,T.ghost+'0)');
 c.strokeStyle=g2;c.lineWidth=2;c.strokeText(word,W/2,y);espaciado(c,0);c.restore();
}
/* Etiqueta: mayúsculas espaciadas en degradé verde, con líneas que se desvanecen a los lados */
function guion(c,T,t,y){
 t=t.toUpperCase();c.save();c.font=`500 34px ${SANS}`;const sp=8,ch=[...t];
 const w=ch.reduce((a,l)=>a+c.measureText(l).width,0)+sp*(ch.length-1);
 const g=c.createLinearGradient(W/2-w/2,0,W/2+w/2,0);g.addColorStop(0,T.ac2);g.addColorStop(1,T.ac);
 c.fillStyle=g;tracked(c,t,W/2,y,sp);
 [-1,1].forEach(d=>{const x0=W/2+d*(w/2+26),x1=W/2+d*(w/2+150),lg=c.createLinearGradient(x0,0,x1,0);
  lg.addColorStop(0,T.ac2);lg.addColorStop(1,T.ac2+'00');c.strokeStyle=lg;c.lineWidth=3;c.beginPath();c.moveTo(x0,y-11);c.lineTo(x1,y-11);c.stroke()});
 c.restore();
}
function titulo(c,T,t,y,size=124,maxLin=2){
 c.save();espaciado(c,-3);
 const fit=ajustar(c,t,s=>`800 ${s}px ${SANS}`,size,70,W-130,maxLin);
 const lh=fit.s*1.04,fin=y+(fit.ls.length-1)*lh;
 const g=c.createLinearGradient(0,y-fit.s*.8,0,fin+fit.s*.1);g.addColorStop(0,T.tit[0]);g.addColorStop(1,T.tit[1]);
 c.fillStyle=g;c.textAlign='center';c.font=`800 ${fit.s}px ${SANS}`;
 fit.ls.forEach((l,i)=>c.fillText(l,W/2,y+i*lh));espaciado(c,0);c.restore();
 return fin;
}
/* Título en dos tonos: una línea liviana y debajo la frase fuerte */
function titulo2(c,T,liviano,fuerte,y,size=124){
 c.save();c.fillStyle=T.mu;c.textAlign='center';c.font=`300 60px ${SANS}`;c.fillText(liviano,W/2,y);c.restore();
 return titulo(c,T,fuerte,y+size*1.02,size,2);
}
function bajada(c,T,t,y,size=48){
 const fit=ajustar(c,t,s=>`300 ${s}px ${SANS}`,size,34,W-200,2);
 c.fillStyle=T.mu;c.textAlign='center';c.font=`300 ${fit.s}px ${SANS}`;
 fit.ls.forEach((l,i)=>c.fillText(l,W/2,y+i*fit.s*1.2));
 return y+(fit.ls.length-1)*fit.s*1.2;
}
/* Leyenda chica en mayúsculas */
function leyenda(c,T,t,y){c.fillStyle=T.mu;c.font=`500 26px ${SANS}`;tracked(c,t.toUpperCase(),W/2,y,4)}
/* Panel de vidrio: relleno translúcido en degradé y borde que se desvanece */
function vidrio(c,T,x,y,w,h,r,borde){
 const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,T.ghost+'.16)');g.addColorStop(1,T.ghost+'.04)');
 c.fillStyle=g;rr(c,x,y,w,h,r);c.fill();
 const b=c.createLinearGradient(x,y,x+w,y+h);b.addColorStop(0,borde||T.ghost+'.45)');b.addColorStop(1,T.ghost+'.05)');
 c.strokeStyle=b;c.lineWidth=2.5;c.stroke();
}
/* Fila de 7 días con anillos */
function semanaFila(c,T,y,dias,activo,etiqueta){
 const L=['L','M','M','J','V','S','D'],gap=134,x0=W/2-gap*3;
 dias.forEach((d,i)=>{
  const x=x0+i*gap,on=activo(d,i);
  c.lineWidth=10;c.strokeStyle=on?T.ac2:T.line;c.beginPath();c.arc(x,y,52,0,Math.PI*2);c.stroke();
  if(on){c.fillStyle=T===TEMAS.morado?'rgba(110,184,13,.22)':'rgba(110,184,13,.16)';c.beginPath();c.arc(x,y,47,0,Math.PI*2);c.fill();check(c,x,y,54,T.tx)}
  c.fillStyle=T.mu;c.font=`600 34px ${SANS}`;c.textAlign='center';c.fillText(etiqueta?etiqueta(d,i):L[i],x,y+112);
 });
}
function pastillas(c,T,items,y,size=46){
 c.font=`500 ${size}px ${SANS}`;const padX=34,h=size*1.8,gap=22,maxW=W-160;
 const filas=[];let f=[],w=0;
 items.forEach(t=>{const iw=c.measureText(t).width+padX*2;if(w+iw+(f.length?gap:0)>maxW&&f.length){filas.push([f,w]);f=[];w=0}f.push([t,iw]);w+=iw+(f.length>1?gap:0)});
 if(f.length)filas.push([f,w]);
 filas.forEach(([fs,fw],r)=>{let x=W/2-fw/2;const yy=y+r*(h+gap);
  fs.forEach(([t,iw])=>{vidrio(c,T,x,yy,iw,h,h/2);
   c.fillStyle=T.tx;c.textAlign='center';c.font=`500 ${size}px ${SANS}`;c.fillText(t,x+iw/2,yy+h/2+size*.35);x+=iw+gap});
 });
 return y+filas.length*(h+gap);
}
function lista(c,T,items,y){
 const n=Math.min(items.length,5),lh=Math.min(110,(1490-y)/n),fs=Math.min(58,lh*.56),x=W/2-340;
 items.slice(0,5).forEach((t,i)=>{const yy=y+i*lh;
  const r=Math.min(30,lh*.28);c.fillStyle=T.ac2;c.beginPath();c.arc(x,yy-fs*.3,r,0,Math.PI*2);c.fill();check(c,x,yy-fs*.3,r*1.2,'#ffffff');
  c.fillStyle=T.tx;c.textAlign='left';c.font=`500 ${fs}px ${SANS}`;
  let tt=t;while(c.measureText(tt).width>640&&tt.length>4)tt=tt.slice(0,-2);if(tt!==t)tt=tt.replace(/\s*\S?$/,'')+'…';
  c.fillText(tt,x+60,yy);
 });
 c.textAlign='center';
}
function vasos(c,T,y0,n,llenos){let y=y0;
 const k=Math.min(n,10),por=k>6?Math.ceil(k/2):k,gap=Math.min(150,(W-220)/por),x0=W/2-gap*(por-1)/2;
 for(let i=0;i<k;i++){const fila=i<por?0:1,col=fila?i-por:i,nf=fila?k-por:por,x=W/2-gap*(nf-1)/2+col*gap,w=84,h=118;y=y0+fila*170;
  c.save();c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x+w/2,y);c.lineTo(x+w/2-8,y+h);c.lineTo(x-w/2+8,y+h);c.closePath();
  if(i<llenos){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#8fdcff');g.addColorStop(1,'#2f9be6');c.fillStyle=g;c.fill()}
  c.lineWidth=6;c.strokeStyle=i<llenos?'#bde9ff':T.line;c.lineJoin='round';c.stroke();
  if(i<llenos){c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x-w/2+14,y+10,8,h-30)}c.restore()}
}
function anillo(c,T,y,txt){
 const r=150;c.lineWidth=34;c.strokeStyle=T.line;c.beginPath();c.arc(W/2,y,r,0,Math.PI*2);c.stroke();
 const g=c.createLinearGradient(W/2-r,y-r,W/2+r,y+r);g.addColorStop(0,T.ac2);g.addColorStop(1,T.lila);
 c.strokeStyle=g;c.lineCap='round';c.beginPath();c.arc(W/2,y,r,-Math.PI/2,Math.PI*1.5-.001);c.stroke();c.lineCap='butt';
 c.fillStyle=T.tx;c.font=`600 92px ${SANS}`;c.textAlign='center';c.fillText(txt,W/2,y+32);
}
function citaCaja(c,T,t,y){
 const x=110,w=W-220;const fit=ajustar(c,t,s=>`300 ${s}px ${SANS}`,62,40,w-120,7);
 const lh=fit.s*1.22,h=fit.ls.length*lh+150;
 vidrio(c,T,x,y,w,h,46);
 c.fillStyle=T.ac;c.font=`800 150px ${SANS}`;c.textAlign='left';c.fillText('“',x+38,y+128);
 c.fillStyle=T.tx;c.textAlign='center';c.font=`300 ${fit.s}px ${SANS}`;
 fit.ls.forEach((l,i)=>c.fillText(l,W/2,y+100+fit.s*.8+i*lh));
 return y+h;
}
function lineaTiempo(c,T,evs,y){
 const n=Math.min(evs.length,6),e=evs.slice(-n),x0=180,x1=W-180,gap=n>1?(x1-x0)/(n-1):0;
 c.strokeStyle=T.line;c.lineWidth=6;c.beginPath();c.moveTo(n>1?x0:W/2-80,y);c.lineTo(n>1?x1:W/2+80,y);c.stroke();
 e.forEach((v,i)=>{const x=n>1?x0+i*gap:W/2,ult=i===n-1;
  c.fillStyle=ult?T.ac2:T.lila;c.beginPath();c.arc(x,y,ult?40:28,0,Math.PI*2);c.fill();
  if(ult)check(c,x,y,44,'#ffffff');
  const m=dParse(v.f).toLocaleDateString('es-CL',{month:'short'}).replace('.','');
  c.fillStyle=T.mu;c.font=`600 36px ${SANS}`;c.textAlign='center';c.fillText(m[0].toUpperCase()+m.slice(1),x,y+96);
 });
}

/* Medalla de semana perfecta: anillo de marca, ramitas de hojas y una pesa al centro (sin números) */
function medalla(c,T,y){
 const cx=W/2,r=165;
 for(let i=0;i<7;i++){const a=Math.PI*(.62+i*.105);hoja(c,cx+Math.cos(a)*(r+40),y+Math.sin(a)*(r+40),.6,a+Math.PI*.1,T.ac2);
  const b=Math.PI*(.38-i*.105);hoja(c,cx+Math.cos(b)*(r+40),y+Math.sin(b)*(r+40),.6,b+Math.PI*1.2,T.ac2)}
 const g=c.createLinearGradient(cx-r,y-r,cx+r,y+r);g.addColorStop(0,T.ac2);g.addColorStop(1,T.lila);
 const f=c.createRadialGradient(cx,y-r*.4,0,cx,y,r);f.addColorStop(0,T.ghost+'.22)');f.addColorStop(1,T.ghost+'.04)');
 c.fillStyle=f;c.beginPath();c.arc(cx,y,r,0,Math.PI*2);c.fill();
 c.lineWidth=20;c.strokeStyle=g;c.beginPath();c.arc(cx,y,r,0,Math.PI*2);c.stroke();
 const d=c.createLinearGradient(0,y-60,0,y+60);d.addColorStop(0,T.tit[0]);d.addColorStop(1,T.tit[1]);c.fillStyle=d;
 rr(c,cx-78,y-9,156,18,9);c.fill();
 [[-66,30,110],[-92,22,74],[66,30,110],[92,22,74]].forEach(([dx,w,h])=>{rr(c,cx+dx-w/2,y-h/2,w,h,10);c.fill()});
 destello(c,cx+r*.72,y-r*.78,22,T.ac);destello(c,cx-r*.8,y-r*.62,14,T.lila);destello(c,cx+r*.9,y+r*.2,12,T.lila);
}

/* ===== Dibujos propios (Constanza, 25 dic): brazo con fuerza, fuego, riñones felices, intestino con su microbiota ===== */
function degr(c,y0,y1,a,b){const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}
/* Brazo flexionado (fuerza): figuras redondeadas unidas, en una caja de 200 x 200, puño arriba a la derecha */
function brazo(c,cx,cy,s,cols){
 c.save();c.translate(cx-100*s,cy-100*s);c.scale(s,s);
 const g=degr(c,0,200,cols[0],cols[1]);c.fillStyle=g;c.strokeStyle=g;c.lineCap='round';c.lineJoin='round';
 c.shadowColor=cols[1];c.shadowBlur=24;
 c.lineWidth=60;c.beginPath();c.moveTo(34,170);c.lineTo(140,164);c.stroke();          /* brazo */
 c.lineWidth=48;c.beginPath();c.moveTo(146,160);c.lineTo(156,76);c.stroke();          /* antebrazo */
 c.beginPath();c.ellipse(84,138,54,42,-.12,0,Math.PI*2);c.fill();                       /* bíceps */
 c.save();c.translate(156,48);c.rotate(.12);rr(c,-34,-30,68,62,26);c.fill();c.restore(); /* puño */
 c.shadowBlur=0;
 c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.ellipse(72,118,24,10,-.3,0,Math.PI*2);c.fill();
 c.strokeStyle='rgba(60,10,90,.3)';c.lineWidth=4.5;
 c.beginPath();c.moveTo(136,150);c.quadraticCurveTo(128,128,132,112);c.stroke();       /* pliegue del codo */
 c.beginPath();c.moveTo(130,38);c.quadraticCurveTo(152,46,180,40);c.stroke();          /* dedos */
 c.beginPath();c.moveTo(131,56);c.quadraticCurveTo(154,63,180,58);c.stroke();
 c.strokeStyle=cols[0];c.lineWidth=7;
 [[44,78,26,62],[72,66,68,42],[102,70,114,48]].forEach(([a,b,x,y])=>{c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()});
 c.restore();
}
/* Llama: el acto de quemar, sin palabras ni números */
function llama(c,cx,cy,s,cols){
 c.save();c.translate(cx-100*s,cy-100*s);c.scale(s,s);
 c.shadowColor=cols[1];c.shadowBlur=40;c.fillStyle=degr(c,0,200,cols[0],cols[1]);
 c.beginPath();c.moveTo(100,4);c.bezierCurveTo(132,56,178,84,168,140);c.bezierCurveTo(161,180,130,200,100,200);
 c.bezierCurveTo(70,200,39,180,32,140);c.bezierCurveTo(26,100,58,86,68,52);c.bezierCurveTo(78,78,88,86,92,92);c.bezierCurveTo(96,60,90,34,100,4);c.closePath();c.fill();
 c.shadowBlur=0;c.fillStyle=degr(c,90,200,'#fff7d6','#ffd36b');
 c.beginPath();c.moveTo(100,92);c.bezierCurveTo(120,118,138,140,130,166);c.bezierCurveTo(124,186,112,194,100,194);
 c.bezierCurveTo(86,194,72,186,70,166);c.bezierCurveTo(68,146,88,130,100,92);c.closePath();c.fill();
 c.restore();
}
/* Insignia redonda con flecha (sube o baja) en la esquina de una tarjeta */
function insignia(c,x,y,arriba,col){
 c.save();c.fillStyle=col;c.beginPath();c.arc(x,y,30,0,Math.PI*2);c.fill();
 c.strokeStyle='#fff';c.lineWidth=6;c.lineCap='round';c.lineJoin='round';const d=arriba?-1:1;
 c.beginPath();c.moveTo(x,y-14*d);c.lineTo(x,y+13*d);c.moveTo(x-11,y+2*d);c.lineTo(x,y+14*d);c.lineTo(x+11,y+2*d);c.stroke();c.restore();
}
function carita(c,x,y,r,col){ /* ojos felices cerrados, sonrisa y mejillas */
 c.save();c.strokeStyle=col;c.lineWidth=r*.11;c.lineCap='round';
 c.beginPath();c.arc(x-r*.36,y,r*.16,Math.PI*1.1,Math.PI*1.9);c.stroke();
 c.beginPath();c.arc(x+r*.36,y,r*.16,Math.PI*1.1,Math.PI*1.9);c.stroke();
 c.beginPath();c.arc(x,y+r*.16,r*.26,.15*Math.PI,.85*Math.PI);c.stroke();
 c.fillStyle='rgba(255,120,150,.45)';c.beginPath();c.ellipse(x-r*.62,y+r*.18,r*.15,r*.09,0,0,Math.PI*2);c.ellipse(x+r*.62,y+r*.18,r*.15,r*.09,0,0,Math.PI*2);c.fill();
 c.restore();
}
function gota(c,x,y,s,a,b){
 c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=degr(c,-40,48,a,b);
 c.beginPath();c.moveTo(0,-40);c.bezierCurveTo(20,-12,30,4,30,18);c.arc(0,18,30,0,Math.PI);c.bezierCurveTo(-30,4,-20,-12,0,-40);c.fill();
 c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(-11,14,5,10,.4,0,Math.PI*2);c.fill();c.restore();
}
/* Riñones felices con gotas de agua */
function rinones(c,T,cx,cy){
 const rin=(x,esp)=>{c.save();c.translate(x,cy-100);if(esp)c.scale(-1,1);c.translate(-60,0);
  c.shadowColor='rgba(255,127,158,.55)';c.shadowBlur=30;c.fillStyle=degr(c,0,200,'#ffc3d2','#ff7f9e');
  c.beginPath();c.moveTo(60,6);c.bezierCurveTo(18,6,2,58,6,102);c.bezierCurveTo(9,152,30,196,72,196);c.bezierCurveTo(108,196,122,164,116,138);
  c.bezierCurveTo(112,120,94,116,94,100);c.bezierCurveTo(94,84,112,80,116,60);c.bezierCurveTo(122,30,102,6,60,6);c.closePath();c.fill();
  c.shadowBlur=0;c.fillStyle='rgba(255,255,255,.38)';c.beginPath();c.ellipse(36,46,12,24,.35,0,Math.PI*2);c.fill();c.restore();
  carita(c,x+(esp?6:-6),cy+4,64,'#6b1f3a')};
 rin(cx-120,false);rin(cx+120,true);
 gota(c,cx,cy-70,1.2,'#bfeaff','#2f9be6');gota(c,cx-245,cy-120,.6,'#bfeaff','#4fc3f7');gota(c,cx+250,cy-110,.7,'#bfeaff','#4fc3f7');
 gota(c,cx+30,cy+95,.55,'#bfeaff','#4fc3f7');
 destello(c,cx-200,cy+90,16,T.ac);destello(c,cx+215,cy+70,12,T.lila);destello(c,cx+90,cy-150,14,T.ac);
}
/* Intestino con su microbiota feliz: colon en marco, intestino delgado en curvas y bacterias de colores */
function intestino(c,T,cx,cy,s){
 c.save();c.translate(cx-200*s,cy-180*s);c.scale(s,s);
 const halo=c.createRadialGradient(200,180,20,200,180,240);halo.addColorStop(0,'rgba(255,180,200,.25)');halo.addColorStop(1,'rgba(255,180,200,0)');
 c.fillStyle=halo;c.fillRect(-60,-60,520,480);
 c.lineCap='round';c.lineJoin='round';
 const colon=()=>{c.beginPath();c.moveTo(78,318);c.lineTo(66,84);c.quadraticCurveTo(64,44,104,44);c.lineTo(296,44);c.quadraticCurveTo(336,44,334,84);c.lineTo(330,290);c.quadraticCurveTo(326,326,286,326);c.lineTo(214,330);c.lineTo(206,360)};
 c.strokeStyle=degr(c,40,360,'#ffb3c4','#e8708f');c.lineWidth=50;colon();c.stroke();
 c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=4;c.setLineDash([2,26]);c.lineWidth=46;c.globalAlpha=.25;colon();c.stroke();c.setLineDash([]);c.globalAlpha=1;
 c.beginPath();c.moveTo(118,112);
 const fil=[112,152,192,232,272];fil.forEach((y,i)=>{const der=i%2===0;c.lineTo(der?262:138,y);if(i<fil.length-1)c.quadraticCurveTo(der?292:108,y+20,der?262:138,y+40)});
 c.strokeStyle=degr(c,100,290,'#ffd0dc','#f59ab0');c.lineWidth=28;c.stroke();
 const B=[[120,70,'#8cc63f',1],[250,68,'#b768e6',.9],[330,160,'#62c9a8',1],[66,190,'#ffd36b',.85],[160,135,'#8cc63f',.8],[235,215,'#b768e6',.85],[150,250,'#62c9a8',.8],[300,300,'#8cc63f',.9],[100,290,'#b768e6',.8],[205,175,'#ffd36b',.75]];
 B.forEach(([x,y,col,k],i)=>{c.save();c.translate(x,y);c.rotate((i%3-1)*.4);const rx=22*k,ry=15*k;
  c.fillStyle=col;c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fill();
  c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.ellipse(-rx*.35,-ry*.35,rx*.3,ry*.22,0,0,Math.PI*2);c.fill();
  c.fillStyle='#2e0f52';c.beginPath();c.arc(-rx*.3,-1,2.6*k,0,Math.PI*2);c.arc(rx*.3,-1,2.6*k,0,Math.PI*2);c.fill();
  c.strokeStyle='#2e0f52';c.lineWidth=2.2*k;c.beginPath();c.arc(0,2,rx*.28,.2*Math.PI,.8*Math.PI);c.stroke();c.restore()});
 const cor=(x,y,k,col)=>{c.save();c.translate(x,y);c.scale(k,k);c.fillStyle=col;c.beginPath();c.moveTo(0,8);c.bezierCurveTo(-14,-2,-12,-16,0,-8);c.bezierCurveTo(12,-16,14,-2,0,8);c.fill();c.restore()};
 cor(372,40,1.6,T.ac);cor(24,110,1.3,T.lila);cor(380,250,1.1,'#ff9ab3');
 c.restore();
 destello(c,cx+220*s,cy-170*s,16,T.ac);destello(c,cx-225*s,cy+40*s,12,T.lila);
}
/* Tarjeta de composición: dibujo (fuego o brazo), insignia con flecha y textos */
function tarjetaComp(c,T,x,y,w,h,tipo,valor){
 const grasa=tipo==='grasa',cols=grasa?T.grasa:T.musc;
 vidrio(c,T,x,y,w,h,44,cols[0]+'aa');
 const cx=x+w/2,ay=y+138;
 const halo=c.createRadialGradient(cx,ay,0,cx,ay,130);halo.addColorStop(0,cols[0]+'44');halo.addColorStop(1,cols[0]+'00');
 c.fillStyle=halo;c.beginPath();c.arc(cx,ay,130,0,Math.PI*2);c.fill();
 if(grasa)llama(c,cx,ay,.78,cols);else brazo(c,cx,ay+4,.82,cols);
 insignia(c,x+w-52,y+52,!grasa,cols[1]);
 const g=degr(c,y+240,y+300,T.tit[0],T.tit[1]);c.save();espaciado(c,-1);
 c.fillStyle=g;c.textAlign='center';c.font=`800 58px ${SANS}`;c.fillText(grasa?'Grasa':'Músculo',cx,y+300);c.restore();
 c.fillStyle=T.mu;c.font=`300 40px ${SANS}`;c.fillText(grasa?'bajó':'subió',cx,y+350);
 if(valor){c.fillStyle=cols[T===TEMAS.morado?0:1];c.font=`500 40px ${SANS}`;c.fillText(valor,cx,y+410)}
}
function dibujarComposicion(c,T,D,cp,o){
 guion(c,T,'Mi proceso',575);
 titulo2(c,T,'Mejoré mi','composición corporal',665,116);
 const sel=o.ibSel||[],op=k=>(o.ibOps||[]).find(z=>z.k===k);
 const num=k=>sel.includes(k)&&op(k)?op(k).t.split(' de ')[0]:'';
 const items=[];if(cp.grasa)items.push(['grasa',num('mg')]);if(cp.musc)items.push(['musc',num('mme')]);
 const conVal=items.some(i=>i[1]);
 const w=items.length===2?410:470,h=conVal?450:395,gap=44,y=960;
 let x=W/2-(items.length*w+(items.length-1)*gap)/2;
 items.forEach(([k,v])=>{tarjetaComp(c,T,x,y,w,h,k,v);x+=w+gap});
 const e=D.evals,mes=dParse(e[0].f).toLocaleDateString('es-CL',{month:'long'});
 let pie2=`desde ${mes} · ${e.length} evaluaciones InBody`;
 if(sel.includes('punt')&&op('punt'))pie2=op('punt').t+' · desde '+mes;
 leyenda(c,T,pie2,y+h+58);
}

/* Palabra de fondo de cada historia */
const FANT={racha:'RACHA',pauta:'100%',semana:'METAS',meta:'META',verduras:'COLOR',agua:'AGUA',entreno:'FUERZA',fibra:'FIBRA',dato:'DATO',inbody:'CAMBIO'};
/* Cada tipo de historia: textos + dibujo central */
function dibujar(c,T,img,L,o){
 fondo(c,T);cabecera(c,T,img);
 const D=o.D;
 fantasma(c,T,L.k==='inbody'&&!composicion(D)?'PROCESO':FANT[L.k]||'',905);
 if(L.k==='racha'){
  guion(c,T,'Constancia',575);
  let y=titulo(c,T,`${L.st} días seguidos`,720);
  bajada(c,T,'cuidando mi alimentación',y+82);
  const l=new Date();l.setDate(l.getDate()-((D.hist[D.hoy]||0)>=50?6:7)); /* si hoy aún no suma, la fila termina ayer */
  const dias=Array.from({length:7},(_,i)=>{const d=new Date(l);d.setDate(l.getDate()+i);return d});
  const ab=['D','L','M','M','J','V','S'];
  semanaFila(c,T,1160,dias,d=>(D.hist[kd(d)]||0)>=50,d=>kd(d)===D.hoy?'Hoy':ab[d.getDay()]);
  c.fillStyle=T.mu;c.font=`300 42px ${SANS}`;c.textAlign='center';c.fillText('Un día a la vez, sin perfección',W/2,1400);
 }else if(L.k==='pauta'){
  guion(c,T,'¡Lo logré!',575);
  let y=titulo(c,T,'Pauta completa',720);
  bajada(c,T,'hoy cumplí mi plan de alimentación',y+82);
  anillo(c,T,1210,'100 %');
 }else if(L.k==='semana'){
  guion(c,T,'Semana redonda',575);
  let y=titulo(c,T,'Todas mis metas',720,124,1);
  y=bajada(c,T,'de la semana, cumplidas',y+82);
  const it=L.met.map(x=>x.n);if(L.verdOk)it.push('Verduras nuevas');
  lista(c,T,it,y+140);
 }else if(L.k==='meta'){
  const x=L.x;guion(c,T,'Meta cumplida',575);
  let y=titulo(c,T,x.n,720);
  bajada(c,T,`${x.dias.length} de ${x.m} esta semana`,y+82);
  const l=dParse(D.lunes);const dias=Array.from({length:7},(_,i)=>{const d=new Date(l);d.setDate(l.getDate()+i);return d});
  semanaFila(c,T,1200,dias,d=>x.dias.includes(kd(d)));
 }else if(L.k==='verduras'){
  guion(c,T,'Me atreví',575);
  let y=titulo(c,T,`${D.verds.length} ${plural(D.verds.length,'verdura nueva','verduras nuevas')}`,720);
  y=bajada(c,T,'probé esta semana',y+82);
  pastillas(c,T,D.verds.slice(0,8),y+120,50);
 }else if(L.k==='agua'){
  const tend=L.dias&&L.dias.length>=3;
  guion(c,T,tend?'Hidratación al día':'Agua al día',575);
  titulo2(c,T,tend?'Mejoré mi':'Estoy tomando',tend?'hidratación':'más agua',665,124);
  rinones(c,T,W/2,1150);
  leyenda(c,T,tend?`mis riñones felices · meta de agua ${L.dias.length} de 7 días`:'mis riñones felices · hoy cumplí mi meta de agua',1395);
 }else if(L.k==='entreno'){
  guion(c,T,'¡Semana perfecta!',575);
  let y=titulo(c,T,'Cumplí todos mis entrenamientos',720,112);
  bajada(c,T,'de la semana, uno por uno',y+82);
  medalla(c,T,1230);
 }else if(L.k==='fibra'){
  guion(c,T,'Mi microbiota lo celebra',575);
  titulo2(c,T,'Aumenté mi consumo','de fibra',665,124);
  intestino(c,T,W/2,1075,.9);
  leyenda(c,T,'esta semana comí más',1320);
  pastillas(c,T,L.items.map(x=>x[0].toUpperCase()+x.slice(1)),1344,38);
 }else if(L.k==='dato'){
  guion(c,T,'Dato del día',575);
  const y=citaCaja(c,T,o.tip,660);
  c.fillStyle=T.mu;c.font=`300 40px ${SANS}`;c.textAlign='center';c.fillText('Lo aprendí en mi proceso de nutrición',W/2,Math.min(1470,y+90));
 }else if(L.k==='inbody'&&composicion(D)){
  dibujarComposicion(c,T,D,composicion(D),o);
 }else if(L.k==='inbody'){
  const evs=D.evals,n=evs.length;
  guion(c,T,'Mi proceso',575);
  let y=titulo(c,T,'Más allá de la balanza',720,120);
  const ms=n>1?Math.max(1,Math.round((dParse(evs[n-1].f)-dParse(evs[0].f))/(30.44*864e5))):0;
  y=bajada(c,T,n>1?`${n} evaluaciones en ${ms} ${plural(ms,'mes','meses')} de constancia`:'mi primera evaluación de composición corporal',y+82);
  const sel=o.ibSel.map(k=>o.ibOps.find(z=>z.k===k)).filter(Boolean);
  if(sel.length)pastillas(c,T,sel.map(z=>z.t),y+130,50);
  else lineaTiempo(c,T,evs,y+230);
 }
 pie(c,T);
}

/* ---------- Hoja para ver, elegir y compartir ---------- */
const CSS=`
.cpL{display:grid;gap:10px;margin-top:12px}
.cpR{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:18px;padding:10px 12px;background:var(--bg)}
.cpR .cpI{width:40px;height:40px;border-radius:14px;flex:none;display:grid;place-items:center;background:color-mix(in srgb,var(--acc) 15%,transparent);color:var(--acc)}
.cpR .cpI svg{width:22px;height:22px}
.cpR div{flex:1;line-height:1.25}.cpR small{display:block;color:var(--mut);font-size:14px}
.cpB{flex:none;display:inline-flex;align-items:center;gap:6px;padding:0 14px;border-radius:999px;background:var(--acc);color:#fff;font-weight:700;font-size:14px;min-height:44px}
.cpB svg{width:17px;height:17px}
.cpV{margin-top:10px;font-size:14px;color:var(--mut)}
#cpSheet{position:fixed;inset:0;background:rgba(20,6,34,.55);z-index:30;display:flex;align-items:flex-end;justify-content:center}
#cpSheet[hidden]{display:none}
#cpSheet>div{background:var(--card);border-radius:26px 26px 0 0;width:min(560px,100%);max-height:92vh;overflow:auto;padding:16px 18px calc(18px + env(safe-area-inset-bottom,0px))}
.cpTop{display:flex;justify-content:space-between;align-items:center;gap:10px}
.cpTop h3{font-size:20px}
.cpX{width:44px;height:44px;border-radius:50%;background:var(--g2);font-size:22px;line-height:1}
.cpPrev{display:block;margin:12px auto 0;width:min(62vw,250px);aspect-ratio:9/16;border-radius:18px;box-shadow:0 16px 40px -18px rgba(40,10,70,.6);background:#3b1361}
.cpSel{display:flex;gap:6px;justify-content:center;margin-top:12px;flex-wrap:wrap}
.cpSel button{padding:0 14px;border-radius:999px;background:var(--g2);font-weight:600;font-size:14px}
.cpSel button.on{background:var(--acc);color:#fff}
.cpOps{margin-top:12px;border:1px solid var(--line);border-radius:16px;padding:10px 12px}
.cpOps p{margin:0 0 6px;font-size:14px;color:var(--mut)}
.cpOps label{display:flex;align-items:center;gap:10px;min-height:44px;font-weight:600}
.cpOps input{width:22px;height:22px;accent-color:var(--acc)}
.cpAcc{display:grid;gap:8px;margin-top:14px}
.cpAcc button{min-height:50px;border-radius:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px}
.cpAcc .p{background:linear-gradient(135deg,#55207f,#8e3fc4);color:#fff}
.cpAcc .s{background:var(--g2);color:var(--ink)}
.cpAcc svg{width:20px;height:20px}
.cpNota{font-size:13px;color:var(--mut);text-align:center;margin:10px 0 0}
.cpPop{position:fixed;left:50%;bottom:104px;transform:translate(-50%,20px);opacity:0;z-index:25;display:flex;align-items:center;gap:10px;background:#3b1361;color:#fff;padding:6px 6px 6px 16px;border-radius:999px;box-shadow:0 12px 30px -12px rgba(40,10,70,.7);transition:opacity .3s,transform .3s;pointer-events:none;font-weight:600;font-size:14px;max-width:calc(100% - 32px)}
.cpPop.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
.cpPop button{background:#6EB80D;color:#14240a;border-radius:999px;padding:0 14px;font-weight:800;min-height:40px}
`;
const IC={
 comp:'<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/>',
 bajar:'<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
 fuego:'<path d="M12 21c-4 0-7-3-7-7 0-4 4-6 4-10 3 2 5 4 5 7 1-1 2-2 2-4 2 2 3 4 3 7 0 4-3 7-7 7z"/>',
 plato:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
 estrella:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
 hoja:'<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l8-8"/>',
 gota:'<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>',
 idea:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z"/>',
 cuerpo:'<circle cx="12" cy="5" r="2"/><path d="M8 22l1-7-3-1 2-6h8l2 6-3 1 1 7"/>',
 pesa:'<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>'
};
const svg=(k,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
function estilos(){if($('cpCss'))return;const s=document.createElement('style');s.id='cpCss';s.textContent=CSS;document.head.appendChild(s)}

let est=null; /* {L, tema, tip, ibSel, ibOps, D} */
const temaPref=()=>{try{return localStorage.getItem('nut-comp-tema')||'morado'}catch(_){return 'morado'}};
function tipDelDia(D){return D.tips[Math.floor(Date.now()/864e5)%D.tips.length]}
function opcionesIB(D){
 /* Solo cambios favorables, y solo si la persona los marca. El peso no se ofrece: el foco es la composición y los hábitos. */
 const e=D.evals,a=e[0],u=e[e.length-1],O=[];
 if(e.length<2)return O;
 const mes=dParse(a.f).toLocaleDateString('es-CL',{month:'long'});
 if(u.mme!=null&&a.mme!=null&&u.mme-a.mme>=.1)O.push({k:'mme',t:`+${num(u.mme-a.mme)} kg de músculo`,d:`Masa muscular desde ${mes}`});
 if(u.mg!=null&&a.mg!=null&&a.mg-u.mg>=.1)O.push({k:'mg',t:`−${num(a.mg-u.mg)} kg de grasa`,d:`Masa grasa desde ${mes}`});
 if(u.punt!=null&&a.punt!=null&&u.punt>a.punt)O.push({k:'punt',t:`+${u.punt-a.punt} puntos InBody`,d:`Puntuación InBody desde ${mes}`});
 return O;
}
async function pintarPrev(){
 const cv=$('cpCanvas');if(!cv||!est)return;const e=est;
 await Promise.all([cargarFuentes(),cargarLogo()]);
 const img=await cargarLogo(),c=cv.getContext('2d');
 if(est!==e||!cv.isConnected)return; /* la hoja se cerró mientras cargaba */
 c.clearRect(0,0,W,H);dibujar(c,TEMAS[e.tema],img,e.L,e);
}
function abrir(L){
 estilos();cargarFuentes();cargarLogo();
 const D=datos();if(!D)return;
 est={L,D,tema:temaPref(),tip:tipDelDia(D),tipI:Math.floor(Date.now()/864e5)%D.tips.length,ibSel:[],ibOps:L.k==='inbody'?opcionesIB(D):[]};
 let sh=$('cpSheet');if(!sh){sh=document.createElement('div');sh.id='cpSheet';sh.hidden=true;document.body.appendChild(sh)}
 const ops=est.ibOps.length?`<div class="cpOps"><p>¿Quieres sumar algún número? Solo aparece si lo marcas.</p>${est.ibOps.map(o=>`<label><input type="checkbox" data-ib="${o.k}"><span>${esc(o.t)} <small class="mut" style="font-weight:400">· ${esc(o.d)}</small></span></label>`).join('')}</div>`:'';
 sh.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="cpTit">
  <div class="cpTop"><h3 id="cpTit">Comparte tu logro</h3><button class="cpX" type="button" data-cp="cerrar" aria-label="Cerrar">×</button></div>
  <canvas id="cpCanvas" class="cpPrev" width="${W}" height="${H}" role="img" aria-label="Vista previa de la imagen para tu historia"></canvas>
  <div class="cpSel" role="group" aria-label="Fondo">${Object.entries(TEMAS).map(([k,t])=>`<button type="button" data-tema="${k}" class="${k===est.tema?'on':''}" aria-pressed="${k===est.tema}">Fondo ${t.n.toLowerCase()}</button>`).join('')}${L.k==='dato'?'<button type="button" data-cp="otro">Otro dato</button>':''}</div>
  ${ops}
  <div class="cpAcc"><button type="button" class="p" data-cp="compartir">${svg('comp')}Compartir en Instagram</button><button type="button" class="s" data-cp="guardar">${svg('bajar')}Guardar imagen</button></div>
  <p class="cpNota">Al tocar Compartir, tu teléfono te deja elegir Instagram (historia), WhatsApp u otra app. La imagen se crea en tu teléfono y no se publica nada hasta que tú lo decides.</p>
 </div>`;
 sh.hidden=false;document.body.style.overflow='hidden';
 pintarPrev();
}
function cerrar(){const sh=$('cpSheet');if(sh){sh.hidden=true;sh.innerHTML=''}document.body.style.overflow='';est=null}
const nombreArchivo=()=>est?`logro-${est.L.k}-${est.D.hoy}.png`:'logro.png';
function blob(){return new Promise(r=>$('cpCanvas').toBlob(b=>r(b),'image/png'))}
function aviso(t){const n=document.querySelector('#cpSheet .cpNota');if(n&&est){n.textContent=t;n.style.color='var(--gt)';n.style.fontWeight='700';return}const D=datos();if(D&&D.toast)D.toast(t)}
/* En la vista previa de Claude (marco sin descargas) se guarda con el permiso de descargas de la página; en la app real no existe window.claude */
let descargas;
async function guardarVistaPrevia(b){
 if(!(window.claude&&window.claude.use))return false;
 if(descargas===undefined){try{descargas=await window.claude.use('downloads')}catch(_){descargas=null}}
 if(!descargas)return false;
 try{await descargas.save({filename:nombreArchivo(),data:b});aviso('Imagen guardada. Súbela a tu historia desde Instagram.')}
 catch(e){if(!e||e.code!=='declined')aviso('Esta vista previa no pudo guardar la imagen. En la app del teléfono sí funciona.')}
 return true;
}
async function guardar(b){
 if(!est)return;b=b||await blob();if(!b){aviso('No pudimos crear la imagen. Inténtalo de nuevo.');return}
 if(await guardarVistaPrevia(b))return;
 const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nombreArchivo();document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(u),4000);
 aviso('Imagen guardada. Súbela a tu historia desde Instagram.');
}
async function compartir(){
 await pintarPrev();if(!est)return;const b=await blob();if(!b){aviso('No pudimos crear la imagen. Inténtalo de nuevo.');return}
 const f=new File([b],nombreArchivo(),{type:'image/png'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){
  try{await navigator.share({files:[f]});return}
  catch(e){if(e&&e.name==='AbortError')return}
 }
 await guardar(b);
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-cp],[data-tema],[data-comp],[data-cpib]');
 if(!t){if(e.target.id==='cpSheet')cerrar();return}
 if(t.dataset.comp!=null){const D=datos();if(!D)return;const k=t.dataset.comp;
  if(k==='dato')abrir({k:'dato'});else if(k==='inbody')abrir({k:'inbody'});else{const L=logros(D)[+k];if(L)abrir(L)}
  ocultarPop();return}
 if(!est)return;
 if(t.dataset.tema){est.tema=t.dataset.tema;try{localStorage.setItem('nut-comp-tema',est.tema)}catch(_){}
  document.querySelectorAll('#cpSheet [data-tema]').forEach(b=>{const on=b.dataset.tema===est.tema;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});pintarPrev();return}
 const a=t.dataset.cp;
 if(a==='cerrar')cerrar();
 else if(a==='otro'){est.tipI=(est.tipI+1)%est.D.tips.length;est.tip=est.D.tips[est.tipI];pintarPrev()}
 else if(a==='compartir')compartir();
 else if(a==='guardar')pintarPrev().then(()=>guardar());
});
document.addEventListener('change',e=>{
 const t=e.target;if(!est||!t.dataset||!t.dataset.ib)return;
 est.ibSel=[...document.querySelectorAll('#cpSheet [data-ib]:checked')].map(x=>x.dataset.ib);pintarPrev();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&est)cerrar()});

/* ---------- Tarjeta «Comparte tus logros» en Hoy ---------- */
let antes=null,popT=null;
function ocultarPop(){const p=$('cpPop');if(p)p.classList.remove('on')}
function pop(L,i){
 let p=$('cpPop');if(!p){p=document.createElement('div');p.id='cpPop';p.className='cpPop';p.setAttribute('role','status');document.body.appendChild(p)}
 p.innerHTML=`<span>${esc(L.t)}. ¿Lo compartes?</span><button type="button" data-comp="${i}">Compartir</button>`;
 requestAnimationFrame(()=>p.classList.add('on'));clearTimeout(popT);popT=setTimeout(ocultarPop,7000);
}
function pintar(){
 const el=$('cComp');if(!el)return;const D=datos();if(!D){el.hidden=true;return}
 estilos();
 const Ls=logros(D);
 const filas=Ls.map((L,i)=>`<div class="cpR"><span class="cpI">${svg(L.ic)}</span><div><b>${esc(L.t)}</b><small>${esc(L.s)}</small></div><button type="button" class="cpB" data-comp="${i}" aria-label="Compartir: ${esc(L.t)}">${svg('comp',17)}Compartir</button></div>`).join('');
 el.innerHTML=`<h3 style="font-size:22px"><span class="ib" style="--c:var(--acc)">${svg('estrella',18)}</span>Comparte tus logros</h3>
  <p class="mut" style="margin:6px 0 0">Convierte lo que vas logrando en una imagen para tu historia de Instagram o para enviarla a quien quieras.</p>
  <div class="cpL">${filas}<div class="cpR"><span class="cpI">${svg('idea')}</span><div><b>Dato del día</b><small>${esc(tipDelDia(D))}</small></div><button type="button" class="cpB" data-comp="dato" aria-label="Compartir el dato del día">${svg('comp',17)}Compartir</button></div></div>
  ${Ls.length?'':'<p class="cpV">Cuando completes tu pauta, mantengas tu racha o cumplas una meta de la semana, aparecerá aquí para compartirla.</p>'}`;
 el.hidden=false;
 /* Si recién se ganó un logro, se ofrece compartirlo un momento */
 const ks=Ls.map(L=>L.k+':'+(L.x?L.x.id:'')+':'+(L.st||''));
 if(antes){const i=ks.findIndex((k,j)=>!antes.includes(k)&&Ls[j].k!=='verduras'&&Ls[j].k!=='racha');if(i>=0)setTimeout(()=>pop(Ls[i],i),900)}
 antes=ks;
}
/* ---------- Tarjeta en InBody ---------- */
function pintarIB(){
 const el=$('cCompIB');if(!el)return;const D=datos();
 if(!D||!D.evals.length){el.hidden=true;return}
 estilos();
 el.innerHTML=`<div class="cpR" style="border:0;padding:0;background:none"><span class="cpI">${svg('cuerpo')}</span><div><b>${composicion(D)?'Comparte que mejoraste tu composición':'Comparte tu proceso'}</b><small>Una imagen que lo cuenta en palabras. Tus números quedan privados, salvo los que tú elijas.</small></div><button type="button" class="cpB" data-comp="inbody">${svg('comp',17)}Compartir</button></div>`;
 el.hidden=false;
}
window.NUT_COMP={pintar,pintarIB,abrir,logros:()=>{const D=datos();return D?logros(D):[]},
 /* Para pruebas y vista previa: dibuja un tipo en un canvas cualquiera */
 dibujarEn:async(cv,L,tema='morado',extra={})=>{const D=datos();await Promise.all([cargarFuentes(),cargarLogo()]);const img=await cargarLogo();
  const o=Object.assign({L,D,tema,tip:tipDelDia(D),ibSel:[],ibOps:L.k==='inbody'?opcionesIB(D):[]},extra);dibujar(cv.getContext('2d'),TEMAS[tema],img,L,o)}};
})();
