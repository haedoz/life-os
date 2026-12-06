'use strict';
const name='life-os-shell-v3';
const files=['./index.html','./style.css','./app.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(cache=>cache.addAll(files))));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==location.origin)return;
 event.respondWith(fetch(event.request).catch(()=>event.request.mode==='navigate'
  ?caches.match('./index.html'):caches.match(event.request)));
});
