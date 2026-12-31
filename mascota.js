/* Mascota de la app: un personaje de la marca que acompaña a cada paciente y cambia de ánimo según lo que registra.
   Los personajes son 3 bacterias buenas de la microbiota, con diseño propio: Bifi (Bifidobacterium), Lacto (Lactobacillus)
   y Akki (Akkermansia). La paciente elige la suya una sola vez, la primera vez que entra después de crear su cuenta.
   Ánimos, de arriba hacia abajo (los de hoy van por tramos del % registrado, para que se note cada avance):
     radiante  pauta del día completa (100%): salta, brilla y levanta los dos brazos
     muy feliz 75 a 99%: brinca, saluda con un brazo, ojos grandes y boca muy abierta
     feliz     50 a 74%: se mece, sonrisa abierta
     sonriente 25 a 49%: se mece apenas, sonrisa cerrada
     en calma  1 a 24% (o la mañana recién empieza): respira tranquila, sonrisa pequeña
     sueño     la tarde sin registros, o ayer sin registrar
     decaído   2 días sin registrar (pálido, hojas caídas, ojos a media asta)
     triste    3 o 4 días sin registrar (más caído y gris, una lágrima)
     muy triste 5 días o más sin registrar (casi gris, encogido, una nubecita con lluvia)
   Nunca regaña: con el primer registro da un salto y se alegra.
   API: window.NUT_MASCOTA.actualizar({p, hist, hoy}) la llama renderHoy en index.html. */
