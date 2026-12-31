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

/* ---------- Fuentes: Outfit, Bricolage y Great Vibes, solo al abrir ---------- */
let fuentes=null;
/* Letras guardadas en la misma app (docs/fonts), así la imagen sale igual sin conexión */
const FUENTES=[['OutfitHistoria','fonts/outfit-latin-300-normal.woff2',{weight:'300'}],
 ['OutfitHistoria','fonts/outfit-latin-500-normal.woff2',{weight:'500'}],
 ['OutfitHistoria','fonts/outfit-latin-800-normal.woff2',{weight:'800'}],
 ['GreatVibesHistoria','fonts/great-vibes-latin-400-normal.woff2',{weight:'400'}],
 ['BricolageHistoria','fonts/bricolage-grotesque-latin-300-normal.woff2',{weight:'300'}],
 ['BricolageHistoria','fonts/bricolage-grotesque-latin-700-normal.woff2',{weight:'700'}]];
const CURSIVA='GreatVibesHistoria,"Snell Roundhand","Apple Chancery",cursive'; /* para el lema, más poético (Constanza, 25 dic) */
function cargarFuentes(){
 if(fuentes)return fuentes;
 const t=new Promise(r=>setTimeout(r,4000));
 const cargas=FUENTES.map(([f,u,d])=>{try{const ff=new FontFace(f,`url(${u}) format("woff2")`,d);return ff.load().then(x=>{document.fonts.add(x)}).catch(()=>null)}catch(_){return null}});
  fuentes=Promise.race([Promise.all(cargas),t]).then(()=>{});
 return fuentes;
}
let logo=null;
function cargarLogo(){ /* logo de PautApp en sus dos versiones (fondo transparente): oscuro para el fondo morado, claro para el claro */
 if(logo)return logo;
 const una=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
 logo=Promise.all([una('icons/logo-pautapp-oscuro-512.png'),una('icons/logo-pautapp-claro-512.png')]).then(([o,c])=>({morado:o,claro:c}));
 return logo;
}

/* ---------- Logros reales (Constanza, 26 dic): solo los que la paciente ganó esta semana o este mes ----------
 Se calculan solos con lo que registra: días con su pauta, agua, entrenamientos, metas de la semana, porciones y su InBody.
 En la app con cuenta los días vienen de la nube (window.NUT_REGISTROS, lo deja auth.js); en la vista de prueba se
 inventa un historial de ejemplo, igual para los perfiles ficticios. */
const plural=(n,a,b)=>n===1?a:b;
const ENTRENO=['ent','act','prg'],FIBRA=['leg','fru','gra','fse'];
const FIB_META={leg:'legumbres',fru:'frutas',gra:'grasas saludables',fse:'grasas saludables'};
const GFIB={verduras:['vg','vl'],frutas:['fru'],'grasas saludables':['rg']};
const ORDEN_FIB=['verduras','frutas','legumbres','grasas saludables'];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const sumaDias=(f,n)=>{const d=dParse(f);d.setDate(d.getDate()+n);return kd(d)};
const rango=(a,b)=>{const o=[];for(let f=a;f<=b;f=sumaDias(f,1))o.push(f);return o};
const listaY=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a[a.length-1]:a[0];
/* Historial de ejemplo, solo para la vista de prueba (sin cuenta): 45 días con altibajos y más fibra la última semana */
function semillaDemo(D){
 const regs=[],porc=[],ids=D.metas.map(m=>m.id);
 for(let n=1;n<=45;n++){
  const f=sumaDias(D.hoy,-n),dow=dParse(f).getDay(),falla=n%9===4;
  const ent=[1,3,5,6].includes(dow)&&!falla;
  const metaV=Math.ceil((ent?D.agua.metaSi:D.agua.metaNo)/D.agua.vaso);
  regs.push({fecha:f,entreno:ent,vasos_agua:falla||n%6===0?Math.max(2,metaV-3):metaV,metas:falla?[]:ids.concat(ent?['ent']:[]),adherencia:falla?30:[92,85,100,78,88,96,100,90,81,100][n%10]});
  const alto=n<=7;
  [['vg',alto?2:1],['vl',alto?2:1],['fru',alto?3:1],['rg',alto?1:0]].forEach(([g,c])=>{if(c&&!falla)porc.push({fecha:f,pauta_porciones:{grupo_id:g,cantidad:c}})});
 }
 return {regs,porc};
}
/* Un registro por día: pauta (%), vasos de agua, si entrenó, metas cumplidas y porciones por grupo */
function historial(D){
 const R=window.NUT_REGISTROS||(window.NUT_PERFIL?{regs:[],porc:null}:semillaDemo(D));
 const H={},g=f=>H[f]||(H[f]={adh:null,vasos:null,ent:false,metas:[],porc:null});
 (R.regs||[]).forEach(r=>{const x=g(r.fecha);x.vasos=r.vasos_agua;x.ent=!!r.entreno;x.metas=(r.metas||[]).slice();if(r.adherencia!=null)x.adh=r.adherencia});
 (R.porc||[]).forEach(p=>{const pp=p.pauta_porciones||{};if(!pp.grupo_id)return;const x=g(p.fecha);x.porc=x.porc||{};x.porc[pp.grupo_id]=(x.porc[pp.grupo_id]||0)+(+pp.cantidad||1)});
 Object.entries(D.hist||{}).forEach(([f,v])=>{if(v!=null)g(f).adh=v});
 /* la semana actual y hoy salen de la app, que tiene lo más reciente */
 rango(D.lunes,D.hoy).forEach(f=>{g(f).metas=D.metas.filter(m=>m.dias.includes(f)).map(m=>m.id)});
 const t=g(D.hoy);t.vasos=D.agua.vasos;t.ent=!!D.ent;t.porc=Object.assign({},D.porc||{});
 return {H,conPorc:!!(R.porc&&R.porc.length)};
}
function medidas(D,Hx){
 const {H}=Hx,dia=f=>H[f]||{};
 const reg=f=>(dia(f).adh||0)>=50;
 const aguaOk=f=>{const x=dia(f);return x.vasos!=null&&x.vasos*D.agua.vaso>=(x.ent?D.agua.metaSi:D.agua.metaNo)};
 const ent=f=>{const x=dia(f);return !!x.ent||(x.metas||[]).includes('ent')};
 const tieneMeta=(f,id)=>(dia(f).metas||[]).includes(id);
 const fib=(f,ids)=>{const p=dia(f).porc;return p?ids.reduce((a,k)=>a+(p[k]||0),0):null};
 const prom=(fs,ids)=>{const v=fs.map(f=>fib(f,ids)).filter(x=>x!=null&&x>0);return v.length>=3?v.reduce((a,b)=>a+b,0)/v.length:null};
 return {reg,aguaOk,ent,tieneMeta,prom,cuenta:(fs,fn)=>fs.filter(fn).length};
}
function racha(D){
 const h=D.hist||{};let st=0;const d=new Date();if((h[D.hoy]||0)<50)d.setDate(d.getDate()-1);
 while((h[kd(d)]||0)>=50){st++;d.setDate(d.getDate()-1)}
 return st;
}
/* Composición corporal: la última evaluación contra la anterior. Solo cambios favorables, en palabras */
function composicion(D){
 const e=D.evals;if(e.length<2)return null;const a=e[e.length-2],u=e[e.length-1];
 const grasa=u.mg!=null&&a.mg!=null&&a.mg-u.mg>=.1,musc=u.mme!=null&&a.mme!=null&&u.mme-a.mme>=.1;
 if(!grasa&&!musc)return null;
 return {grasa,musc,f:u.f,desde:a.f,txt:grasa&&musc?'bajé grasa y subí músculo':grasa?'bajé grasa corporal':'subí masa muscular'};
}
/* Fibra que sube: verduras, frutas y grasas saludables por porciones marcadas, y legumbres por su meta de la semana */
function fibraSube(M,fs,prev,metasFib){
 const suben=Object.entries(GFIB).filter(([n,ids])=>{const a=M.prom(fs,ids),b=M.prom(prev,ids);return a!=null&&b!=null&&a-b>=.5&&a>b*1.1}).map(([n])=>n);
 const all=Object.values(GFIB).flat(),a=M.prom(fs,all),b=M.prom(prev,all),total=a!=null&&b!=null&&a-b>=1&&a>b*1.15;
 let items=[...new Set(suben.concat(metasFib))].sort((x,y)=>ORDEN_FIB.indexOf(x)-ORDEN_FIB.indexOf(y));
 if(!items.length&&!total)return null;if(!items.length)items=['verduras','frutas'];
 return items;
}
function logrosSemana(D,M,lun,actual){
 const L=[],fin=actual?D.hoy:sumaDias(lun,6),fs=rango(lun,fin),prev=rango(sumaDias(lun,-7),sumaDias(lun,-1));
 const per=actual?'Esta semana':'Tu semana pasada',ok=x=>Object.assign(x,{per:'semana',perTxt:per,actual});
 const mEnt=D.metas.find(m=>m.id==='ent')||D.metas.find(m=>ENTRENO.includes(m.id));
 if(mEnt){const n=M.cuenta(fs,mEnt.id==='ent'?M.ent:f=>M.tieneMeta(f,mEnt.id));if(n>=mEnt.m)L.push(ok({k:'entreno',ic:'pesa',t:'Semana perfecta de entrenamiento',s:'cumpliste todos tus entrenamientos'}))}
 const na=M.cuenta(fs,M.aguaOk),npa=M.cuenta(prev,M.aguaOk);
 if(na>=4||(na>=3&&na>npa))L.push(ok({k:'agua',ic:'gota',n:na,t:'Mejoraste tu hidratación',s:`${na} de ${fs.length} días con tu meta de agua${na>npa&&npa>0?', más que la semana anterior':''}`}));
 const mf=D.metas.filter(m=>FIBRA.includes(m.id)&&M.cuenta(fs,f=>M.tieneMeta(f,m.id))>=m.m).map(m=>FIB_META[m.id]);
 const fb=fibraSube(M,fs,prev,mf);
 if(fb)L.push(ok({k:'fibra',ic:'hoja',items:fb,t:'Aumentaste tu consumo de fibra',s:`más ${listaY(fb)}`}));
 const nc=M.cuenta(fs,f=>((D.hist||{})[f]||0)>=100);
 if(nc>=2)L.push(ok({k:'pauta',ic:'plato',n:nc,t:`${nc} días con tu pauta completa`,s:'cumpliste tu plan al 100 %'}));
 if(actual){
  const st=racha(D);
  if(st>=5&&st<21)L.push(ok({k:'racha',ic:'fuego',st,t:`${st} días seguidos`,s:'cumpliendo tu pauta'}));
  const met=D.metas.filter(x=>x.dias.length>=x.m),verdOk=D.verd>0&&D.verds.length>=D.verd;
  const tot=D.metas.length+(D.verd?1:0),cum=met.length+(verdOk?1:0);
  if(tot>1&&cum===tot)L.push(ok({k:'semana',ic:'estrella',t:'Todas tus metas de la semana',s:'cumplidas, una por una',met,verdOk}));
  met.filter(x=>!ENTRENO.includes(x.id)&&!FIBRA.includes(x.id)).forEach(x=>L.push(ok({k:'meta',ic:'check',t:`Meta cumplida: ${x.n.toLowerCase()}`,s:`${x.dias.length} de ${x.m} esta semana`,x})));
  if(D.verds.length>=2||(D.verd&&verdOk))L.push(ok({k:'verduras',ic:'hoja',t:`${D.verds.length} ${plural(D.verds.length,'verdura nueva','verduras nuevas')}`,s:'probaste esta semana'}));
 }
 return L;
}
function logrosMes(D,M,ini,fin,mes,actual){
 const L=[],fs=rango(ini,fin),nd=fs.length,ok=x=>Object.assign(x,{per:'mes',mes,perTxt:actual?`En lo que va de ${mes}`:`Tu ${mes}`,actual});
 const pIni=kd(new Date(dParse(ini).getFullYear(),dParse(ini).getMonth()-1,1)),pFin=sumaDias(ini,-1),prev=rango(pIni,pFin);
 const nr=M.cuenta(fs,M.reg);
 if(nr>=Math.max(12,Math.ceil(nd*.7)))L.push(ok({k:'mesConst',ic:'estrella',n:nr,dias:fs.filter(M.reg),ini,fin,t:'Un mes de constancia',s:`${nr} días cuidando tu alimentación`}));
 const st=racha(D);if(actual&&st>=21)L.push(ok({k:'racha',ic:'fuego',st,t:`${st} días seguidos`,s:'cumpliendo tu pauta'}));
 const na=M.cuenta(fs,M.aguaOk);
 if(na>=Math.max(10,Math.ceil(nd*.6)))L.push(ok({k:'agua',ic:'gota',n:na,total:nd,t:'Un mes de buena hidratación',s:`${na} días con tu meta de agua`}));
 const mEnt=D.metas.find(m=>m.id==='ent');
 if(mEnt){let semOk=0,semTot=0;for(let l=ini;l<=fin;l=sumaDias(l,1)){if(dParse(l).getDay()!==1)continue;const f2=sumaDias(l,6);if(f2>fin||f2>=D.hoy)continue;semTot++;if(M.cuenta(rango(l,f2),M.ent)>=mEnt.m)semOk++}
  if(semTot>=2&&semOk===semTot)L.push(ok({k:'entreno',ic:'pesa',n:semOk,t:'Un mes entrenando con constancia',s:`${semOk} semanas perfectas de entrenamiento`}))}
 const fb=fibraSube(M,fs,prev,[]);
 if(fb&&fs.length>=10)L.push(ok({k:'fibra',ic:'hoja',items:fb,t:'Aumentaste tu consumo de fibra',s:`este mes, más ${listaY(fb)}`}));
 return L;
}
function logros(D){
 const Hx=historial(D),M=medidas(D,Hx),hoyD=dParse(D.hoy),dd=hoyD.getDate();
 const sem=logrosSemana(D,M,D.lunes,true);
 if(hoyD.getDay()===1||hoyD.getDay()===2)sem.push(...logrosSemana(D,M,sumaDias(D.lunes,-7),false));
 const mes=[];
 if(dd>=15)mes.push(...logrosMes(D,M,kd(new Date(hoyD.getFullYear(),hoyD.getMonth(),1)),D.hoy,MESES[hoyD.getMonth()],true));
 if(dd<=7){const pm=new Date(hoyD.getFullYear(),hoyD.getMonth()-1,1);mes.push(...logrosMes(D,M,kd(pm),kd(new Date(hoyD.getFullYear(),hoyD.getMonth(),0)),MESES[pm.getMonth()],false))}
 const cp=composicion(D);
 if(cp&&(dParse(D.hoy)-dParse(cp.f))/864e5<=45){const m=MESES[dParse(cp.f).getMonth()];mes.unshift({k:'inbody',ic:'cuerpo',per:'mes',mes:m,perTxt:`Tu InBody de ${m}`,t:'Mejoraste tu composición corporal',s:cp.grasa&&cp.musc?'− grasa  ·  + músculo':cp.grasa?'− grasa corporal':'+ masa muscular'})}
 /* si un logro está en el mes, no se repite en la semana */
 const enMes=new Set(mes.map(x=>x.k));
 return mes.concat(sem.filter(x=>!(x.actual&&enMes.has(x.k)&&x.k!=='entreno')));
}
/* Lo que está cerca de lograrse esta semana, para animar (no se comparte) */
function enCamino(D){
 const Hx=historial(D),M=medidas(D,Hx),fs=rango(D.lunes,D.hoy),O=[];
 const na=M.cuenta(fs,M.aguaOk);if(na<4)O.push({t:'Hidratación de la semana',n:na,m:4,u:'días con tu meta de agua'});
 const mEnt=D.metas.find(m=>m.id==='ent');if(mEnt){const ne=M.cuenta(fs,M.ent);if(ne<mEnt.m)O.push({t:'Semana perfecta de entrenamiento',n:ne,m:mEnt.m,u:'entrenamientos'})}
 const st=racha(D);if(st<5)O.push({t:'Racha de constancia',n:st,m:5,u:'días seguidos con tu pauta'});
 return O.slice(0,3);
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
 const im=img&&(img[T===TEMAS.morado?'morado':'claro']||img.morado);
 if(im){const w=s*im.width/im.height;c.drawImage(im,W/2-w/2,190,w,s)}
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
 const mes=dParse(cp.desde).toLocaleDateString('es-CL',{month:'long'});
 let pie2=`comparado con mi InBody de ${mes}`;
 if(sel.includes('punt')&&op('punt'))pie2=op('punt').t+' · desde '+mes;
 leyenda(c,T,pie2,y+h+58);
}

