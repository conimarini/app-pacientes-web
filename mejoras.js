/* Mejoras de la auditoría (vista previa, 27 dic 2026):
   3. Aviso de control: en Hoy, desde el día 25 después del último control, una tarjeta para agendar el siguiente.
      En Recordatorios, siempre, la fecha aproximada del próximo control.
   7. Recetas por porciones: en Biblioteca, recetas con lo que cuenta cada una según la tabla de intercambios.
      Por ahora solo en el modo de prueba: Constanza las revisa antes de publicarlas.
   8. Lista de compras: en Pauta, la compra de la semana (frescos) y la despensa del mes (abarrotes en paquetes),
      con lo que conviene comprar según la pauta (rediseño del 31 dic 2026).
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
.mjGrH{display:grid;grid-template-columns:minmax(42%,1fr) auto;gap:10px;align-items:baseline}
.mjGrH b{font-size:16px}
.mjGrH span{justify-self:end;white-space:nowrap;font-size:14px;color:var(--mut);font-variant-numeric:tabular-nums}
.mjAyu{font-size:13px;color:var(--mut);margin-top:4px;line-height:1.35}
.mjChips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.mjChips button{min-height:36px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);font-size:14px;text-align:left}
.mjChips button.on{background:var(--g);border-color:var(--g);color:#fff}
.mjMas{border:0;background:none;color:var(--gt);font-weight:700;font-size:14px;min-height:36px;padding:0;margin-top:4px}
.mjLista{margin-top:10px;display:grid;gap:6px}
.mjIt{display:grid;grid-template-columns:auto minmax(42%,1fr) auto;gap:10px;align-items:start;padding:10px;border-radius:14px;background:var(--bg)}
.mjIt input{width:22px;height:22px;margin-top:1px;accent-color:var(--g)}
.mjIt .tx{font-size:15px;line-height:1.3;font-weight:600;min-width:0}
.mjIt .tx small{display:block;color:var(--mut);font-size:12px;font-weight:400;margin-top:2px}
.mjCant{justify-self:end;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.mjCant b{display:block;font-size:16px}
.mjCant small{display:block;font-size:12px;color:var(--mut)}
.mjIt.hecho .tx,.mjIt.hecho .mjCant{text-decoration:line-through;opacity:.55}
.mjStep{display:flex;align-items:center;gap:4px;margin-top:6px;font-weight:400;flex-wrap:wrap}
.mjStep button{width:32px;height:32px;border-radius:50%;background:var(--g2);font-size:18px;line-height:1;color:var(--ink)}
.mjStep b{min-width:24px;text-align:center;font-variant-numeric:tabular-nums}
.mjStep em{font-style:normal;font-size:12px;color:var(--mut)}
.mjNota p+p{margin-top:6px}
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

/* ===== 8. Lista de compras (rediseño 31 dic 2026) =====
   Dos partes: la compra de la semana (frescos, 7 días) y la despensa del mes (abarrotes, 30 días).
   La paciente elige alimentos; las porciones AL DÍA de cada grupo de su pauta se reparten entre ellos
   (de ½ en ½) y se pasan a lo que conviene comprar. Las porciones y medidas son las de la tabla de intercambio.
   De dónde sale cada cantidad (f):
     t = Tabla de porciones de Coni (gramajes por porción, alimento listo para comer)
     p = tabla de intercambio de la app (la medida de la porción)
     s = Guía para el supermercado de Coni (gramos en crudo de pollo, carne molida y pescado blanco)
     u = cálculo con datos USDA: cereales en crudo = 30 g de carbohidratos por porción (tabla de intercambio)
         ÷ carbohidratos por 100 g en crudo (arroz 80, integral 76, fideos 75, quínoa 64, cous cous 77, amaranto 65);
         legumbres secas = ¾ taza cocida ÷ lo que rinden al cocerse (lentejas y porotos ≈ 50 g, garbanzos ≈ 55 g)
   Paquetes (pk): tamaños típicos del supermercado, se dicen como típicos.
   Campos: id, n nombre, g grupo, s subsección, m medida de 1 porción, u [cantidad por porción, singular, plural, esMedida],
   gr gramos por porción, e estado de esos gramos (l listo para comer, r crudo, c cocido, s seco), ml por porción,
   pk [tamaño, 'g'|'ml', 'paquete de 1 kg'], li = libre consumo (sin cantidad). */