(function(){
'use strict';
const DEMO=()=>!window.NUT_PERFIL; /* vista de prueba con perfiles ficticios (NUT_PERFIL lo pone auth.js al entrar con cuenta) */
const ORDEN=['radiante','muyfeliz','feliz','sonriente','tranquilo','sueno','decaido','triste','nublado'];
const RANGO=Object.fromEntries(ORDEN.map((k,i)=>[k,ORDEN.length-1-i]));
const EST_N={radiante:'Radiante',muyfeliz:'Muy feliz',feliz:'Feliz',sonriente:'Sonriente',tranquilo:'En calma',sueno:'Con sueño',decaido:'Decaído',triste:'Triste',nublado:'Muy triste'};
const GRIS={radiante:0,muyfeliz:0,feliz:0,sonriente:0,tranquilo:0,sueno:.15,decaido:.32,triste:.48,nublado:.62}; /* se apaga pero sigue reconociéndose */
/* postura: inclinación y cuánto se encoge (desde los pies) */
const POST={radiante:[0,1,0],muyfeliz:[0,1.01,0],feliz:[0,1,0],sonriente:[0,.99,0],tranquilo:[0,.97,1],sueno:[-4,.98,0],decaido:[-3,.95,2],triste:[-5,.91,4],nublado:[-7,.87,6]};
const BAJO=e=>RANGO[e]<=RANGO.decaido;
/* tramos del % registrado hoy: desde dónde empieza cada ánimo */
const TRAMOS=[['tranquilo',1],['sonriente',25],['feliz',50],['muyfeliz',75],['radiante',100]];

/* mezcla un color hacia el gris según el ánimo */
function gris(hex,f){
 if(!f)return hex;
 const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,l=.3*r+.59*g+.11*b+18;
 const m=x=>Math.max(0,Math.min(255,Math.round(x*(1-f)+l*f)));
 return '#'+((1<<24)+(m(r)<<16)+(m(g)<<8)+m(b)).toString(16).slice(1);
}

/* ===== Cara compartida ===== */
function cara(x,y,e,o){
 const ln=o.linea,pu=o.pupila;let ojos='',boca='',extra='';
 const ojoAbierto=(cx,ry)=>o.blanco
  ?`<ellipse cx="${cx}" cy="${y}" rx="5" ry="${ry+1.6}" fill="#fff"/><ellipse cx="${cx+.6}" cy="${y+.6}" rx="3" ry="${ry}" fill="${pu}"/><circle cx="${cx+1.8}" cy="${y-1.4}" r="1.2" fill="#fff"/>`
  :`<ellipse cx="${cx}" cy="${y}" rx="3.4" ry="${ry}" fill="${pu}"/><circle cx="${cx+1.2}" cy="${y-1.5}" r="1.3" fill="#fff"/>`+(o.pestanas?`<path d="M${cx+(cx<x?-2.6:2.6)} ${y-ry+.6}l${cx<x?-2.6:2.6} -2.4M${cx+(cx<x?-.6:.6)} ${y-ry-.2}l${cx<x?-1:1} -3" stroke="${pu}" stroke-width="1.4" stroke-linecap="round"/>`:'');
 const cejas=(alto,ang)=>`<path d="M${x-15} ${y-6+alto}q3.5-${ang} 7-${ang+1}M${x+15} ${y-6+alto}q-3.5-${ang}-7-${ang+1}" fill="none" stroke="${ln}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;
 const lagrima=(tx,d)=>`<path class="mLagrima" style="animation-delay:${d}s" d="M${tx} ${y+4}q-3.2 5.2 0 7q3.2-1.8 0-7z" fill="#5fb8f5" stroke="#fff" stroke-width=".8"/>`;
 if(e==='radiante'){
  ojos=[-10,10].map(d=>`<path d="M${x+d-5} ${y+1}q5-7 10 0" fill="none" stroke="${ln}" stroke-width="3" stroke-linecap="round"/>`).join('');
  boca=`<path d="M${x-8} ${y+7}q8 11 16 0z" fill="${o.boca}" stroke="${o.boca}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${x-4} ${y+11.4}q4-3 8 0q-4 2.6-8 0z" fill="#f48fb1"/>`;
 }else if(e==='muyfeliz'){ /* ojos grandes con doble brillo y boca muy abierta */
  ojos=`<g class="mOjos">${ojoAbierto(x-10,5.2)}${ojoAbierto(x+10,5.2)}<circle cx="${x-11.6}" cy="${y+2.2}" r=".9" fill="#fff"/><circle cx="${x+8.4}" cy="${y+2.2}" r=".9" fill="#fff"/></g>`;
  boca=`<path d="M${x-9} ${y+6}q9 13 18 0z" fill="${o.boca}" stroke="${o.boca}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${x-4.4} ${y+11.6}q4.4-3.4 8.8 0q-4.4 3-8.8 0z" fill="#f48fb1"/>`;
 }else if(e==='feliz'){
  ojos=`<g class="mOjos">${ojoAbierto(x-10,4.3)}${ojoAbierto(x+10,4.3)}</g>`;
  boca=`<path d="M${x-7} ${y+7}q7 8 14 0z" fill="${o.boca}" stroke="${o.boca}" stroke-width="1.5" stroke-linejoin="round"/>`;
 }else if(e==='sonriente'){ /* ojos abiertos y sonrisa cerrada, más ancha que en calma */
  ojos=`<g class="mOjos">${ojoAbierto(x-10,4)}${ojoAbierto(x+10,4)}</g>`;
  boca=`<path d="M${x-7} ${y+7}q7 7 14 0" fill="none" stroke="${ln}" stroke-width="2.8" stroke-linecap="round"/>`;
 }else if(e==='tranquilo'){
  ojos=`<g class="mOjos">${ojoAbierto(x-10,3.4)}${ojoAbierto(x+10,3.4)}</g>`;
  boca=`<path d="M${x-3.5} ${y+8.5}q3.5 2.4 7 0" fill="none" stroke="${ln}" stroke-width="2.6" stroke-linecap="round"/>`;
 }else if(e==='sueno'){
  ojos=[-10,10].map(d=>`<path d="M${x+d-5} ${y}q5 4.5 10 0" fill="none" stroke="${ln}" stroke-width="2.8" stroke-linecap="round"/>`).join('');
  boca=`<ellipse cx="${x}" cy="${y+9}" rx="2.4" ry="2.8" fill="${o.boca}"/>`;
 }else if(e==='decaido'){ /* ojos a media asta mirando hacia abajo, cejas tristes, boca hacia abajo */
  const medio=cx=>o.blanco
   ?`<path d="M${cx-5} ${y}a5 5.4 0 0010 0z" fill="#fff"/><ellipse cx="${cx}" cy="${y+2.6}" rx="2.7" ry="2.6" fill="${pu}"/><path d="M${cx-5.6} ${y}q5.6 1.6 11.2 0" fill="none" stroke="${ln}" stroke-width="2.4" stroke-linecap="round"/>`
   :`<path d="M${cx-3.6} ${y}a3.6 4 0 007.2 0z" fill="${pu}"/><path d="M${cx-5} ${y}q5 1.6 10 0" fill="none" stroke="${ln}" stroke-width="2.4" stroke-linecap="round"/>`;
  ojos=medio(x-10)+medio(x+10);extra=cejas(0,2.6);
  boca=`<path d="M${x-5} ${y+12}q5-4.4 10 0" fill="none" stroke="${ln}" stroke-width="2.6" stroke-linecap="round"/>`;
 }else{ /* triste y muy triste: ojos cerrados hacia arriba, lágrimas */
  const fuerte=e==='nublado';
  ojos=[-10,10].map(d=>`<path d="M${x+d-5} ${y+2}q5-4.6 10 0" fill="none" stroke="${ln}" stroke-width="2.8" stroke-linecap="round"/>`).join('');
  extra=cejas(fuerte?-1:0,fuerte?4.4:3.6)+lagrima(x-12,0)+(fuerte?lagrima(x+12,.9):'');
  boca=fuerte
   ?`<path d="M${x-6} ${y+14}q6-8 12 0q-6-2.4-12 0z" fill="${o.boca}" stroke="${o.boca}" stroke-width="1.6" stroke-linejoin="round"/>`
   :`<path d="M${x-6} ${y+13}q2-2.6 4-1.4t4 0t4 1.4" fill="none" stroke="${ln}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
 }
 /* mejillas: más rosadas mientras más registra */
 const mo={radiante:[5,3.2,.7],muyfeliz:[5,3.2,.7],feliz:[4.4,2.8,.55],sonriente:[4,2.4,.35]}[e];
 const mej=mo?`<ellipse cx="${x-16}" cy="${y+6}" rx="${mo[0]}" ry="${mo[1]}" fill="#ff8fb3" opacity="${mo[2]}"/><ellipse cx="${x+16}" cy="${y+6}" rx="${mo[0]}" ry="${mo[1]}" fill="#ff8fb3" opacity="${mo[2]}"/>`:'';
 return `<g class="mCara">${mej}${extra}${ojos}${boca}</g>`;
}

/* Detalles fuera del cuerpo según el ánimo */
const aura=(e,s)=>e==='radiante'?`<circle class="mHalo" cx="60" cy="66" r="52" fill="url(#mHaloG${s})"/>`:'';
function brillos(e){
 if(e!=='radiante'&&e!=='muyfeliz')return '';
 const est=(x,y,s,c,d)=>`<path class="mBrillo" style="animation-delay:${d}s" d="M${x} ${y-s}q${s*.18} ${s*.82} ${s} ${s}q-${s*.82} ${s*.18}-${s} ${s}q-${s*.18}-${s*.82}-${s}-${s}q${s*.82}-${s*.18} ${s}-${s}z" fill="${c}"/>`;
 if(e==='muyfeliz')return est(14,34,4.5,'#8e3fc4',0)+est(106,30,4,'#6EB80D',.7); /* dos brillos; radiante tiene cuatro y su halo */
 return est(16,30,6,'#8e3fc4',0)+est(104,26,5,'#6EB80D',.5)+est(108,74,4,'#b57edc',1)+est(12,80,4.5,'#6EB80D',1.4);
}
function zetas(e){
 if(e!=='sueno')return '';
 return `<g class="mZ" fill="#7a8a80" font-family="Outfit,sans-serif" font-weight="800"><text x="88" y="34" font-size="16">z</text><text x="99" y="20" font-size="12" style="animation-delay:.9s">z</text><text x="107" y="9" font-size="9" style="animation-delay:1.8s">z</text></g>`;
}
function nube(e){
 if(e!=='nublado')return '';
 const gotas=[[44,10,0],[56,12,.45],[68,10,.9],[78,12,.25]].map(([x,y,d])=>`<path class="mGota" style="animation-delay:${d}s" d="M${x} ${y}q-2.4 4 0 5.4q2.4-1.4 0-5.4z" fill="#7cc4f2"/>`).join('');
 return `<g class="mNube">${gotas}<g fill="#aeb8c0"><circle cx="48" cy="-2" r="8"/><circle cx="60" cy="-6" r="10"/><circle cx="72" cy="-1" r="8"/><rect x="40" y="-2" width="40" height="9" rx="4.5"/></g></g>`;
}
const defs=(e,s)=>{const G=c=>gris(c,GRIS[e]);return `<defs><radialGradient id="mHaloG${s}"><stop offset=".35" stop-color="#7ee0a8" stop-opacity=".55"/><stop offset=".7" stop-color="#d6b4f2" stop-opacity=".35"/><stop offset="1" stop-color="#d6b4f2" stop-opacity="0"/></radialGradient>
<linearGradient id="mBifiG${s}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${G('#c86ef0')}"/><stop offset="1" stop-color="${G('#7a2fb0')}"/></linearGradient>
<linearGradient id="mLactoG${s}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${G('#c9ec8f')}"/><stop offset="1" stop-color="${G('#8cc63f')}"/></linearGradient>
<radialGradient id="mAkkiG${s}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${G('#b9ecf7')}"/><stop offset="1" stop-color="${G('#4bb3d3')}"/></radialGradient></defs>`};
const sombra=e=>`<ellipse class="mSombra" cx="60" cy="113" rx="${BAJO(e)?21:26}" ry="4.5" fill="#000" opacity="${BAJO(e)?.07:.1}"/>`;
const hojaLogo=(x,y,r,c)=>`<path d="M${x} ${y}c7 3 10 10 8 17-7-2-10-9-8-17z" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`;
const brazos=(e,iz,de,col)=>{
 const d=e==='radiante'?[`M${iz} 80q-9-5-11-15`,`M${de} 80q9-5 11-15`]
  :e==='muyfeliz'?[`M${iz} 80q-9-5-11-15`,`M${de} 82q9 2 11 9`] /* saluda con un brazo */
  :BAJO(e)?[`M${iz} 86q-4 7-3 15`,`M${de} 86q4 7 3 15`]
  :e==='sueno'?[`M${iz} 84q-6 5-7 11`,`M${de} 84q6 5 7 11`]
  :[`M${iz} 82q-9 2-11 9`,`M${de} 82q9 2 11 9`];
 return `<g fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round">${d.map((p,i)=>`<path class="mBrazo ${i?'der':'izq'}" d="${p}"/>`).join('')}</g>`;
};
/* cuánto cae lo de arriba (copa, hojas o brote) según el ánimo */
const CAE={sueno:[-3,1],decaido:[-8,4],triste:[-13,7],nublado:[-17,9]};

/* ===== Personajes: 3 bacterias reales de la microbiota, con diseño propio de la marca =====
   La forma de cada una se basa en la bacteria real, para que también enseñe. */
const pies=(x1,x2,y,c)=>`<g fill="${c}"><ellipse cx="${x1}" cy="${y}" rx="7" ry="4.2"/><ellipse cx="${x2}" cy="${y}" rx="7" ry="4.2"/></g>`;
const anillo=(x,y,G)=>`<g transform="translate(${x} ${y})"><circle r="6.5" fill="none" stroke="${G('#8e3fc4')}" stroke-width="2.2"/><circle r="3" fill="none" stroke="${G('#6EB80D')}" stroke-width="2"/><circle r="1.1" fill="${G('#8e3fc4')}"/></g>`;

/* Bifi · Bifidobacterium: bastón que se abre en Y en un extremo («bífido» = partido en dos); con bracitos para celebrar (Constanza, 31 dic) */
function bifi(e,s){
 const G=c=>gris(c,GRIS[e]),caida=(CAE[e]||[0,0])[1]*7,a=(e==='radiante'?28:e==='muyfeliz'?31:e==='tranquilo'?39:36)+caida;
 /* Y delgada con las puntas redondeadas, como la bacteria real; las ramas hacen de brazos */
 const rama=sg=>`<g transform="translate(${60+sg*6} 66) rotate(${sg*a})"><rect x="-8" y="-38" width="16" height="44" rx="8" fill="url(#mBifiG${s})"/><circle cx="0" cy="-40" r="11" fill="url(#mBifiG${s})"/><circle cx="${-sg*3}" cy="-44" r="3.2" fill="#fff" opacity=".35"/></g>`;
 return `<g class="mCuerpo">
  ${pies(51,69,109,G('#5e1f8c'))}
  <g class="mRamas">${rama(-1)}${rama(1)}</g>
  ${brazos(e,43,77,G('#5e1f8c'))}
  <path d="M42 72c0-12 8-19 18-19s18 7 18 19v20c0 10-8 17-18 17s-18-7-18-17z" fill="url(#mBifiG${s})"/>
  <ellipse cx="48" cy="72" rx="4" ry="8" fill="#fff" opacity=".22"/>
  <g fill="${G('#f3c6ff')}" opacity=".55"><circle cx="70" cy="98" r="2"/><circle cx="50" cy="101" r="1.6"/></g>
  ${cara(60,82,e,{linea:'#fff',pupila:'#2a0b3d',boca:'#2a0b3d',blanco:true})}
 </g>`;
}
/* Lacto · Lactobacillus: bastón delgado que a menudo forma cadenitas */
function lacto(e,s){
 const G=c=>gris(c,GRIS[e]);
 /* solo el personaje, sin el segmento de cadenita al lado (pedido de Constanza) */
 return `<g class="mCuerpo">
  ${pies(51,69,110,G('#4f8f12'))}
  ${brazos(e,40,80,G('#5f9e1a'))}
  <rect x="40" y="18" width="40" height="92" rx="20" fill="url(#mLactoG${s})" stroke="${G('#5f9e1a')}" stroke-width="2"/>
  <ellipse cx="48" cy="36" rx="4.5" ry="11" fill="#fff" opacity=".35"/>
  ${anillo(60,94,G)}
  ${cara(60,60,e,{linea:'#23400e',pupila:'#1d2e12',boca:'#3b2a1a'})}
 </g>`;
}
/* Akki · Akkermansia muciniphila: ovalada, vive en la capa de mucosa que protege el intestino */
function akki(e,s){
 const G=c=>gris(c,GRIS[e]),baja=BAJO(e);
 /* ovalada y ancha, dentro de su capa de mucosa (como gelatina), con burbujitas */
 const burbujas=(baja?[[22,58,2.4],[98,86,2]]:[[18,56,3.4],[100,52,2.6],[104,90,3],[16,92,2.2],[30,34,2]]).map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${G('#7fd3ea')}" stroke-width="1.4" opacity=".8"/>`).join('');
 return `<g class="mCuerpo">
  <ellipse class="mMoco" cx="60" cy="76" rx="${baja?44:50}" ry="${baja?34:38}" fill="${G('#d6f3fb')}" opacity="${baja?.45:.75}"/>
  <ellipse cx="60" cy="76" rx="${baja?44:50}" ry="${baja?34:38}" fill="none" stroke="${G('#9fdff0')}" stroke-width="2"/>
  ${burbujas}
  ${pies(46,74,106,G('#2b8fb0'))}
  ${brazos(e,22,98,G('#2b8fb0'))}
  <ellipse cx="60" cy="78" rx="40" ry="27" fill="url(#mAkkiG${s})" stroke="${G('#2b8fb0')}" stroke-width="2"/>
  <ellipse cx="42" cy="64" rx="10" ry="4.2" fill="#fff" opacity=".5" transform="rotate(-16 42 64)"/>
  <g fill="${G('#8e3fc4')}" opacity=".3"><circle cx="30" cy="80" r="2.4"/><circle cx="90" cy="74" r="2.2"/><circle cx="84" cy="92" r="2.4"/></g>
  ${hojaLogo(86,52,40,G('#6EB80D'))}
  ${cara(60,78,e,{linea:'#0f3d52',pupila:'#0b2a3a',boca:'#33203f',pestanas:true})}
 </g>`;
}

const PERS={
 bifi:{n:'Bifi',sci:'Bifidobacterium',mas:['Es de las primeras bacterias que llegan al intestino de los bebés, sobre todo con la leche materna.','Fermenta la fibra y produce ácidos que ayudan a mantener tu intestino sano.'],t:'Tiene forma de Y. Se alimenta de la fibra de la cebolla, el ajo, los espárragos y el plátano.',dib:bifi},
 lacto:{n:'Lacto',sci:'Lactobacillus',mas:['Produce ácido láctico: gracias a bacterias como ella existen el yogur y el chucrut.','Vive en varias partes de tu cuerpo, también en el intestino delgado.'],t:'Tiene forma de bastón y le gusta andar en cadenita. Vive en el yogur, el kéfir y otros fermentados.',dib:lacto},
 akki:{n:'Akki',sci:'Akkermansia',mas:['Se alimenta de la mucosa que recubre tu intestino y así ayuda a que se renueve.','La descubrieron en 2004 y hoy es una de las bacterias más estudiadas.'],t:'Es ovalada y vive en la mucosa, la capa que protege tu intestino. Los berries y la granada se asocian con que haya más.',dib:akki}
};
let nsvg=0;
function svg(k,e,cls=''){
 const s='-'+(++nsvg),[r,sc,dy]=POST[e];
 return `<svg class="masc m-${e} ${cls}" viewBox="0 -14 120 136" aria-hidden="true">${defs(e,s)}${aura(e,s)}${sombra(e)}<g transform="translate(60 113) rotate(${r}) scale(1 ${sc}) translate(-60 ${-113+dy})">${PERS[k].dib(e,s)}</g>${brillos(e)}${zetas(e)}${nube(e)}</svg>`;
}

/* ===== Mensajes: cálidos, sin culpa ===== */
function mensaje(e,p,n){
 return {
  radiante:['¡Día completo!',`Cumpliste tu pauta de hoy y ${n} brilla de alegría.`],
  muyfeliz:['¡Salta de alegría!',`Llevas ${p}% de tu día. Completa tu pauta y ${n} brilla.`],
  feliz:['¡Vamos muy bien!',`Llevas ${p}% de tu día. Al 75%, ${n} salta de alegría.`],
  sonriente:['¡Ya sonríe!',`Llevas ${p}% de tu día. Al 50%, ${n} se pone feliz.`],
  tranquilo:p>0?['Buen comienzo',`Llevas ${p}% de tu día. Al 25%, ${n} sonríe.`]:['Aquí estoy contigo','Cuando tengas tu primera comida, márcala y partimos.'],
  sueno:['Le está dando sueño',`Con un registro, ${n} despierta. Te espera sin apuro.`],
  decaido:['Te echa un poquito de menos',`Con un registro, ${n} vuelve a sonreír.`],
  triste:['Se puso triste estos días',`Te espera con cariño. Basta un registro para que ${n} se alegre.`],
  nublado:['Le llegó una nubecita',`Cuando quieras partimos de nuevo. Un registro despeja su cielo.`]
 }[e];
}
const FRASES=['¡Hola! Aquí estoy contigo.','Paso a paso, sin apuro.','Cada registro cuenta.','Tu cuerpo te lo agradece.','Eres mucho más que un número.','¡Qué bueno verte por aquí!'];

/* ===== Cálculo del ánimo ===== */
const clave=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function diasSinRegistro(hist,hoyK){
 /* días desde el último día con algo registrado (ayer = 1). null si nunca registró antes de hoy */
 const ks=Object.keys(hist||{}).filter(k=>k<hoyK&&(hist[k]||0)>0).sort();
 if(!ks.length)return null;
 const [y,m,d]=ks[ks.length-1].split('-').map(Number),[a,b,c]=hoyK.split('-').map(Number);
 return Math.round((new Date(a,b-1,c)-new Date(y,m-1,d))/864e5);
}
function animo(p,hist,hoyK){
 if(p>0){let k='tranquilo';TRAMOS.forEach(([e,d])=>{if(p>=d)k=e});return k}
 const g=diasSinRegistro(hist,hoyK); /* g-1 = días completos sin registrar */
 if(g!=null&&g>=6)return 'nublado';
 if(g!=null&&g>=4)return 'triste';
 if(g!=null&&g>=3)return 'decaido';
 if(g!=null&&g>=2)return 'sueno';
 return new Date().getHours()>=15?'sueno':'tranquilo';
}

/* ===== Sonido propio, muy suave, solo si los sonidos están encendidos ===== */
let ac=null,sal=null,acRenovar=false,musicaViva=false;
/* iPhone puede dejar el audio en pausa o cortado ("interrupted"), o mudo al volver desde segundo plano: se reanuda en cualquier estado
   y, al volver a la app, se crea uno nuevo con el próximo toque (salvo mientras suena la música de elegir bacteria) */
function reanudar(c){if(c&&c.state!=='running'&&c.state!=='closed'){try{const r=c.resume();if(r&&r.catch)r.catch(()=>{})}catch(_){}}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&ac)acRenovar=true});
addEventListener('pagehide',()=>{if(ac)acRenovar=true});
const ajus=()=>{try{return window.NUT_SENT?window.NUT_SENT.ajustes():{son:false,vib:false,mov:true}}catch(_){return {son:false,vib:false,mov:true}}};
function nota(f,t,dur,vol,a){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);if(a)o.frequency.exponentialRampToValueAtTime(a,t+dur*.6);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(sal);o.start(t);o.stop(t+dur+.05)}
function sonido(k){
 if(!ajus().son)return;
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!ac){ac=new AC();sal=ac.createGain();sal.gain.value=.5;sal.connect(ac.destination)}
  reanudar(ac);const t=ac.currentTime+.02;
  if(k==='despierta'){nota(523.3,t,.22,.05,1046.5);nota(1318.5,t+.18,.35,.04);nota(1760,t+.3,.5,.03)}
  else if(k==='hola'){nota(880,t,.1,.04,1100);nota(1318.5,t+.11,.14,.035,1500)}
 }catch(_){}
}
/* El primer toque en cualquier parte de la app deja el sonido habilitado (regla de iPhone y Chrome) */
function desbloquearAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 if(ac&&(acRenovar||ac.state==='closed')&&!musicaViva){const v=ac;ac=null;sal=null;try{const r=v.close();if(r&&r.catch)r.catch(()=>{})}catch(_){}}
 acRenovar=false;if(!ac){ac=new AC();sal=ac.createGain();sal.gain.value=.5;sal.connect(ac.destination)}
 if(ac.state!=='running'){reanudar(ac);/* iPhone: un sonido mudo dentro del toque deja el audio habilitado */const b=ac.createBuffer(1,1,22050),s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start(0)}}catch(_){}}