/* Sello dorado de logro del mes y confeti: el mes se celebra en grande */
function selloMes(c,T,mes){
 const t=`LOGRO DE ${mes.toUpperCase()}`;c.save();c.font=`500 28px ${SANS}`;const sp=6,ch=[...t];
 const w=ch.reduce((a,l)=>a+c.measureText(l).width,0)+sp*(ch.length-1)+72,h=62,x=W/2-w/2,y=448;
 const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#fff0b8');g.addColorStop(.5,'#ffd36b');g.addColorStop(1,'#f2a516');
 c.shadowColor='rgba(242,165,22,.55)';c.shadowBlur=30;c.fillStyle=g;rr(c,x,y,w,h,h/2);c.fill();c.shadowBlur=0;
 c.fillStyle='#3b1361';tracked(c,t,W/2,y+41,sp);
 const conf=['#ffd36b','#9be05a','#cfa8f5','#ffffff','#f29a1f','#6EB80D'];
 for(let i=0;i<70;i++){const a=i*2.39996,r=250+(i*53)%330,px=W/2+Math.cos(a)*r*1.25,py=760+Math.sin(a)*r*.75;
  if(py<430||py>1480||Math.abs(px-W/2)<330)continue;c.save();c.translate(px,py);c.rotate(a*1.7);c.globalAlpha=.75;c.fillStyle=conf[i%6];
  if(i%3===0){c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill()}else c.fillRect(-11,-4.5,22,9);c.restore()}
 c.restore();
}
/* Calendario del mes: un círculo por día, con check los días que cuidó su alimentación */
function calendarioMes(c,T,L,y){
 const ini=dParse(L.ini),ano=ini.getFullYear(),mes=ini.getMonth(),ult=new Date(ano,mes+1,0).getDate();
 const off=(ini.getDay()+6)%7,cel=104,x0=W/2-cel*3,set=new Set(L.dias);
 ['L','M','M','J','V','S','D'].forEach((d,i)=>{c.fillStyle=T.mu;c.font=`500 28px ${SANS}`;c.textAlign='center';c.fillText(d,x0+i*cel,y)});
 for(let d=1;d<=ult;d++){const k=off+d-1,col=k%7,fil=Math.floor(k/7),x=x0+col*cel,yy=y+62+fil*92,f=kd(new Date(ano,mes,d));
  if(f>L.fin){c.strokeStyle=T.line;c.lineWidth=2;c.setLineDash([4,6]);c.beginPath();c.arc(x,yy,30,0,Math.PI*2);c.stroke();c.setLineDash([]);continue}
  if(set.has(f)){const g=c.createLinearGradient(x-30,yy-30,x+30,yy+30);g.addColorStop(0,T.ac);g.addColorStop(1,T.ac2);c.fillStyle=g;c.beginPath();c.arc(x,yy,32,0,Math.PI*2);c.fill();check(c,x,yy,34,'#ffffff')}
  else{c.fillStyle=T.ghost+'.10)';c.beginPath();c.arc(x,yy,30,0,Math.PI*2);c.fill();c.fillStyle=T.mu;c.font=`300 24px ${SANS}`;c.fillText(d,x,yy+8)}}
}
/* Palabra de fondo de cada historia */
const FANT={racha:'RACHA',pauta:'100%',semana:'METAS',meta:'META',verduras:'COLOR',agua:'AGUA',entreno:'FUERZA',fibra:'FIBRA',inbody:'CAMBIO',mesConst:'MES'};
/* Cada tipo de historia: textos + dibujo central */
function dibujarClasico(c,T,img,L,o){ /* diseño anterior: se quita cuando Constanza elija */
 fondo(c,T);cabecera(c,T,img);
 const D=o.D,esMes=L.per==='mes',sem=L.actual===false?'la semana pasada':'esta semana';
 fantasma(c,T,esMes?L.mes.toUpperCase():FANT[L.k]||'',905);
 if(esMes)selloMes(c,T,L.mes);
 if(L.k==='racha'){
  guion(c,T,'Constancia',575);
  let y=titulo(c,T,`${L.st} días seguidos`,720);
  bajada(c,T,'cuidando mi alimentación',y+82);
  const l=new Date();l.setDate(l.getDate()-((D.hist[D.hoy]||0)>=50?6:7)); /* si hoy aún no suma, la fila termina ayer */
  const dias=Array.from({length:7},(_,i)=>{const d=new Date(l);d.setDate(l.getDate()+i);return d});
  const ab=['D','L','M','M','J','V','S'];
  semanaFila(c,T,1160,dias,d=>(D.hist[kd(d)]||0)>=50,d=>kd(d)===D.hoy?'Hoy':ab[d.getDay()]);
  c.fillStyle=T.mu;c.font=`300 42px ${SANS}`;c.textAlign='center';c.fillText('Un día a la vez, sin perfección',W/2,1400);
 }else if(L.k==='mesConst'){
  guion(c,T,'Constancia',575);
  const y=titulo2(c,T,'Un mes de','constancia',665,124);
  bajada(c,T,`${L.n} días cuidando mi alimentación`,y+78);
  calendarioMes(c,T,L,y+170);
 }else if(L.k==='pauta'){
  guion(c,T,'¡Lo logré!',575);
  let y=titulo(c,T,`${L.n} días con mi pauta completa`,720,112);
  bajada(c,T,`cumplí mi plan al 100 % ${sem}`,y+82);
  anillo(c,T,1225,'100 %');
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
  guion(c,T,'Hidratación al día',575);
  if(esMes)titulo2(c,T,'Un mes de','buena hidratación',665,124);else titulo2(c,T,'Mejoré mi','hidratación',665,124);
  rinones(c,T,W/2,1150);
  leyenda(c,T,esMes?`mis riñones felices · ${L.n} días con mi meta de agua`:`mis riñones felices · ${L.n} días con mi meta de agua ${sem}`,1395);
 }else if(L.k==='entreno'){
  guion(c,T,esMes?'Fuerza y constancia':'¡Semana perfecta!',575);
  let y=titulo(c,T,esMes?'Un mes entrenando con constancia':'Cumplí todos mis entrenamientos',720,112);
  bajada(c,T,esMes?`${L.n} semanas perfectas de entrenamiento`:`de ${sem}, uno por uno`,y+82);
  medalla(c,T,1230);
 }else if(L.k==='fibra'){
  guion(c,T,'Mi microbiota lo celebra',575);
  titulo2(c,T,'Aumenté mi consumo','de fibra',665,124);
  intestino(c,T,W/2,1075,.9);
  leyenda(c,T,esMes?'este mes comí más':`${sem} comí más`,1320);
  pastillas(c,T,L.items.map(x=>x[0].toUpperCase()+x.slice(1)),1344,38);
 }else if(L.k==='inbody'&&composicion(D)){
  dibujarComposicion(c,T,D,composicion(D),o);
 }
 pie(c,T);
}

/* ===================== Rediseño (Constanza, 26 dic: «están muy feas, se pueden mejorar mucho») =====================
 Tres estilos para que elija, con la mascota que escogió cada paciente como protagonista:
  · Revista: editorial de bienestar, letra Cormorant Garamond blanca y acento caligráfico verde claro, mascota en un arco.
  · Color: bloques de color planos y letra gigante (como los resúmenes anuales que la gente comparte), mascota grande.
  · Trofeo: celebración con anillos de avance, la mascota al centro y una cinta con el logro.
 Reglas de siempre: nunca el peso; números del cuerpo solo si la paciente los marca; pie con su web y su Instagram;
 su logo siempre sin fondo. Formato 1080 x 1920 con lo importante entre y=190 y y=1650 (zonas seguras de historias). */
const SERIF='CormorantHistoria,"Cormorant Garamond",Georgia,serif';
const ESTILOS={
 revista:{n:'Revista',temas:{morado:'Morado',claro:'Crema'}},
 color:{n:'Color',temas:{morado:'Morado',claro:'Verde'}},
 trofeo:{n:'Trofeo',temas:{morado:'Morado',verde:'Verde',celeste:'Celeste'}}
};
const estiloPref=()=>'trofeo'; /* estilo elegido por Constanza */
/* Mascota elegida por la paciente (si aún no elige, Bifi), dibujada desde su propio SVG */
const mascotas=new Map();
const mascotaTipo=()=>{try{const M=window.NUT_MASCOTA;return (M&&M.tipo&&M.tipo())||'bifi'}catch(_){return 'bifi'}};
/* ---------- Escenas de la mascota según cada logro (Constanza, 31 dic) ----------
   La mascota cambia de cara, se viste con accesorios de premios.js y queda dentro de una xEscena propia
   que se ve clara en la historia: lluvia mágica con riñones felices, pesas, madre tierra e intestino, etc.
   Los logros del mes se celebran más: suman la medalla de oro.
   Coordenadas: las mismas del dibujo de mascota.js (120 x 136). La xEscena cubre el medallón: centro (60, 57.6), radio 86. */
const VISTE={agua:[],fibra:[],verduras:[],entreno:['cintillo','zapatillas'],inbody:['medalla'],
 racha:['audifonos'],pauta:['gorra'],meta:['gorra'],semana:['corona'],mesConst:['corona']};
const xCARA_DE={agua:'asombro',fibra:'paz',verduras:'paz',entreno:'fuerte',inbody:'estrellas',racha:'fuerte',semana:'estrellas',mesConst:'estrellas'};
let ESC_IB='c'; /* composición corporal: propuesta a (podio), b (superhéroe) o c (level up) */
const vesteDe=L=>{if(!L)return [];const v=(VISTE[L.k]||[]).slice();if(L.per==='mes'&&!v.includes('medalla'))v.push('medalla');return v};
const xEV={x:-27,y:-29.4,s:174,cx:60,cy:57.6,r:86};
/* cara de cada bacteria: centro y colores, como en mascota.js */
const xCARA={bifi:{x:60,y:82,ln:'#fff',pu:'#2a0b3d',bo:'#2a0b3d',bl:true},lacto:{x:60,y:60,ln:'#23400e',pu:'#1d2e12',bo:'#3b2a1a'},akki:{x:60,y:78,ln:'#0f3d52',pu:'#0b2a3a',bo:'#33203f'}};
/* manos levantadas (pose radiante): Bifi también tiene bracitos, además de sus ramas */
const xMANO={bifi:[[32,65],[88,65]],lacto:[[29,65],[91,65]],akki:[[11,65],[109,65]]};
const xCABEZA={bifi:[60,53,.92],lacto:[60,18,1],akki:[60,51,1.6]};
const xEstrellaP=(x,y,R,r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;d+=(i?'L':'M')+(x+Math.cos(a)*q).toFixed(2)+' '+(y+Math.sin(a)*q).toFixed(2)}return d+'z'};
const xBrillo4=(x,y,s,c,op=1)=>`<path d="M${x} ${y-s}Q${x+s*.18} ${y-s*.18} ${x+s} ${y}Q${x+s*.18} ${y+s*.18} ${x} ${y+s}Q${x-s*.18} ${y+s*.18} ${x-s} ${y}Q${x-s*.18} ${y-s*.18} ${x} ${y-s}z" fill="${c}" opacity="${op}"/>`;
function xCaraNueva(t,cual){
 const o=xCARA[t],{x,y}=o,ln=o.ln,pu=o.pu,bo=o.bo;
 const mej=(op=.75)=>`<ellipse cx="${x-16}" cy="${y+6}" rx="5.4" ry="3.4" fill="#ff8fb3" opacity="${op}"/><ellipse cx="${x+16}" cy="${y+6}" rx="5.4" ry="3.4" fill="#ff8fb3" opacity="${op}"/>`;
 const ojoG=(cx,ry)=>(o.bl?`<ellipse cx="${cx}" cy="${y}" rx="5.6" ry="${ry+1.8}" fill="#fff"/>`:'')+`<ellipse cx="${cx+.4}" cy="${y+.5}" rx="${o.bl?3.6:4}" ry="${ry}" fill="${pu}"/><circle cx="${cx+1.8}" cy="${y-1.8}" r="1.6" fill="#fff"/><circle cx="${cx-1.2}" cy="${y+2}" r=".9" fill="#fff"/>`;
 let s='';
 if(cual==='asombro'){ /* maravillada: ojos grandes con brillo, cejas arriba, boca abierta */
  s=mej(.8)+`<path d="M${x-15} ${y-9}q5-4 9-1.5M${x+15} ${y-9}q-5-4-9-1.5" fill="none" stroke="${ln}" stroke-width="2" stroke-linecap="round"/>`
   +ojoG(x-10,5.6)+ojoG(x+10,5.6)
   +`<path d="M${x-7} ${y+7}q7 12 14 0z" fill="${bo}" stroke="${bo}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${x-3.6} ${y+11.4}q3.6-2.6 7.2 0q-3.6 2.4-7.2 0z" fill="#f48fb1"/>`;
 }else if(cual==='fuerte'){ /* decidida: cejas firmes, mirada al frente y sonrisa segura con dientes */
  s=mej(.6)+`<path d="M${x-16} ${y-10}L${x-5.5} ${y-6.5}M${x+16} ${y-10}L${x+5.5} ${y-6.5}" fill="none" stroke="${ln}" stroke-width="2.8" stroke-linecap="round"/>`
   +ojoG(x-10,4.2)+ojoG(x+10,4.2)
   +`<path d="M${x-9} ${y+6.5}q9 10 18 0z" fill="${bo}" stroke="${bo}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${x-7.6} ${y+7.2}h15.2q-.6 2.4-1.6 3.2h-12q-1-.8-1.6-3.2z" fill="#fff"/>`;
 }else if(cual==='paz'){ /* en paz con la naturaleza: ojos cerrados tranquilos y sonrisa suave */
  s=mej(.85)+[-10,10].map(d=>`<path d="M${x+d-5} ${y-.5}q5 4.6 10 0" fill="none" stroke="${ln}" stroke-width="2.8" stroke-linecap="round"/>`).join('')
   +`<path d="M${x-6} ${y+7}q6 6.5 12 0" fill="none" stroke="${ln}" stroke-width="2.8" stroke-linecap="round"/>`;
 }else if(cual==='estrellas'){ /* orgullo: ojos de estrella dorada y sonrisa enorme */
  s=mej(.85)+[-10,10].map(d=>`<path d="${xEstrellaP(x+d,y,6.6,2.9)}" fill="#ffd34d" stroke="#b9861a" stroke-width="1" stroke-linejoin="round"/><circle cx="${x+d-1.6}" cy="${y-2}" r="1.1" fill="#fff"/>`).join('')
   +`<path d="M${x-9} ${y+6}q9 13 18 0z" fill="${bo}" stroke="${bo}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${x-4.4} ${y+11.6}q4.4-3.4 8.8 0q-4.4 3-8.8 0z" fill="#f48fb1"/>`;
 }else return null;
 return `<g class="mCara">${s}</g>`;
}
/* ---- piezas de las escenas ---- */
const xGota=(x,y,s,op=1)=>`<g transform="translate(${x} ${y}) scale(${s})" opacity="${op}"><path d="M0 -7Q4.6 -1 4.6 2.2A4.6 4.6 0 01-4.6 2.2Q-4.6 -1 0 -7z" fill="url(#eAgua)" stroke="#e8fbff" stroke-width=".7"/><path d="M-1.8 .4q0-2 1.4-3.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".9"/></g>`;
const xRinon=(x,y,sg,s=1)=>`<g transform="translate(${x} ${y}) scale(${sg*s} ${s})">
 <path d="M2 -13C11 -14 15 -5 13 4C11 12 3 15 -2 11C-4.6 8.6 -2 4.6 -4.6 1.4C-7.6 -1.6 -10 -5.6 -7.6 -9.6C-6 -12.2 -2.4 -12.8 2 -13z" fill="url(#eRinon)" stroke="#c4506a" stroke-width="1.3"/>
 <path d="M-2.6 -1.4q-5.6 1.6-9.6 6" fill="none" stroke="#7cc4f2" stroke-width="2.2" stroke-linecap="round"/>
 <ellipse cx="6" cy="-6.6" rx="2.6" ry="1.4" fill="#fff" opacity=".55" transform="rotate(-20 6 -6.6)"/>
 <g transform="scale(${sg} 1)"><path d="M${sg*1.4} -1.6q1.4-1.8 2.8 0M${sg*6.6} -1.6q1.4-1.8 2.8 0" fill="none" stroke="#5a1a2c" stroke-width="1.2" stroke-linecap="round"/>
 <path d="M${sg*2.6} 2q2.4 2.6 4.8 0" fill="#5a1a2c" stroke="#5a1a2c" stroke-width="1" stroke-linejoin="round"/>
 <ellipse cx="${sg*1}" cy="1.6" rx="1.4" ry=".9" fill="#ff8fb3" opacity=".8"/><ellipse cx="${sg*9}" cy="1.6" rx="1.4" ry=".9" fill="#ff8fb3" opacity=".8"/></g></g>`;
