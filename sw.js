const CACHE_NAME = 'hisab-pro-v2.4.1-024-clean';
const MODULES = ['11','12','121','122','13','131','132','14','15','16','17','18'];
const FILES = [
  './','./index.html','./styles.css','./app.js','./manifest.webmanifest',
  './assets/logo.svg','./assets/app-icon.svg','./assets/avatar.svg',
  './assets/icon-192.png','./assets/icon-512.png','./assets/royal-skyline.svg',
  './assets/modules/v19-ui.js','./assets/modules/v19-ui.css','./assets/modules/v21-prayer.js',
  './assets/modules/v20-hub.js','./assets/modules/v20-rent.js','./assets/modules/v20-planner.js','./assets/modules/v20-reports.js','./assets/modules/v20-backup.js','./assets/modules/v20-prayer-renew.js','./assets/modules/v20-locale.js','./assets/modules/v20-hub.css','./assets/modules/reports-v20.css',
  './assets/modules/v21-polish.js','./assets/modules/v21-attendance.js','./assets/modules/v21-dashboard.js','./assets/modules/v21-alarms.js','./assets/modules/v21-polish.css','./assets/modules/v21-dashboard.css',
  './assets/modules/v22-alarm.css','./assets/modules/v23-quick.css','./assets/modules/v22-rent.css','./assets/modules/v22-mobile.css','./assets/modules/v23-quick.js','./assets/modules/v22-mobile.js',
  './assets/modules/v24-alerts.css','./assets/modules/v24-notes.css','./assets/modules/v24-print.css','./assets/modules/v24-polish.css','./assets/modules/v24-alerts.js','./assets/modules/v24-notes.js','./assets/modules/v24-print.js',
  './assets/modules/v25-attendance.css','./assets/modules/v25-mobile.css','./assets/modules/v25-wallet.css','./assets/modules/v25-shortcuts.js','./assets/modules/v25-wallet.js',
  './assets/modules/v26-menu.js','./assets/modules/v26-menu.css',
  './assets/modules/v27-tools.js','./assets/modules/v27-audit.js','./assets/modules/v27-backup-crypto.js','./assets/modules/v27-money.js','./assets/modules/v27-roza.js','./assets/modules/v27-compare.js','./assets/modules/v27-close.js','./assets/modules/v27-receipts.js','./assets/modules/v27-dock.js','./assets/modules/v27-appearance.js','./assets/modules/v27-quick-capture.js','./assets/modules/v27-tools.css','./assets/modules/v27-roza.css','./assets/modules/v27-compare.css','./assets/modules/v27-close.css','./assets/modules/v27-receipts.css','./assets/modules/v27-dock.css','./assets/modules/v27-appearance.css',
  './assets/modules/v28-cash.js','./assets/modules/v28-forms.js','./assets/modules/v28-clean.css','./assets/modules/v28-forms.css',
  ...MODULES.flatMap(n=>['./assets/modules/v'+n+'.js','./assets/modules/v'+n+'.css'])
];
self.addEventListener('install',event=>{
  const precache = FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'}));
  event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(precache)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hisab-pro-') && k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  if(request.mode!=='navigate'&&!FILES.some(path=>new URL(path,self.registration.scope).href===url.href))return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
    try{
      const response=await fetch(request);
      if(response.ok)await cache.put(request,response.clone());
      return response;
    }catch{
      return (await cache.match(request))||(request.mode==='navigate'&&await cache.match('./index.html'))||Response.error();
    }
  }));
});
