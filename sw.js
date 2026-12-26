/* Service worker: funciona sin conexión y muestra los avisos */
const CACHE='nut-v37';
const BASE=['./','index.html','config.js','auth.js','ajustes.js','fotos.js','material.js','sentidos.js','mascota.js','premios.js','calculadora.js','compartir.js','icons/logo-marca.png','icons/logo-pautapp-claro.png','icons/logo-pautapp-oscuro.png','privacidad.html','manifest.webmanifest','icons/icon-192-v2.png','icons/icon-512-v2.png','icons/badge-96-v2.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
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
self.addEventListener('push',e=>{
 let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data&&e.data.text()}}
 const title=d.title||'Recordatorio de tu pauta';
 e.waitUntil(self.registration.showNotification(title,{body:d.body||'Abre tu app para marcar lo que comiste.',icon:'icons/icon-192-v2.png',badge:'icons/badge-96-v2.png',tag:d.tag||title,data:{url:d.url||'./'}}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if(c.url.startsWith(self.registration.scope)&&'focus' in c){/* la app abierta lleva a lo que dice el aviso (p. ej. el material nuevo) */c.postMessage({tipo:'abrir',url});return c.focus()}}return self.clients.openWindow(url)}));
});