const xCorazon=(x,y,s,c)=>`<path d="M${x} ${y+s*.9}C${x-s*1.4} ${y} ${x-s*.9} ${y-s} ${x} ${y-s*.35}C${x+s*.9} ${y-s} ${x+s*1.4} ${y} ${x} ${y+s*.9}z" fill="${c}"/>`;
const xVasoAgua=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 -15h18l-2.4 26a2.6 2.6 0 01-2.6 2.4h-8a2.6 2.6 0 01-2.6-2.4z" fill="#ffffff" fill-opacity=".35" stroke="#e8fbff" stroke-width="1.3"/>
 <path d="M-8.2 -6h16.4l-1.6 17a2 2 0 01-2 1.8h-9.2a2 2 0 01-2-1.8z" fill="url(#eAgua)"/><path d="M-8.2 -6q4.1 2 8.2 0t8.2 0" fill="none" stroke="#fff" stroke-width="1" opacity=".9"/>
 <circle cx="-2.6" cy="2" r="1.3" fill="#fff" opacity=".7"/><circle cx="2.4" cy="6" r=".9" fill="#fff" opacity=".7"/><path d="M-5.6 -12v20" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
 <path d="M3 -15l4 -10h4" fill="none" stroke="#6EB80D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const xMancuerna=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="-1.4" width="20" height="2.8" rx="1.4" fill="#c9ccd2"/>
 <rect x="-12.6" y="-6" width="4.6" height="12" rx="1.6" fill="#3a3346"/><rect x="8" y="-6" width="4.6" height="12" rx="1.6" fill="#3a3346"/>
 <rect x="-15" y="-4.2" width="2.8" height="8.4" rx="1.2" fill="#8e3fc4"/><rect x="12.2" y="-4.2" width="2.8" height="8.4" rx="1.2" fill="#8e3fc4"/>
 <path d="M-11.4 -4.4v3M9.2 -4.4v3" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".5"/></g>`;
const xBarra=(y,x1,x2)=>`<g><rect x="${x1}" y="${y-1.6}" width="${x2-x1}" height="3.2" rx="1.6" fill="#c9ccd2"/>
 ${[[x1-1,1],[x2+1,-1]].map(([xx,sg])=>`<rect x="${xx-(sg>0?0:5.6)}" y="${y-9}" width="5.6" height="18" rx="2" fill="#3a3346"/><rect x="${xx+(sg>0?5.6:-9)}" y="${y-6.4}" width="3.4" height="12.8" rx="1.4" fill="#8e3fc4"/>`).join('')}</g>`;
const xSudor=(x,y,s=1,r=0)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 -4Q2.6 -.6 2.6 1.2A2.6 2.6 0 01-2.6 1.2Q-2.6 -.6 0 -4z" fill="#9fe0ff" stroke="#fff" stroke-width=".6"/>`;
const xRayoE=(x,y,s,r)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M1 -7L-3.4 1H0L-1.4 7L3.6 -1.4H.4z" fill="#ffd34d" stroke="#b9861a" stroke-width=".6" stroke-linejoin="round"/>`;
const xHojaV=(x,y,r,s,c='#7cc322',bd='#3f7a12')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C-4 -4 -4 -11 0 -15C4 -11 4 -4 0 0z" fill="${c}" stroke="${bd}" stroke-width=".9"/><path d="M0 -1V-13" stroke="${bd}" stroke-width=".7" opacity=".6"/></g>`;
const xBrocoli=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2.6 2l-.6 9h7l-.8-9z" fill="#a6d86a" stroke="#4f8f12" stroke-width=".8"/>${[[-6,-1,5],[0,-5,6],[6,-1,5],[-2,1,4],[3,1.4,4]].map(([a,b,r])=>`<circle cx="${a}" cy="${b}" r="${r}" fill="#4f9a1e" stroke="#2f6a10" stroke-width=".8"/>`).join('')}<circle cx="-1" cy="-7" r="1.4" fill="#8fd43a"/><circle cx="5" cy="-3" r="1.1" fill="#8fd43a"/></g>`;
const xZanahoria=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-4.4 -6Q0 -8 4.4 -6L.8 12Q0 13.4 -.8 12z" fill="#ff9a3c" stroke="#d26a12" stroke-width=".8"/><path d="M-2.4 -1.6h2.6M-1.2 3h2.2M-.6 7.4h1.6" stroke="#d26a12" stroke-width=".7"/><path d="M0 -7l-3.4 -6M0 -7l0 -7M0 -7l3.4 -6" stroke="#5fae1c" stroke-width="2" stroke-linecap="round"/></g>`;
const xVaina=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-11 0Q-6 -7 0 -6.6T11 0Q6 5.6 0 5T-11 0z" fill="#7cc322" stroke="#3f7a12" stroke-width=".9"/>${[-6,0,6].map(a=>`<circle cx="${a}" cy="-.4" r="2.8" fill="#a6e04d" stroke="#4f8f12" stroke-width=".6"/>`).join('')}</g>`;
const xManzana=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -4C-4 -8 -10 -6 -10 1C-10 8 -4 11 0 9C4 11 10 8 10 1C10 -6 4 -8 0 -4z" fill="#e84a5f" stroke="#a82638" stroke-width=".9"/><path d="M0 -4Q.6 -8 2.4 -10" fill="none" stroke="#6b3a1a" stroke-width="1.3" stroke-linecap="round"/><path d="M1.4 -7.6Q6 -11 8 -7Q4 -5 1.4 -7.6z" fill="#6EB80D"/><ellipse cx="-5" cy="-1" rx="2" ry="3" fill="#fff" opacity=".4"/></g>`;
const xFlama=(x,y,s,c1='url(#eFuego)')=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-9 4 -12 -4 -8 -11C-7 -6 -4 -5 -3 -7C-5 -14 -1 -21 3 -26C2 -18 9 -15 9 -7C11 -9 11 -12 10.6 -14C14 -9 13 4 0 4z" fill="${c1}"/>`;
const xConfeti=(n,sem)=>{let s=sem,out='';const r=()=>(s=(s*16807)%2147483647)/2147483647;const C=['#ffd34d','#c86ef0','#8fd43a','#ff8fb3','#7fd3ea'];
 for(let i=0;i<n;i++){const a=r()*Math.PI*2,d=40+r()*44,x=xEV.cx+Math.cos(a)*d,y=xEV.cy-8+Math.sin(a)*d*.9;if(y>104)continue;
  out+=r()<.5?`<rect x="${(x-1.6).toFixed(1)}" y="${(y-3).toFixed(1)}" width="3.2" height="6" rx="1" fill="${C[i%5]}" transform="rotate(${(r()*180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`:`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.2+r()*1.4).toFixed(1)}" fill="${C[i%5]}"/>`}
 return out};
const xDEFS=`<defs><linearGradient id="eAgua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff1ff"/><stop offset="1" stop-color="#3fb4e8"/></linearGradient>
 <linearGradient id="eRinon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3c0"/><stop offset="1" stop-color="#ef6f88"/></linearGradient>
 <linearGradient id="eFuego" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a1a"/><stop offset=".6" stop-color="#ffb21f"/><stop offset="1" stop-color="#ffe36b"/></linearGradient>
 <linearGradient id="eOro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".5" stop-color="#f2c230"/><stop offset="1" stop-color="#b9861a"/></linearGradient>
 <linearGradient id="eTierra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc322"/><stop offset="1" stop-color="#2f6a10"/></linearGradient>
 <linearGradient id="eCapa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c86ef0"/><stop offset="1" stop-color="#5e1f8c"/></linearGradient>
 <radialGradient id="eLuz"><stop offset="0" stop-color="#fff6c8" stop-opacity=".75"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
 <radialGradient id="eSuelo"><stop offset="0" stop-color="#8fffc0" stop-opacity=".9"/><stop offset="1" stop-color="#8fffc0" stop-opacity="0"/></radialGradient></defs>`;