/* no al tocar un campo de texto: en iPhone eso impedía que se abriera el teclado */
const campoTexto=e=>{const t=e&&e.target;return !!(t&&t.closest&&t.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=""],[contenteditable=true]'))};
['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>addEventListener(ev,e=>{if(!campoTexto(e))desbloquearAudio()},true));
/* usa la vibración de la app (Android: pulsos que se alcanzan a sentir; iPhone: toque leve de iOS 18+ y una onda donde tocó) */
const vibra=p=>{try{if(window.NUT_SENT&&window.NUT_SENT.vibrar){window.NUT_SENT.vibrar(p);return}if(ajus().vib&&navigator.vibrate)navigator.vibrate(p)}catch(_){}};
const quieto=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||ajus().mov===false;

/* ===== Estilos ===== */
const css=`
/* Mascota flotante: sobre todas las pantallas, arrastrable, sin desenfoque de fondo (liviano en iPhone) */
.mascFlota{position:fixed;z-index:14;width:78px;height:86px;left:0;top:0;transform:translate3d(var(--mx,0px),var(--my,0px),0);touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;cursor:grab}
.mascFlota[hidden]{display:none}
/* Brillo con color que contrasta con cada bacteria (y deja leer el texto de abajo): Bifi morada → brillo verde; Lacto verde y Akki celeste → brillo lila */
.mascFlota[data-masc-t=bifi] .mAura{background:radial-gradient(closest-side,rgba(126,224,168,.7),rgba(126,224,168,.32) 58%,rgba(126,224,168,0))}
.mascFlota[data-masc-t=lacto] .mAura,.mascFlota[data-masc-t=akki] .mAura{background:radial-gradient(closest-side,rgba(196,150,236,.72),rgba(214,180,242,.34) 58%,rgba(214,180,242,0))}
.mascFlota[data-masc-t=bifi][data-masc-e=radiante] .mAura{background:radial-gradient(closest-side,rgba(126,224,168,.9),rgba(126,224,168,.45) 55%,rgba(126,224,168,0))}
.mascFlota[data-masc-t=lacto][data-masc-e=radiante] .mAura,.mascFlota[data-masc-t=akki][data-masc-e=radiante] .mAura{background:radial-gradient(closest-side,rgba(186,132,232,.9),rgba(214,180,242,.48) 55%,rgba(214,180,242,0))}
.mascFlota.mSuelta{transition:transform .35s cubic-bezier(.2,.8,.3,1)}
/* Al bajar por la página se asoma desde el borde, para no tapar los contadores ni los botones */
.mascFlota.mAsoma{transform:translate3d(calc(var(--mx,0px) + var(--ax,0px)),var(--my,0px),0)}
.mascFlota.mAsoma .mAura{opacity:.3!important}
.mascFlota.mAsoma .mPunto{display:none}
.mascFlota.mArrastra{cursor:grabbing}
.mascFlota>button{width:100%;height:100%;display:grid;place-items:center;border-radius:28px;background:transparent;padding:0}
/* Brillo de fondo: el mismo en iPhone y Android (degradado simple, sin filtros ni desenfoque); más intenso mientras mejor está */
.mascFlota .mAura{position:absolute;left:-10px;right:-10px;top:-6px;bottom:-8px;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(126,224,168,.62),rgba(214,180,242,.42) 58%,rgba(214,180,242,0));opacity:.8;transition:opacity .4s}
.mascFlota[data-masc-e=radiante] .mAura{opacity:1;background:radial-gradient(closest-side,rgba(126,224,168,.85),rgba(214,180,242,.6) 55%,rgba(214,180,242,0))}
.mascFlota[data-masc-e=muyfeliz] .mAura{opacity:1}
.mascFlota[data-masc-e=feliz] .mAura{opacity:.88}
.mascFlota[data-masc-e=sonriente] .mAura{opacity:.72}
.mascFlota[data-masc-e=tranquilo] .mAura{opacity:.58}
.mascFlota[data-masc-e=sueno] .mAura{opacity:.55}
.mascFlota[data-masc-e=decaido] .mAura,.mascFlota[data-masc-e=triste] .mAura,.mascFlota[data-masc-e=nublado] .mAura{opacity:.5;background:radial-gradient(closest-side,rgba(190,200,196,.6),rgba(190,200,196,.3) 58%,rgba(190,200,196,0))}
.mascFlota>button:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.mascFlota svg{position:relative;width:76px;height:86px;overflow:visible}
.mascFlota .mPunto{position:absolute;top:2px;right:4px;width:14px;height:14px;border-radius:50%;background:var(--acc);border:2px solid var(--card);display:none}
.mascFlota.mTiene .mPunto{display:block}
.mascGlobo{position:fixed;z-index:14;left:0;top:0;width:min(272px,calc(100vw - 32px));background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;box-shadow:0 14px 30px -12px rgba(8,58,30,.45);padding:12px 40px 12px 14px;opacity:0;transform:translate3d(var(--gx,0px),calc(var(--gy,0px) + 8px),0);transition:opacity .22s,transform .22s;pointer-events:none}
.mascGlobo.on{opacity:1;transform:translate3d(var(--gx,0px),var(--gy,0px),0);pointer-events:auto}
.mascGlobo::after{content:"";position:absolute;bottom:-8px;width:16px;height:16px;background:var(--card);border-right:1px solid var(--line);border-bottom:1px solid var(--line);transform:rotate(45deg);left:var(--pico,230px)}
.mascGlobo small{display:block;font-size:12.5px;font-weight:700;color:var(--acc)}
.mascGlobo b{display:block;font:800 17px/1.2 Outfit,sans-serif;margin:2px 0 3px}
.mascGlobo p{margin:0;font-size:14.5px;line-height:1.35;color:var(--mut)}
.mascGlobo .mCierra{position:absolute;top:2px;right:2px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--mut);font-size:22px;line-height:1}
.mascGlobo .mascPrueba{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)}
.mascGlobo .mascPrueba span{font-size:11.5px;color:var(--mut);width:100%}
.mascGlobo .mascPrueba button{border:1px dashed var(--line);border-radius:999px;padding:0 10px;min-height:34px;font-size:12.5px;font-weight:600;color:var(--ink);background:var(--card)}
/* Vista en grande: se abre al tocarla */
.mascVista{position:fixed;inset:0;z-index:58;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,20,14,.55);opacity:0;transition:opacity .25s}
.mascVista[hidden]{display:none}
.mascVista.on{opacity:1}
.mascVista>div{position:relative;width:100%;max-width:560px;max-height:96vh;overflow:auto;background:linear-gradient(180deg,#f3e9fb 0,#e8f6ee 46%,var(--card) 70%);color:var(--ink);border-radius:30px 30px 0 0;padding:16px 18px calc(22px + env(safe-area-inset-bottom));text-align:center;transform:translateY(30px);transition:transform .35s cubic-bezier(.2,.8,.3,1)}
:root[data-theme=dark] .mascVista>div{background:linear-gradient(180deg,#2a1838 0,#16301f 46%,var(--card) 70%)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .mascVista>div{background:linear-gradient(180deg,#2a1838 0,#16301f 46%,var(--card) 70%)}}
.mascVista.on>div{transform:none}
.mascVista .mCierra{position:absolute;top:8px;right:8px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:26px;color:var(--mut);background:var(--card)}
.mascVista header{all:unset;display:block;padding:4px 40px 0}
.mascVista header small{display:block;font-size:13px;font-weight:700;color:var(--acc)}
.mascVista header h2{font:800 26px Outfit,sans-serif;margin:2px 0 0}
.mascVista header i{font-size:14px;color:var(--mut)}
.mvFig{position:relative;width:min(250px,64vw);aspect-ratio:120/136;margin:6px auto 0;touch-action:manipulation;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mvFig .mAura{position:absolute;inset:-6% -14% -4%;border-radius:50%;background:radial-gradient(closest-side,rgba(126,224,168,.75),rgba(214,180,242,.5) 58%,rgba(214,180,242,0))}
.mvFig[data-masc-t=lacto] .mAura,.mvFig[data-masc-t=akki] .mAura{background:radial-gradient(closest-side,rgba(196,150,236,.75),rgba(214,180,242,.4) 58%,rgba(214,180,242,0))}
.mvFig[data-masc-e=decaido] .mAura,.mvFig[data-masc-e=triste] .mAura,.mvFig[data-masc-e=nublado] .mAura{background:radial-gradient(closest-side,rgba(190,200,196,.6),rgba(190,200,196,.25) 58%,rgba(190,200,196,0))}
.mvFig svg{position:relative;width:100%;height:100%;overflow:visible}
.mvFig.entra{animation:mvEntra .5s cubic-bezier(.2,.8,.3,1)}
@keyframes mvEntra{from{transform:translate(var(--dx,0px),var(--dy,0px)) scale(.32)}to{transform:none}}
.mvCor{position:absolute;pointer-events:none;color:#e0569a;font-size:22px;animation:mvCor 1.1s ease-out forwards}
.mvCor.mvCorQ{font-size:26px}
@keyframes mvCor{from{transform:translate(0,0) scale(.6);opacity:0}20%{opacity:1}to{transform:translate(var(--cx),-90px) scale(1.15);opacity:0}}
.mvEstado{display:inline-block;margin-top:4px;padding:5px 14px;border-radius:999px;font-weight:800;font-size:14px;background:rgba(142,63,196,.12);color:var(--acc)}
.mvEstado+p{margin:6px 0 0;font-size:15px;color:var(--mut)}
.mvBarra{height:14px;border-radius:7px;background:var(--line);overflow:hidden;margin:14px 0 4px}
.mvBarra i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#8e3fc4,#6EB80D);transition:width .6s}
.mvFila{display:flex;justify-content:space-between;font-size:13.5px;color:var(--mut)}
.mvBarra{position:relative}.mvBarra s{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--card);opacity:.9}
.mvNiv{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:12px 0 0}
.mvNiv span{display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px 7px;border-radius:14px;border:2px solid transparent;opacity:.5}
.mvNiv span.ok{opacity:.8}
.mvNiv span.on{opacity:1;border-color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,var(--card))}
.mvNiv svg{width:42px;height:48px;overflow:visible}
.mvNiv b{font-size:11.5px;line-height:1.15;color:var(--ink);text-align:center}
.mvNiv small{font-size:11px;color:var(--mut);font-weight:600}
.mvNiv .masc,.mvNiv .masc *{animation:none!important}
.mvSem{display:flex;justify-content:space-between;gap:4px;margin:12px 0 0}
.mvSem span{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11.5px;color:var(--mut);font-weight:600}
.mvSem b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;color:#fff;background:var(--line)}
.mvDato{text-align:left;margin-top:14px;padding:12px 14px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
.mvDato small{font-size:12.5px;font-weight:700;color:var(--gt)}
.mvDato p{margin:3px 0 0;font-size:15px;line-height:1.35}
.mvAcc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:14px}
.mvAcc button{min-height:48px;border-radius:16px;border:1px solid var(--line);background:var(--card);font-weight:700;font-size:14px;color:var(--ink)}
.mvAcc button.pri{background:var(--acc);border-color:var(--acc);color:#fff}
.mascVista .mascPrueba{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)}
.mascVista .mascPrueba span{font-size:11.5px;color:var(--mut);width:100%}
.mascVista .mascPrueba button{border:1px dashed var(--line);border-radius:999px;padding:0 12px;min-height:36px;font-size:12.5px;font-weight:600;color:var(--ink);background:var(--card)}
.mascVista:not(.mVivo) .masc,.mascVista:not(.mVivo) .masc *{animation-play-state:paused!important}
/* quieta cuando no pasa nada: las animaciones solo corren unos segundos tras un cambio o un toque */
.mascFlota:not(.mVivo) .masc,.mascFlota:not(.mVivo) .masc *{animation-play-state:paused!important}
.mascHoja{position:fixed;inset:0;z-index:60;background:rgba(10,20,14,.55);display:flex;align-items:flex-end;justify-content:center}
.mascHoja[hidden]{display:none}
.mascHoja>div{background:var(--card);color:var(--ink);width:100%;max-width:560px;max-height:94vh;overflow:auto;border-radius:26px 26px 0 0;padding:20px 16px calc(22px + env(safe-area-inset-bottom))}
.mascBienv>div{text-align:center;position:relative;animation:mHojaSube .45s cubic-bezier(.2,.8,.3,1)}
.mascToca{position:absolute;left:12px;top:10px;transform-origin:left center;z-index:2;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:7px 14px;border-radius:999px;background:var(--acc);color:#fff;font:700 13px Outfit,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18);animation:mascLate 1.6s ease-in-out infinite}
.mascToca[hidden]{display:none}
.mascToca svg{width:15px;height:15px}
@keyframes mascLate{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
.mascMus{position:absolute;top:10px;right:10px;min-width:44px;height:40px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--acc);display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700}
.mascMus[aria-pressed=false]{color:var(--mut)}
.mascBienv h2{margin-top:30px!important}
.mascInicio{padding:8px 0 4px}
.mascTour{position:fixed;inset:0;z-index:62;background:rgba(10,20,14,.62);overflow:hidden;font-family:inherit}
.mtSo{position:absolute;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.16)}
.mtSo button{min-height:34px;padding:0 14px;border-radius:999px;font-weight:700;font-size:13px;color:#fff}
.mtSo button[aria-selected=true]{background:#fff;color:var(--acc)}
.mtFig{position:absolute;width:96px;height:108px;left:calc(50% - 48px);top:calc(50% - 190px);transition:left .7s cubic-bezier(.3,1.3,.5,1),top .7s cubic-bezier(.3,1.3,.5,1);filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))}
.mtFig svg{width:100%;height:100%;overflow:visible}
.mascTour[data-a=abajoDer] .mtFig{left:calc(100% - 118px);top:calc(100% - 205px)}
.mascTour[data-a=abajoCen] .mtFig{left:calc(50% - 48px);top:calc(100% - 210px)}
.mascTour[data-a=arribaDer] .mtFig{left:calc(100% - 118px);top:calc(64px + env(safe-area-inset-top))}
.mascTour[data-a=medio] .mtFig{left:14px;top:calc(50% - 150px)}
.mtFlecha{position:absolute;display:none;width:44px;height:44px;color:#ffd84d;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4))}
.mtFlecha svg{width:100%;height:100%}
.mascTour[data-f=abajoDer] .mtFlecha{display:block;right:22px;bottom:calc(10px + env(safe-area-inset-bottom));animation:mtBota 1s ease-in-out infinite}
.mascTour[data-f=abajoCen] .mtFlecha{display:block;left:calc(50% - 22px);bottom:calc(10px + env(safe-area-inset-bottom));animation:mtBota 1s ease-in-out infinite}
.mascTour[data-f=arribaDer] .mtFlecha{display:block;right:16px;top:calc(8px + env(safe-area-inset-top));transform:rotate(180deg);animation:mtBotaA 1s ease-in-out infinite}
@keyframes mtBota{0%,100%{transform:translateY(0)}50%{transform:translateY(8px)}}
@keyframes mtBotaA{0%,100%{transform:rotate(180deg) translateY(0)}50%{transform:rotate(180deg) translateY(8px)}}
.mtBur{position:absolute;left:12px;right:12px;margin:0 auto;max-width:400px;top:calc(50% - 70px);background:var(--card);color:var(--ink);border-radius:22px;padding:14px 14px 12px;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.mascTour[data-a=abajoDer] .mtBur,.mascTour[data-a=abajoCen] .mtBur{top:calc(90px + env(safe-area-inset-top))}
.mascTour[data-a=arribaDer] .mtBur{top:calc(190px + env(safe-area-inset-top))}
.mtBur.mEntra{animation:mHojaSube .35s ease-out}
.mtBur small{font-size:12px;font-weight:700;color:var(--acc)}
.mtBur b{display:block;font:800 19px/1.2 Outfit,sans-serif;margin:3px 0 4px}
.mtBur p{margin:0;font-size:15px;line-height:1.4;color:var(--mut)}
.mtBur p b{display:inline;font:inherit;font-weight:800;color:var(--ink);margin:0}
.mtMock:empty{display:none}
.mtMock{margin-top:10px;display:flex;justify-content:center}
.mtFila{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;max-width:290px;padding:11px 14px;border-radius:12px;background:color-mix(in srgb,var(--line) 35%,var(--card));font-size:15px;color:var(--ink)}
.mtFila.on{outline:3px solid #ffd84d;outline-offset:2px}
.mtFila svg{width:22px;height:22px;flex:none}
.mtBoton{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:color-mix(in srgb,var(--line) 35%,var(--card));color:#0a84ff;outline:3px solid #ffd84d;outline-offset:2px}
.mtBoton svg{width:26px;height:26px}
.mtTexto{font-weight:700;font-size:16px;color:#0a84ff;padding:8px 16px;border-radius:10px;outline:3px solid #ffd84d;outline-offset:2px}
.mtPuntos{display:flex;justify-content:center;gap:6px;margin:12px 0 10px}
.mtPuntos i{width:7px;height:7px;border-radius:50%;background:var(--line)}
.mtPuntos i.on{background:var(--acc);width:18px;border-radius:4px}
.mtAcc{display:flex;gap:8px}
.mtAtras{flex:none;min-height:50px;padding:0 16px;border-radius:16px;border:1px solid var(--line);font-weight:700;color:var(--ink)}
.mtAtras:disabled{opacity:.4}
.mtSig{flex:1;min-height:50px;border-radius:16px;background:var(--acc);color:#fff;font:800 16px Outfit,sans-serif}
.mtInst{width:100%;margin-top:8px;min-height:46px;border-radius:14px;border:2px solid var(--acc);color:var(--acc);font-weight:800}
.mQuieto .mtFig,.mascTour.mQuieto *{transition:none!important;animation:none!important}
.mascInicio[hidden],.mascPaso[hidden]{display:none}
.mascTrio{display:flex;justify-content:center;gap:4px;margin:34px 0 -6px}
.mascTrio svg{width:92px;height:104px}
.mascTrio svg:nth-child(2){transform:translateY(-10px)}
.mascInicio .mascOk{margin-top:18px}
.mascPaso.mEntra{animation:mHojaSube .4s cubic-bezier(.2,.8,.3,1)}
.mascMus svg{width:18px;height:18px}
.mascBienv h2{font:800 24px Outfit,sans-serif;margin:6px 0 4px}
.mascBienv p{margin:0 auto;max-width:420px;font-size:15px;line-height:1.4;color:var(--mut)}
.mascElegir{display:grid;gap:8px;margin:14px 0 14px;text-align:left}
.mascElegir button{border:2px solid var(--line);border-radius:20px;padding:6px 12px 6px 6px;display:flex;align-items:center;gap:10px;color:var(--ink);background:var(--card);min-height:44px;text-align:left;transition:border-color .2s,background .2s,transform .2s}
.mascElegir button b{font:800 18px Outfit,sans-serif}.mascElegir button i{font-size:13px;color:var(--acc)}
.mascElegir button svg{flex:none;width:70px;height:80px;overflow:visible}
.mascElegir button small{display:block;font-size:13.5px;line-height:1.3;color:var(--mut);margin-top:2px}
.mascElegir button[aria-checked=true]{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,var(--card));transform:scale(1.02)}
.mascOk{width:100%;min-height:52px;border-radius:16px;background:var(--acc);color:#fff;font:800 17px Outfit,sans-serif}
.mascOk:disabled{opacity:.45}
.mascNota{font-size:13px!important;margin-top:10px!important}
.mascTab{width:100%;border-collapse:collapse;margin-top:8px;table-layout:fixed}
.mascTab th{font-size:10.5px;font-weight:700;color:var(--mut);padding:2px 0 4px;line-height:1.1}
.mascTab td{text-align:center;padding:2px 0}
.mascTab td svg{width:100%;max-width:64px;height:auto;overflow:visible}
.mascTab th[scope=row]{text-align:left;font-size:12px;color:var(--ink);width:44px}
/* Animaciones */
.masc .mCuerpo,.masc .mRamas,.masc .mCadena,.masc .mMoco,.masc .mCopa,.masc .mHojas,.masc .mBrote,.masc .mCilios,.masc .mBrazo,.masc .mOjos,.masc .mHalo,.masc .mBrillo,.masc .mZ text,.masc .mLagrima,.masc .mGota,.masc .mNube{transform-box:fill-box}
.masc .mCuerpo{transform-origin:50% 100%;animation:mResp 3.2s ease-in-out infinite}
.masc .mOjos{transform-origin:50% 50%;animation:mParp 4.6s infinite}
.m-radiante .mCuerpo{animation:mSalto 1.5s cubic-bezier(.3,.7,.4,1) infinite}
.m-muyfeliz .mCuerpo{animation:mBrinco 1.1s cubic-bezier(.3,.7,.4,1) infinite}
.m-feliz .mCuerpo{animation:mVaiven 2.4s ease-in-out infinite}
.m-sonriente .mCuerpo{animation:mVaivenS 3.2s ease-in-out infinite}
.m-tranquilo .mCuerpo{animation:mResp 3.8s ease-in-out infinite}
.m-sueno .mCuerpo{animation:mResp 4.4s ease-in-out infinite}
.m-decaido .mCuerpo{animation:mResp 5.6s ease-in-out infinite}
.m-triste .mCuerpo{animation:mSollozo 3.6s ease-in-out infinite}
.m-nublado .mCuerpo{animation:mSollozo 4.6s ease-in-out infinite}
.masc .mHalo{transform-origin:50% 50%;animation:mHalo 2.6s ease-in-out infinite}
.masc .mBrillo{transform-origin:50% 50%;animation:mBri 1.8s ease-in-out infinite}
.masc .mZ text{animation:mZz 2.7s ease-in-out infinite;opacity:0}
.masc .mLagrima{animation:mLag 2.6s ease-in infinite}
.masc .mGota{animation:mLluvia 1.3s linear infinite;opacity:0}
.masc .mNube{transform-origin:50% 50%;animation:mNube 4s ease-in-out infinite}
.masc .mCopa,.masc .mHojas{transform-origin:50% 100%}.masc .mBrote{transform-origin:0% 100%}
.masc .mRamas{transform-origin:50% 100%}.m-feliz .mRamas,.m-radiante .mRamas,.m-muyfeliz .mRamas{animation:mHoja 1.8s ease-in-out infinite}.m-sonriente .mRamas{animation:mHoja 3.2s ease-in-out infinite}
.masc .mMoco{transform-origin:50% 50%;animation:mHalo 3.4s ease-in-out infinite}
.m-feliz .mHojas,.m-radiante .mHojas,.m-muyfeliz .mHojas,.m-feliz .mBrote,.m-radiante .mBrote,.m-muyfeliz .mBrote,.m-feliz .mCopa{animation:mHoja 2.2s ease-in-out infinite}
.m-feliz .mCilios,.m-radiante .mCilios,.m-muyfeliz .mCilios,.m-sonriente .mCilios,.m-tranquilo .mCilios{animation:mCil 1.6s ease-in-out infinite}
.m-muyfeliz .mBrazo.izq{transform-origin:100% 100%;animation:mManoI .45s ease-in-out infinite alternate}
.m-radiante .mBrazo.izq{transform-origin:100% 100%;animation:mManoI .7s ease-in-out infinite alternate}
.m-radiante .mBrazo.der{transform-origin:0% 100%;animation:mManoD .7s ease-in-out infinite alternate}
.masc.mDespierta .mCuerpo{animation:mDesp .9s cubic-bezier(.3,.7,.4,1) 1!important}
.masc.mToque .mCuerpo{animation:mToq .55s ease-in-out 1!important}
.masc.mSube .mCuerpo{animation:mSub .6s ease-out 1!important}
@keyframes mResp{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,1.035)}}
@keyframes mSollozo{0%,100%{transform:scale(1,1)}40%{transform:scale(1.01,1.02)}46%{transform:scale(1.02,.985)}52%{transform:scale(1.01,1.02)}}
@keyframes mParp{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.12)}}
@keyframes mSalto{0%,100%{transform:translateY(0) scale(1,1)}12%{transform:translateY(0) scale(1.06,.93)}40%{transform:translateY(-9px) scale(.97,1.04)}70%{transform:translateY(0) scale(1.03,.97)}}
@keyframes mVaiven{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes mVaivenS{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}
@keyframes mBrinco{0%,100%{transform:translateY(0) scale(1,1)}15%{transform:translateY(0) scale(1.04,.95)}45%{transform:translateY(-5px) scale(.98,1.03)}75%{transform:translateY(0) scale(1.02,.98)}}
@keyframes mHalo{0%,100%{transform:scale(.94);opacity:.8}50%{transform:scale(1.04);opacity:1}}
@keyframes mBri{0%,100%{transform:scale(.4) rotate(0);opacity:.2}50%{transform:scale(1.1) rotate(45deg);opacity:1}}
@keyframes mZz{0%{transform:translate(0,4px);opacity:0}30%{opacity:.95}100%{transform:translate(7px,-12px);opacity:0}}
@keyframes mLag{0%{transform:translateY(0);opacity:0}15%{opacity:1}75%{transform:translateY(9px);opacity:1}100%{transform:translateY(12px);opacity:0}}
@keyframes mLluvia{0%{transform:translateY(0);opacity:0}20%{opacity:.9}100%{transform:translateY(14px);opacity:0}}
@keyframes mNube{0%,100%{transform:translateX(-2px)}50%{transform:translateX(2px)}}
@keyframes mHoja{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes mCil{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes mManoI{from{transform:rotate(0)}to{transform:rotate(14deg)}}
@keyframes mManoD{from{transform:rotate(0)}to{transform:rotate(-14deg)}}
@keyframes mDesp{0%{transform:scale(1.08,.86)}35%{transform:translateY(-16px) scale(.94,1.08)}60%{transform:translateY(0) scale(1.06,.94)}80%{transform:translateY(-4px)}100%{transform:none}}
@keyframes mToq{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg) scale(1.04)}60%{transform:rotate(7deg)}}
@keyframes mSub{0%{transform:scale(1)}40%{transform:translateY(-6px) scale(1.05)}100%{transform:none}}
@keyframes mHojaSube{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.mQuieto .masc *,.mQuieto .masc,.mQuieto.mascBienv>div{animation:none!important}
@media (prefers-reduced-motion:reduce){.masc *,.masc,.mascBienv>div{animation:none!important}}
`;

/* ===== Elección de la paciente (una sola vez) ===== */
/* En la vista de prueba cada perfil ficticio guarda la suya; con cuenta, viene de su ficha en la nube */
const perfilLocal=()=>{if(!DEMO())return 'me';try{return localStorage.getItem('nut-perfil')||'a'}catch(_){return 'a'}};
const CLAVE=()=>perfilLocal()+':nut-mascota';
function elegida(){
 const n=window.NUT_PERFIL&&window.NUT_PERFIL.mascota;if(PERS[n])return n;
 /* si la nube respondió que aún no tiene personaje (cuenta nueva o reiniciada por Constanza), se elige de nuevo aunque el teléfono recuerde uno */
 if(!DEMO()&&window.NUT_PERFIL&&window.NUT_PERFIL.mascotaLeida)return null;
 try{const g=JSON.parse(localStorage.getItem(CLAVE())||'null');if(PERS[g])return g}catch(_){}
 return null;
}
function guardarEleccion(k){
 try{localStorage.setItem(CLAVE(),JSON.stringify(k))}catch(_){}
 if(window.NUT_PERFIL)window.NUT_PERFIL.mascota=k;
 if(window.NUT_GUARDAR)window.NUT_GUARDAR('nut-mascota',k); /* auth.js la guarda en su ficha (elegir_mascota) */
}

/* ===== Estado y pintado ===== */
let tipo=null; /* se lee al pintar, cuando ya se sabe si hay cuenta */
let ultimo={p:0,hist:{},hoy:clave(new Date())},prev=null,flota=null,globo=null,hacerCarino=null;
const POS_K='nut-masc-pos'; /* dónde la dejó la paciente (en este teléfono) */
const VISTO_K=()=>perfilLocal()+':nut-masc-visto'; /* último mensaje del día que ya vio */

/* La caja donde puede andar: dentro de la columna de la app, sin tapar el menú de abajo */
function caja(){
 const nav=document.querySelector('nav'),nr=nav?nav.getBoundingClientRect():null,W=innerWidth,H=innerHeight;
 const izq=nr&&nr.width?Math.max(4,nr.left-4):6,der=nr&&nr.width?Math.min(W-4,nr.right+4):W-6;
 const abajo=(nr&&nr.height?nr.top:H-90)-10,arriba=Math.max(12,(window.visualViewport?0:0)+12);
 return {izq,der,arriba,abajo};
}
function leerPos(){try{const p=JSON.parse(localStorage.getItem(POS_K)||'null');if(p&&(p.l==='i'||p.l==='d')&&typeof p.b==='number')return p}catch(_){}return {l:'d',b:8}}
function ubicar(suave){
 if(!flota)return;
 const c=caja(),p=leerPos(),w=78,h=86;
 const x=p.l==='i'?c.izq+2:c.der-w-2,y=Math.max(c.arriba,Math.min(c.abajo-h,c.abajo-h-p.b));
 flota.classList.toggle('mSuelta',!!suave);
 flota.style.setProperty('--mx',x+'px');flota.style.setProperty('--my',y+'px');
 flota.dataset.mascX=x;flota.dataset.mascY=y;flota.dataset.mascL=p.l;
 if(flota.classList.contains('mAsoma'))asomar(true);
 ubicarGlobo();
}
/* Asomarse: al bajar por la página queda solo su carita en el borde (32 px), para no tapar contadores ni botones.
   Vuelve entera al tocarla, al volver arriba de la página o cuando habla. */
let asomaRef=0;
function asomar(si){
 if(!flota||flota.hidden)return;
 if(si){
  if(globo&&globo.classList.contains('on'))return;
  const x=+flota.dataset.mascX,ver=32,ax=flota.dataset.mascL==='i'?ver-(x+78):(innerWidth-ver)-x;
  flota.style.setProperty('--ax',ax+'px');
 }else asomaRef=scrollY;
 if(si===flota.classList.contains('mAsoma'))return;
 flota.classList.add('mSuelta');flota.classList.toggle('mAsoma',si);
 const fig=flota.querySelector('#mascFig');if(fig){if(si)fig.setAttribute('aria-label','Mostrar la mascota');else fig.removeAttribute('aria-label')}
}
function alBajar(){
 if(!flota||flota.hidden||flota.classList.contains('mArrastra'))return;
 if(scrollY<=40){asomar(false);return}
 if(!flota.classList.contains('mAsoma')&&Math.abs(scrollY-asomaRef)>24)asomar(true);
}
function ubicarGlobo(){
 if(!globo||!flota)return;
 const x=+flota.dataset.mascX,y=+flota.dataset.mascY,gw=globo.offsetWidth||272,gh=globo.offsetHeight||110,W=innerWidth;
 const gx=Math.max(12,Math.min(W-gw-12,x+39<W/2?x:x+78-gw));
 let gy=y-gh-12;const abajo=gy<12;if(abajo)gy=y+86+12;
 globo.style.setProperty('--gx',gx+'px');globo.style.setProperty('--gy',gy+'px');
 globo.style.setProperty('--pico',Math.max(14,Math.min(gw-30,x+39-gx-8))+'px');
 globo.classList.toggle('mAbajo',abajo);
}
/* Vida: anima unos segundos y vuelve a quedar quieta (ahorra batería) */
function avivar(ms=7000){if(!flota)return;flota.classList.add('mVivo');clearTimeout(avivar.t);avivar.t=setTimeout(()=>{if(!globo||!globo.classList.contains('on'))flota.classList.remove('mVivo')},ms)}
function animar(cl){const s=flota&&flota.querySelector('svg');if(!s||quieto())return;s.classList.remove('mToque','mSube','mDespierta');void s.getBoundingClientRect();s.classList.add(cl);avivar()}

function montar(){
 if(flota&&document.body.contains(flota))return flota;
 if(!document.getElementById('mascCss')){const s=document.createElement('style');s.id='mascCss';s.textContent=css;document.head.appendChild(s)}
 flota=document.createElement('div');flota.className='mascFlota';flota.id='mascFlota';flota.hidden=true;
 flota.innerHTML='<span class="mAura" aria-hidden="true"></span><button type="button" id="mascFig"></button><span class="mPunto" aria-hidden="true"></span>';
 globo=document.createElement('div');globo.className='mascGlobo';globo.id='mascGlobo';globo.setAttribute('role','status');globo.setAttribute('aria-live','polite');
 flota.dataset.sxAjustes='1';globo.dataset.sxAjustes='1'; /* sus toques tienen su propio sonido */
 document.body.append(flota,globo);
 /* arrastrar o tocar */
 let ini=null,mov=false,estabaAsomada=false;
 flota.addEventListener('pointerdown',e=>{if(e.button)return;estabaAsomada=flota.classList.contains('mAsoma');ini={x:e.clientX,y:e.clientY,mx:+flota.dataset.mascX+(estabaAsomada?parseFloat(flota.style.getPropertyValue('--ax'))||0:0),my:+flota.dataset.mascY};mov=false;try{flota.setPointerCapture(e.pointerId)}catch(_){}});
 flota.addEventListener('pointermove',e=>{if(!ini)return;const dx=e.clientX-ini.x,dy=e.clientY-ini.y;
  if(!mov&&Math.hypot(dx,dy)<8)return;
  if(!mov){mov=true;flota.classList.remove('mSuelta','mAsoma');flota.classList.add('mArrastra');cerrarGlobo(true)}
  flota.style.setProperty('--mx',(ini.mx+dx)+'px');flota.style.setProperty('--my',(ini.my+dy)+'px');flota.dataset.mascX=ini.mx+dx;flota.dataset.mascY=ini.my+dy});
 const soltar=e=>{if(!ini)return;const fue=mov;ini=null;flota.classList.remove('mArrastra');
  if(fue){const c=caja(),x=+flota.dataset.mascX,y=+flota.dataset.mascY,l=x+39<(c.izq+c.der)/2?'i':'d',b=Math.max(0,c.abajo-86-Math.max(c.arriba,Math.min(c.abajo-86,y)));
   try{localStorage.setItem(POS_K,JSON.stringify({l,b}))}catch(_){}asomaRef=scrollY;ubicar(true);vibra(6)}};
 flota.addEventListener('pointerup',soltar);flota.addEventListener('pointercancel',soltar);
 flota.addEventListener('click',e=>{if(mov){e.preventDefault();e.stopPropagation();mov=false;return}
  if(estabaAsomada){e.preventDefault();e.stopPropagation();estabaAsomada=false;asomar(false);vibra(4);return}
  cerrarGlobo(true);abrirVista()},true);
 globo.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('mCierra')){cerrarGlobo();return}
  if(b.dataset.mp==='animos'){cerrarGlobo();abrirTabla()}
  else if(b.dataset.mp==='elegir'){cerrarGlobo();try{localStorage.removeItem(CLAVE())}catch(_){}tipo=null;flota.hidden=true;bienvenida()}});
 addEventListener('resize',()=>ubicar(false));
 addEventListener('scroll',alBajar,{passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')cerrarGlobo()});
 return flota;
}
/* La mascota habla: abre su globo de texto hasta que la paciente lo cierra */
function decir(t,d){
 if(!montar()||!tipo)return;
 const P=PERS[tipo];
 globo.innerHTML=`<small>${P.n} (${P.sci})</small><b></b><p></p><button type="button" class="mCierra" aria-label="Cerrar mensaje">×</button>`;
 globo.querySelector('b').textContent=t;globo.querySelector('p').textContent=d;
 asomar(false);
 flota.classList.remove('mTiene');flota.classList.add('mHabla');globo.classList.add('on');ubicarGlobo();avivar(9000);
}
function cerrarGlobo(silencio){if(!globo||!globo.classList.contains('on'))return;globo.classList.remove('on');flota.classList.remove('mHabla');if(!silencio)vibra(4);avivar(1500)}

function pintar(){
 if(!montar())return;
 if(!tipo)tipo=elegida();
 if(!tipo){flota.hidden=true;cerrarGlobo(true);bienvenida();return}
 const nuevo=flota.hidden;flota.hidden=false;if(nuevo)ubicar(false);
 const e=animo(ultimo.p,ultimo.hist,ultimo.hoy),P=PERS[tipo];
 flota.classList.toggle('mQuieto',ajus().mov===false);
 const fig=document.getElementById('mascFig'),k=tipo+':'+e;
 if(fig.dataset.mascK!==k){fig.innerHTML=svg(tipo,e);fig.dataset.mascK=k} /* no se redibuja si nada cambió */
 flota.dataset.mascE=e;flota.dataset.mascT=tipo;
 fig.setAttribute('aria-label',`${P.n} te acompaña. Ánimo: ${EST_N[e].toLowerCase()}. Tócala para abrirla en grande; arrástrala para moverla.`);
 if(vistaAbierta())pintarVista();
}

/* ===== Vista en grande: la paciente toca su bacteria y puede jugar con ella ===== */
let vista=null,datoI=0;
const vistaAbierta=()=>!!(vista&&vista.classList.contains('on'));
function razon(e,p){
 const g=diasSinRegistro(ultimo.hist,ultimo.hoy),sin=g!=null?g-1:0;
 const sig=TRAMOS.find(([,d])=>d>p),falta=sig?` Al ${sig[1]}% se pone ${EST_N[sig[0]].toLowerCase()}.`:'';
 return {radiante:'Completaste tu pauta de hoy.',muyfeliz:`Llevas ${p}% de tu día registrado.`+falta,feliz:`Llevas ${p}% de tu día registrado.`+falta,sonriente:`Llevas ${p}% de tu día registrado.`+falta,
  tranquilo:p>0?`Llevas ${p}% de tu día.`+falta:'El día recién empieza.',
  sueno:g===2?'Ayer no hubo registros.':'Hoy todavía no hay registros.',
  decaido:`${sin} días sin registros.`,triste:`${sin} días sin registros.`,nublado:`${sin} días sin registros.`}[e];
}
function vivoVista(ms=6000){if(!vista)return;vista.classList.add('mVivo');clearTimeout(vivoVista.t);vivoVista.t=setTimeout(()=>vista&&vista.classList.remove('mVivo'),ms)}
function pintarVista(){
 if(!vista||!tipo)return;
 const P=PERS[tipo],e=animo(ultimo.p,ultimo.hist,ultimo.hoy),p=Math.min(100,ultimo.p);
 const fig=vista.querySelector('.mvFig'),k=tipo+':'+e;
 fig.dataset.mascE=e;fig.dataset.mascT=tipo;if(fig.dataset.mascK!==k){fig.querySelector('.mvSvg').innerHTML=svg(tipo,e);fig.dataset.mascK=k}
 vista.querySelector('header small').textContent='Te acompaña';
 vista.querySelector('header h2').textContent=P.n;vista.querySelector('header i').textContent=P.sci;
 vista.querySelector('.mvEstado').textContent=EST_N[e];vista.querySelector('.mvRazon').textContent=razon(e,ultimo.p);
 vista.querySelector('.mvBarra i').style.width=p+'%';vista.querySelector('.mvPct').textContent=p+'%';
 /* escalera: los 5 ánimos del día con el % desde el que aparecen; se marca el de ahora */
 const nk=tipo+':'+e+':'+p,nv=vista.querySelector('.mvNiv');
 if(nv.dataset.k!==nk){nv.dataset.k=nk;nv.innerHTML=TRAMOS.map(([x,d])=>`<span role="listitem" class="${x===e?'on':p>=d?'ok':''}"${x===e?' aria-current="true"':''}>${svg(tipo,x)}<b>${EST_N[x]}</b><small>${d===1?'Desde 1%':d+'%'}</small></span>`).join('')}
 /* últimos 7 días */
 const L=['D','L','M','M','J','V','S'],h=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k2=clave(d),v=Math.round(i===0?ultimo.p:(ultimo.hist[k2]||0));h.push(`<span>${i===0?'Hoy':L[d.getDay()]}<b style="background:${v>=80?'#0f6b3e':v>=50?'#17a673':v>0?'#d9b22b':'var(--line)'}">${v>=100?'✓':v>0?v:''}</b></span>`)}
 vista.querySelector('.mvSem').innerHTML=h.join('');
 const propios=[P.t].concat(P.mas||[]),datos=window.NUT_TIPS?window.NUT_TIPS.lista(propios):propios; /* NutriTips (tips.js): el de hoy primero */
 vista.querySelector('.mvDato small').textContent=window.NUT_TIPS?'NutriTip':'Dato real';vista.querySelector('.mvDato p').textContent=datos[datoI%datos.length];
 const mp=vista.querySelector('.mascPrueba');if(mp&&window.NUT_TIPS&&!mp.querySelector('[data-mp="tips"]'))mp.insertAdjacentHTML('beforeend','<button type="button" data-mp="tips">Ver todos los NutriTips</button>');
}
function corazones(fig,n=4){
 /* los corazones salen siempre (antes no salían si el teléfono tenía «quitar animaciones», común en Android); sin movimiento, aparecen quietos un momento */
 const q=quieto();
 for(let i=0;i<n;i++){const c=document.createElement('span');c.className='mvCor';c.textContent='♥';
  c.style.left=(35+Math.random()*30)+'%';c.style.top=(25+Math.random()*20)+'%';c.style.setProperty('--cx',(Math.random()*60-30)+'px');c.style.animationDelay=(i*.08)+'s';
  c.style.color=['#e0569a','#8e3fc4','#6EB80D'][i%3];if(q){c.classList.add('mvCorQ');c.style.top=(18+i*9)+'%'}fig.appendChild(c);setTimeout(()=>c.remove(),q?900:1300)}
}
function risa(){
 if(!ajus().son)return;
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!ac){ac=new AC();sal=ac.createGain();sal.gain.value=.5;sal.connect(ac.destination)}reanudar(ac);
  const t=ac.currentTime+.02;[0,.09,.18,.27].forEach((d,i)=>nota(1046.5*Math.pow(1.122,i),t+d,.11,.035,1200*Math.pow(1.122,i)))}catch(_){}
}
function abrirVista(){
 if(!tipo)return;
 if(!vista){
  vista=document.createElement('div');vista.className='mascVista';vista.id='mascVista';vista.dataset.sxAjustes='1';
  vista.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="mvT"><button type="button" class="mCierra" aria-label="Cerrar y dejarla flotando">×</button>
  <header><small></small><h2 id="mvT"></h2><i></i></header>
  <div class="mvFig" role="button" tabindex="0" aria-label="Hazle cariño"><span class="mAura" aria-hidden="true"></span><span class="mvSvg"></span></div>
  <span class="mvEstado"></span><p class="mvRazon"></p>
  <div class="mvBarra" aria-hidden="true"><i></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div><div class="mvFila"><span>Energía de hoy: tus comidas, tu agua y tus suplementos</span><b class="mvPct"></b></div>
  <div class="mvNiv" role="list" aria-label="Cómo cambia según lo que registras hoy"></div>
  <div class="mvSem" aria-label="Tus últimos 7 días"></div>
  <div class="mvDato"><small>Dato real</small><p></p></div>
  <div class="mvAcc"><button type="button" data-mv="carino">Hacerle cariño</button><button type="button" data-mv="dato">Otro dato</button><button type="button" data-mv="inicio">Guardarme en tu inicio</button><button type="button" class="pri" data-mv="registrar">Registrar</button></div>
  ${DEMO()?'<div class="mascPrueba"><span>Solo en la vista de prueba:</span><button type="button" data-mp="animos">Ver todos los ánimos</button><button type="button" data-mp="elegir">Elegir otra vez</button></div>':''}</div>`;
  document.body.appendChild(vista);
  const fig=vista.querySelector('.mvFig');
  const carino=()=>{const s=fig.querySelector('svg');if(s&&!quieto()){s.classList.remove('mToque','mSube','mDespierta');void s.getBoundingClientRect();s.classList.add(Math.random()<.5?'mToque':'mDespierta')}
   corazones(fig);risa();vibra([8,40,8]);vivoVista()};
  hacerCarino=carino;
  fig.addEventListener('click',carino);fig.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();carino()}});
  vista.addEventListener('click',e=>{
   if(e.target===vista||e.target.closest('.mCierra')){cerrarVista();return}
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.mv==='carino')carino();
   else if(b.dataset.mv==='inicio'){cerrarVista();setTimeout(()=>guiaInicio(),280)}
   else if(b.dataset.mv==='dato'){datoI++;pintarVista();sonido('hola');vivoVista(3000)}
   else if(b.dataset.mv==='registrar'){cerrarVista();const n=document.querySelector('nav button[data-v="hoy"]');if(n)n.click();setTimeout(()=>{const c=document.getElementById('comidas');if(c&&c.scrollIntoView)c.scrollIntoView({behavior:quieto()?'auto':'smooth',block:'start'})},120)}
   else if(b.dataset.mp==='animos'){cerrarVista();abrirTabla()}
   else if(b.dataset.mp==='elegir'){cerrarVista();try{localStorage.removeItem(CLAVE())}catch(_){}tipo=null;flota.hidden=true;bienvenida()}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vistaAbierta())cerrarVista()});
 }
 datoI=0;pintarVista();
 vista.hidden=false;void vista.offsetWidth;vista.classList.add('on');
 /* crece desde donde flotaba */
 const fig=vista.querySelector('.mvFig'),r=fig.getBoundingClientRect(),fx=+flota.dataset.mascX+39,fy=+flota.dataset.mascY+43;
 fig.style.setProperty('--dx',(fx-(r.left+r.width/2))+'px');fig.style.setProperty('--dy',(fy-(r.top+r.height/2))+'px');
 fig.classList.remove('entra');void fig.offsetWidth;if(!quieto())fig.classList.add('entra');
 flota.style.visibility='hidden';sonido('hola');vibra(8);vivoVista(4000);
 setTimeout(()=>{const s=fig.querySelector('svg');if(s&&!quieto())s.classList.add('mSube')},450);
}
function cerrarVista(){
 if(!vistaAbierta())return;vista.classList.remove('on');flota.style.visibility='';
 setTimeout(()=>{if(vista&&!vista.classList.contains('on'))vista.hidden=true},260);animar('mSube');
}

/* Música de fondo del momento de elegir (grabaciones reales CC0, ver sonidos/CREDITOS-musica.md).
   Afro house / bossa tranquila (bombo suave, shaker, bajo y guitarra de nylon, lazo de 8 compases a 112 pulsos);
      cada bacteria suma su propia melodía cuando la paciente la toca, y al elegir suena un cierre cálido.
   Parte apenas se abre la pantalla si el teléfono ya permitió sonido (Android, o si tocó algo antes, como el botón para entrar);
   si no (iPhone exige un toque), parte con el primer toque en cualquier parte. Se puede silenciar y se apaga sola al elegir. */
const MUS={
 b:{base:'sonidos/musica-b-base.mp3',lazo:8*4*60/112,compas:4*60/112,capas:{bifi:'sonidos/musica-b-bifi-tambores.mp3',lacto:'sonidos/musica-b-lacto.mp3',akki:'sonidos/musica-b-akki.mp3'},final:'sonidos/musica-b-final.mp3',vol:{bifi:.44}}
};
/* Bifi suena con tambores (batucada afro-samba), Akki con flauta y Lacto con guitarra. */
const urlCapa=(cual,k)=>cual.capas[k];
const MUS_VOL=.4,MUS_CAPA=.32;
const icoMus=on=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>${on?'<path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>':'<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>${on?'Música':'Sin música'}`;
const bajar=u=>typeof fetch==='function'?fetch(u).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):Promise.resolve(null);
function decodificar(ab){return ab?new Promise((ok,no)=>ac.decodeAudioData(ab.slice(0),ok,no)).catch(()=>null):Promise.resolve(null)}
function musicaEleccion(h){
 let on=ajus().son!==false,op='b',cerrada=false,sesion=null,elegida=null;
 musicaViva=true;
 const btn=h.querySelector('#mascMus');
 const pintarBtn=()=>{btn.setAttribute('aria-pressed',on);btn.setAttribute('aria-label',on?'Silenciar la música':'Activar la música');btn.innerHTML=icoMus(on)};
 pintarBtn();
 const descargas={};const pedir=u=>descargas[u]||(descargas[u]=bajar(u));
 pedir(MUS[op].base);Object.values(MUS[op].capas||{}).forEach(pedir); /* la base y las melodías se descargan mientras lee, para que suenen al tiro al tocar */
 const fundir=(g,a,seg)=>{if(!g)return;const t=ac.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,a),t+seg)};
 function fuente(buf,g,cual,t0){const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=0;s.loopEnd=Math.min(cual.lazo,buf.duration);s.connect(g);
  const ahora=ac.currentTime;if(t0==null||t0>=ahora)s.start(t0==null?ahora:t0);else s.start(ahora+.03,(ahora+.03-t0)%cual.lazo);return s}
 function iniciar(){
  if(sesion||cerrada||!on)return;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{if(!ac){ac=new AC();sal=ac.createGain();sal.gain.value=.5;sal.connect(ac.destination)}reanudar(ac)}catch(_){return}
  const cual=MUS[op],ses={op,cual,master:ac.createGain(),fuentes:[],capas:{},t0:null};sesion=ses;
  ses.master.gain.value=.0001;ses.master.connect(ac.destination);
  pedir(cual.base).then(decodificar).then(buf=>{
   if(!buf||sesion!==ses)return;
   const g=ac.createGain();g.gain.value=1;g.connect(ses.master);ses.t0=ac.currentTime+.05;ses.fuentes.push(fuente(buf,g,cual,ses.t0));
   fundir(ses.master,on?MUS_VOL:.0001,2);
   /* opción B: las melodías de cada bacteria suenan en silencio, al mismo tiempo, y se abren al tocarla */
   if(cual.capas)Object.keys(cual.capas).forEach(k=>cargarCapa(ses,k));
   if(cual.final)pedir(cual.final);
  });
 }
 function cargarCapa(ses,k){
  const u=urlCapa(ses.cual,k);ses.url=ses.url||{};ses.url[k]=u;
  pedir(u).then(decodificar).then(b2=>{
   if(!b2||sesion!==ses||ses.url[k]!==u)return;
   const viejo=ses.capas[k],vs=ses.fuenteCapa&&ses.fuenteCapa[k];
   const gc=ac.createGain();gc.gain.value=viejo?Math.max(.0001,viejo.gain.value):.0001;gc.connect(ses.master);
   const s=fuente(b2,gc,ses.cual,ses.t0);ses.fuentes.push(s);ses.capas[k]=gc;(ses.fuenteCapa=ses.fuenteCapa||{})[k]=s;
   if(viejo){fundir(viejo,.0001,.3);setTimeout(()=>{try{vs&&vs.stop()}catch(_){}try{viejo.disconnect()}catch(_){}},500)}
   if(elegida===k)abrirCapa(k)});
 }
 function abrirCapa(k){
  const ses=sesion;if(!ses||!ses.cual.capas||ses.t0==null)return;
  /* las melodías ya suenan en silencio y al mismo tiempo que la base: al tocar se abre al tiro (30 ms), sin esperar el compás */
  const ahora=ac.currentTime;
  Object.entries(ses.capas).forEach(([n,g])=>{g.gain.cancelScheduledValues(ahora);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),ahora);
   if(n===k)g.gain.exponentialRampToValueAtTime(((ses.cual.vol&&ses.cual.vol[n])||MUS_CAPA)/MUS_VOL,ahora+.03);
   else g.gain.exponentialRampToValueAtTime(.0001,ahora+.25)});
 }
 function cortar(ses,seg){if(!ses)return;fundir(ses.master,.0001,seg);const f=ses.fuentes,m=ses.master;setTimeout(()=>{f.forEach(s=>{try{s.stop()}catch(_){}});try{m.disconnect()}catch(_){}},seg*1000+200)}
 ['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>h.addEventListener(ev,iniciar));
 btn.addEventListener('click',()=>{on=!on;pintarBtn();if(on){if(sesion)fundir(sesion.master,MUS_VOL,1.2);else iniciar()}else if(sesion)fundir(sesion.master,.0001,.4)});
 const vis=()=>{if(!sesion)return;if(document.visibilityState==='hidden')fundir(sesion.master,.0001,.2);else if(on)fundir(sesion.master,MUS_VOL,1)};
 document.addEventListener('visibilitychange',vis);
 iniciar(); /* intenta partir altiro; si el teléfono aún no deja sonar, queda lista y parte con el primer toque */
 /* iPhone (y Android sin un toque previo) no deja sonar nada hasta que la persona toca la pantalla:
    se muestra una invitación que se va apenas la música suena; cualquier toque en la pantalla la hace partir */
 const toca=h.querySelector('#mascToca');
 const sonando=()=>ac&&ac.state==='running';
 const revisar=()=>{if(toca)toca.hidden=!on||cerrada||sonando()};
 setTimeout(revisar,450);
 if(ac&&ac.addEventListener)ac.addEventListener('statechange',revisar);
 ['pointerup','touchend','click','keydown'].forEach(ev=>h.addEventListener(ev,()=>{desbloquearAudio();if(ac&&ac.addEventListener&&!revisar.ok){ac.addEventListener('statechange',revisar);revisar.ok=1}setTimeout(revisar,150)}));
 if(toca)toca.addEventListener('click',()=>{desbloquearAudio();if(!sesion)iniciar();else if(on)fundir(sesion.master,MUS_VOL,1)});
 return {
  elegir(k){elegida=k;abrirCapa(k)},
  /* el toque de "Comenzar" deja sonar la música también en iPhone */
  comenzar(){desbloquearAudio();if(!sesion)iniciar();else if(on)fundir(sesion.master,MUS_VOL,1)},
  parar(){cerrada=true;musicaViva=false;document.removeEventListener('visibilitychange',vis);const ses=sesion;if(!ses)return;
   if(on&&ses.cual.final)pedir(ses.cual.final).then(decodificar).then(b=>{if(!b)return;const g=ac.createGain();g.gain.value=MUS_VOL*1.1;g.connect(ac.destination);const s2=ac.createBufferSource();s2.buffer=b;s2.connect(g);s2.start()});
   cortar(ses,ses.cual.final?.9:1.2)}
 };
}

