// 홈 화면 앱용 서비스워커 (알림은 다음 단계에서 추가)
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
