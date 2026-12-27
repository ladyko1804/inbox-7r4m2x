var CACHE='svalka-v70';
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

/* значок на иконке приложения: Android рисует число уведомлений — держим по тихому уведомлению на запись */
self.addEventListener('message',function(e){
  var d=e.data||{};
  if(d.type!=='svalka-badge') return;
  var items=d.items||[];
  e.waitUntil((function(){
    return self.registration.getNotifications().then(function(ns){
      ns.forEach(function(n){
        if(n.tag && n.tag.indexOf('svalka-')===0){
          var id=n.tag.slice(7);
          if(!items.some(function(x){ return x.id===id; })) n.close();
        }
      });
      var chain=Promise.resolve();
      items.forEach(function(it){
        chain=chain.then(function(){
          return self.registration.showNotification('Свалка', {
            tag:'svalka-'+it.id,
            body: it.text||'',
            icon:'./icon-192.png',
            badge:'./icon-192.png',
            silent:true,
            renotify:false,
            requireInteraction:false,
            data:{ id:it.id }
          }).catch(function(){});
        });
      });
      return chain;
    });
  })().then(function(){
    return self.registration.getNotifications().then(function(ns){
      var mine=ns.filter(function(n){ return n.tag && n.tag.indexOf('svalka-')===0; });
      return self.clients.matchAll({type:'window', includeUncontrolled:true}).then(function(cl){
        cl.forEach(function(c){ c.postMessage({type:'svalka-badge-reply', shown:mine.length, want:items.length}); });
      });
    });
  }, function(err){
    return self.clients.matchAll({type:'window', includeUncontrolled:true}).then(function(cl){
      cl.forEach(function(c){ c.postMessage({type:'svalka-badge-reply', shown:-1, want:items.length, err:String(err).slice(0,120)}); });
    });
  }));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(function(cl){
    for(var i=0;i<cl.length;i++){ if(cl[i].url.indexOf('inbox-7r4m2x')>=0) return cl[i].focus(); }
    return clients.openWindow('./');
  }));
});