const SUBS={
 sem:[['fru','Frutas','fru'],['vg','Verduras','vg'],['vl','Verduras de libre consumo','vl'],['lac','Lácteos','lac'],['prot','Huevos, carnes y otras proteínas','car'],['pan','Pan y papas','cer'],['pal','Palta','rg']],
 mes:[['cer','Arroz, fideos y otros granos','cer'],['leg','Legumbres y conservas','car'],['ace','Aceites','ace'],['rg','Frutos secos y semillas','rg'],['fse','Frutas secas','fru'],['vlm','Para tener a mano','vl']]
};
const U=(x,a,b,me)=>[x,a,b||a,!!me];
const CAT=[
 /* Frutas (semana) */
 {id:'manz',n:'Manzana',s:'fru',m:'1 unidad mediana',u:U(1,'manzana','manzanas'),gr:100,f:'t'},
 {id:'nara',n:'Naranja',s:'fru',m:'1 unidad mediana',u:U(1,'naranja','naranjas'),gr:120,f:'t'},
 {id:'plat',n:'Plátano',s:'fru',m:'½ grande o 1 pequeño',u:U(1,'plátano pequeño','plátanos pequeños')},
 {id:'pera',n:'Pera',s:'fru',m:'1 unidad pequeña',u:U(1,'pera pequeña','peras pequeñas')},
 {id:'mand',n:'Mandarinas',s:'fru',m:'3 pequeñas',u:U(3,'mandarina','mandarinas')},
 {id:'dura',n:'Durazno',s:'fru',m:'1 unidad mediana',u:U(1,'durazno','duraznos'),gr:130,f:'t'},
 {id:'nect',n:'Nectarín',s:'fru',m:'1 unidad mediana',u:U(1,'nectarín','nectarines')},
 {id:'frut',n:'Frutillas',s:'fru',m:'1 taza',gr:200,f:'t'},
 {id:'fram',n:'Frambuesas',s:'fru',m:'1 taza',gr:130,f:'t'},
 {id:'aran',n:'Arándanos',s:'fru',m:'¾ taza (≈ 100 g)',gr:100,f:'p'},
 {id:'mora',n:'Moras o mix de frutos rojos congelados',s:'fru',m:'1 taza',u:U(1,'taza','tazas',1)},
 {id:'uvas',n:'Uvas',s:'fru',m:'10 unidades',u:U(10,'uva','uvas'),gr:90,f:'t'},
 {id:'cere',n:'Cerezas',s:'fru',m:'15 unidades',u:U(15,'cereza','cerezas'),gr:60,f:'t'},
 {id:'guin',n:'Guindas',s:'fru',m:'20 unidades',u:U(20,'guinda','guindas')},
 {id:'kiwi',n:'Kiwi',s:'fru',m:'2 unidades',u:U(2,'kiwi','kiwis'),gr:100,f:'t'},
 {id:'meln',n:'Melón',s:'fru',m:'1 taza',gr:180,f:'t'},
 {id:'sand',n:'Sandía',s:'fru',m:'1 taza',gr:200,f:'t'},
 {id:'pina',n:'Piña',s:'fru',m:'¾ taza',gr:120,f:'t'},
 {id:'mang',n:'Mango',s:'fru',m:'⅓ unidad mediana o ⅔ taza en cubos',u:U(1/3,'mango mediano','mangos medianos')},
 {id:'papy',n:'Papaya',s:'fru',m:'1 taza en cubos (≈ 140 g)',gr:140,f:'p'},
 {id:'damc',n:'Damascos',s:'fru',m:'2 unidades',u:U(2,'damasco','damascos'),gr:120,f:'t'},
 {id:'cirf',n:'Ciruelas',s:'fru',m:'2 unidades',u:U(2,'ciruela','ciruelas')},
 {id:'tuna',n:'Tunas',s:'fru',m:'2 unidades',u:U(2,'tuna','tunas'),gr:150,f:'t'},
 {id:'higo',n:'Higos',s:'fru',m:'2 unidades',u:U(2,'higo','higos'),gr:80,f:'t'},
 {id:'membr',n:'Membrillo',s:'fru',m:'1 unidad mediana',u:U(1,'membrillo','membrillos')},
 {id:'pepd',n:'Pepino dulce',s:'fru',m:'1 unidad grande',u:U(1,'pepino dulce','pepinos dulces'),gr:240,f:'t'},
 {id:'chir',n:'Chirimoya',s:'fru',m:'¼ unidad',u:U(.25,'chirimoya','chirimoyas'),gr:90,f:'t'},
 {id:'gran',n:'Granada',s:'fru',m:'½ unidad mediana',u:U(.5,'granada','granadas')},
 {id:'caqu',n:'Caqui',s:'fru',m:'½ unidad mediana',u:U(.5,'caqui','caquis')},
 {id:'pome',n:'Pomelo',s:'fru',m:'½ unidad grande',u:U(.5,'pomelo grande','pomelos grandes')},
 {id:'nisp',n:'Nísperos',s:'fru',m:'5 unidades',u:U(5,'níspero','nísperos')},
 {id:'mara',n:'Maracuyá',s:'fru',m:'3 unidades',u:U(3,'maracuyá','maracuyás')},
 {id:'lucu',n:'Lúcuma (pulpa)',s:'fru',m:'¼ taza (≈ 60 g)',gr:60,f:'p'},
 /* Verduras de consumo general (semana), medidas en cocido salvo tomate y zanahoria cruda */
 {id:'beta',n:'Betarraga',s:'vg',m:'½ taza cocida',u:U(.5,'taza cocida','tazas cocidas',1),gr:90,f:'t'},
 {id:'acel',n:'Acelga',s:'vg',m:'½ taza cocida',u:U(.5,'taza cocida','tazas cocidas',1)},
 {id:'espi',n:'Espinaca',s:'vg',m:'½ taza cocida',u:U(.5,'taza cocida','tazas cocidas',1)},
 {id:'zapa',n:'Zapallo',s:'vg',m:'½ taza cocido',u:U(.5,'taza cocida','tazas cocidas',1),gr:70,f:'t'},
 {id:'zanc',n:'Zanahoria cocida',s:'vg',m:'½ taza',u:U(.5,'taza cocida','tazas cocidas',1)},
 {id:'zanr',n:'Zanahoria cruda',s:'vg',m:'¾ taza',u:U(.75,'taza','tazas',1),gr:50,f:'t'},
 {id:'cebc',n:'Cebolla cocida',s:'vg',m:'½ taza',u:U(.5,'taza cocida','tazas cocidas',1)},
 {id:'bere',n:'Berenjena',s:'vg',m:'½ taza cocida',u:U(.5,'taza cocida','tazas cocidas',1),gr:100,f:'t'},
 {id:'broc',n:'Brócoli',s:'vg',m:'1 taza cocido',u:U(1,'taza cocida','tazas cocidas',1),gr:100,f:'t'},
 {id:'coli',n:'Coliflor',s:'vg',m:'1 taza cocida',u:U(1,'taza cocida','tazas cocidas',1),gr:110,f:'t'},
 {id:'zapi',n:'Zapallo italiano',s:'vg',m:'1 taza cocido',u:U(1,'taza cocida','tazas cocidas',1),gr:150,f:'t'},
 {id:'brus',n:'Coles de Bruselas',s:'vg',m:'1 taza cocidas',u:U(1,'taza cocida','tazas cocidas',1)},
 {id:'cham',n:'Champiñones',s:'vg',m:'¾ taza cocidos',u:U(.75,'taza cocida','tazas cocidas',1),gr:100,f:'t'},
 {id:'porv',n:'Porotos verdes',s:'vg',m:'¾ taza cocidos',u:U(.75,'taza cocida','tazas cocidas',1),gr:70,f:'t'},
 {id:'espa',n:'Espárragos',s:'vg',m:'5 unidades regulares',u:U(5,'espárrago','espárragos')},
 {id:'toma',n:'Tomate',s:'vg',m:'1 unidad regular',u:U(1,'tomate','tomates'),gr:120,f:'t'},
 {id:'alca',n:'Alcachofa',s:'vg',m:'1 unidad',u:U(1,'alcachofa','alcachofas')},
 /* Verduras de libre consumo (semana, sin cantidad) */
 {id:'lech',n:'Lechuga',s:'vl',m:'1 taza cruda',li:1},
 {id:'acer',n:'Acelga cruda',s:'vl',m:'1 taza',li:1},
 {id:'espr',n:'Espinaca cruda',s:'vl',m:'1 taza',li:1},
 {id:'kale',n:'Kale',s:'vl',m:'1 taza cruda',li:1},
 {id:'rucu',n:'Rúcula',s:'vl',m:'1 taza',li:1},
 {id:'berr',n:'Berros',s:'vl',m:'1 taza',li:1},
 {id:'achi',n:'Achicoria',s:'vl',m:'1 taza',li:1},
 {id:'apio',n:'Apio',s:'vl',m:'1 taza crudo',li:1},
 {id:'repo',n:'Repollo',s:'vl',m:'1 taza crudo',li:1},
 {id:'pepi',n:'Pepino',s:'vl',m:'1 taza',li:1},
 {id:'cebr',n:'Cebolla cruda',s:'vl',m:'¾ taza',li:1},
 {id:'chcr',n:'Champiñones crudos',s:'vl',m:'1½ tazas',li:1},
 {id:'pime',n:'Pimentón',s:'vl',m:'½ taza crudo',li:1},
 /* Lácteos (semana) */
 {id:'lede',n:'Leche descremada o cultivada',s:'lac',m:'1 taza (vaso de 200 ml)',ml:200,pk:[1000,'ml','caja de 1 litro'],f:'p'},
 {id:'yogu',n:'Yogurt descremado (light o protein)',s:'lac',m:'1 unidad',u:U(1,'yogurt','yogures')},
 {id:'qsil',n:'Quesillo',s:'lac',m:'3 rebanadas (30 g)',gr:30,f:'p'},
 {id:'qlig',n:'Queso light laminado',s:'lac',m:'2 rebanadas',u:U(2,'rebanada','rebanadas')},
 {id:'ricc',n:'Queso ricotta',s:'lac',m:'4 cdas. (50 g)',gr:50,f:'p'},
 {id:'cott',n:'Queso cottage',s:'lac',m:'4 cdas. (60 g)',gr:60,f:'p'},
 {id:'lsoy',n:'Leche de soya',s:'lac',m:'1 taza (200 ml)',ml:200,pk:[1000,'ml','caja de 1 litro'],f:'p'},
 {id:'notm',n:'Not milk low fat',s:'lac',m:'1 taza',u:U(1,'taza','tazas',1)},
 {id:'ysoy',n:'Yogurt de soya',s:'lac',m:'1 unidad',u:U(1,'yogurt','yogures')},
 /* Huevos, carnes y otras proteínas (semana) */
 {id:'huev',n:'Huevos',s:'prot',m:'1 unidad normal o 2 pequeños',u:U(1,'huevo','huevos')},
 {id:'pech',n:'Pechuga de pollo',s:'prot',m:'50 g cocida',gr:70,e:'r',f:'s'},
 {id:'trut',n:'Trutro de pollo',s:'prot',m:'50 g cocido',gr:50,e:'c',f:'p'},
 {id:'pavo',n:'Pechuga de pavo',s:'prot',m:'50 g cocida',gr:50,e:'c',f:'p'},
 {id:'vacu',n:'Carne de vacuno magra (posta, lomo liso, filete, asiento)',s:'prot',m:'50 g cocida',gr:50,e:'c',f:'p'},
 {id:'molt',n:'Carne molida tipo tártaro',s:'prot',m:'2½ cdas. cocida',gr:70,e:'r',f:'s'},
 {id:'cerd',n:'Pulpa de cerdo',s:'prot',m:'50 g cocida',gr:50,e:'c',f:'p'},
 {id:'pesb',n:'Pescado blanco (merluza, reineta)',s:'prot',m:'80 g cocido',gr:100,e:'r',f:'s'},
 {id:'pesc',n:'Salmón u otro pescado',s:'prot',m:'80 g cocido',gr:80,e:'c',f:'p'},
 {id:'jamo',n:'Jamón de pavo',s:'prot',m:'2 rebanadas (50 g)',gr:50,f:'p'},
 {id:'tofu',n:'Tofu',s:'prot',m:'¾ taza (70 g)',gr:70,f:'p'},
 {id:'hleg',n:'Hamburguesa de legumbres',s:'prot',m:'1 unidad (50 g)',u:U(1,'hamburguesa','hamburguesas')},
 {id:'hsoy',n:'Hamburguesa de soya',s:'prot',m:'1 unidad (50 g)',u:U(1,'hamburguesa','hamburguesas')},
 {id:'cveg',n:'Carne vegetal',s:'prot',m:'3 cdas. (cruda)',u:U(3,'cda.','cdas.',1)},
 {id:'humm',n:'Hummus',s:'prot',m:'3 cdas. (36 g)',gr:36,f:'p'},
 {id:'pave',n:'Pasta de ave',s:'prot',m:'3 cdas. (36 g)',gr:36,f:'p'},
 /* Pan y papas (semana) */
 {id:'marr',n:'Pan marraqueta o hallulla',s:'pan',m:'½ unidad',u:U(.5,'unidad','unidades')},
 {id:'mold',n:'Pan de molde (blanco o integral)',s:'pan',m:'2 rebanadas',u:U(2,'rebanada','rebanadas')},
 {id:'pita',n:'Pan pita',s:'pan',m:'1 unidad',u:U(1,'pan pita','panes pita')},
 {id:'arep',n:'Arepa',s:'pan',m:'½ unidad',u:U(.5,'arepa','arepas')},
 {id:'tort',n:'Tortillas (fajitas) L-XL',s:'pan',m:'1 unidad',u:U(1,'tortilla','tortillas')},
 {id:'tors',n:'Tortillas (fajitas) S-M',s:'pan',m:'2 unidades',u:U(2,'tortilla','tortillas')},
 {id:'papa',n:'Papas',s:'pan',m:'1 unidad mediana',u:U(1,'papa mediana','papas medianas'),gr:150,f:'t'},
 /* Palta (semana) */
 {id:'palt',n:'Palta',s:'pal',m:'6 cdas. (90 g)',gr:90,f:'p'},
 /* Despensa: cereales y granos */
 {id:'arrb',n:'Arroz blanco',s:'cer',m:'¾ taza cocido',gr:38,e:'s',f:'u',pk:[1000,'g','paquete de 1 kg']},
 {id:'arri',n:'Arroz integral',s:'cer',m:'¾ taza cocido',gr:39,e:'s',f:'u',pk:[1000,'g','paquete de 1 kg']},
 {id:'fide',n:'Fideos (normales o integrales)',s:'cer',m:'¾ taza cocidos',gr:40,e:'s',f:'u',pk:[400,'g','paquete de 400 g']},
 {id:'quin',n:'Quínoa',s:'cer',m:'¾ taza cocida',gr:47,e:'s',f:'u',pk:[500,'g','bolsa de 500 g']},
 {id:'cous',n:'Cous cous',s:'cer',m:'¾ taza cocido',gr:39,e:'s',f:'u',pk:[500,'g','paquete de 500 g']},
 {id:'amar',n:'Amaranto',s:'cer',m:'¾ taza cocido',gr:46,e:'s',f:'u',pk:[500,'g','bolsa de 500 g']},
 {id:'aven',n:'Avena',s:'cer',m:'½ taza',gr:40,f:'t',pk:[500,'g','bolsa de 500 g']},
 {id:'grnl',n:'Granola',s:'cer',m:'½ taza',gr:40,f:'t'},
 {id:'cdes',n:'Cereales para el desayuno',s:'cer',m:'¾ taza',gr:30,f:'t'},
 {id:'chcl',n:'Choclo congelado',s:'cer',m:'1 taza',gr:160,f:'t',pk:[500,'g','bolsa de 500 g']},
 {id:'arvj',n:'Arvejas congeladas',s:'cer',m:'1½ tazas',gr:190,f:'t',pk:[500,'g','bolsa de 500 g']},
 {id:'haba',n:'Habas congeladas',s:'cer',m:'1 taza',gr:150,f:'t',pk:[500,'g','bolsa de 500 g']},
 {id:'gagu',n:'Galletas de agua o soda',s:'cer',m:'6 unidades',u:U(6,'galleta','galletas')},
 {id:'gsal',n:'Galletas de salvado',s:'cer',m:'6 unidades',u:U(6,'galleta','galletas')},
 {id:'garr',n:'Galletas de arroz',s:'cer',m:'4 unidades',u:U(4,'galleta','galletas')},
 {id:'gmar',n:'Galletas maría zero',s:'cer',m:'6 unidades',u:U(6,'galleta','galletas')},
 {id:'barr',n:'Barras de cereal o protein',s:'cer',m:'1 unidad',u:U(1,'barra','barras')},
 /* Despensa: legumbres y conservas */
 {id:'lent',n:'Lentejas',s:'leg',m:'¾ taza cocidas',u:U(.75,'taza cocida','tazas cocidas',1),gr:50,e:'s',f:'u',pk:[500,'g','bolsa de 500 g']},
 {id:'poro',n:'Porotos',s:'leg',m:'¾ taza cocidos',u:U(.75,'taza cocida','tazas cocidas',1),gr:50,e:'s',f:'u',pk:[500,'g','bolsa de 500 g']},
 {id:'garb',n:'Garbanzos',s:'leg',m:'¾ taza cocidos',u:U(.75,'taza cocida','tazas cocidas',1),gr:55,e:'s',f:'u',pk:[500,'g','bolsa de 500 g']},
 {id:'atun',n:'Atún en agua',s:'leg',m:'½ tarro pequeño',u:U(.5,'tarro pequeño','tarros pequeños')},
 /* Despensa: aceites */
 {id:'acei',n:'Aceite (oliva, canola, maravilla o sésamo)',s:'ace',m:'4 cdtas.',ml:20,pk:[1000,'ml','botella de 1 litro'],f:'c'},
 {id:'mant',n:'Mantequilla',s:'ace',m:'4 cdtas.',u:U(4,'cdta.','cdtas.',1)},
 {id:'mayo',n:'Mayonesa casera o vegana',s:'ace',m:'4 cdtas.',u:U(4,'cdta.','cdtas.',1)},
 {id:'ghee',n:'Ghee',s:'ace',m:'1½ cda.',u:U(1.5,'cda.','cdas.',1)},
 /* Despensa: frutos secos y semillas */
 {id:'alme',n:'Almendras',s:'rg',m:'26 unidades',u:U(26,'almendra','almendras'),gr:25,f:'t'},
 {id:'nuec',n:'Nueces',s:'rg',m:'5 unidades',u:U(5,'nuez','nueces'),gr:25,f:'t'},
 {id:'mani',n:'Maní',s:'rg',m:'30 unidades',u:U(30,'maní','maníes'),gr:30,f:'t'},
 {id:'caju',n:'Castañas de cajú',s:'rg',m:'22 unidades',u:U(22,'castaña','castañas')},
 {id:'avel',n:'Avellanas',s:'rg',m:'50 unidades',u:U(50,'avellana','avellanas'),gr:30,f:'t'},
 {id:'pist',n:'Pistachos',s:'rg',m:'40 unidades',u:U(40,'pistacho','pistachos'),gr:30,f:'t'},
 {id:'mixf',n:'Mix de frutos secos',s:'rg',m:'1 puñadito (30 g)',gr:30,f:'p'},
 {id:'mmani',n:'Mantequilla de maní casera',s:'rg',m:'4 cdtas.',u:U(4,'cdta.','cdtas.',1)},
 {id:'lina',n:'Semillas de linaza',s:'rg',m:'8 cdtas.',u:U(8,'cdta.','cdtas.',1)},
 {id:'chia',n:'Semillas de chía',s:'rg',m:'8 cdtas.',u:U(8,'cdta.','cdtas.',1)},
 {id:'sesa',n:'Semillas de sésamo',s:'rg',m:'7 cdtas.',u:U(7,'cdta.','cdtas.',1)},
 {id:'smar',n:'Semillas de maravilla',s:'rg',m:'4 cdtas.',u:U(4,'cdta.','cdtas.',1)},
 {id:'szap',n:'Semillas de zapallo',s:'rg',m:'4 cdtas.',u:U(4,'cdta.','cdtas.',1)},
 {id:'coco',n:'Coco laminado o en cubitos',s:'rg',m:'4 cdtas.',u:U(4,'cdta.','cdtas.',1)},
 {id:'acet',n:'Aceitunas',s:'rg',m:'11 unidades',u:U(11,'aceituna','aceitunas')},
 /* Despensa: frutas secas */
 {id:'pasa',n:'Pasas',s:'fse',m:'20 unidades',u:U(20,'pasa','pasas')},
 {id:'cirs',n:'Ciruelas secas',s:'fse',m:'2½ unidades',u:U(2.5,'ciruela seca','ciruelas secas')},
 {id:'dati',n:'Dátiles',s:'fse',m:'1 grande o 2 pequeños',u:U(1,'dátil grande','dátiles grandes')},
 {id:'hues',n:'Huesillos',s:'fse',m:'2 unidades',u:U(2,'huesillo','huesillos')},
 {id:'orej',n:'Orejones (damascos secos)',s:'fse',m:'7 mitades',u:U(7,'mitad','mitades')},
 {id:'higs',n:'Higos secos',s:'fse',m:'2 unidades',u:U(2,'higo seco','higos secos')},
 {id:'ards',n:'Arándanos deshidratados',s:'fse',m:'2 cdas. (≈ 20 g)',gr:20,f:'p'},
 /* Despensa: libre consumo que dura */
 {id:'palm',n:'Palmitos',s:'vlm',m:'1 taza',li:1},
 {id:'pepn',n:'Pepinillos',s:'vlm',m:'6 unidades',li:1},
 {id:'chuc',n:'Chucrut',s:'vlm',m:'10 cdas. (100 g)',li:1},
 {id:'coch',n:'Cochayuyo',s:'vlm',m:'1 taza',li:1}
];
const SEC_DE={};Object.entries(SUBS).forEach(([sec,a])=>a.forEach(([s,,g])=>SEC_DE[s]={sec,g}));
CAT.forEach(c=>{c.g=SEC_DE[c.s].g;c.sec=SEC_DE[c.s].sec});
const CATI=Object.fromEntries(CAT.map(c=>[c.id,c]));
const DIAS={sem:7,mes:30};
const VISIBLES=8;
let VER_TODO={},VER_CTRL=false,VER_FUENTES=false;

