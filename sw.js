var CACHE='svalka-v66';
var FILES=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./inbox.json','./sound2.mp3','./voice.png','./pig.gif'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(FILES).catch(function(){}); }));
  self.skipWaiting();
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
function timeoutFetch(req,ms){
  return new Promise(function(resolve,reject){
    var t=setTimeout(function(){ reject(new Error('timeout')); }, ms);
    fetch(req).then(function(r){ clearTimeout(t); resolve(r); }, function(e){ clearTimeout(t); reject(e); });
  });
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  e.respondWith(
    timeoutFetch(req,3000).then(function(r){
      var copy=r.clone();
      caches.open(CACHE).then(function(c){ c.put(req,copy); }).catch(function(){});
      return r;
    }).catch(function(){
      return caches.match(req).then(function(m){ return m || caches.match('./index.html'); });
    })
  );
});
