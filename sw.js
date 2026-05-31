const CACHE = 'ertec-v6';
const ASSETS = [
  './', './login.html', './index.html',
  './exam.html', './results.html', './history.html',
  './css/style.css',
  './js/storage.js', './js/timer.js', './js/sound.js',
  './data/pedagogia.json',
  './data/normativa.json',
  './data/administrativos.json',
  './manifest.json',
];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(caches.match(e.request).then(c=>{
    if(c) return c;
    return fetch(e.request).then(r=>{
      if(r&&r.status===200){const cl=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,cl));}
      return r;
    }).catch(()=>caches.match('./login.html'));
  }));
});