const cargarL=()=>{const L=A().load('nut-compras2',{it:{}});L.it=L.it||{};Object.keys(L.it).forEach(k=>{if(!CATI[k])delete L.it[k]});return L};
const porDia=g=>Number(((A().PERF||{}).gr||{})[g]||0);
const medio=n=>Math.round(n*2)/2;
const frac=n=>{n=Math.round(n*4)/4;const e=Math.floor(n),r=n-e;const f=r===.75?'¾':r===.5?'½':r===.25?'¼':'';return e&&f?e+f:(e?String(e):f||'0')};
const pal=(n,a,b)=>(Math.abs(n-1)<1e-9?a:b);
function gramos(t){if(t>=1000){return num(Math.round(t/100)/10,1)+' kg'}return (t>=100?Math.round(t/10)*10:Math.round(t))+' g'}
function litros(t){if(t>=1000){const l=Math.round(t/100)/10;return num(l,1)+' '+(l===1?'litro':'litros')}return Math.round(t/10)*10+' ml'}
function paquetes(t,pk){const n=Math.max(1,Math.ceil(t/pk[0]-.1));return n}

/* Lo que conviene comprar: devuelve {cant, unid, det} */
function cantidad(c,porc){
 const r={cant:'',unid:'',det:''};
 if(c.li){r.cant='Libre';return r}
 const totG=c.gr?c.gr*porc:0,totM=c.ml?c.ml*porc:0;
 const est=c.e==='r'?' en crudo':c.e==='c'?' cocidos':c.e==='s'?' en seco':'';
 if(c.pk){
  const t=totG||totM,n=paquetes(t,c.pk),[nom,tam]=c.pk[2].split(' de ');
  r.cant=n+' '+(n===1?nom:nom+'s');r.unid='de '+tam;
  r.det=(totG?gramos(totG)+est:litros(totM))+(c.u?' · '+frac(c.u[0]*porc)+' '+pal(c.u[0]*porc,c.u[1],c.u[2]):'');
  return r;
 }
 if(c.ml){r.cant=litros(totM);r.unid='';return r}
 if(c.u&&(!c.gr||c.u[0]<5||c.u[3])){
  const x=c.u[0]*porc,v=c.u[3]?frac(x):String(Math.ceil(x-.05));
  r.cant=v;r.unid=pal(c.u[3]?Math.round(x*4)/4:Math.ceil(x-.05),c.u[1],c.u[2]);
  if(c.gr)r.det='aprox. '+gramos(totG)+(c.e==='s'?est:'');
  return r;
 }
 if(c.gr){r.cant=gramos(totG);r.unid=est.trim();if(c.u)r.det='aprox. '+Math.ceil(c.u[0]*porc-.05)+' '+c.u[2];if(c.e==='c')r.det='compra un poco más en crudo';return r}
 return r;
}