/* atrás (detrás de la mascota) y adelante, según el logro */
function xEscena(L,t){
 const k=L.k,mano=xMANO[t],[hx,hy,hs]=xCABEZA[t];let a='',d='';
 if(k==='agua'){ /* lluvia mágica, arcoíris y riñones felices; la mascota levanta su vaso de agua */
  a+=['#ff9aa8','#ffd27a','#b8ec72','#7fd3ea','#c9a2f2'].map((c,i)=>`<path d="M${-8+i*4.4} 92A${68-i*4.4} ${68-i*4.4} 0 0 1 ${128-i*4.4} 92" fill="none" stroke="${c}" stroke-width="4.4" opacity=".55"/>`).join('');
  a+=[[2,6,1.2],[18,-14,1],[38,-22,.8],[84,-20,.9],[104,-8,1.1],[118,18,.9],[-8,36,.9],[124,50,1],[0,62,.8],[30,8,.7],[92,4,.75],[112,-26,.7],[8,-24,.7],[60,-26,.8]].map(([x,y,s])=>xGota(x,y,s,.95)).join('');
  a+=xBrillo4(20,30,4,'#fff',.9)+xBrillo4(100,30,4.6,'#fff',.9)+xBrillo4(70,-12,3.4,'#fff6c8')+xBrillo4(46,-6,2.6,'#fff')+xBrillo4(122,76,3,'#fff6c8')+xBrillo4(-4,80,3,'#fff');
  if(mano)d+=xVasoAgua(mano[1][0]+2,mano[1][1]-10,1.05);else d+=xVasoAgua(100,98,1.05);
  d+=xRinon(t==='akki'?2:2,114,1,1.15)+xRinon(t==='akki'?118:118,114,-1,1.15)+xCorazon(t==='akki'?-6:2,90,3.4,'#ff8fb3')+xCorazon(t==='akki'?126:118,90,3,'#ff8fb3');
  d+=xGota(-14,100,.8)+xGota(134,102,.8);
 }else if(k==='fibra'||k==='verduras'){ /* madre tierra: intestino feliz detrás, tierra con brotes, verduras y corona de hojas */
  const r=56,n=14;let p='';for(let i=0;i<=n;i++){const an=-Math.PI/2+i*2*Math.PI/n,px=xEV.cx+Math.cos(an)*r,py=xEV.cy+4+Math.sin(an)*r;
   if(!i)p+=`M${px.toFixed(1)} ${py.toFixed(1)}`;else{const am=an-Math.PI/n,cx2=xEV.cx+Math.cos(am)*(r+13),cy2=xEV.cy+4+Math.sin(am)*(r+13);p+=`Q${cx2.toFixed(1)} ${cy2.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`}}
  a+=`<path d="${p}" fill="none" stroke="#f7a8c4" stroke-width="10" stroke-linecap="round" opacity=".42"/><path d="${p}" fill="none" stroke="#ffd6e6" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`;
  a+=[[12,24,'#c86ef0'],[110,30,'#7fd3ea'],[4,70,'#8fd43a'],[116,74,'#c86ef0'],[34,-8,'#8fd43a'],[90,-10,'#7fd3ea']].map(([x,y,c])=>`<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2" fill="${c}" opacity=".9" transform="rotate(${x%40} ${x} ${y})"/>`).join('');
  a+=xBrocoli(10,-6,1.1)+xZanahoria(112,-4,1.05,22)+xVaina(-6,42,1,-24)+xManzana(124,44,.95);
  d+=`<path d="M-30 116Q60 100 150 116V150H-30z" fill="url(#eTierra)"/><path d="M-30 116Q60 100 150 116" fill="none" stroke="#a6e04d" stroke-width="1.6"/>`;
  d+=[[6,113,0],[22,110,-8],[98,110,8],[114,113,0],[38,108.5,-4],[82,108.5,4]].map(([x,y,r])=>xHojaV(x-2,y,r-30,.75)+xHojaV(x+2,y,r+30,.75)).join('');
  d+=[[-14,124],[134,124],[60,132]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.2" fill="#ffd34d"/><circle cx="${x}" cy="${y}" r="1" fill="#ff8a3c"/>`).join('');
  /* corona de hojas y florcitas en la cabeza */
  const w=20*hs;d+=`<g>${[-1,-.6,-.2,.2,.6,1].map((u,i)=>xHojaV(hx+u*w,hy+Math.abs(u)*6-1,u*40,1.05,i%2?'#8fd43a':'#6EB80D')).join('')}${[-.8,0,.8].map(u=>`<circle cx="${hx+u*w*.9}" cy="${hy-1+Math.abs(u)*5}" r="2.6" fill="#ff8fb3" stroke="#fff" stroke-width=".8"/><circle cx="${hx+u*w*.9}" cy="${hy-1+Math.abs(u)*5}" r="1" fill="#ffd34d"/>`).join('')}</g>`;
 }else if(k==='entreno'){ /* entrenando fuerte: pesas arriba, xSudor y energía */
  a+=`<circle cx="60" cy="62" r="70" fill="url(#eLuz)"/>`+Array.from({length:12},(_,i)=>{const an=i*Math.PI/6;return `<path d="M${60+Math.cos(an)*30} ${62+Math.sin(an)*30}L${60+Math.cos(an-.08)*84} ${62+Math.sin(an-.08)*84}L${60+Math.cos(an+.08)*84} ${62+Math.sin(an+.08)*84}z" fill="#fff6c8" opacity=".14"/>`}).join('');
  if(mano)d+=xMancuerna(mano[0][0],mano[0][1]-2,1.15)+xMancuerna(mano[1][0],mano[1][1]-2,1.15);else d+=xBarra(30.7,24,96);
  d+=xSudor(hx+24*hs,hy+10,1.3,20)+xSudor(hx-25*hs,hy+16,1.1,-20)+xSudor(hx+28*hs,hy+24,.9,30);
  d+=xRayoE(4,30,1.3,-14)+xRayoE(116,28,1.3,14)+xRayoE(-2,74,1,-8)+xRayoE(122,72,1,8);
  d+=`<path d="M8 50q-6 -2 -10 -8M112 50q6 -2 10 -8M6 60h-9M114 60h9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
 }else if(k==='inbody'){
  const v=L.escIB||ESC_IB;
  if(v==='a'){ /* podio dorado del primer lugar */
   a+=`<circle cx="60" cy="60" r="74" fill="url(#eLuz)"/>`+xConfeti(34,7);
   d+=`<path d="M26 112h68l4 34H22z" fill="url(#eOro)" stroke="#b9861a" stroke-width="1.2"/><rect x="24" y="109" width="72" height="5" rx="2" fill="#ffe9a3" stroke="#b9861a" stroke-width="1"/>
    <path d="${xEstrellaP(60,128,8,3.4)}" fill="#fff6c8" stroke="#b9861a" stroke-width=".8"/>`;
   d+=xBrillo4(8,20,5,'#fff6c8')+xBrillo4(112,16,5,'#fff6c8')+xBrillo4(-2,74,3.6,'#fff')+xBrillo4(122,72,3.6,'#fff');
  }else if(v==='b'){ /* superhéroe: capa al viento, energía y flechas que suben */
   const cp=t==='lacto'?[42,30,78]:t==='bifi'?[44,62,76]:[22,52,98];
   a+=`<path d="M${cp[0]} ${cp[1]}Q${cp[0]-30} ${cp[1]+40} ${cp[0]-34} 112Q${(cp[0]+cp[2])/2-14} 104 ${(cp[0]+cp[2])/2} 114Q${(cp[0]+cp[2])/2+14} 104 ${cp[2]+34} 112Q${cp[2]+30} ${cp[1]+40} ${cp[2]} ${cp[1]}z" fill="url(#eCapa)" stroke="#3e1060" stroke-width="1.2"/>
    <path d="M${cp[0]-18} ${cp[1]+44}Q${cp[0]-24} 90 ${cp[0]-26} 108" fill="none" stroke="#fff" stroke-width="1.4" opacity=".3"/>`;
   d+=`<path d="M-6 40h-14M-4 52h-20M-8 64h-12M126 40h14M124 52h20M128 64h12" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>`;
   d+=[[4,22,1.2],[116,18,1.3],[-4,92,1],[124,92,1]].map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 -9L7 -1H3V8H-3V-1H-7z" fill="#b8ec72" stroke="#3f7a12" stroke-width=".9" stroke-linejoin="round"/>`).join('');
  }else{ /* level up: plataforma de luz y flechas verdes que suben */
   a+=`<ellipse cx="60" cy="112" rx="56" ry="12" fill="url(#eSuelo)"/>`;
   a+=[[6,96,1.4],[20,60,1.1],[0,26,.9],[114,96,1.4],[100,58,1.1],[120,24,.9],[40,-10,.8],[80,-14,.9]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 3L0 -4L7 3" fill="none" stroke="#b8ec72" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-7 10L0 3L7 10" fill="none" stroke="#b8ec72" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/></g>`).join('');
   d+=`<ellipse cx="60" cy="113" rx="42" ry="7" fill="none" stroke="#b8ec72" stroke-width="2" opacity=".9"/><ellipse cx="60" cy="113" rx="52" ry="9.4" fill="none" stroke="#b8ec72" stroke-width="1" opacity=".5"/>`;
   d+=xBrillo4(14,40,4,'#fff')+xBrillo4(108,40,4,'#fff')+xBrillo4(60,-20,3.6,'#fff6c8');
  }
 }else if(k==='racha'){ /* racha encendida: llamas detrás */
  a+=xFlama(30,112,2.2)+xFlama(90,112,2.2)+xFlama(60,116,3.1)+xFlama(10,112,1.4)+xFlama(110,112,1.4);
  d+=xBrillo4(8,24,4,'#ffe36b')+xBrillo4(114,22,4,'#ffe36b');
 }else if(k==='semana'||k==='mesConst'){ /* fiesta: xConfeti y destellos */
  a+=`<circle cx="60" cy="60" r="72" fill="url(#eLuz)"/>`+xConfeti(40,k==='semana'?3:11);
  d+=xBrillo4(10,18,5,'#fff6c8')+xBrillo4(112,14,5,'#fff6c8')+xBrillo4(-4,80,3.4,'#fff')+xBrillo4(124,78,3.4,'#fff');
 }else if(k==='pauta'||k==='meta'){ /* plato completo con su check */
  a+=xConfeti(18,5);
  d+=`<g transform="translate(${t==='akki'?124:112} 100)"><ellipse rx="15" ry="5.4" fill="#fff" stroke="#d9d0e8" stroke-width="1"/><ellipse rx="10" ry="3.4" fill="#f4eefb"/><circle cy="-11" r="7.4" fill="#6EB80D" stroke="#fff" stroke-width="1.6"/><path d="M-3.4 -11l2.4 2.4 4.6-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
 }
 return [a,d];
}
function cargarMascota(L){
 const k=mascotaTipo(),ves=vesteDe(L),cl=k+'|'+ves.join(',')+'|'+(L?L.k+(L.k==='inbody'?(L.escIB||ESC_IB):''):'');if(mascotas.has(cl))return mascotas.get(cl);
 const p=new Promise(r=>{try{const M=window.NUT_MASCOTA,P=window.NUT_PREMIOS;
  let s=ves.length&&P&&P._fig?P._fig(k,'radiante',ves):'';
  if(!s)s=M&&M.dibujo?M.dibujo(k,'radiante',''):'';if(!s)return r(null);
  let esc=false;
  if(L&&xCARA[k]){
   const cn=xCARA_DE[L.k]&&xCaraNueva(k,xCARA_DE[L.k]);if(cn)s=s.replace(/<g class="mCara">[\s\S]*?<\/g>/,cn);
   const [a,d]=xEscena(L,k);
   if(a||d){const ini=s.indexOf('>')+1,fin=s.lastIndexOf('</svg>');
    s=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="${xEV.x} ${xEV.y} ${xEV.s} ${xEV.s}">${xDEFS}${a}${s.slice(ini,fin)}${d}</svg>`;esc=true}
  }
  if(!esc){if(!/xmlns=/.test(s.slice(0,200)))s=s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');s=s.replace('<svg ','<svg width="600" height="680" ')}
  const i=new Image();i.onload=()=>{i.escena=esc;r(i)};i.onerror=()=>r(null);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)}catch(_){r(null)}});
 mascotas.set(cl,p);return p;
}
let sinMascota=false; /* si un teléfono no deja exportar la imagen con la mascota, se arma sin ella */
function recursos(L){return Promise.all([cargarFuentes(),cargarLogo(),cargarMascota(L)]).then(([,l,m])=>Object.assign({},l,{masc:sinMascota?null:m}))}
/* dibuja la mascota parada en (cx, base), con alto h */
function mascota(c,img,cx,base,h,sombra){
 const m=img&&img.masc;if(!m)return false;
 const w=h*120/136;
 if(m.escena){ /* escena completa dentro del medallón (mismo tamaño de mascota), recortada en círculo */
  const u=h/136,x0=cx-(60-xEV.x)*u,y0=base-(122-xEV.y)*u;c.save();c.beginPath();c.arc(x0+(xEV.cx-xEV.x)*u,y0+(xEV.cy-xEV.y)*u,xEV.r*u,0,Math.PI*2);c.clip();c.drawImage(m,x0,y0,xEV.s*u,xEV.s*u);c.restore();return true}
 if(sombra){c.save();c.fillStyle=sombra;c.beginPath();c.ellipse(cx,base-h*.04,w*.3,h*.035,0,0,Math.PI*2);c.fill();c.restore()}
 c.drawImage(m,cx-w/2,base-h,w,h);return true;
}

/* ---- Qué dice cada logro, igual para los tres estilos ---- */
function ficha(L,o){
 const D=o.D,esMes=L.per==='mes',sem=L.actual===false?'la semana pasada':'esta semana',cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
 const F={ey:esMes?`Logro de ${L.mes}`:(L.actual===false?'Mi semana pasada':'Mi semana'),mes:esMes,frac:1,chips:[]};
 if(L.k==='racha')Object.assign(F,{pre:'Mi racha de',big:'constancia',num:L.st,numU:'días seguidos cuidando mi alimentación',acc:'un día a la vez',det:'racha',tag:'Constancia',frac:Math.min(1,L.st/21)});
 else if(L.k==='mesConst'){const tot=rango(L.ini,L.fin).length;Object.assign(F,{pre:'Un mes de',big:'constancia',num:L.n,numU:'días cuidando mi alimentación',acc:'con calma y constancia',det:'calendario',tag:'Constancia',frac:tot?L.n/tot:1})}
 else if(L.k==='pauta')Object.assign(F,{pre:'Cumplí mi pauta',big:'al 100 %',num:L.n,numU:`días completos ${sem}`,acc:'paso a paso',tag:'Pauta completa',frac:Math.min(1,L.n/7)});
 else if(L.k==='semana'){const it=L.met.map(x=>x.n);if(L.verdOk)it.push('Verduras nuevas');Object.assign(F,{pre:'Cumplí',big:'todas mis metas',sub:'de la semana, una por una',chips:it,acc:'semana redonda',tag:'Todas mis metas'})}
 else if(L.k==='meta')Object.assign(F,{pre:'Meta cumplida',big:L.x.n,num:`${L.x.dias.length} de ${L.x.m}`,numU:`días ${sem}`,acc:'¡lo logré!',det:'metaSemana',tag:'Meta cumplida'});
 else if(L.k==='verduras')Object.assign(F,{pre:'Me atreví con',big:plural(D.verds.length,'una verdura nueva','verduras nuevas'),num:D.verds.length,numU:`${plural(D.verds.length,'verdura nueva','verduras nuevas')} ${sem}`,chips:D.verds.slice(0,6).map(cap),acc:'más color en mi plato',tag:'Verduras nuevas'});
 else if(L.k==='agua')Object.assign(F,esMes?{pre:'Un mes de',big:'buena hidratación'}:{pre:'Mejoré mi',big:'hidratación'},{num:L.n,numU:'días con mi meta de agua',acc:'mis riñones felices',det:'agua',tag:'Hidratación',frac:Math.min(1,L.n/(L.total||7))});
 else if(L.k==='entreno')Object.assign(F,esMes?{pre:'Un mes',big:'entrenando',num:L.n,numU:'semanas perfectas de entrenamiento'}:{pre:'Semana perfecta de',big:'entrenamiento',sub:`cumplí todos mis entrenamientos de ${sem}`},{acc:'fuerza y constancia',tag:'Semana perfecta'});
 else if(L.k==='fibra')Object.assign(F,{pre:'Aumenté mi consumo de',big:'fibra',sub:`${esMes?'este mes':sem} comí más`,chips:L.items.map(cap),acc:'mi microbiota lo celebra',tag:'Más fibra'});
 else if(L.k==='inbody'){const cp=composicion(D);Object.assign(F,{pre:'Mejoré mi',big:'composición corporal',acc:'mis hábitos, mi proceso',tag:'Composición corporal',det:'comp',comp:compItems(D,cp,o)});
  if(cp){const mes=dParse(cp.desde).toLocaleDateString('es-CL',{month:'long'});const op=(o.ibOps||[]).find(z=>z.k==='punt');F.sub=(o.ibSel||[]).includes('punt')&&op?`${op.t} · desde ${mes}`:`comparado con mi InBody de ${mes}`}}
 else Object.assign(F,{pre:'',big:L.t,sub:L.s,acc:'',tag:'Logro'});
 return F;
}
function compItems(D,cp,o){
 if(!cp)return [];const sel=o.ibSel||[],op=k=>(o.ibOps||[]).find(z=>z.k===k),val=k=>sel.includes(k)&&op(k)?op(k).t.split(' de ')[0]:'';
 const r=[];if(cp.grasa)r.push({k:'grasa',t:'Grasa',v:'bajó',val:val('mg')});if(cp.musc)r.push({k:'musc',t:'Músculo',v:'subió',val:val('mme')});return r;
}

/* ---- piezas comunes ---- */
function trackL(c,t,x,y,sp){c.textAlign='left';let xx=x;for(const ch of t){c.fillText(ch,xx,y);xx+=c.measureText(ch).width+sp}return xx-sp}
function anchoTrack(c,t,sp){let w=0;for(const ch of t)w+=c.measureText(ch).width+sp;return w-sp}
function grano(c,col){let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;c.fillStyle=col;for(let i=0;i<5200;i++){const x=r()*W,y=r()*H,z=1+r()*2.2;c.fillRect(x,y,z,z)}}
function estrella4(c,x,y,s,col){c.save();c.fillStyle=col;c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x+s*.16,y-s*.16,x+s,y);c.quadraticCurveTo(x+s*.16,y+s*.16,x,y+s);c.quadraticCurveTo(x-s*.16,y+s*.16,x-s,y);c.quadraticCurveTo(x-s*.16,y-s*.16,x,y-s);c.fill();c.restore()}
/* web e Instagram, centrados */
function contacto(c,y,col,ico,size=30,peso=500){
 c.save();c.font=`${peso} ${size}px ${SANS}`;c.fillStyle=col;espaciado(c,1);
 const ic=size*1.05,gap=size*.45,sep=size*1.5,w1=c.measureText(SITIO).width,w2=c.measureText(INSTA).width;
 let x=W/2-(ic+gap+w1+sep+ic+gap+w2)/2;c.textAlign='left';
 globo(c,x+ic/2,y-size*.34,ic*.86,ico);x+=ic+gap;c.fillText(SITIO,x,y);x+=w1+sep;
 igIcono(c,x+ic/2,y-size*.34,ic*.86,ico);x+=ic+gap;c.fillStyle=col;c.fillText(INSTA,x,y);espaciado(c,0);c.restore();
}
/* ícono de página web: un globo (Constanza, 27 dic: no entendía la hojita) */
function globo(c,x,y,s,col){c.save();c.strokeStyle=col;c.lineWidth=s*.1;const r=s*.46;
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();c.beginPath();c.ellipse(x,y,r*.42,r,0,0,Math.PI*2);c.stroke();
 c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.stroke();c.beginPath();c.moveTo(x-r*.86,y-r*.5);c.lineTo(x+r*.86,y-r*.5);c.moveTo(x-r*.86,y+r*.5);c.lineTo(x+r*.86,y+r*.5);c.lineWidth=s*.07;c.stroke();c.restore()}
