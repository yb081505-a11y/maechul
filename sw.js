// 매출 달력 — 인터넷이 없어도 열리게 화면 파일을 저장해 둔다.
// 화면을 고치면 아래 이름의 숫자를 올린다.
var CACHE = 'maechul-v12';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
// 글꼴은 못 받아도 앱은 저장되게 따로 (다음에 받을 때 저장)
var FONTS = ['./fonts/spoqa-regular.woff2', './fonts/spoqa-medium.woff2', './fonts/spoqa-bold.woff2'];
function req(f) { return new Request(f, {cache: 'reload'}); }

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(req)).then(function () {
      return Promise.all(FONTS.map(function (f) { return c.add(req(f)).catch(function () {}); }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // 화면(index)은 인터넷 먼저 → 고친 게 바로 반영, 안 되면 저장본
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, {cache: 'no-cache', credentials: 'same-origin'}).then(function (r) {
      if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); }
      return r;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).then(function (r) {
      // 설치 때 못 받은 글꼴은 받는 김에 저장
      if (r.ok && e.request.url.indexOf('/fonts/') >= 0) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request.url, copy); }); }
      return r;
    });
  }));
});