function repartirG(L,g){
 const ks=Object.keys(L.it).filter(k=>CATI[k].g===g&&!CATI[k].li);if(!ks.length)return;
 const H=Math.round(porDia(g)*2),n=ks.length,base=Math.floor(H/n);let resto=H-base*n;
 ks.forEach(k=>{L.it[k].d=Math.max(.5,(base+(resto>0?1:0))/2);if(resto>0)resto--});
}
const asignado=(L,g)=>Object.keys(L.it).filter(k=>CATI[k].g===g&&!CATI[k].li).reduce((a,k)=>a+(L.it[k].d||0),0);

function filaHtml(c,v){
 const dias=DIAS[c.sec],porc=(v.d||0)*dias,q=cantidad(c,porc);
 const lbl=c.li?c.n:`${c.n}: ${q.cant} ${q.unid}`.trim();
 return `<div class="mjIt${v.ok?' hecho':''}"><input type="checkbox" ${v.ok?'checked':''} data-mjok="${c.id}" aria-label="Comprado: ${esc(lbl)}">
  <span class="tx">${esc(c.n)}<small>1 porción = ${esc(c.m)}</small>${c.li?'<small>De libre consumo: compra la cantidad que quieras.</small>':`<span class="mjStep"><button type="button" data-mjn="${c.id}|-1" aria-label="Media porción menos al día">−</button><b>${frac(v.d||0)}</b><button type="button" data-mjn="${c.id}|1" aria-label="Media porción más al día">+</button><em>al día · ${frac(porc)} ${porc===1?'porción':'porciones'}</em></span>`}${q.det?`<small>${esc(q.det)}</small>`:''}</span>
  <span class="mjCant"><b>${esc(q.cant)}</b>${q.unid?`<small>${esc(q.unid)}</small>`:''}</span></div>`;
}
function subHtml(L,sec,[s,titulo,g]){
 const gg=grupo(g),pd=porDia(g),libre=g==='vl';
 if(!libre&&pd<=0)return '';
 const items=CAT.filter(c=>c.s===s),todo=VER_TODO[s],vis=todo?items:items.slice(0,VISIBLES);
 const elegidos=items.filter(c=>L.it[c.id]);
 const asig=asignado(L,g),compartido=Object.values(SUBS).flat().filter(x=>x[2]===g).length>1;
 const der=libre?'Libre':(asig?`${frac(asig)} de ${frac(pd)}`:frac(pd))+' al día';
 return `<div class="mjGr"><div class="mjGrH"><b style="color:${gg.c}">${esc(titulo)}</b><span>${esc(der)}</span></div>
  ${compartido&&!libre?`<p class="mjAyu">Tus ${esc(gg.n.toLowerCase())} son ${frac(pd)} ${pd===1?'porción':'porciones'} al día, y se reparten entre ${sec==='sem'?'esta compra y la despensa del mes':'la despensa y la compra de la semana'}.</p>`:''}
  <div class="mjChips">${vis.map(c=>`<button type="button" class="${L.it[c.id]?'on':''}" data-mjc="${c.id}" aria-pressed="${!!L.it[c.id]}">${esc(c.n)}</button>`).join('')}</div>
  ${items.length>VISIBLES?`<button type="button" class="mjMas" data-mjmas="${s}">${todo?'Ver menos':'Ver '+(items.length-VISIBLES)+' más'}</button>`:''}
  ${elegidos.length?`<div class="mjLista">${elegidos.map(c=>filaHtml(c,L.it[c.id])).join('')}</div>`:''}</div>`;
}
function pintarCompras(){
 const el=caja('mjCompras','v-plan');if(!el)return;
 const L=cargarL(),hay=Object.keys(L.it).length;
 const sem=SUBS.sem.map(x=>subHtml(L,'sem',x)),mes=SUBS.mes.map(x=>subHtml(L,'mes',x));
 el.innerHTML=`<div class="mjCard"><h3>Compra de la semana</h3>
  <p class="mjSub">Los frescos para 7 días. Elige lo que te gusta y te digo cuánto comprar según tu pauta.</p>
  <p class="mjNota">Para las frutas y verduras te recomiendo ir a la feria libre o a la verdulería de tu barrio: suelen estar más frescas, son de temporada y te rinden más.</p>
  ${sem.join('')}
 </div>
 <div class="mjCard"><h3>Despensa del mes</h3>
  <p class="mjSub">Abarrotes que duran semanas: con una compra al mes te alcanza. Las cantidades son para 30 días, redondeadas a paquetes.</p>
  ${mes.join('')}
  <button type="button" class="mjMas" data-mjfue="1" aria-expanded="${VER_FUENTES}">${VER_FUENTES?'Ocultar':'¿De dónde salen estas cantidades?'}</button>
  ${VER_FUENTES?`<div class="mjNota"><p>Las porciones al día son las de tu pauta y las medidas, las de la tabla de intercambio de tu nutricionista, Coni.</p>
   <p>Los gramos de frutas, verduras, papas, choclo, arvejas, habas, avena y frutos secos vienen de la tabla de gramajes de Coni. Son del alimento listo para comer, así que compra un poquito más por cáscaras, tallos y semillas.</p>
   <p>El pollo, la carne molida y el pescado blanco van en crudo, como en la Guía para el supermercado de Coni. Las demás carnes van en cocido: compra un poco más en crudo.</p>
   <p>El arroz, los fideos, la quínoa, el cous cous, el amaranto y las legumbres van en seco. Los calculé con lo que rinde cada uno al cocerse (datos del USDA), así que son aproximados.</p>
   <p>La leche va con 1 vaso de 200 ml por porción y el aceite con cucharaditas de 5 ml. Los paquetes son tamaños típicos del supermercado: revisa en la etiqueta cuánto trae el tuyo.</p></div>`:''}
 </div>
 ${hay?`<div class="mjBtns"><button class="pri" type="button" data-mjcomp="1">Compartir lista</button><button class="sec" type="button" data-mjborr="1">Empezar de nuevo</button></div>`:''}`;
}
function textoLista(L){
 const bloque=(sec,tit)=>{
  const out=[];SUBS[sec].forEach(([s,t])=>{const a=CAT.filter(c=>c.s===s&&L.it[c.id]).map(c=>{const q=cantidad(c,(L.it[c.id].d||0)*DIAS[sec]);return '- '+c.n+(c.li?' (libre consumo)':': '+(q.cant+' '+q.unid).trim()+(q.det?' ('+q.det+')':''))+(L.it[c.id].ok?' ✓':'')});if(a.length)out.push(t+'\n'+a.join('\n'))});
  return out.length?tit+'\n\n'+out.join('\n\n'):'';
 };
 return [bloque('sem','COMPRA DE LA SEMANA (7 días)'),bloque('mes','DESPENSA DEL MES (30 días)')].filter(Boolean).join('\n\n\n');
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
 const b=e.target.closest('[data-mjver],[data-mjctrl],[data-mjc],[data-mjmas],[data-mjn],[data-mjcomp],[data-mjborr],[data-mjenv],[data-mjfue]');if(!b||!A())return;
 const d=b.dataset;
 if(d.mjver){VER_CTRL=true;pintarControl();const n=document.querySelector('nav button[data-v="hoy"]');if(n)n.click();return}
 if(d.mjctrl){VER_CTRL=false;A().save('nut-ctrl-ok',{ult:ultimoControl(),at:new Date().toISOString()});pintarControl();return}
 if(d.mjenv){
  const esPro=d.mjenv==='pro',pid=esPro?d.mjpid:A().PID,ta=document.getElementById(esPro?'mjTxtC':'mjTxtP'),t=(ta&&ta.value||'').trim();if(!t)return;
  const a=leerMsgs(pid);a.push({de:esPro?'pro':'pac',t:t.slice(0,500),at:new Date().toISOString()});guardarMsgs(pid,a);ta.value='';
  if(esPro){const c=document.getElementById('mjChatC');c.innerHTML=chatHtml(a,'pro');c.scrollTop=c.scrollHeight}else pintarMensajes();
  return;
 }
 if(d.mjfue){VER_FUENTES=!VER_FUENTES;pintarCompras();return}
 if(d.mjmas){VER_TODO[d.mjmas]=!VER_TODO[d.mjmas];pintarCompras();return}
 const L=cargarL();
 if(d.mjc){const k=d.mjc,c=CATI[k];if(!c)return;if(L.it[k])delete L.it[k];else L.it[k]={d:0,ok:false};repartirG(L,c.g)}
 else if(d.mjn){const [k,s]=d.mjn.split('|');if(L.it[k])L.it[k].d=Math.max(.5,Math.min(20,medio((L.it[k].d||0)+(+s)*.5)))}
 else if(d.mjborr){L.it={}}
 else if(d.mjcomp){const t=textoLista(L);try{if(navigator.share){await navigator.share({title:'Mi lista de compras',text:t});return}await navigator.clipboard.writeText(t);b.textContent='Lista copiada'}catch(_){}return}
 A().save('nut-compras2',L);pintarCompras();
});
document.addEventListener('change',e=>{const c=e.target.closest('input[data-mjok]');if(!c||!A())return;const L=cargarL();if(L.it[c.dataset.mjok]){L.it[c.dataset.mjok].ok=c.checked;A().save('nut-compras2',L);pintarCompras()}});

let unaVez=false;
function pintar(){
 if(!A())return;
 try{pintarControl()}catch(_){}
 try{pintarAno()}catch(_){}
 if(!unaVez){unaVez=true;try{pintarCompras()}catch(_){}try{pintarRecetas()}catch(_){}try{pintarMensajes()}catch(_){}}
}
window.NUT_MEJORAS={pintar,pro};
})();