function arco(c,x,y,w,h){c.beginPath();c.moveTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,Math.PI,0);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath()}
function confeti(c,n,zona,cols,semilla=3){let s=semilla;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<n;i++){const x=zona[0]+r()*(zona[2]-zona[0]),y=zona[1]+r()*(zona[3]-zona[1]);if(zona[4]&&zona[4](x,y))continue;
  c.save();c.translate(x,y);c.rotate(r()*6.3);c.globalAlpha=.85;c.fillStyle=cols[i%cols.length];
  if(i%3===0){c.beginPath();c.arc(0,0,6+r()*4,0,Math.PI*2);c.fill()}else rr(c,-12,-4.5,24,9,4.5),c.fill();c.restore()}}
/* rejilla de días: calendario del mes, la semana de la racha o de una meta */
function diasDet(F,L,o){
 const D=o.D;
 if(F.det==='calendario'){const ini=dParse(L.ini),ult=new Date(ini.getFullYear(),ini.getMonth()+1,0).getDate(),set=new Set(L.dias),off=(ini.getDay()+6)%7;
  return {cols:7,off,dias:Array.from({length:ult},(_,i)=>{const f=kd(new Date(ini.getFullYear(),ini.getMonth(),i+1));return {t:String(i+1),on:set.has(f),fut:f>L.fin}}),cab:['L','M','M','J','V','S','D']}}
 if(F.det==='racha'){const l=new Date(dParse(D.hoy));l.setDate(l.getDate()-((D.hist[D.hoy]||0)>=50?6:7));const ab=['D','L','M','M','J','V','S'];
  const ds=Array.from({length:7},(_,i)=>{const d=new Date(l);d.setDate(l.getDate()+i);return d});
  return {cols:7,off:0,dias:ds.map(d=>({t:'',on:(D.hist[kd(d)]||0)>=50})),cab:ds.map(d=>kd(d)===D.hoy?'Hoy':ab[d.getDay()])}}
 if(F.det==='metaSemana'){const l=dParse(D.lunes);return {cols:7,off:0,dias:Array.from({length:7},(_,i)=>{const d=new Date(l);d.setDate(l.getDate()+i);return {t:'',on:L.x.dias.includes(kd(d)),fut:kd(d)>D.hoy}}),cab:['L','M','M','J','V','S','D']}}
 return null;
}
function rejilla(c,g,x,y,cel,P,forma){ /* devuelve el alto usado */
 c.save();c.textAlign='center';c.font=`500 ${Math.round(cel*.36)}px ${SANS}`;c.fillStyle=P.mu;
 g.cab.forEach((t,i)=>{if(g.cab.length===7||i<7)c.fillText(t,x+cel*(i+.5),y)});
 const y0=y+cel*.55,r=cel*.32;
 g.dias.forEach((d,i)=>{const k=g.off+i,cx=x+cel*(k%7+.5),cy=y0+cel*(Math.floor(k/7)+.5);
  c.beginPath();if(forma==='cuadro')rr(c,cx-r,cy-r,r*2,r*2,r*.45);else c.arc(cx,cy,r,0,Math.PI*2);
  if(d.on){c.fillStyle=P.on;c.fill();check(c,cx,cy,r*1.1,P.onTx)}
  else if(d.fut){c.setLineDash([3,5]);c.strokeStyle=P.ln;c.lineWidth=2;c.stroke();c.setLineDash([])}
  else{c.strokeStyle=P.ln;c.lineWidth=2;c.stroke();if(d.t){c.fillStyle=P.mu;c.font=`300 ${Math.round(cel*.3)}px ${SANS}`;c.fillText(d.t,cx,cy+cel*.1)}}});
 c.restore();return cel*.55+cel*Math.ceil((g.off+g.dias.length)/7);
}

/* ============ Estilo 1 · Revista ============ */
function rRevista(c,claro,img,L,o){
 const F=ficha(L,o);
 const P=claro?{bg:'#f8f2e9',bg2:'#f1e6d8',tx:'#2a0c47',mu:'rgba(42,12,71,.62)',ln:'rgba(42,12,71,.26)',ac:'#5a9512',arc:['rgba(110,184,13,.16)','rgba(85,32,127,.05)'],gr:'rgba(42,12,71,.03)',on:'#6EB80D',onTx:'#ffffff',som:'rgba(42,12,71,.12)'}
  :{bg:'#1a0631',bg2:'#331059',tx:'#ffffff',mu:'rgba(255,255,255,.7)',ln:'rgba(255,255,255,.3)',ac:'#b8ec72',arc:['rgba(184,236,114,.13)','rgba(255,255,255,.03)'],gr:'rgba(255,255,255,.03)',on:'#9be05a',onTx:'#1a0631',som:'rgba(0,0,0,.3)'};
 const g=c.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,P.bg);g.addColorStop(1,P.bg2);c.fillStyle=g;c.fillRect(0,0,W,H);
 const h=c.createRadialGradient(W*.5,H*.62,0,W*.5,H*.62,W*.9);h.addColorStop(0,claro?'rgba(110,184,13,.10)':'rgba(155,224,90,.10)');h.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=h;c.fillRect(0,0,W,H);
 grano(c,P.gr);
 /* marco fino de revista */
 c.strokeStyle=P.ln;c.lineWidth=2;rr(c,54,150,W-108,H-300,6);c.stroke();
 const lg=img&&(claro?img.claro:img.morado);if(lg)c.drawImage(lg,W/2-50,192,100,100);
 /* volanta */
 c.fillStyle=P.mu;c.font=`500 24px ${SANS}`;const ey=F.ey.toUpperCase(),we=anchoTrack(c,ey,7);trackL(c,ey,W/2-we/2,362,7);
 c.strokeStyle=P.ln;c.lineWidth=2;[[-1],[1]].forEach(([d])=>{c.beginPath();c.moveTo(W/2+d*(we/2+24),354);c.lineTo(W/2+d*(we/2+150),354);c.stroke()});
 /* titular */
 c.textAlign='center';c.fillStyle=P.tx;let y=486;
 if(F.pre){const f=ajustar(c,F.pre,s=>`italic 400 ${s}px ${SERIF}`,88,56,W-200,1);c.font=`italic 400 ${f.s}px ${SERIF}`;c.fillText(f.ls[0],W/2,y);y+=18}
 const fb=ajustar(c,F.big,s=>`600 ${s}px ${SERIF}`,190,92,W-170,2);c.font=`600 ${fb.s}px ${SERIF}`;espaciado(c,-2);
 fb.ls.forEach((l,i)=>{y+=fb.s*(i?0.96:0.92);c.fillText(l,W/2,y)});espaciado(c,0);
 /* acento caligráfico, verde claro */
 if(F.acc){c.save();c.translate(W/2+70,y+96);c.rotate(-.06);c.font=`96px ${CURSIVA}`;c.fillStyle=P.ac;c.textAlign='center';c.fillText(F.acc,0,0);c.restore();y+=150}else y+=60;
 /* cuerpo: arco con la mascota y, al lado, el número o el detalle */
 const gd=diasDet(F,L,o),yb=Math.max(y+30,960),fin=gd?(gd.dias.length>7?1410:1300):1440,dos=F.num!=null||F.det==='comp';
 const aw=dos?400:500,ah=Math.min(dos?520:600,fin-yb),ax=dos?W-110-aw:W/2-aw/2,ay=fin-ah;
 const ag=c.createLinearGradient(0,ay,0,fin);ag.addColorStop(0,P.arc[0]);ag.addColorStop(1,P.arc[1]);c.fillStyle=ag;arco(c,ax,ay,aw,ah);c.fill();
 c.strokeStyle=P.ln;c.lineWidth=2;c.stroke();arco(c,ax+16,ay+16,aw-32,ah-16);c.stroke();
 c.strokeStyle=P.tx;c.lineWidth=2.5;c.beginPath();c.moveTo(ax-30,fin);c.lineTo(ax+aw+30,fin);c.stroke();
 if(!mascota(c,img,ax+aw/2,fin-6,Math.min(ah*.78,aw*1.02),P.som))estrella4(c,ax+aw/2,fin-ah*.45,60,P.ac);
 estrella4(c,ax+aw*.14,ay+ah*.3,14,P.ac);estrella4(c,ax+aw*.86,ay+ah*.22,10,P.ac);estrella4(c,ax+aw*.8,ay+ah*.5,7,P.tx);
 if(dos){const x=106,cw=ax-x-40;
  if(F.det==='comp'){let yy=yb;(F.comp||[]).forEach(it=>{
    if(it.k==='grasa')llama(c,x+48,yy+44,.42,claro?TEMAS.claro.grasa:TEMAS.morado.grasa);else brazo(c,x+48,yy+50,.44,claro?TEMAS.claro.musc:TEMAS.morado.musc);
    c.fillStyle=P.tx;c.textAlign='left';c.font=`600 76px ${SERIF}`;c.fillText(it.t,x+118,yy+62);
    c.fillStyle=P.ac;c.font=`italic 400 54px ${SERIF}`;c.fillText(it.v,x+118,yy+116);
    if(it.val){c.fillStyle=P.mu;c.font=`500 30px ${SANS}`;c.fillText(it.val,x+118,yy+156)}yy+=it.val?200:170});
  }else{
   let s=Math.min(300,(fin-yb-150)/.74);espaciado(c,-10);c.font=`300 ${s}px ${SANS}`;while(c.measureText(String(F.num)).width>cw&&s>140){s-=10;c.font=`300 ${s}px ${SANS}`}
   c.fillStyle=P.tx;c.textAlign='left';const ny=yb+s*.74;c.fillText(String(F.num),x-10,ny);espaciado(c,0);
   c.fillStyle=P.ac;c.fillRect(x,ny+34,64,3);
   c.font=`500 30px ${SANS}`;c.fillStyle=P.mu;let yy=ny+92;envolver(c,F.numU.toUpperCase(),cw-70).slice(0,3).forEach(l=>{trackL(c,l,x,yy,3);yy+=42});
   if(!gd&&F.chips.length){c.fillStyle=P.tx;c.font=`italic 400 44px ${SERIF}`;yy+=20;F.chips.slice(0,4).forEach(t=>{if(yy<fin-10){c.fillText('· '+t,x,yy+20);yy+=54}})}
  }
 }
 /* tira de días: el mes completo o la semana */
 if(gd){const n=gd.dias.length,cel=Math.min(116,(W-212)/n),x0=W/2-cel*n/2,r=cel*.34,yc=n>7?fin+70:fin+120;
  c.save();c.textAlign='center';
  gd.dias.forEach((d,i)=>{const cx2=x0+cel*(i+.5);c.beginPath();c.arc(cx2,yc,r,0,Math.PI*2);
   if(d.on){c.fillStyle=P.on;c.fill();if(n<=7)check(c,cx2,yc,r*1.1,P.onTx)}else if(d.fut){c.setLineDash([3,4]);c.strokeStyle=P.ln;c.lineWidth=2;c.stroke();c.setLineDash([])}else{c.strokeStyle=P.ln;c.lineWidth=2;c.stroke()}
   if(n<=7){c.fillStyle=P.mu;c.font=`500 26px ${SANS}`;c.fillText(gd.cab[i],cx2,yc-r-22)}});
  if(n>7){c.fillStyle=P.mu;c.font=`500 24px ${SANS}`;const ini=dParse(L.ini),mm=MESES[ini.getMonth()].slice(0,3);c.textAlign='left';c.fillText(`1 ${mm}`,x0,yc+46);c.textAlign='right';c.fillText(`${n} ${mm}`,x0+cel*n,yc+46)}
  c.restore()}
 /* debajo del arco (sin número): bajada y lista en cursiva */
 if(!dos||F.det==='comp'){let yy=fin+62;c.textAlign='center';
  const txt=F.chips.length?F.chips.slice(0,5).join(' · '):F.sub||'';
  if(txt){const f=ajustar(c,txt,s=>`italic 400 ${s}px ${SERIF}`,46,30,W-200,1);c.fillStyle=P.tx;c.font=`italic 400 ${f.s}px ${SERIF}`;c.fillText(f.ls[0],W/2,yy)}}
 /* pie */
 c.textAlign='center';c.fillStyle=P.mu;c.font=`italic 400 44px ${SERIF}`;c.fillText(LEMA,W/2,1572);
 contacto(c,1632,P.tx,P.ac,28,500);
}

