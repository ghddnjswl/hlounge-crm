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
  // 누른 알림의 고객 화면으로 바로 가게: 제목·내용(이름·연락처)을 앱에 넘김
  const t=e.notification.title||'',b=e.notification.body||'';
  const u=new URL(e.notification.data?.url||'./',self.registration.scope);u.searchParams.set('n',(t+' | '+b).slice(0,300));
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async ws=>{
    for(const w of ws){if(w.url.startsWith(self.registration.scope)){w.postMessage({type:'refresh'});w.postMessage({type:'open',title:t,body:b});try{return await w.focus()}catch(_){}}}
    return clients.openWindow(u.href)}));
});