/* Pantalla de bienvenida: la paciente elige su personaje una sola vez */
function bienvenida(){
 if(document.getElementById('mascBienv'))return;
 const h=document.createElement('div');h.id='mascBienv';h.className='mascHoja mascBienv';
 if(ajus().mov===false)h.classList.add('mQuieto');
 h.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="mascBT">
 <button type="button" class="mascMus" id="mascMus"></button>
 <button type="button" class="mascToca" id="mascToca" hidden><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>Toca para escuchar la música</button>
 <div class="mascInicio" id="mascInicio">
  <div class="mascTrio" aria-hidden="true">${Object.keys(PERS).map(k=>svg(k,'feliz')).join('')}</div>
  <h2>Te damos la bienvenida</h2>
  <p>Antes de empezar, vas a elegir una bacteria buena que te acompañe en tu app. Sube el volumen: cada una trae su propia música.</p>
  <button type="button" class="mascOk" id="mascComenzar">Comenzar</button>
 </div>
 <div class="mascPaso" id="mascPaso" hidden>
 <h2 id="mascBT">Elige quién te acompaña</h2>
 <p>En tu intestino viven billones de bacterias buenas que te cuidan cada día. Elige una para que te acompañe en tu app: se llena de energía cuando registras tus comidas, tu agua y tus metas, y se va apagando si pasan días sin registrar. Apenas vuelves, se alegra contigo.</p>
 <div class="mascElegir" role="radiogroup" aria-label="Bacterias para elegir">${Object.entries(PERS).map(([k,v])=>`<button type="button" role="radio" aria-checked="false" data-m="${k}">${svg(k,'feliz')}<span><b>${v.n}</b> <i>${v.sci}</i><small>${v.t}</small></span></button>`).join('')}</div>
 <button type="button" class="mascOk" id="mascOk" disabled>Elige tu bacteria</button>
 <p class="mascNota">La eliges una sola vez.</p>
 </div></div>`;
 document.body.appendChild(h);
 const mus=musicaEleccion(h);
 h.querySelector('#mascComenzar').addEventListener('click',()=>{mus.comenzar();h.querySelector('#mascInicio').hidden=true;const paso=h.querySelector('#mascPaso');paso.hidden=false;
  if(!quieto()){paso.classList.remove('mEntra');void paso.offsetWidth;paso.classList.add('mEntra')}const t=h.querySelector('#mascBT');if(t){t.tabIndex=-1;t.focus({preventScroll:true})}});
 let sel=null;
 h.querySelector('.mascElegir').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;sel=b.dataset.m;mus.elegir(sel);
  h.querySelectorAll('[data-m]').forEach(x=>{const on=x===b;x.setAttribute('aria-checked',on);const s=x.querySelector('svg');if(on&&s&&!quieto()){s.classList.remove('mSube');void s.getBoundingClientRect();s.classList.add('mSube')}});
  const ok=h.querySelector('#mascOk');ok.disabled=false;ok.textContent='Elegir a '+PERS[sel].n;sonido('hola');vibra(6)});
 h.querySelector('#mascOk').addEventListener('click',()=>{if(!sel)return;
  mus.parar();tipo=sel;guardarEleccion(sel);h.remove();pintar();prev=animo(ultimo.p,ultimo.hist,ultimo.hoy);
  animar('mDespierta');setTimeout(()=>sonido('despierta'),200);vibra([10,50,16]);
  marcarVisto(prev);
  const hola=()=>decir('¡Hola! Qué bueno conocerte',`Soy ${PERS[sel].n} y voy a estar aquí, flotando en tu app. Tócame para verme en grande y arrástrame si te estorbo.`);
  /* apenas elige, su bacteria le explica cómo guardar la app en la pantalla de inicio (si ya la abrió desde el ícono, no hace falta) */
  if(enInicio())hola();else setTimeout(()=>guiaInicio(hola),650);
 });
}

/* Tutorial para guardar la app en la pantalla de inicio: su bacteria se mueve por la pantalla y apunta,
   paso a paso, al botón del navegador que hay que tocar (versión iPhone y versión Android).
   Es lo mismo que está al final de Avisos. Se cierra cuando la paciente llega al último paso y confirma. */
const enInicio=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(_){return false}};
const esIphone=()=>/iphone|ipad|ipod/i.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
/* Safari 26 (iOS 26) movió Compartir dentro del botón «⋯» de abajo a la derecha */
const safariNuevo=()=>{const m=/Version\/(\d+)/.exec(navigator.userAgent||'');return !m||+m[1]>=26};
/* Android/Chrome: si el navegador ofrece instalar, lo guardamos para un botón «Instalar ahora» */
let pedidoInstalar=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedidoInstalar=e});
addEventListener('appinstalled',()=>{pedidoInstalar=null});
const icoT={
 comp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/></svg>',
 mas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
 puntos:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
 menu:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
 inst:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 7v7M9 11l3 3 3-3"/></svg>'
};
/* una fila parecida a la del menú del teléfono, para que la reconozca */
const filaT=(ico,txt,extra='')=>`<span class="mtFila${extra}"><span>${txt}</span>${icoT[ico]}</span>`;
function pasosTour(so){
 if(so==='iphone'){
  const nuevo=safariNuevo();
  return [
   {a:'centro',t:'¡Te enseño a guardarme!',d:'Abre esta página en <b>Safari</b>. Si llegaste desde WhatsApp o Instagram, toca <b>⋯</b> y elige <b>Abrir en Safari</b>.'},
   nuevo?{a:'abajoDer',f:'abajoDer',t:'Toca los tres puntitos',d:'Abajo a la derecha, junto a la barra de la dirección.',m:`<span class="mtBoton">${icoT.puntos}</span>`}
        :{a:'abajoCen',f:'abajoCen',t:'Toca Compartir',d:'Es el cuadrado con una flecha hacia arriba, abajo al centro.',m:`<span class="mtBoton">${icoT.comp}</span>`},
   nuevo?{a:'abajoCen',f:'abajoCen',t:'Ahora toca Compartir',d:'Está en el menú que se abrió.',m:filaT('comp','Compartir')}
        :{a:'medio',t:'Baja un poquito en el menú',d:'Desliza hacia arriba la lista de opciones.'},
   {a:'medio',t:'Toca «Agregar a pantalla de inicio»',d:'Si no la ves, toca <b>Ver más</b> al final de la lista.',m:filaT('mas','Agregar a pantalla de inicio',' on')},
   {a:'arribaDer',f:'arribaDer',t:'Toca Agregar',d:'Arriba a la derecha. ¡Y listo!',m:'<span class="mtTexto">Agregar</span>'},
   {a:'centro',t:'¡Ya vivo en tu inicio!',d:'Desde ahora ábreme con el ícono nuevo de tu pantalla. Así te llegan mis avisos.',fin:1}];
 }
 const ps=[
  {a:'centro',t:'¡Te enseño a guardarme!',d:'Abre esta página en <b>Chrome</b>. Si llegaste desde WhatsApp o Instagram, toca <b>⋮</b> y elige <b>Abrir en Chrome</b>.'},
  {a:'arribaDer',f:'arribaDer',t:'Toca los tres puntitos',d:'Arriba a la derecha, junto a la dirección.',m:`<span class="mtBoton">${icoT.menu}</span>`},
  {a:'medio',t:'Toca «Agregar a la pantalla principal»',d:'En algunos teléfonos dice <b>Instalar app</b>.',m:filaT('inst','Agregar a la pantalla principal',' on')},
  {a:'medio',t:'Confirma con Instalar o Agregar',d:'Aparece una ventanita: toca <b>Instalar</b> (o <b>Agregar</b>).',m:'<span class="mtTexto">Instalar</span>'},
  {a:'centro',t:'¡Ya vivo en tu inicio!',d:'Desde ahora ábreme con el ícono nuevo de tu pantalla. Así te llegan mis avisos.',fin:1}];
 return ps;
}
function guiaInicio(alCerrar){
 if(!tipo||document.getElementById('mascGuia'))return;
 const P=PERS[tipo];let so=esIphone()?'iphone':'android',i=0;
 const h=document.createElement('div');h.id='mascGuia';h.className='mascTour';h.dataset.sxAjustes='1';
 h.setAttribute('role','dialog');h.setAttribute('aria-modal','true');h.setAttribute('aria-labelledby','mtT');if(ajus().mov===false)h.classList.add('mQuieto');
 h.innerHTML=`<div class="mtSo" role="tablist" aria-label="Tu teléfono"><button type="button" role="tab" data-so="iphone">iPhone</button><button type="button" role="tab" data-so="android">Android</button></div>
  <div class="mtFlecha" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg></div>
  <div class="mtFig" aria-hidden="true">${svg(tipo,'radiante')}</div>
  <div class="mtBur"><small>${P.n} · <span class="mtN"></span></small><b id="mtT"></b><p></p><div class="mtMock"></div>
   <div class="mtPuntos" aria-hidden="true"></div>
   <div class="mtAcc"><button type="button" class="mtAtras">Atrás</button><button type="button" class="mtSig">Siguiente</button></div>
   <button type="button" class="mtInst" hidden>Instalar ahora</button></div>`;
 document.body.appendChild(h);
 const fig=h.querySelector('.mtFig'),fl=h.querySelector('.mtFlecha'),bur=h.querySelector('.mtBur');
 const pintarT=()=>{const L=pasosTour(so),p=L[i],ult=i===L.length-1;
  h.querySelectorAll('[data-so]').forEach(b=>b.setAttribute('aria-selected',b.dataset.so===so));
  h.dataset.a=p.a;h.dataset.f=p.f||'';
  bur.querySelector('.mtN').textContent=`paso ${i+1} de ${L.length}`;
  bur.querySelector('b').textContent=p.t;bur.querySelector('p').innerHTML=p.d;bur.querySelector('.mtMock').innerHTML=p.m||'';
  bur.querySelector('.mtPuntos').innerHTML=L.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
  h.querySelector('.mtAtras').disabled=i===0;
  const sig=h.querySelector('.mtSig');sig.textContent=ult?'Ya lo leí, entendido':'Siguiente';sig.classList.toggle('mtFin',ult);
  h.querySelector('.mtInst').hidden=!(so==='android'&&pedidoInstalar&&i>0&&!ult);
  const s=fig.querySelector('svg');if(s&&!quieto()){s.classList.remove('mSube','mToque');void s.getBoundingClientRect();s.classList.add(i%2?'mToque':'mSube')}
  if(!quieto()){bur.classList.remove('mEntra');void bur.offsetWidth;bur.classList.add('mEntra')}};
 h.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.so){so=b.dataset.so;i=0;pintarT();return}
  if(b.classList.contains('mtAtras')){if(i>0){i--;pintarT()}return}
  if(b.classList.contains('mtInst')&&pedidoInstalar){const pe=pedidoInstalar;pedidoInstalar=null;pe.prompt();
   (pe.userChoice||Promise.resolve({})).then(r=>{if(r&&r.outcome==='accepted'){i=pasosTour(so).length-1;pintarT()}else pintarT()});return}
  if(b.classList.contains('mtSig')){
   if(i<pasosTour(so).length-1){i++;pintarT();sonido('hola');return}
   h.remove();vibra(8);animar('mDespierta');if(alCerrar)alCerrar()}});
 pintarT();
 setTimeout(()=>{const t=h.querySelector('#mtT');if(t){t.tabIndex=-1;t.focus({preventScroll:true})}},50);
}

/* Solo vista de prueba: los 3 personajes en todos sus ánimos */
function abrirTabla(){
 let h=document.getElementById('mascHoja');
 if(!h){h=document.createElement('div');h.id='mascHoja';h.className='mascHoja';document.body.appendChild(h);
  h.addEventListener('click',e=>{if(e.target===h||e.target.closest('[data-cerrar]'))h.hidden=true})}
 h.innerHTML=`<div role="dialog" aria-label="Ánimos de los personajes"><h2 style="font-size:21px;margin:0">Todos los ánimos</h2><p class="mut" style="margin:4px 0 0">De izquierda a derecha, según lo que registra tu paciente.</p>
 <div style="overflow-x:auto;margin:0 -4px"><table class="mascTab" style="min-width:600px"><thead><tr><th></th>${ORDEN.map(k=>`<th scope="col">${EST_N[k]}</th>`).join('')}</tr></thead><tbody>${Object.entries(PERS).map(([k,v])=>`<tr><th scope="row">${v.n}</th>${ORDEN.map(x=>`<td>${svg(k,x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="mut" style="margin:10px 0 0;font-size:13px">Radiante: pauta completa. Muy feliz: 75 a 99%. Feliz: 50 a 74%. Sonriente: 25 a 49%. En calma: 1 a 24%, o la mañana recién empieza. Con sueño: la tarde sin registros, o ayer sin registrar. Decaído: 2 días sin registrar. Triste: 3 o 4 días. Muy triste: 5 días o más. Con el primer registro se alegra de nuevo.</p>
 <button class="btn2" data-cerrar="1" style="width:100%;margin-top:12px;min-height:44px">Cerrar</button></div>`;
 h.hidden=false;
}

const visto=()=>{try{return localStorage.getItem(VISTO_K())||''}catch(_){return ''}};
const marcarVisto=e=>{try{localStorage.setItem(VISTO_K(),ultimo.hoy+':'+e)}catch(_){}};
function actualizar(info){
 ultimo={p:Math.round(info.p||0),hist:info.hist||{},hoy:info.hoy||clave(new Date())};
 const e=animo(ultimo.p,ultimo.hist,ultimo.hoy);
 pintar();
 if(!tipo){return}
 const n=PERS[tipo].n;
 if(prev!=null&&RANGO[e]>RANGO[prev]){
  if(RANGO[prev]<=RANGO.sueno){
   animar('mDespierta');setTimeout(()=>sonido('despierta'),260);vibra([10,50,16]);
   decir(prev==='sueno'?'¡Gracias! Ya desperté':'¡Qué alegría verte!',prev==='sueno'?`${n} ya tiene energía para acompañarte hoy.`:`${n} ya se siente mejor. Gracias por volver.`);
  }else if(RANGO[e]>=RANGO.sonriente){animar(e==='radiante'||e==='muyfeliz'?'mDespierta':'mSube');sonido('hola');vibra(e==='radiante'?[10,50,16]:8);const [t,d]=mensaje(e,ultimo.p,n);decir(t,d)}
  else animar('mSube');
  marcarVisto(e);
 }else if(prev==null&&visto()!==ultimo.hoy+':'+e&&!document.getElementById('mascBienv')){
  /* primera vez que abre la app hoy (o cambió su ánimo desde la última vez): saluda */
  const [t,d]=mensaje(e,ultimo.p,n);setTimeout(()=>{decir(t,d);animar(RANGO[e]<=RANGO.sueno?'mSube':'mToque')},700);marcarVisto(e);
 }
 prev=e;
}
window.NUT_MASCOTA={actualizar,decir,dibujo:svg,guia:alCerrar=>guiaInicio(alCerrar),estado:()=>animo(ultimo.p,ultimo.hist,ultimo.hoy),tipo:()=>tipo};
/* Si la app ya pintó Hoy antes de que cargara este archivo */
if(window.NUT_DIA)actualizar(window.NUT_DIA);
})();