/* ============ Estilo 2 · Color ============ */
function rColor(c,verde,img,L,o){
 const F=ficha(L,o);
 const P=verde?{bg:'#6EB80D',b1:'#2a0c47',b2:'#8fd13a',tx:'#1d0533',tx2:'#fff6e6',num:'#2a0c47',st:'#fff6e6',stTx:'#2a0c47',ln:'rgba(29,5,51,.35)',mu:'rgba(29,5,51,.72)',on:'#2a0c47',onTx:'#fff6e6'}
  :{bg:'#3b1361',b1:'#6EB80D',b2:'#55207f',tx:'#fff6e6',tx2:'#1d0533',num:'#b8ec72',st:'#ffd36b',stTx:'#2a0c47',ln:'rgba(255,246,230,.35)',mu:'rgba(255,246,230,.75)',on:'#9be05a',onTx:'#1d0533'};
 c.fillStyle=P.bg;c.fillRect(0,0,W,H);
 /* formas grandes */
 c.fillStyle=P.b2;c.beginPath();c.arc(W+40,330,360,0,Math.PI*2);c.fill();
 c.beginPath();c.arc(-120,1020,240,0,Math.PI*2);c.fill();
 /* banda de abajo con borde ondulado (la mascota se para ahí) */
 const by=1480;c.fillStyle=P.b1;c.beginPath();c.moveTo(0,by+30);
 for(let x=0;x<=W;x+=30)c.lineTo(x,by+Math.sin(x/W*Math.PI*3)*22);c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fill();
 const lg=img&&(verde?img.claro:img.morado);if(lg)c.drawImage(lg,86,190,96,96);
 /* etiqueta arriba a la derecha */
 c.font=`600 25px ${SANS}`;const et=F.ey.toUpperCase(),we=anchoTrack(c,et,4)+56;c.strokeStyle=P.tx;c.lineWidth=3;rr(c,W-86-we,208,we,60,30);c.stroke();c.fillStyle=P.tx;trackL(c,et,W-86-we+28,247,4);
 /* titular gigante */
 let y=420;c.fillStyle=P.tx;c.textAlign='left';
 if(F.pre){c.font=`500 52px ${SANS}`;c.fillText(F.pre,86,y);y+=20}
 const pal=F.big.toUpperCase().split(' '),ls=[];pal.forEach(p=>{const u=ls[ls.length-1];if(u&&(u.length<=3||p.length<=3)&&(u+' '+p).length<=11)ls[ls.length-1]=u+' '+p;else ls.push(p)});
 espaciado(c,-6);let s=230;c.font=`800 ${s}px ${SANS}`;const larga=()=>Math.max(...ls.map(l=>c.measureText(l).width));
 while(larga()>W-150&&s>96){s-=6;c.font=`800 ${s}px ${SANS}`}
 const lineas=ls.slice(0,3);lineas.forEach((l,i)=>{y+=s*.9;if(i%2===1&&lineas.length>1){c.strokeStyle=P.tx;c.lineWidth=5;c.strokeText(l,82,y)}else{c.fillStyle=P.tx;c.fillText(l,82,y)}});espaciado(c,0);
 /* mascota grande parada en la banda */
 const mh=Math.min(700,by-(y+30)),mx=W*.74;
 const hayM=mascota(c,img,mx,by+16,mh,'rgba(0,0,0,.18)');
 /* sticker */
 const sx=hayM?W-118:W*.7,sy=hayM?by-mh*.36:by-300;
 c.save();c.translate(sx,sy);c.rotate(.16);c.fillStyle=P.st;c.beginPath();for(let i=0;i<28;i++){const a=i/28*Math.PI*2,r=i%2?92:108;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();
 c.fillStyle=P.stTx;c.textAlign='center';c.font=`800 30px ${SANS}`;const s1=F.mes?'LOGRO':'¡LO',s2=F.mes?'DEL MES':'LOGRÉ!';c.fillText(s1,0,-4);c.fillText(s2,0,30);c.restore();
 /* número o lista, a la izquierda */
 const x=86,cw=hayM?mx-mh*.4-x-10:W-2*x;let yy=y+70;
 if(F.det==='comp'){(F.comp||[]).forEach(it=>{const h2=it.val?150:118;c.fillStyle=P.st;rr(c,x,yy,cw,h2,h2/2);c.fill();
   if(it.k==='grasa')llama(c,x+66,yy+h2/2,.36,TEMAS.claro.grasa);else brazo(c,x+66,yy+h2/2+4,.38,TEMAS.claro.musc);
   c.fillStyle=P.stTx;c.textAlign='left';c.font=`800 46px ${SANS}`;c.fillText(`${it.t} ${it.k==='grasa'?'↓':'↑'}`,x+128,yy+(it.val?62:72));
   c.font=`500 32px ${SANS}`;c.fillText(it.val||it.v,x+128,yy+(it.val?110:0));if(!it.val){}yy+=h2+26});
  if(F.sub){c.fillStyle=P.mu;c.font=`500 28px ${SANS}`;envolver(c,F.sub,cw).slice(0,2).forEach(l=>{yy+=36;c.fillText(l,x,yy)})}}
 else if(F.num!=null){let ns=520;espaciado(c,-12);c.font=`800 ${ns}px ${SANS}`;while(c.measureText(String(F.num)).width>cw&&ns>200){ns-=10;c.font=`800 ${ns}px ${SANS}`}
  ns=Math.min(ns,(by-yy-150)/.8);c.font=`800 ${ns}px ${SANS}`;
  c.fillStyle=P.num;c.textAlign='left';c.fillText(String(F.num),x-10,yy+ns*.74);espaciado(c,0);yy+=ns*.74+30;
  c.save();c.translate(x,yy);c.rotate(-.04);c.font=`700 32px ${SANS}`;const ln=envolver(c,F.numU,Math.max(260,cw-50)).slice(0,2),pw=Math.max(...ln.map(l=>c.measureText(l).width))+52,ph=ln.length*40+28;
  c.fillStyle=P.st;rr(c,0,0,pw,ph,22);c.fill();c.fillStyle=P.stTx;ln.forEach((l,i)=>c.fillText(l,26,44+i*40));c.restore();yy+=ph+30;
  const gd=diasDet(F,L,o);if(gd&&F.det!=='calendario'&&yy+80<by-20){rejilla(c,gd,x,yy+30,Math.min(cw/7,64),P,'cuadro')}}
 else{if(F.sub){c.fillStyle=P.tx;c.font=`500 40px ${SANS}`;envolver(c,F.sub,cw).slice(0,3).forEach(l=>{c.fillText(l,x,yy+30);yy+=50});yy+=20}
  const cols=[P.st,P.tx];c.font=`700 34px ${SANS}`;F.chips.slice(0,5).forEach((t,i)=>{let tt=t;while(c.measureText(tt).width>cw-60&&tt.length>4)tt=tt.slice(0,-2);if(tt!==t)tt=tt.trim()+'…';const w2=c.measureText(tt).width+56;if(yy+70>by-10)return;
   c.save();c.translate(x,yy);c.rotate(i%2?.025:-.025);c.fillStyle=cols[i%2];rr(c,0,0,w2,66,33);c.fill();c.fillStyle=i%2?P.bg:P.stTx;c.fillText(tt,28,45);c.restore();yy+=82})}
 /* pie sobre la banda */
 c.textAlign='center';c.save();c.font=`64px ${CURSIVA}`;c.fillStyle=verde?'#b8ec72':'#2a0c47';c.fillText(LEMA,W/2,by+136);c.restore();
 contacto(c,by+200,verde?'#fff6e6':'#1d0533',verde?'#b8ec72':'#2a0c47',29,600);
}

/* ============ Estilo 3 · Trofeo (elegido por Constanza, 27 dic: «más elegante y de alto valor»; le gustó el logro del mes) ============
 Todos con el trato dorado del logro del mes: medalla con anillo dorado fino y laureles, letra Cormorant, polvo dorado, mucho aire. */
const ORO=['#f8e7ad','#dcb767','#b4863a'];
function oroH(c,x0,x1){const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,ORO[2]);g.addColorStop(.35,ORO[0]);g.addColorStop(.65,ORO[1]);g.addColorStop(1,ORO[2]);return g}
function oroD(c,x0,y0,x1,y1){const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,ORO[0]);g.addColorStop(.5,ORO[1]);g.addColorStop(1,ORO[2]);return g}
/* ramita de laurel a un lado del anillo (lado -1 izquierda, 1 derecha) */
function laurel(c,cx,cy,r,lado,col){
 c.save();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=3;c.lineCap='round';
 const a0=Math.PI/2+lado*.32,a1=Math.PI/2+lado*1.55,n=11;
 c.beginPath();for(let i=0;i<=40;i++){const a=a0+(a1-a0)*i/40;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
 for(let i=0;i<n;i++){const t=(i+.5)/n,a=a0+(a1-a0)*t,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,s=1-t*.45,tg=a+lado*Math.PI/2;
  const th=Math.atan2(Math.cos(a)*lado,-Math.sin(a)*lado)+Math.PI/2;
  [-1,1].forEach(k=>{c.save();c.translate(x,y);c.rotate(th+k*.62);c.beginPath();c.ellipse(0,-16*s,6.5*s,16*s,0,0,Math.PI*2);c.fill();c.restore()})}
 {const a=a1,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,th=Math.atan2(Math.cos(a)*lado,-Math.sin(a)*lado)+Math.PI/2;c.save();c.translate(x,y);c.rotate(th);c.beginPath();c.ellipse(0,-14,5.5,14,0,0,Math.PI*2);c.fill();c.restore()}
 c.restore();
}
function rombo(c,x,y,s,col){c.save();c.fillStyle=col;c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s,y);c.lineTo(x,y+s);c.lineTo(x-s,y);c.closePath();c.fill();c.restore()}
function filete(c,y,w,col){c.save();c.strokeStyle=col;c.lineWidth=2;[-1,1].forEach(d=>{const g=c.createLinearGradient(W/2+d*18,0,W/2+d*w,0);g.addColorStop(0,ORO[1]);g.addColorStop(1,'rgba(220,183,103,0)');c.strokeStyle=g;c.beginPath();c.moveTo(W/2+d*18,y);c.lineTo(W/2+d*w,y);c.stroke()});rombo(c,W/2,y,8,col);c.restore()}
/* Propuestas de letra (Constanza, 27 dic: «se ve un poco anticuado... mejora las letras»; la mascota queda igual) */
const INSTR='InstrumentHistoria,"Instrument Serif",Georgia,serif',BRICO='BricolageHistoria,"Bricolage Grotesque",system-ui,sans-serif';
const LETRAS={
 mezcla:{n:'Mezcla',pre:s=>`300 ${s}px ${SANS}`,preS:50,big:s=>`300 ${s}px ${BRICO}`,bigS:132,bigSp:-4,acc:s=>`500 ${s}px ${SANS}`,accS:27,accSp:7,accMay:true,num:s=>`700 ${s}px ${BRICO}`,numB:true,lema:s=>`300 ${s}px ${SANS}`,lemaS:30,lemaSp:3},
 fina:{n:'Moderna fina',pre:s=>`300 ${s}px ${SANS}`,preS:52,big:s=>`200 ${s}px ${SANS}`,bigS:150,bigSp:-4,acc:s=>`500 ${s}px ${SANS}`,accS:30,accSp:7,accMay:true,num:s=>`200 ${s}px ${SANS}`,lema:s=>`300 ${s}px ${SANS}`,lemaS:30,lemaSp:3},
 editorial:{n:'Editorial actual',pre:s=>`italic 400 ${s}px ${INSTR}`,preS:66,big:s=>`400 ${s}px ${INSTR}`,bigS:160,bigSp:-2,acc:s=>`italic 400 ${s}px ${INSTR}`,accS:64,accSp:0,num:s=>`400 ${s}px ${INSTR}`,lema:s=>`italic 400 ${s}px ${INSTR}`,lemaS:42,lemaSp:0},
 grotesca:{n:'Grotesca suave',pre:s=>`300 ${s}px ${BRICO}`,preS:52,big:s=>`700 ${s}px ${BRICO}`,bigS:140,bigSp:-5,acc:s=>`300 ${s}px ${BRICO}`,accS:46,accSp:0,num:s=>`300 ${s}px ${BRICO}`,lema:s=>`300 ${s}px ${BRICO}`,lemaS:32,lemaSp:1}
};
const letraPref=()=>'mezcla'; /* letra elegida por Constanza */
function rTrofeo(c,claro,img,L,o){
 const F=ficha(L,o),TL=LETRAS[o.letra||letraPref()]||LETRAS.mezcla;
 const P=claro?{c0:'#fffcf4',c1:'#efe3cc',tx:'#2a0c47',mu:'rgba(42,12,71,.64)',ac:'#5a9512',gr:'rgba(120,80,30,.035)',disco:'rgba(255,255,255,.85)',trk:'rgba(180,134,58,.18)',polvo:'rgba(180,134,58,.55)',som:'rgba(42,12,71,.14)',chip:'rgba(255,255,255,.6)'}
  :Object.assign({c0:'#43166b',c1:'#0e021d',tx:'#ffffff',mu:'rgba(255,255,255,.72)',ac:'#b8ec72',gr:'rgba(255,255,255,.028)',disco:'rgba(255,255,255,.05)',trk:'rgba(248,231,173,.14)',polvo:'rgba(248,231,173,.7)',som:'rgba(0,0,0,.32)',chip:'rgba(255,255,255,.05)'},
   /* fondos oscuros nuevos (Constanza, 27 dic: «el claro está muy aburrido... oscuro pero verde o celeste») */
   o.tema==='verde'?{c0:'#1f6b4c',c1:'#03160e',ac:'#c6f59a',disco:'rgba(255,255,255,.06)'}:o.tema==='celeste'?{c0:'#1d6a8c',c1:'#03121c',ac:'#bdf08a',disco:'rgba(255,255,255,.06)'}:{});
 const cx=W/2,cy=TL.numB?720:740,numJ=TL.numB&&F.num!=null&&F.det!=='comp';
 const g=c.createRadialGradient(cx,cy,30,cx,cy,H*.8);g.addColorStop(0,P.c0);g.addColorStop(1,P.c1);c.fillStyle=g;c.fillRect(0,0,W,H);
 const luz=c.createRadialGradient(cx,cy,0,cx,cy,480);luz.addColorStop(0,claro?'rgba(248,231,173,.45)':'rgba(248,231,173,.16)');luz.addColorStop(1,'rgba(248,231,173,0)');c.fillStyle=luz;c.fillRect(0,0,W,H);
 grano(c,P.gr);
 /* polvo dorado */
 {let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;c.fillStyle=P.polvo;for(let i=0;i<110;i++){const x=r()*W,y=290+r()*760;if(Math.hypot(x-cx,y-cy)<360)continue;c.globalAlpha=.25+r()*.6;c.beginPath();c.arc(x,y,1+r()*2.6,0,Math.PI*2);c.fill()}c.globalAlpha=1}
 /* marco fino dorado */
 c.strokeStyle=oroD(c,0,150,W,H-150);c.globalAlpha=.35;c.lineWidth=1.5;rr(c,52,140,W-104,H-280,36);c.stroke();c.globalAlpha=1;
 const lg=img&&(claro?img.claro:img.morado);if(lg)c.drawImage(lg,W/2-42,180,84,84);
 /* rótulo del logro (Constanza, 27 dic: «cambia el diseño de logro de diciembre»): «LOGRO DE» pequeño y el mes en cursiva dorada */
 {const sem=!F.mes,arriba=sem?(L.actual===false?'LOGRO DE LA SEMANA':'LOGRO DE LA'):'LOGRO DE',abajo=(sem?(L.actual===false?'pasada':'semana'):L.mes).toUpperCase(); /* mes en mayúsculas (Constanza, 30 dic) */
  c.font=`500 22px ${SANS}`;const wa=anchoTrack(c,arriba,9);c.fillStyle=claro?'#8a6424':ORO[0];c.globalAlpha=.9;trackL(c,arriba,W/2-wa/2,318,9);c.globalAlpha=1;
  c.save();c.font=`300 60px ${BRICO}`;espaciado(c,6);c.textAlign='center';const wb=c.measureText(abajo).width;c.fillStyle=claro?'#946a1f':oroH(c,W/2-wb/2,W/2+wb/2);c.shadowColor='rgba(248,231,173,.35)';c.shadowBlur=claro?0:18;c.fillText(abajo,W/2,398);espaciado(c,0);c.restore();
  estrella4(c,W/2-wb/2-34,372,9,ORO[0]);estrella4(c,W/2+wb/2+34,372,9,ORO[0])}
 /* medalla: laureles, anillos dorados finos, avance y marcas */
 const R=270;
 laurel(c,cx,cy,R+58,-1,oroD(c,cx-R-90,cy-R,cx,cy+R+90));laurel(c,cx,cy,R+58,1,oroD(c,cx,cy-R,cx+R+90,cy+R+90));
 c.fillStyle=P.disco;c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.fill();
 /* fondo del círculo con un tono que contrasta con la mascota (Constanza, 31 dic): Bifi morada sobre menta; Lacto verde y Akki celeste sobre lila */
 if(img&&img.masc){const tono={bifi:'168,240,204',lacto:'217,184,245',akki:'214,186,248'}[mascotaTipo()]||'217,184,245';
  const g=c.createRadialGradient(cx,cy-20,10,cx,cy,R);g.addColorStop(0,`rgba(${tono},.62)`);g.addColorStop(.55,`rgba(${tono},.36)`);g.addColorStop(1,`rgba(${tono},.14)`);
  c.fillStyle=g;c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.fill()}
 c.strokeStyle=oroD(c,cx-R,cy-R,cx+R,cy+R);c.lineWidth=2.5;c.beginPath();c.arc(cx,cy,R+22,0,Math.PI*2);c.stroke();
 c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,R-26,0,Math.PI*2);c.stroke();
 c.lineWidth=12;c.strokeStyle=P.trk;c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.stroke();
 const fr=Math.max(.04,Math.min(F.frac,1));c.strokeStyle=oroD(c,cx-R,cy-R,cx+R,cy+R);c.lineCap='round';c.shadowColor='rgba(248,231,173,.6)';c.shadowBlur=18;
 c.beginPath();c.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+Math.PI*2*fr-(fr>=1?.0001:0));c.stroke();c.shadowBlur=0;c.lineCap='butt';
 if(fr<1){const a=-Math.PI/2+Math.PI*2*fr;estrella4(c,cx+Math.cos(a)*R,cy+Math.sin(a)*R,16,ORO[0])}
 if(!mascota(c,img,cx,cy+180,380,P.som))estrella4(c,cx,cy,80,ORO[1]);
 estrella4(c,cx+R*.86,cy-R*.86,20,ORO[0]);estrella4(c,cx-R*.95,cy-R*.62,12,ORO[0]);estrella4(c,cx+R*1.02,cy-R*.3,9,P.tx);
 /* número en una medalla pequeña, abajo del anillo */
 if(!numJ&&F.num!=null&&F.det!=='comp'){const mx=cx,my=cy+R+22,mr=64;
  c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=20;c.fillStyle=claro?'#2a0c47':'#1a0631';c.beginPath();c.arc(mx,my,mr,0,Math.PI*2);c.fill();c.restore();
  c.strokeStyle=oroD(c,mx-mr,my-mr,mx+mr,my+mr);c.lineWidth=4;c.beginPath();c.arc(mx,my,mr-3,0,Math.PI*2);c.stroke();c.lineWidth=1.5;c.beginPath();c.arc(mx,my,mr-12,0,Math.PI*2);c.stroke();
  espaciado(c,-2);let ns=TL===LETRAS.editorial?74:64;c.font=TL.num(ns);while(c.measureText(String(F.num)).width>mr*1.45&&ns>30){ns-=4;c.font=TL.num(ns)}
  c.fillStyle=oroD(c,0,my-ns/2,0,my+ns/2);c.textAlign='center';c.fillText(String(F.num),mx,my+ns*.35);espaciado(c,0)}
 /* titular en Cormorant */
 let y=TL.numB?1125:1150;c.textAlign='center';
 if(F.pre){const f=ajustar(c,F.pre,TL.pre,TL.preS,36,W-200,1);c.fillStyle=P.mu;c.font=TL.pre(f.s);c.fillText(f.ls[0],W/2,y)}
 espaciado(c,TL.bigSp);const big=F.big[0].toUpperCase()+F.big.slice(1); /* mayúscula inicial (Constanza, 30 dic) */
 const fb=ajustar(c,big,TL.big,TL.bigS,78,W-170,1);c.font=TL.big(fb.s);
 const tg=c.createLinearGradient(0,y,0,y+fb.s);tg.addColorStop(0,P.tx);tg.addColorStop(1,claro?'#55207f':o.tema==='verde'?'#dcf7c4':o.tema==='celeste'?'#d2f0ff':'#e7d2ff');c.fillStyle=tg;
 fb.ls.forEach((l,i)=>{y+=fb.s*.98;c.fillText(l,W/2,y)});espaciado(c,0);
 y+=52;filete(c,y,170,ORO[1]);
 /* el número junto a su frase: «19 días» grande y dorado, y debajo el resto */
 if(numJ){const ws=F.numU.split(' '),u=ws.shift(),resto=ws.join(' ');
  espaciado(c,-2);const fn=ajustar(c,`${F.num} ${u}`,TL.num,86,56,W-200,1);c.font=TL.num(fn.s);y+=fn.s+12;c.fillStyle=claro?'#946a1f':oroD(c,0,y-fn.s,0,y);c.fillText(fn.ls[0],W/2,y);espaciado(c,0);
  if(resto){const fr=ajustar(c,resto,s=>`300 ${s}px ${SANS}`,40,28,W-200,1);c.fillStyle=P.tx;c.font=`300 ${fr.s}px ${SANS}`;y+=fr.s+14;c.fillText(fr.ls[0],W/2,y)}}
 if(F.acc&&F.det!=='comp'){y+=numJ?66:(TL.accMay?78:86);c.save();c.font=TL.acc(TL.accS);c.fillStyle=P.ac;if(TL.accMay){const t=F.acc.toUpperCase(),w=anchoTrack(c,t,TL.accSp);trackL(c,t,W/2-w/2,y,TL.accSp)}else c.fillText(F.acc,W/2,y);c.restore()}
 y+=66;
 if(F.det==='comp'){const it=F.comp||[],n=it.length,w2=n===2?430:460,x0=W/2-(n*w2+(n-1)*40)/2;y-=10;
  it.forEach((v,i)=>{const x=x0+i*(w2+40);c.fillStyle=P.chip;c.strokeStyle=oroD(c,x,y,x+w2,y+120);c.lineWidth=1.5;rr(c,x,y,w2,112,56);c.fill();c.stroke();
   if(v.k==='grasa')llama(c,x+64,y+60,.34,claro?TEMAS.claro.grasa:TEMAS.morado.grasa);else brazo(c,x+64,y+64,.36,claro?TEMAS.claro.musc:TEMAS.morado.musc);
   /* signo (Constanza, 27 dic: «se ven raros, mejóralo»): A = signo delante del nombre, en dorado; B = círculo dorado fino con el signo */
   const sg=o.signo||'c',cy2=v.val?y+48:y+66,lx=sg==='a'?x+170:x+122;
   const trazo=(gx,gy,l,lw,col)=>{c.save();c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.beginPath();c.moveTo(gx-l,gy);c.lineTo(gx+l,gy);if(v.k!=='grasa'){c.moveTo(gx,gy-l);c.lineTo(gx,gy+l)}c.stroke();c.restore()};
   if(sg==='a')trazo(x+142,cy2-15,13,4.5,claro?'#946a1f':ORO[1]);
   else if(sg==='c'){/* C (Constanza, 30 dic): signo con flecha, tipo «level up»: − y flecha abajo en grasa, + y flecha arriba en músculo */
    const up=v.k!=='grasa',d=up?-1:1,col=up?'#b8ec72':ORO[1],ax=x+w2-40,ay=y+56;
    trazo(ax-38,ay,11,4.5,col);
    c.save();c.fillStyle=col;c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=16;c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.moveTo(ax,ay+d*26);c.lineTo(ax+15,ay+d*6);c.lineTo(ax+5,ay+d*6);c.lineTo(ax+5,ay-d*12);c.lineTo(ax-5,ay-d*12);c.lineTo(ax-5,ay+d*6);c.lineTo(ax-15,ay+d*6);c.closePath();c.fill();
    c.shadowBlur=0;c.lineWidth=4;[[.55,-22],[.28,-33]].forEach(([a,o])=>{c.globalAlpha=a;c.beginPath();c.moveTo(ax-11,ay+d*o);c.lineTo(ax,ay+d*(o+9));c.lineTo(ax+11,ay+d*o);c.stroke()});c.restore()}
   else{const sx=x+w2-46,sy=y+56;c.save();c.strokeStyle=oroD(c,sx-24,sy-24,sx+24,sy+24);c.lineWidth=2.5;c.beginPath();c.arc(sx,sy,24,0,Math.PI*2);c.stroke();c.restore();trazo(sx,sy,10,3.5,ORO[0])}
   c.fillStyle=P.tx;c.textAlign='left';c.font=TL.big(46);c.fillText(v.t,lx,cy2);
   if(v.val){c.fillStyle=P.ac;c.font=TL.pre(34);c.fillText(v.val,lx,y+92)}});
  c.textAlign='center';if(F.sub){c.fillStyle=P.mu;c.font=TL.pre(34);c.fillText(F.sub,W/2,Math.min(y+160,1528))}}
 else if(F.num!=null&&!numJ){const f=ajustar(c,F.numU,s=>`300 ${s}px ${SANS}`,38,26,W-200,1);c.fillStyle=P.mu;c.font=`300 ${f.s}px ${SANS}`;espaciado(c,1);c.fillText(f.ls[0],W/2,y);espaciado(c,0)}
 else if(!numJ){if(F.sub&&!F.chips.length){const f=ajustar(c,F.sub,s=>`300 ${s}px ${SANS}`,38,26,W-200,1);c.fillStyle=P.mu;c.font=`300 ${f.s}px ${SANS}`;c.fillText(f.ls[0],W/2,y)}
  if(F.chips.length){y-=40;const txt=L.k==='fibra'?`comí más ${listaY(F.chips.map(x=>x.toLowerCase()))}`:(()=>{let n=Math.min(5,F.chips.length),t;c.font=TL.pre(34);do{t=F.chips.slice(0,n).join('  ·  ');n--}while(n>0&&c.measureText(t).width>W-200);return t})();const f=ajustar(c,txt,TL.pre,40,28,W-200,L.k==='fibra'?2:1);c.fillStyle=P.tx;c.font=TL.pre(f.s);f.ls.forEach((l,i)=>{if(y+40+i*f.s*1.2<1530)c.fillText(l,W/2,y+40+i*f.s*1.2)})}}
 /* pie */
 c.textAlign='center';if(TL.numB){c.save();c.font=`58px ${CURSIVA}`;c.fillStyle=claro?'#946a1f':oroH(c,W/2-260,W/2+260);c.fillText(LEMA,W/2,1612);c.restore()}else{c.fillStyle=P.mu;c.font=TL.lema(TL.lemaS);if(TL.lemaSp){const w=anchoTrack(c,LEMA,TL.lemaSp);trackL(c,LEMA,W/2-w/2,1580,TL.lemaSp);c.textAlign='center'}else c.fillText(LEMA,W/2,1580)}
 contacto(c,TL.numB?1666:1636,P.tx,ORO[1],TL.numB?31:27,500);
}

