/* Calculadora de porciones de proteína con la etiqueta del envase.
   Para productos cuyo aporte cambia mucho según la marca (camarones, mariscos, productos proteicos).
   La paciente escribe los gramos de proteína por 100 g que dice la etiqueta y la app le dice
   cuántos gramos del producto son 1 porción del grupo de proteínas.
   Estándar: 1 porción del grupo ≈ 11 g de proteína (como 50 g de carne magra de la tabla).
   Se puede cambiar con window.NUT_PROT_PORCION antes de cargar este archivo.
   Es independiente de la tabla: se agrega como tarjeta justo después de la tabla de intercambio. */
(()=>{
const PROT=Number(window.NUT_PROT_PORCION)||11;
const PRODUCTOS=[
 ['camarones','Camarones','Pésalos descongelados y escurridos.'],
 ['mariscos','Mariscos mixtos','Pésalos descongelados y escurridos.'],
 ['otro','Otro producto','Usa la cifra "por 100 g", no la de "por porción".']
];
const KEY='nut-calc-prot';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
const save=v=>{try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}};
/* gramos redondeados a 5 g (sobre 20 g) para que sean fáciles de pesar */
const red=g=>g<20?Math.round(g):Math.round(g/5)*5;
const num=s=>Number(String(s).replace(',','.').replace(/[^0-9.]/g,''));

function calcular(p){
 if(!Number.isFinite(p)||p<=0)return null;
 if(p>100)return {error:'Revisa el número: no puede haber más de 100 g de proteína en 100 g.'};
 if(p<5)return {error:'Este producto tiene muy poca proteína para contarlo como porción de proteína.'};
 const g1=red(PROT*100/p);
 return {g1,g2:2*g1,g3:3*g1,
  aviso:p>35&&p<=100?'Es una cifra alta para un alimento natural. Confirma que sea por 100 g.':''};
}

function html(){
 return `<h3>Calculadora de porciones de proteína</h3>
<p class="calc-intro">Para productos que cambian según la marca, como los camarones. Busca en la etiqueta del envase cuántos gramos de proteína tiene por 100 g.</p>
<div class="calc-f">
 <label>Producto<select id="calcProd">${PRODUCTOS.map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
 <label>Proteína por 100 g (etiqueta)<span class="calc-in"><input id="calcProt" type="text" inputmode="decimal" autocomplete="off" placeholder="Ej: 17"><span>g</span></span></label>
</div>
<div id="calcRes" class="calc-res" aria-live="polite"></div>`;
}

function pintar(){
 const sel=document.getElementById('calcProd'),inp=document.getElementById('calcProt'),out=document.getElementById('calcRes');
 if(!sel||!inp||!out)return;
 const pr=PRODUCTOS.find(x=>x[0]===sel.value)||PRODUCTOS[0];
 const r=calcular(num(inp.value));
 if(!r){out.innerHTML=`<p class="calc-vacio">Escribe la cifra y te digo cuántos gramos son 1 porción (≈ ${PROT} g de proteína).</p>`;return}
 if(r.error){out.innerHTML=`<p class="calc-err">${esc(r.error)}</p>`;return}
 const nom=pr[0]==='otro'?'del producto':'de '+pr[1].toLowerCase();
 out.innerHTML=`<div class="calc-big"><span>1 porción</span><b>${r.g1} g</b><small>${esc(nom)}</small></div>
<ul class="calc-mas"><li>2 porciones: <b>${r.g2} g</b></li><li>3 porciones: <b>${r.g3} g</b></li></ul>
${r.aviso?`<p class="calc-err">${esc(r.aviso)}</p>`:''}
<p class="calc-tip">${esc(pr[2])}</p>`;
}

function montar(){
 if(document.getElementById('calcProt'))return;
 const eq=document.getElementById('equiv');
 const tabla=eq&&eq.closest('.card');
 if(!tabla||!tabla.parentNode)return;
 const c=document.createElement('div');
 c.className='card calc';c.id='calcCard';c.innerHTML=html();
 tabla.parentNode.insertBefore(c,tabla.nextSibling);
 const st=load(),sel=c.querySelector('#calcProd'),inp=c.querySelector('#calcProt');
 if(st.prod&&PRODUCTOS.some(x=>x[0]===st.prod))sel.value=st.prod;
 if(st.v&&st.v[sel.value])inp.value=st.v[sel.value];
 const guardar=()=>{const s=load();s.prod=sel.value;s.v=Object.assign({},s.v);s.v[sel.value]=inp.value.slice(0,6);save(s)};
 inp.addEventListener('input',()=>{guardar();pintar()});
 sel.addEventListener('change',()=>{const s=load();inp.value=(s.v&&s.v[sel.value])||'';guardar();pintar()});
 pintar();
}

const css=document.createElement('style');
css.textContent=`.calc .calc-intro{color:var(--mut);margin:6px 0 12px;line-height:1.4}
.calc-f{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(max-width:420px){.calc-f{grid-template-columns:1fr}}
.calc-f label{display:flex;flex-direction:column;gap:6px;font-size:.85rem;font-weight:600;color:var(--ink)}
.calc-f select,.calc-in input{font:inherit;font-size:1rem;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);width:100%;box-sizing:border-box}
.calc-in{display:flex;align-items:center;gap:6px}.calc-in span{color:var(--mut);font-weight:600}
.calc-res{margin-top:14px}
.calc-big{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;background:var(--g2);border-radius:16px;padding:14px 16px}
.calc-big span{font-weight:600;color:var(--ink)}.calc-big b{font-size:2rem;color:var(--gt);line-height:1}.calc-big small{color:var(--ink);font-size:.95rem}
.calc-mas{list-style:none;padding:0;margin:10px 0 0;display:flex;gap:16px;flex-wrap:wrap;color:var(--ink)}
.calc-tip,.calc-vacio{color:var(--mut);font-size:.9rem;margin:10px 0 0}
.calc-err{color:var(--bad);font-weight:600;margin:10px 0 0}`;
document.head.appendChild(css);

/* la tabla se vuelve a dibujar al cambiar de perfil o de pauta: la tarjeta se mantiene */
const iniciar=()=>{montar();const eq=document.getElementById('equiv');if(eq)new MutationObserver(montar).observe(eq.parentNode.parentNode||eq,{childList:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
window.NUT_CALC_PROT={calcular,PROT};
})();
