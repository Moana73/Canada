// 旅のしおり：電波がなくても開けるように、ページ・アイコン・フォントを保存する
// 中身を変えたら CACHE の番号を上げる（古い保存分は自動で消える）
const CACHE = 'shiori-v2';
const CORE = [
  './',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // このURLはしおり専用なので、今の版以外の保存分は全部消す
    const old = (await caches.keys()).filter((k) => k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // 前にこのURLで別のアプリ（カナダ準備）を開いていた端末では、表示中の古い画面をしおりに切り替える
    if (old.some((k) => !k.startsWith('shiori-'))) {
      const wins = await self.clients.matchAll({ type: 'window' });
      // 読み込み直しは待たない（待つと、その読み込みがこの準備の完了待ちになって止まる）
      // 切り替えられない環境では、次に開いたときに切り替わる
      wins.forEach((w) => { try { w.navigate(w.url).catch(() => {}); } catch (e) {} });
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ページ本体：つながるときは最新を取りに行き、つながらないときは保存分を出す
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put('./', copy));
          }
          return res;
        })
        .catch(() => caches.match('./'))
    );
    return;
  }

  // アプリ内のファイルとGoogle Fonts：保存分をすぐ出して、裏で新しいものに入れ替える
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !fonts) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      const net = fetch(req)
        .then((res) => {
          // Google Fontsの見出し用CSSは中身の見えない形（opaque）で届くので、それも保存する
          if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
