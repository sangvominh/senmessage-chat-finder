const CACHE = "senmessage-c8514b1f8e63";
const FILES = ["./","assets/be-vietnam-pro-latin-500-normal-Bbj_xnOx.woff2","assets/be-vietnam-pro-vietnamese-500-normal-B9Cv-RWO.woff2","assets/be-vietnam-pro-latin-600-normal-BIOSsb3K.woff2","assets/be-vietnam-pro-vietnamese-400-normal-DxWXQzWG.woff2","assets/be-vietnam-pro-vietnamese-600-normal-Cgpw_CRT.woff2","assets/dela-gothic-one-latin-400-normal-DnLczPp0.woff2","assets/dela-gothic-one-vietnamese-400-normal-BtZ4Xbkt.woff2","assets/be-vietnam-pro-latin-400-normal-CUeZSnpy.woff2","assets/index-BD4S7xOn.css","assets/index-CMl-p5Cf.js","icon-180.png","icon-192.png","icon-512.png","icon.svg","manifest.webmanifest","nhac-moi-ngay.ics"];
self.addEventListener("install", (e) => {
  // Hỏi lại máy chủ, để không cất nhầm trang cũ còn trong bộ nhớ đệm.
  const fresh = FILES.map((f) => new Request(f, { cache: "no-cache" }));
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(fresh)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("senmessage-") && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (request.mode === "navigate") {
    e.respondWith(fetch(request).catch(() => caches.match("./", { ignoreVary: true })));
  } else {
    // Máy chủ có thể trả "Vary: Origin", mà tên file đã có mã riêng nên không cần so.
    e.respondWith(
      caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)),
    );
  }
});
