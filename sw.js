// 홈 화면 앱 + 휴대폰 알림
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
self.addEventListener('push',e=>{
  let d={title:'고객관리',body:'',url:'./'};
  try{d={...d,...e.data.json()}}catch(_){try{d.body=e.data.text()}catch(__){}}
  // 열려 있는 앱 화면에 '새로 불러오기' 신호
  clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>ws.forEach(w=>w.postMessage({type:'refresh'}))).catch(()=>{});
  e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url},tag:'crm-'+Date.now(),vibrate:[300,120,300],renotify:true,requireInteraction:true,silent:false}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL(e.notification.data?.url||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.startsWith(self.registration.scope))w.postMessage({type:'refresh'});return w.focus()}return clients.openWindow(url)}));
});
