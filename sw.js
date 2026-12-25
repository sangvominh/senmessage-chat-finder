const CACHE = "senmessage-5d9d8499db96";
const FILES = ["./","assets/be-vietnam-pro-latin-500-normal-Bbj_xnOx.woff2","assets/be-vietnam-pro-vietnamese-400-normal-DxWXQzWG.woff2","assets/be-vietnam-pro-vietnamese-500-normal-B9Cv-RWO.woff2","assets/be-vietnam-pro-latin-400-normal-CUeZSnpy.woff2","assets/be-vietnam-pro-latin-600-normal-BIOSsb3K.woff2","assets/be-vietnam-pro-vietnamese-600-normal-Cgpw_CRT.woff2","assets/dela-gothic-one-latin-400-normal-DnLczPp0.woff2","assets/dela-gothic-one-vietnamese-400-normal-BtZ4Xbkt.woff2","assets/index-BXY4ofjp.css","assets/index-H4hXZuea.js","icon-180.png","icon-192.png","icon-512.png","icon.svg","manifest.webmanifest"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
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
    e.respondWith(fetch(request).catch(() => caches.match("./")));
  } else {
    e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
  }
});