/* Elige el estilo: o.estilo o el que dejó guardado la paciente */
const temaDe=(e,t)=>ESTILOS[e]&&ESTILOS[e].temas[t]?t:'morado';
function dibujar(c,T,img,L,o){
 const e=o.estilo||estiloPref();o=Object.assign({},o,{tema:temaDe(e,o.tema||'morado')});const claro=o.tema==='claro';
 if(e==='color')rColor(c,claro,img,L,o);else if(e==='trofeo')rTrofeo(c,claro,img,L,o);else rRevista(c,claro,img,L,o);
}

/* ---------- Hoja para ver, elegir y compartir ---------- */
const CSS=`
.cpR{display:flex;align-items:center;gap:12px}
.cpR .cpI{width:40px;height:40px;border-radius:14px;flex:none;display:grid;place-items:center;background:color-mix(in srgb,var(--acc) 15%,transparent);color:var(--acc)}
.cpR .cpI svg{width:22px;height:22px}
.cpR div{flex:1;line-height:1.25}.cpR small{display:block;color:var(--mut);font-size:14px}
.cpB{flex:none;display:inline-flex;align-items:center;gap:6px;padding:0 14px;border-radius:999px;background:var(--acc);color:#fff;font-weight:700;font-size:14px;min-height:44px}
.cpB svg{width:17px;height:17px}
/* Página de logros (Hoy): rediseño 26 dic */
#cComp.lgCard{padding:20px 0 18px;overflow:hidden;background:radial-gradient(120% 60% at 100% 0,color-mix(in srgb,var(--acc) 20%,transparent),transparent 62%),radial-gradient(90% 50% at 0 100%,color-mix(in srgb,#6EB80D 14%,transparent),transparent 60%),var(--card)}
.lgHd{padding:0 20px}
.lgEy{font:600 12px Outfit,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gt)}
.lgHd h2{font-size:26px;margin-top:4px;background:linear-gradient(90deg,var(--ink),var(--acc));-webkit-background-clip:text;background-clip:text;color:transparent}
.lgHd p{margin:6px 0 0;color:var(--mut);font-size:14px;line-height:1.4}
.lgTabs{display:flex;gap:4px;margin:14px 20px 0;padding:4px;border-radius:999px;background:color-mix(in srgb,var(--ink) 7%,transparent)}
.lgTabs button{flex:1;border-radius:999px;font-weight:700;font-size:14px;min-height:42px;color:var(--mut);display:inline-flex;align-items:center;justify-content:center;gap:6px}
.lgTabs button.on{background:var(--card);color:var(--ink);box-shadow:0 6px 16px -10px rgba(40,10,70,.6)}
.lgTabs i{font-style:normal;display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--acc);color:#fff;font-size:12px}
.lgTabs button:not(.on) i{background:color-mix(in srgb,var(--acc) 22%,transparent);color:var(--acc)}
.lgRow{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:16px 20px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.lgRow::-webkit-scrollbar{display:none}
.lgSt{flex:none;width:138px;scroll-snap-align:start;text-align:left;position:relative;min-height:0;padding:0}
.lgTh{display:block;width:138px;aspect-ratio:9/16;border-radius:18px;box-shadow:0 14px 28px -16px rgba(40,10,70,.75);background:linear-gradient(160deg,#3b1361,#55207f)}
.lgSt b{display:block;font:600 14px/1.25 Outfit,sans-serif;margin-top:8px;color:var(--ink)}
.lgSt small{color:var(--mut);font-size:12.5px;display:block;line-height:1.3;margin-top:2px}
.lgIco{position:absolute;right:8px;top:200px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.92);color:#55207f;box-shadow:0 6px 14px -6px rgba(0,0,0,.5)}
.lgIco svg{width:18px;height:18px}
.lgMes{margin:16px 20px 0;border-radius:24px;padding:14px;display:grid;grid-template-columns:108px minmax(0,1fr);gap:14px;align-items:center;color:#fff;background:linear-gradient(140deg,#25093f,#4a1a73 55%,#7a3bb0);position:relative;overflow:hidden;box-shadow:0 18px 36px -20px rgba(40,10,70,.8);text-align:left;width:calc(100% - 40px)}
.lgMes::before{content:'';position:absolute;inset:-40% -20% auto auto;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(255,211,107,.45),transparent 65%);pointer-events:none}
.lgMes::after{content:'';position:absolute;inset:auto auto -50% -30%;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(110,184,13,.35),transparent 65%);pointer-events:none}
.lgMes .lgTh{width:108px;border-radius:14px;position:relative;z-index:1}
.lgMes>div{position:relative;z-index:1;min-width:0}
.lgSello{display:inline-block;font:700 11px Outfit,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:5px 10px;border-radius:999px;background:linear-gradient(90deg,#fff0b8,#ffd36b,#f2a516);color:#3b1361}
.lgMes h3{font-size:20px;line-height:1.15;margin:8px 0 4px;color:#fff}
.lgMes p{margin:0;font-size:14px;line-height:1.35;color:rgba(255,255,255,.82)}
.lgMes .lgSh{margin-top:10px;display:inline-flex;align-items:center;gap:6px;padding:0 14px;min-height:40px;border-radius:999px;background:#6EB80D;color:#14240a;font-weight:800;font-size:14px}
.lgMes .lgSh svg{width:17px;height:17px}
.lgVacio{margin:16px 20px 0;padding:18px 16px;border-radius:20px;border:1.5px dashed color-mix(in srgb,var(--acc) 35%,var(--line));text-align:center;color:var(--mut);font-size:14px;line-height:1.45}
.lgVacio b{display:block;color:var(--ink);font:600 16px Outfit,sans-serif;margin-bottom:4px}
.lgCam{margin:18px 20px 0;padding-top:14px;border-top:1px solid var(--line)}
.lgCam h4{font:600 12px Outfit,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:0 0 4px}
.lgCamR{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center;padding:8px 0}
.lgCamR b{font-weight:600;font-size:14px;line-height:1.3}
.lgCamR span{justify-self:end;white-space:nowrap;font:600 13px Outfit,sans-serif;color:var(--gt)}
.lgBar{grid-column:1/-1;height:8px;border-radius:99px;background:color-mix(in srgb,var(--ink) 9%,transparent);overflow:hidden}
.lgBar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#6EB80D,#8e3fc4)}
.lgNota{padding:12px 20px 0;font-size:12.5px;color:var(--mut);line-height:1.4}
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
.cpEt{margin:14px 0 0;text-align:center;font-weight:700;font-size:15px}
.cpFondo{gap:14px;margin-top:8px}
.cpSel .cpCol{display:flex;flex-direction:column;align-items:center;gap:6px;background:none;padding:4px 6px;min-height:0;font-size:13px;color:var(--mut)}
.cpSel .cpCol i{display:block;width:46px;height:46px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(220,183,103,.7);outline:3px solid transparent;outline-offset:3px}
.cpSel .cpCol.on{background:none;color:var(--ink)}
.cpSel .cpCol.on i{outline-color:var(--acc)}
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
/* Centrado con left+right y margin auto (no con left:50%, que lo dejaba en media pantalla y el botón se salía en Android) */
.cpPop{position:fixed;left:16px;right:16px;margin:0 auto;width:fit-content;max-width:528px;bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 92px);transform:translateY(20px);opacity:0;z-index:25;display:flex;align-items:center;gap:10px;background:#3b1361;color:#fff;padding:6px 6px 6px 16px;border-radius:26px;box-shadow:0 12px 30px -12px rgba(40,10,70,.7);transition:opacity .3s,transform .3s;pointer-events:none;font-weight:600;font-size:14px;line-height:1.3}
.cpPop.on{opacity:1;transform:translateY(0);pointer-events:auto}
.cpPop span{flex:1 1 auto;min-width:0;padding:4px 0}
.cpPop button{flex:none;white-space:nowrap;background:#6EB80D;color:#14240a;border-radius:999px;padding:0 16px;font-weight:800;min-height:40px}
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
function opcionesIB(D){
 /* Solo cambios favorables, y solo si la persona los marca. El peso no se ofrece: el foco es la composición y los hábitos. */
 const e=D.evals,a=e[e.length-2],u=e[e.length-1],O=[];
 if(e.length<2)return O;
 const mes=dParse(a.f).toLocaleDateString('es-CL',{month:'long'});
 if(u.mme!=null&&a.mme!=null&&u.mme-a.mme>=.1)O.push({k:'mme',t:`+${num(u.mme-a.mme)} kg de músculo`,d:`Masa muscular desde ${mes}`});
 if(u.mg!=null&&a.mg!=null&&a.mg-u.mg>=.1)O.push({k:'mg',t:`−${num(a.mg-u.mg)} kg de grasa`,d:`Masa grasa desde ${mes}`});
 if(u.punt!=null&&a.punt!=null&&u.punt>a.punt)O.push({k:'punt',t:`+${u.punt-a.punt} puntos InBody`,d:`Puntuación InBody desde ${mes}`});
 return O;
}
async function pintarPrev(){
 const cv=$('cpCanvas');if(!cv||!est)return;const e=est;
 const img=await recursos(e.L),c=cv.getContext('2d');
 if(est!==e||!cv.isConnected)return; /* la hoja se cerró mientras cargaba */
 c.clearRect(0,0,W,H);dibujar(c,TEMAS[e.tema],img,e.L,e);
}
function abrir(L){
 estilos();recursos();
 const D=datos();if(!D)return;
 est={L,D,tema:temaDe(estiloPref(),temaPref()),estilo:estiloPref(),letra:letraPref(),ibSel:[],ibOps:L.k==='inbody'?opcionesIB(D):[]};
 let sh=$('cpSheet');if(!sh){sh=document.createElement('div');sh.id='cpSheet';sh.hidden=true;document.body.appendChild(sh)}
 const ops=est.ibOps.length?`<div class="cpOps"><p>¿Quieres sumar algún número? Solo aparece si lo marcas.</p>${est.ibOps.map(o=>`<label><input type="checkbox" data-ib="${o.k}"><span>${esc(o.t)} <small class="mut" style="font-weight:400">· ${esc(o.d)}</small></span></label>`).join('')}</div>`:'';
 sh.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="cpTit">
  <div class="cpTop"><h3 id="cpTit">Comparte tu logro</h3><button class="cpX" type="button" data-cp="cerrar" aria-label="Cerrar">×</button></div>
  <canvas id="cpCanvas" class="cpPrev" width="${W}" height="${H}" role="img" aria-label="Vista previa de la imagen para tu historia"></canvas>
  <p class="cpEt">Elige el color de tu imagen</p>
  <div class="cpSel cpFondo" role="group" aria-label="Color">${botonesFondo()}</div>
  ${ops}
  <div class="cpAcc"><button type="button" class="p" data-cp="compartir">${svg('comp')}Compartir en Instagram</button><button type="button" class="s" data-cp="guardar">${svg('bajar')}Guardar imagen</button></div>
  <p class="cpNota">Al tocar Compartir, tu teléfono te deja elegir Instagram (historia), WhatsApp u otra app. La imagen se crea en tu teléfono y no se publica nada hasta que tú lo decides.</p>
 </div>`;
 sh.hidden=false;document.body.style.overflow='hidden';
 pintarPrev();
}
function cerrar(){const sh=$('cpSheet');if(sh){sh.hidden=true;sh.innerHTML=''}document.body.style.overflow='';est=null}
const nombreArchivo=()=>est?`logro-${est.L.k}-${est.D.hoy}.png`:'logro.png';
function blob1(){return new Promise(r=>{try{$('cpCanvas').toBlob(b=>r(b),'image/png')}catch(_){r(null)}})}
/* si el teléfono no deja exportar la imagen con la mascota (dibujo SVG), se arma de nuevo sin ella */
async function blob(){let b=await blob1();if(!b&&!sinMascota&&est){sinMascota=true;await pintarPrev();b=await blob1()}return b}
const MUESTRA={morado:'linear-gradient(160deg,#43166b,#0e021d)',verde:'linear-gradient(160deg,#1f6b4c,#03160e)',celeste:'linear-gradient(160deg,#1d6a8c,#03121c)',claro:'linear-gradient(160deg,#fffcf4,#efe3cc)'};
const botonesFondo=()=>est?Object.entries(ESTILOS[est.estilo].temas).map(([k,n])=>`<button type="button" class="cpCol${k===est.tema?' on':''}" data-tema="${k}" aria-pressed="${k===est.tema}"><i style="background:${MUESTRA[k]||MUESTRA.morado}"></i>${n}</button>`).join(''):'';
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
 const t=e.target.closest('[data-cp],[data-tema],[data-estilo],[data-letra],[data-comp],[data-cpib],[data-lgtab]');
 if(!t){if(e.target.id==='cpSheet')cerrar();return}
 if(t.dataset.lgtab){tab=t.dataset.lgtab;firma='';pintar();return}
 if(t.dataset.comp!=null){const D=datos();if(!D)return;const k=t.dataset.comp;
  const L=logros(D).find(x=>idLogro(x)===k);if(L)abrir(L)
  ocultarPop();return}
 if(!est)return;
 if(t.dataset.letra){est.letra=t.dataset.letra;try{localStorage.setItem('nut-comp-letra',est.letra)}catch(_){}firma='';pintar();
  document.querySelectorAll('#cpSheet [data-letra]').forEach(b=>{const on=b.dataset.letra===est.letra;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});pintarPrev();return}
 if(t.dataset.estilo){est.estilo=t.dataset.estilo;est.tema=temaDe(est.estilo,est.tema);try{localStorage.setItem('nut-comp-estilo',est.estilo)}catch(_){}firma='';pintar();
  document.querySelectorAll('#cpSheet [data-estilo]').forEach(b=>{const on=b.dataset.estilo===est.estilo;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  const fo=document.querySelector('#cpSheet .cpFondo');if(fo)fo.innerHTML=botonesFondo();pintarPrev();return}
 if(t.dataset.tema){est.tema=t.dataset.tema;try{localStorage.setItem('nut-comp-tema',est.tema)}catch(_){}
  document.querySelectorAll('#cpSheet [data-tema]').forEach(b=>{const on=b.dataset.tema===est.tema;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});pintarPrev();return}
 const a=t.dataset.cp;
 if(a==='cerrar')cerrar();
 else if(a==='compartir')compartir();
 else if(a==='guardar')pintarPrev().then(()=>guardar());
});
document.addEventListener('change',e=>{
 const t=e.target;if(!est||!t.dataset||!t.dataset.ib)return;
 est.ibSel=[...document.querySelectorAll('#cpSheet [data-ib]:checked')].map(x=>x.dataset.ib);pintarPrev();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&est)cerrar()});

