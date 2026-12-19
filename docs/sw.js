const prefix='bunny-'+self.registration.scope+'-'
const cacheName=prefix+'v3'
const files=['./','./index.html','./manifest.webmanifest','./styles/main.css','./styles/sheets.css',
  ...['hero.webp','icons.webp','health.webp','hobbies.webp','flame.webp','rewards.webp','manrope.ttf','bunny.svg','icon-192.png','icon-512.png'].map(f=>'./assets/'+f),
  ...['app','core/dates','core/icons','core/encouragement','core/schedule','core/progress','data/store','data/backup','data/reminders',
    'ui/series','ui/render','ui/home','ui/sheets','ui/stats','ui/common'].map(f=>'./src/'+f+'.js')]
// Fetch the entire release before replacing the active worker. A previous Pages
// response may still be fresh in the browser's HTTP cache.
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith(prefix) && name!==cacheName) await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope)) return
  event.respondWith(caches.open(cacheName).then(async cache=>
    await cache.match(event.request,{ignoreSearch:true}) || fetch(event.request)))
})
self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.matchAll({type:'window'}).then(windows=>{
    const app=windows.find(w=>w.url.startsWith(self.registration.scope))
    return app ? app.focus() : self.clients.openWindow(self.registration.scope)
  }))
})
