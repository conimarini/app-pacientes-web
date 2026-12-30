/* Service worker: funciona sin conexión y muestra los avisos */
const CACHE='nut-v74';
const BASE=['./','index.html','config.js','auth.js','ajustes.js','seguimiento.js','mejoras.js','fotos.js','material.js','sentidos.js','mascota.js','tips.js','premios.js','dia.js','calculadora.js','compartir.js','icons/logo-pautapp-claro.png','icons/logo-pautapp-oscuro.png','privacidad.html','manifest.webmanifest','icons/icon-192-v5.png','icons/icon-512-v5.png','icons/badge-96-v2.png','icons/aviso-bifi-192.png','icons/aviso-lacto-192.png','icons/aviso-akki-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=='nut-yo').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.pathname.includes('/api/'))return;
 if(u.origin===location.origin){
  /* primero la red (para recibir mejoras), si no hay conexión, la copia guardada */
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
 }else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res})));
 }
});
/* La mascota que eligió la paciente (la app la deja guardada en «nut-yo»): su dibujo va como ícono del aviso
   (Android; iPhone siempre muestra el ícono de la app) y su voz en los avisos que arma el servidor */
const yo=()=>caches.open('nut-yo').then(c=>c.match('./__yo')).then(r=>r?r.json():null).catch(()=>null);
self.addEventListener('push',e=>{
 let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data&&e.data.text()}}
 e.waitUntil(yo().then(m=>{
  let title=d.title||'Recordatorio de tu pauta',body=d.body||'Abre tu app para marcar lo que comiste.';
  if(m&&m.n){
   if(d.tag==='prueba'&&Array.isArray(m.prueba)){title=m.prueba[0];body=m.prueba[1]}
   else if(String(d.tag||'').startsWith('mat-')&&m.mat)title=m.n+': '+m.mat
  }
  const icon=m&&/^icons\/aviso-(bifi|lacto|akki)-192\.png$/.test(m.icono)?m.icono:'icons/icon-192-v5.png';
  return self.registration.showNotification(title,{body,icon,badge:'icons/badge-96-v2.png',tag:d.tag||title,data:{url:d.url||'./'}});
 }));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 /* un aviso de comida o suplemento abre esa hora en Hoy; el de agua, el agua */
 const tg=String(e.notification.tag||''),hm=/^(\d\d:\d\d)-/.exec(tg);
 const dest=(e.notification.data&&e.notification.data.url&&e.notification.data.url!=='./')?e.notification.data.url:hm?'./?h='+hm[1]:tg==='agua'?'./?ver=agua':'./';
 const url=new URL(dest,self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if(c.url.startsWith(self.registration.scope)&&'focus' in c){/* la app abierta lleva a lo que dice el aviso (p. ej. el material nuevo) */c.postMessage({tipo:'abrir',url});return c.focus()}}return self.clients.openWindow(url)}));
});