/* ---------- Página «Tus logros» en Hoy ---------- */
const idLogro=L=>`${L.per}-${L.k}-${L.x?L.x.id:''}-${L.actual===false?'p':'a'}`;
let antes=null,popT=null,tab=null,firma='';
const miniaturas=new Map(); /* id + fondo -> canvas ya dibujado */
function ocultarPop(){const p=$('cpPop');if(p)p.classList.remove('on')}
function pop(L){
 let p=$('cpPop');if(!p){p=document.createElement('div');p.id='cpPop';p.className='cpPop';p.setAttribute('role','status');document.body.appendChild(p)}
 p.innerHTML=`<span>${esc(L.t)}. ¿Lo compartes?</span><button type="button" data-comp="${idLogro(L)}">Compartir</button>`;
 p.onclick=e=>{if(!e.target.closest('button'))ocultarPop()};
 requestAnimationFrame(()=>p.classList.add('on'));clearTimeout(popT);popT=setTimeout(ocultarPop,7000);
}
/* Miniaturas de las historias: se dibujan de a una, después de cargar las letras, para no frenar la app */
let cola=[],dibujando=false;
async function dibujarCola(){
 if(dibujando)return;dibujando=true;
 const img=await recursos();
 while(cola.length){
  const [L,cv,tema,estilo]=cola.shift();const img=await recursos(L);const key='v2|'+idLogro(L)+'|'+tema+'|'+estilo+'|'+letraPref()+'|'+mascotaTipo()+'|'+L.t+'|'+L.s;
  let src=miniaturas.get(key);
  if(!src){const D=datos();if(!D)break;src=document.createElement('canvas');src.width=270;src.height=480;
   const c=src.getContext('2d');c.scale(270/W,480/H);
   try{dibujar(c,TEMAS[tema],img,L,{L,D,tema,estilo,ibSel:[],ibOps:L.k==='inbody'?opcionesIB(D):[]})}catch(_){}
   miniaturas.set(key,src);await new Promise(r=>setTimeout(r,16))}
  if(cv.isConnected){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.drawImage(src,0,0,cv.width,cv.height)}
 }
 dibujando=false;
}
const thumb=(cls)=>`<canvas class="lgTh ${cls||''}" width="270" height="480" aria-hidden="true"></canvas>`;
function pintar(){
 const el=$('cComp');if(!el)return;const D=datos();if(!D){el.hidden=true;return}
 estilos();
 const Ls=logros(D),mes=Ls.filter(x=>x.per==='mes'),sem=Ls.filter(x=>x.per==='semana'),cam=enCamino(D);
 if(!tab)tab=mes.length?'mes':'semana';
 const tema=temaPref(),estilo=estiloPref(),f=JSON.stringify([tab,tema,estilo,letraPref(),mascotaTipo(),Ls.map(x=>idLogro(x)+x.t+x.s),cam]);
 /* Si un logro es nuevo, se ofrece compartirlo un momento */
 const ids=Ls.map(idLogro);
 if(antes){const n=Ls.find((L,j)=>!antes.includes(ids[j])&&L.k!=='verduras'&&L.k!=='racha');if(n)setTimeout(()=>pop(n),900)}
 antes=ids;
 if(f===firma&&!el.hidden)return;firma=f;
 el.classList.add('lgCard');
 const lista=tab==='mes'?mes:sem;
 const cuerpo=tab==='mes'
  ?(mes.length?mes.map(L=>`<button type="button" class="lgMes" data-comp="${idLogro(L)}" aria-label="Compartir: ${esc(L.t)}">${thumb()}<div><span class="lgSello">${esc(L.perTxt)}</span><h3>${esc(L.t)}</h3><p>${esc(L.s)}</p><span class="lgSh">${svg('comp',17)}Compartir</span></div></button>`).join('')
    :`<div class="lgVacio"><b>Tu logro del mes se está formando</b>Los logros del mes salen de lo que registras día a día. Desde mediados de mes, si vas bien, aparecen aquí en grande.</div>`)
  :(sem.length?`<div class="lgRow">${sem.map(L=>`<button type="button" class="lgSt" data-comp="${idLogro(L)}" aria-label="Compartir: ${esc(L.t)}">${thumb()}<span class="lgIco">${svg('comp',18)}</span><b>${esc(L.t)}</b><small>${esc(L.actual===false?'Semana pasada · ':'')}${esc(L.s)}</small></button>`).join('')}</div>`
    :`<div class="lgVacio"><b>Todavía no hay logros esta semana</b>Cada registro suma. Cuando cumplas una meta, aparecerá aquí lista para compartir.</div>`)
   +(cam.length?`<div class="lgCam"><h4>Vas en camino</h4>${cam.map(o=>`<div class="lgCamR"><b>${esc(o.t)}</b><span>${o.n} de ${o.m}</span><div class="lgBar" role="img" aria-label="${o.n} de ${o.m} ${esc(o.u)}"><i style="width:${Math.min(100,Math.round(o.n/o.m*100))}%"></i></div></div>`).join('')}</div>`:'');
 el.innerHTML=`<div class="lgHd"><div class="lgEy">Hábitos, no solo kilos</div><h2>Tus logros</h2><p>Se crean solos con lo que registras. Toca uno para compartirlo en tu historia.</p></div>
  <div class="lgTabs" role="tablist"><button type="button" role="tab" data-lgtab="semana" class="${tab==='semana'?'on':''}" aria-selected="${tab==='semana'}">Esta semana<i>${sem.length}</i></button><button type="button" role="tab" data-lgtab="mes" class="${tab==='mes'?'on':''}" aria-selected="${tab==='mes'}">Del mes<i>${mes.length}</i></button></div>
  ${cuerpo}
  <p class="lgNota">Nada se publica sin que tú lo elijas. Tus números quedan privados.</p>`;
 el.hidden=false;
 const cvs=el.querySelectorAll('canvas.lgTh');cvs.forEach((cv,i)=>cola.push([lista[i],cv,tema,estilo]));dibujarCola();
}
/* ---------- En InBody: solo si mejoró su composición en su última evaluación ---------- */
function pintarIB(){
 const el=$('cCompIB');if(!el)return;const D=datos();
 const L=D&&logros(D).find(x=>x.k==='inbody');
 if(!L){el.hidden=true;return}
 estilos();
 el.innerHTML=`<div class="cpR"><span class="cpI">${svg('cuerpo')}</span><div><b>Mejoraste tu composición corporal</b><small>Compártelo en tu historia. Tus números quedan privados, salvo los que tú elijas.</small></div><button type="button" class="cpB" data-comp="${idLogro(L)}">${svg('comp',17)}Compartir</button></div>`;
 el.hidden=false;
}
window.NUT_COMP={pintar,pintarIB,abrir,logros:()=>{const D=datos();return D?logros(D):[]},enCamino:()=>{const D=datos();return D?enCamino(D):[]},
 /* Para pruebas: dibuja un logro en un canvas cualquiera */
 dibujarEn:async(cv,L,tema='morado',extra={})=>{const D=datos();const img=await recursos(L);
  const o=Object.assign({L,D,tema,estilo:estiloPref(),letra:letraPref(),ibSel:[],ibOps:L.k==='inbody'?opcionesIB(D):[]},extra);dibujar(cv.getContext('2d'),TEMAS[tema],img,L,o)}};
})();
